/**
 * Carrega o cadastro das empresas patrocinadoras de 2024, 2025 e 2026 em `rouanet_companies`.
 *
 *   npx tsx scripts/load-rouanet-companies.ts --dry-run   # só confere, não grava
 *   npx tsx scripts/load-rouanet-companies.ts             # grava (upsert por CNPJ)
 *
 * Pode rodar de novo. O upsert envia só as colunas de cadastro e as derivadas
 * do CNAE (segmento, revisar, motivo), então nunca sobrescreve andamento,
 * anotações, "patrocinou o Núcleo", histórico nem o ajuste manual de segmento.
 * Os 10 ajustes iniciais de segmento só entram onde ainda não há ajuste.
 *
 * Os arquivos de entrada só têm CNPJs (14 dígitos): as linhas das planilhas
 * originais que traziam CPF (pessoas físicas) foram retiradas deles.
 *
 * Cada empresa é uma linha, com o valor de cada ano; zero no ano em que não
 * aparece na planilha. Quem saiu da planilha de 2026 de uma versão para a
 * outra volta a zero: a carga envia o valor dos três anos e, no fim, zera quem
 * está no banco e não está mais em nenhum arquivo (a linha fica, porque pode
 * ter andamento e anotações).
 */
import { config } from 'dotenv'
config({ path: '.env.local' })

import { readFileSync } from 'node:fs'
import { parse } from 'csv-parse/sync'
import { createClient } from '@supabase/supabase-js'
import { classificarCnae } from '../src/utils/cnae-segmentos'
import { normalizarBusca, semCpf } from '../src/utils/rouanet-format'

type Linha = Record<string, string>
const COLUNAS_APOIO = ['apoio_2024', 'apoio_2025', 'apoio_2026'] as const
type Coluna = (typeof COLUNAS_APOIO)[number]
const ler = (arquivo: string): Linha[] =>
  parse(readFileSync(`scripts/data/${arquivo}`, 'utf8'), { columns: true, skip_empty_lines: true })

const chaveCidade = (nome: string) =>
  nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z]/g, '')

const tituloSimples = (nome: string) =>
  nome.toLowerCase().replace(/(^|\s)\S/g, (l) => l.toUpperCase())

