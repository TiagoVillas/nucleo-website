/**
 * Monta `scripts/data/rouanet-<ano>-empresas.csv` a partir da planilha "Maiores
 * incentivadores por tipo de pessoa" exportada do SalicNet.
 *
 *   python3 -I scripts/xlsx-to-csv.py scripts/data/brutos/1b-2026.xlsx xl/worksheets/sheet1.xml /tmp/1b-2026.csv
 *   npx tsx scripts/build-rouanet-ano.ts 2026 /tmp/1b-2026.csv
 *
 * Vale para 2024 e 2026; o arquivo de 2025 é a base original e não é refeito
 * aqui. 2026 chega em versões parciais (a final sai em janeiro de 2027): rode
 * de novo a cada planilha nova. O cadastro (CNAE, cidade, UF, porte) é copiado
 * dos arquivos que já o têm; o de quem é novo vem do cadastro público do CNPJ
 * (OpenCNPJ) e é preservado entre rodadas. Nunca guardamos sócios, e-mail ou
 * telefone, e linhas com CPF (pessoa física) são descartadas.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { parse } from 'csv-parse/sync'
import { semCpf } from '../src/utils/rouanet-format'

const BASE_2025 = 'scripts/data/rouanet-2025-empresas.csv'
const ANOS = ['2024', '2026']
const ano = process.argv[2]
const arquivoDoAno = (a: string) => `scripts/data/rouanet-${a}-empresas.csv`
const SAIDA = arquivoDoAno(ano)
const APOIO = `apoio_${ano}`
const CADASTRO = ['razao_social', 'cnae', 'cnae_descricao', 'natureza_juridica', 'cidade', 'uf', 'porte', 'matriz_filial', 'situacao', 'pessoa_fisica']
const COLUNAS = ['cnpj', 'nome_planilha', APOIO, ...CADASTRO, 'cadastro']
type Linha = Record<string, string>

const ler = (arquivo: string): Linha[] =>
  existsSync(arquivo) ? parse(readFileSync(arquivo, 'utf8'), { columns: true, skip_empty_lines: true, bom: true }) : []
const celula = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
const gravar = (linhas: Linha[]) =>
  writeFileSync(SAIDA, [COLUNAS.join(','), ...linhas.map((l) => COLUNAS.map((c) => celula(l[c] ?? '')).join(','))].join('\n') + '\n')
const texto = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

async function buscarCadastro(l: Linha) {
  const r = await fetch(`https://api.opencnpj.org/${l.cnpj}`, { signal: AbortSignal.timeout(20000) })
  if (r.status === 404) { l.cadastro = 'nao_encontrado'; return }
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  const d = (await r.json()) as Record<string, unknown>
  const principal = Array.isArray(d.cnaes) ? (d.cnaes as Record<string, unknown>[]).find((c) => c.is_principal) : undefined
  l.razao_social = texto(d.razao_social)
  l.cnae = texto(d.cnae_principal).replace(/\D/g, '')
  l.cnae_descricao = texto(principal?.descricao)
  l.natureza_juridica = texto(d.natureza_juridica)
  l.cidade = texto(d.municipio)
  l.uf = /^[A-Z]{2}$/.test(texto(d.uf)) ? texto(d.uf) : ''
  l.porte = texto(d.porte_empresa)
  l.matriz_filial = texto(d.matriz_filial)
  l.situacao = texto(d.situacao_cadastral)
  l.pessoa_fisica = /empres[aá]rio.*individual/i.test(l.natureza_juridica) || texto(d.opcao_mei).toUpperCase() === 'S' ? '1' : '0'
  l.cadastro = 'ok'
}

async function main() {
  const entrada = process.argv[3]
  // sem isso, um caminho errado gravaria o arquivo do ano vazio
  if (entrada && !existsSync(entrada)) throw new Error(`não achei a planilha convertida: ${entrada}`)
  if (!ANOS.includes(ano) || !entrada) throw new Error('Uso: npx tsx scripts/build-rouanet-ano.ts <2024|2026> <csv da planilha>')
  const base2025 = new Map(ler(BASE_2025).map((l) => [l.cnpj, l]))
  // a rodada anterior deste ano vence a do outro ano; só vale cadastro já buscado
  const buscados = new Map(
    [...ANOS.filter((a) => a !== ano), ano].flatMap((a) => ler(arquivoDoAno(a))).filter((l) => l.cadastro).map((l) => [l.cnpj, l])
  )

  // soma em centavos por CNPJ; CPF (11 dígitos) fica de fora
  const porCnpj = new Map<string, { nome: string; centavos: number }>()
  let cpfs = 0
  for (const l of ler(entrada)) {
    if (l.Ano !== ano) throw new Error(`a planilha tem linha do ano "${l.Ano}", não de ${ano}`)
    const doc = (l['CNPJ / CPF'] ?? '').replace(/\D/g, '')
    if (doc.length !== 14) { cpfs++; continue }
    const valor = Math.round(Number(l['Apoio Real'] || NaN) * 100)
    if (!Number.isFinite(valor)) throw new Error(`valor inválido em ${doc}`)
    const atual = porCnpj.get(doc)
    porCnpj.set(doc, { nome: atual?.nome ?? semCpf(l.Incentivador ?? ''), centavos: (atual?.centavos ?? 0) + valor })
  }

  if (porCnpj.size === 0) throw new Error('a planilha não tem nenhuma empresa; nada foi gravado')

  const linhas: Linha[] = [...porCnpj].sort((a, b) => b[1].centavos - a[1].centavos).map(([cnpj, v]) => {
    const fonte = base2025.get(cnpj) ?? buscados.get(cnpj)
    const linha: Linha = { cnpj, nome_planilha: v.nome, [APOIO]: (v.centavos / 100).toFixed(2), cadastro: '' }
    for (const c of CADASTRO) linha[c] = fonte?.[c] ?? ''
    if (base2025.has(cnpj)) linha.cadastro = 'base_2025'
    else if (fonte) linha.cadastro = fonte.cadastro === 'nao_encontrado' ? 'nao_encontrado' : 'ok'
    return linha
  })
  const soma = [...porCnpj.values()].reduce((s, v) => s + v.centavos, 0) / 100
  const faltam = linhas.filter((l) => !l.cadastro)
  console.log(`empresas: ${linhas.length} · soma ${ano}: ${soma.toFixed(2)} · linhas com CPF descartadas: ${cpfs}`)
  console.log(`já na base de 2025: ${linhas.filter((l) => l.cadastro === 'base_2025').length} · fora dela: ${linhas.length - linhas.filter((l) => l.cadastro === 'base_2025').length} · cadastro a buscar: ${faltam.length}`)
  gravar(linhas)

  let feitos = 0
  const proxima = async (): Promise<void> => {
    const l = faltam.shift()
    if (!l) return
    try { await buscarCadastro(l) } catch (e) {
      console.error(`${l.cnpj}: ${(e as Error).message}`)
      await new Promise((r) => setTimeout(r, 3000))
    }
    if (++feitos % 50 === 0) gravar(linhas)
    await new Promise((r) => setTimeout(r, 400))
    return proxima()
  }
  await Promise.all([proxima(), proxima()])
  gravar(linhas)
  const conta = (c: string) => linhas.filter((l) => l.cadastro === c).length
  console.log(`cadastro ok: ${conta('ok')} · não encontrado: ${conta('nao_encontrado')} · pendente: ${conta('')}`)
}

main().catch((e) => { console.error(e); process.exit(1) })
