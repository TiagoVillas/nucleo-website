/**
 * Carrega `scripts/data/rouanet-ecf-2025.csv` em `rouanet_outra_lei` (lista "Usam
 * outra lei"). O arquivo é montado por `scripts/build-rouanet-ecf.ts`.
 *
 *   npx tsx scripts/load-rouanet-ecf.ts --dry-run   # só confere, não grava
 *   npx tsx scripts/load-rouanet-ecf.ts             # troca o conteúdo da tabela
 *
 * Pode rodar de novo: faz upsert por CNPJ e apaga quem saiu do arquivo.
 */
import { config } from 'dotenv'
config({ path: '.env.local' })

import { readFileSync } from 'node:fs'
import { parse } from 'csv-parse/sync'
import { createClient } from '@supabase/supabase-js'
import { classificarCnae } from '../src/utils/cnae-segmentos'
import { ECF_LEIS } from '../src/utils/rouanet-ecf'
import { normalizarBusca } from '../src/utils/rouanet-format'

type Linha = Record<string, string>
const ANO = 2025
const ler = (arquivo: string): Linha[] =>
  parse(readFileSync(`scripts/data/${arquivo}`, 'utf8'), { columns: true, skip_empty_lines: true })

const chaveCidade = (nome: string) =>
  nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z]/g, '')
const tituloSimples = (nome: string) => nome.toLowerCase().replace(/(^|\s)\S/g, (l) => l.toUpperCase())

async function main() {
  const dryRun = process.argv.includes('--dry-run')
  const municipios = new Map(ler('municipios-ibge.csv').map((m) => [`${m.chave}|${m.uf}`, m.nome]))
  const arquivo = ler(`rouanet-ecf-${ANO}.csv`)
  // Sem cadastro não dá para saber se é empresário individual (que fica oculto):
  // linha pendente barra a carga; linha não encontrada no cadastro fica de fora.
  const pendentes = arquivo.filter((l) => !l.cadastro)
  if (pendentes.length) throw new Error(`${pendentes.length} empresa(s) sem cadastro buscado. Rode antes: npx tsx scripts/build-rouanet-ecf.ts --cadastro`)
  const comCadastro = arquivo.filter((l) => l.cadastro === 'ok')
  const linhas = comCadastro.map((l) => {
    const classe = classificarCnae(l.cnae || null)
    return {
      cnpj: l.cnpj,
      cnpj_raiz: l.cnpj.slice(0, 8),
      ano: ANO,
      nome: l.nome.trim(),
      nome_busca: normalizarBusca(l.nome),
      cnae: classe?.cnae ?? null,
      macro_segmento: classe?.macro ?? null,
      segmento: classe?.segmento ?? null,
      cidade: l.cidade ? municipios.get(`${chaveCidade(l.cidade)}|${l.uf}`) ?? tituloSimples(l.cidade) : null,
      uf: l.uf || null,
      situacao: l.situacao || null,
      pessoa_fisica: l.pessoa_fisica === '1',
      ...Object.fromEntries(ECF_LEIS.map((lei) => [lei.campo, Number(l[lei.campo])])),
    }
  })

  const invalidos = linhas.filter((l) => !/^\d{14}$/.test(l.cnpj) || !l.nome)
  if (invalidos.length) throw new Error(`${invalidos.length} linha(s) sem nome ou com CNPJ fora do formato.`)
  if (linhas.length === 0) throw new Error('Arquivo sem nenhuma empresa: nada foi gravado nem apagado.')
  const semNumero = comCadastro.filter((l) => ECF_LEIS.some((lei) => !Number.isFinite(Number(l[lei.campo])) || l[lei.campo] === ''))
  if (semNumero.length) throw new Error(`${semNumero.length} linha(s) com valor ausente ou inválido.`)
  const soma = comCadastro.reduce((s, l) => s + ECF_LEIS.reduce((t, lei) => t + Math.round(Number(l[lei.campo]) * 100), 0), 0) / 100
  console.log(`linhas: ${linhas.length} · fora por não estarem no cadastro: ${arquivo.length - comCadastro.length} · soma declarada: ${soma.toFixed(2)}`)
  console.log(`sem UF: ${linhas.filter((l) => !l.uf).length} · sem segmento: ${linhas.filter((l) => !l.macro_segmento).length} · pessoa física: ${linhas.filter((l) => l.pessoa_fisica).length}`)
  if (dryRun) return console.log('\n--dry-run: nada foi gravado.')

  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
  for (let i = 0; i < linhas.length; i += 500) {
    const { error } = await supabase.from('rouanet_outra_lei').upsert(linhas.slice(i, i + 500), { onConflict: 'cnpj' })
    if (error) throw new Error(`lote ${i}: ${error.message}`)
  }
  // quem saiu do arquivo sai da tabela
  const noArquivo = new Set(linhas.map((l) => l.cnpj))
  const noBanco: string[] = []
  for (let de = 0; ; de += 1000) {
    const { data, error: e1 } = await supabase.from('rouanet_outra_lei').select('cnpj').order('cnpj').range(de, de + 999)
    if (e1) throw new Error(e1.message)
    noBanco.push(...(data ?? []).map((r) => r.cnpj as string))
    if (!data || data.length < 1000) break
  }
  const sobram = noBanco.filter((c) => !noArquivo.has(c))
  if (sobram.length) {
    for (let i = 0; i < sobram.length; i += 200) {
      const { error } = await supabase.from('rouanet_outra_lei').delete().in('cnpj', sobram.slice(i, i + 200))
      if (error) throw new Error(error.message)
    }
  }
  const { count, error } = await supabase.from('rouanet_outra_lei').select('cnpj', { count: 'exact', head: true })
  if (error) throw new Error(error.message)
  console.log(`no banco: ${count} linhas (${sobram.length} removidas)`)
  if (count !== linhas.length) throw new Error(`O banco ficou com ${count} linhas e o arquivo tem ${linhas.length}.`)
}

main().catch((e) => { console.error(e); process.exit(1) })