function montar() {
  const municipios = new Map(ler('municipios-ibge.csv').map((m) => [`${m.chave}|${m.uf}`, m.nome]))
  const ajustes = new Map(ler('rouanet-ajustes-segmento.csv').map((a) => [a.cnpj, a]))

  // cidade da matriz, só para as filiais: scripts/build-rouanet-matrizes.ts
  const buscadas = ler('rouanet-matrizes.csv').filter((m) => m.resultado)
  const raizesBuscadas = new Set(buscadas.map((m) => m.cnpj_raiz))
  const matrizes = new Map(buscadas.filter((m) => m.resultado === 'ok').map((m) => [m.cnpj_raiz, m]))
  const nomeCidade = (cidade: string, uf: string) => municipios.get(`${chaveCidade(cidade)}|${uf}`) ?? tituloSimples(cidade)

  // uma linha por CNPJ: o cadastro vem do arquivo de 2025, depois do de 2026, depois do de 2024
  const de2025 = ler('rouanet-2025-empresas.csv')
  const de2026 = ler('rouanet-2026-empresas.csv')
  const de2024 = ler('rouanet-2024-empresas.csv')
  const valor2024 = new Map(de2024.map((l) => [l.cnpj, Number(l.apoio_2024)]))
  const valor2026 = new Map(de2026.map((l) => [l.cnpj, Number(l.apoio_2026)]))
  const cnpjs2025 = new Set(de2025.map((l) => l.cnpj))
  const raizes2024 = new Set(de2024.map((l) => l.cnpj.slice(0, 8)))
  const raizes2025 = new Set(de2025.map((l) => l.cnpj.slice(0, 8)))
  const soDe2026 = de2026.filter((l) => !cnpjs2025.has(l.cnpj)).map((l): Linha => ({ ...l, apoio_2025: '0' }))
  const soDe2024 = de2024.filter((l) => !cnpjs2025.has(l.cnpj) && !valor2026.has(l.cnpj)).map((l): Linha => ({ ...l, apoio_2025: '0' }))

  const linhas = [...de2025, ...soDe2026, ...soDe2024].map((l) => {
    const semCadastro = !l.razao_social
    const classe = classificarCnae(l.cnae || null)
    const ajuste = ajustes.get(l.cnpj)
    const pessoaFisica = l.pessoa_fisica === '1'
    const nome = semCpf(l.razao_social || l.nome_planilha)

    const motivos: string[] = []
    if (semCadastro) motivos.push('Cadastro não encontrado na fonte')
    if (ajuste) motivos.push(ajuste.motivo)
    else if (classe?.motivo) motivos.push(classe.motivo)
    if (pessoaFisica) motivos.push('Empresário individual ou MEI (pessoa física)')
    if (!semCadastro && l.situacao && l.situacao !== 'Ativa') motivos.push(`Situação cadastral: ${l.situacao}`)
    if (!semCadastro && !classe) motivos.push('CNAE ausente ou inválido')

    const cidade = l.cidade ? nomeCidade(l.cidade, l.uf) : null
    const matriz = l.matriz_filial === 'Filial' ? matrizes.get(l.cnpj.slice(0, 8)) : undefined

    return {
      cnpj: l.cnpj,
      cnpj_raiz: l.cnpj.slice(0, 8),
      nome,
      nome_busca: normalizarBusca(nome),
      apoio_2024: valor2024.get(l.cnpj) ?? 0,
      apoio_2025: Number(l.apoio_2025),
      apoio_2026: valor2026.get(l.cnpj) ?? 0,
      grupo_em_2025: valor2026.has(l.cnpj) && !cnpjs2025.has(l.cnpj) && raizes2025.has(l.cnpj.slice(0, 8)),
      grupo_em_2024: cnpjs2025.has(l.cnpj) && !valor2024.has(l.cnpj) && raizes2024.has(l.cnpj.slice(0, 8)),
      cnae: classe?.cnae ?? null,
      cnae_descricao: l.cnae_descricao || null,
      cidade,
      uf: l.uf || null,
      porte: l.porte || null,
      matriz_filial: l.matriz_filial || null,
      matriz_cidade: matriz ? nomeCidade(matriz.cidade, matriz.uf) : null,
      matriz_uf: matriz?.uf ?? null,
      situacao: l.situacao || null,
      macro_segmento: classe?.macro ?? null,
      segmento: classe?.segmento ?? null,
      revisar: motivos.length > 0,
      motivo_revisao: motivos.length ? motivos.join('; ') : null,
      pessoa_fisica: pessoaFisica,
      sem_cadastro: semCadastro,
    }
  })
  const semMatriz = linhas.filter((l) => l.matriz_filial === 'Filial' && !raizesBuscadas.has(l.cnpj_raiz)).length
  return { linhas, semMatriz, ajustes: [...ajustes.values()], semBusca: [...de2024, ...de2026].filter((l) => !l.cadastro).length }
}

async function main() {
  const dryRun = process.argv.includes('--dry-run')
  const { linhas, ajustes, semBusca, semMatriz } = montar()

  const invalidos = linhas.filter((l) => !/^\d{14}$/.test(l.cnpj))
  const porMacro = new Map<string, number>()
  for (const l of linhas) if (l.macro_segmento) porMacro.set(l.macro_segmento, (porMacro.get(l.macro_segmento) ?? 0) + 1)
  // soma em centavos para não acumular erro de ponto flutuante
  const somaDe = (c: Coluna) => linhas.reduce((s, l) => s + Math.round(l[c] * 100), 0) / 100
  const quantas = (f: (l: (typeof linhas)[number]) => boolean) => linhas.filter(f).length

  console.log(`linhas: ${linhas.length}`)
  for (const c of COLUNAS_APOIO) console.log(`soma ${c}: ${somaDe(c).toFixed(2)} · em ${quantas((l) => l[c] > 0)} empresas`)
  console.log(`entraram em 2025: ${quantas((l) => l.apoio_2025 > 0 && l.apoio_2024 === 0)} (de grupo que já aportava em 2024: ${quantas((l) => l.grupo_em_2024)}) · cresceram: ${quantas((l) => l.apoio_2024 > 0 && l.apoio_2025 > l.apoio_2024)} · encolheram: ${quantas((l) => l.apoio_2025 > 0 && l.apoio_2025 < l.apoio_2024)} · saíram em 2025: ${quantas((l) => l.apoio_2024 > 0 && l.apoio_2025 === 0)}`)
  console.log(`2026 e não 2025: ${quantas((l) => l.apoio_2026 > 0 && l.apoio_2025 === 0)} · delas, voltaram (2024): ${quantas((l) => l.apoio_2026 > 0 && l.apoio_2025 === 0 && l.apoio_2024 > 0)} · de grupo que já aportava em 2025: ${quantas((l) => l.grupo_em_2025)} · 2025 e não 2026: ${quantas((l) => l.apoio_2025 > 0 && l.apoio_2026 === 0)}`)
  const semValor = linhas.filter((l) => COLUNAS_APOIO.some((c) => !Number.isFinite(l[c])))
  if (semValor.length) throw new Error(`${semValor.length} linha(s) com valor inválido.`)
  if (semBusca) throw new Error(`${semBusca} empresa(s) de 2024 ou 2026 ainda sem busca de cadastro; rode scripts/build-rouanet-ano.ts de novo.`)
  if (semMatriz) throw new Error(`${semMatriz} filial(is) ainda sem busca da matriz; rode scripts/build-rouanet-matrizes.ts.`)
  console.log(`revisar: ${linhas.filter((l) => l.revisar).length}`)
  console.log(`pessoa_fisica: ${linhas.filter((l) => l.pessoa_fisica).length}`)
  console.log(`filiais: ${linhas.filter((l) => l.matriz_filial === 'Filial').length} · com matriz conhecida: ${linhas.filter((l) => l.matriz_cidade).length}`)
  console.log(`sem_cadastro: ${linhas.filter((l) => l.sem_cadastro).length}`)
  if (invalidos.length) throw new Error(`${invalidos.length} linha(s) com CNPJ fora do formato de 14 dígitos; corrija o arquivo de entrada.`)
  console.log('por macro-segmento:', [...porMacro].sort((a, b) => b[1] - a[1]).map(([m, n]) => `${m}=${n}`).join(' · '))

  if (dryRun) return console.log('\n--dry-run: nada foi gravado.')

  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
  const validos = linhas
  for (let i = 0; i < validos.length; i += 500) {
    const { error } = await supabase.from('rouanet_companies').upsert(validos.slice(i, i + 500), { onConflict: 'cnpj' })
    if (error) throw new Error(`lote ${i}: ${error.message}`)
    process.stdout.write(`\rgravadas ${Math.min(i + 500, validos.length)}/${validos.length}`)
  }

  // quem está no banco e saiu dos três arquivos: zera os valores, mantém a linha
  const noArquivo = new Set(validos.map((l) => l.cnpj))
  const orfaos: string[] = []
  for (let de = 0; ; de += 1000) {
    const { data, error } = await supabase.from('rouanet_companies').select('cnpj, apoio_2024, apoio_2025, apoio_2026').order('cnpj').range(de, de + 999)
    if (error) throw new Error(error.message)
    for (const r of data ?? []) if (!noArquivo.has(r.cnpj) && COLUNAS_APOIO.some((c) => Number(r[c]) !== 0)) orfaos.push(r.cnpj)
    if (!data || data.length < 1000) break
  }
  for (let i = 0; i < orfaos.length; i += 200) {
    const { error } = await supabase.from('rouanet_companies').update({ apoio_2024: 0, apoio_2025: 0, apoio_2026: 0 }).in('cnpj', orfaos.slice(i, i + 200))
    if (error) throw new Error(`zerar órfãos: ${error.message}`)
  }
  console.log(`\nfora dos arquivos, zeradas: ${orfaos.length}`)

  // ajustes iniciais de segmento: só onde ninguém ajustou ainda
  for (const a of ajustes) {
    const { error: e } = await supabase
      .from('rouanet_companies')
      .update({ macro_ajuste: a.macro_ajuste, segmento_ajuste: a.segmento_ajuste })
      .eq('cnpj', a.cnpj)
      .is('macro_ajuste', null)
    if (e) throw new Error(`ajuste ${a.cnpj}: ${e.message}`)
  }

  const { count, error } = await supabase.from('rouanet_companies').select('cnpj', { count: 'exact', head: true })
  if (error) throw new Error(error.message)
  const centavos: Record<Coluna, number> = { apoio_2024: 0, apoio_2025: 0, apoio_2026: 0 }
  for (let de = 0; ; de += 1000) {
    const { data, error: e } = await supabase.from('rouanet_companies').select('apoio_2024, apoio_2025, apoio_2026').order('cnpj').range(de, de + 999)
    if (e) throw new Error(e.message)
    for (const r of data ?? []) for (const c of COLUNAS_APOIO) centavos[c] += Math.round(Number(r[c]) * 100)
    if (!data || data.length < 1000) break
  }
  console.log(`\nno banco: ${count} linhas · ${COLUNAS_APOIO.map((c) => `${c} ${(centavos[c] / 100).toFixed(2)}`).join(' · ')}`)
  if ((count ?? 0) < linhas.length || COLUNAS_APOIO.some((c) => centavos[c] / 100 !== somaDe(c))) throw new Error('O banco não bate com os arquivos.')
}

main().catch((e) => { console.error(e); process.exit(1) })
