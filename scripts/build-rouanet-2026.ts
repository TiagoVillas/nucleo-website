/**
 * Monta `scripts/data/rouanet-2026-empresas.csv` a partir da planilha "Maiores
 * Incentivadores por Ano" exportada do Salic (a mesma origem da base de 2025).
 *
 *   python3 -I scripts/xlsx-to-csv.py "<planilha>.xlsx" xl/worksheets/sheet1.xml /tmp/inc2026.csv
 *   npx tsx scripts/build-rouanet-2026.ts /tmp/inc2026.csv
 *
 * 2026 chega em versões parciais (a final sai em janeiro de 2027): rode de novo
 * a cada planilha nova. O cadastro (CNAE, cidade, UF, porte) de quem já estava
 * em 2025 é copiado de lá; o de quem é novo vem do cadastro público do CNPJ
 * (OpenCNPJ) e é preservado entre rodadas. Nunca guardamos sócios, e-mail ou
 * telefone, e linhas com CPF (pessoa física) são descartadas.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { parse } from 'csv-parse/sync'
import { semCpf } from '../src/utils/rouanet-format'

const BASE_2025 = 'scripts/data/rouanet-2025-empresas.csv'
const SAIDA = 'scripts/data/rouanet-2026-empresas.csv'
const CADASTRO = ['razao_social', 'cnae', 'cnae_descricao', 'natureza_juridica', 'cidade', 'uf', 'porte', 'matriz_filial', 'situacao', 'pessoa_fisica']
const COLUNAS = ['cnpj', 'nome_planilha', 'apoio_2026', ...CADASTRO, 'cadastro']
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
  const entrada = process.argv[2]
  if (!entrada) throw new Error('Informe o CSV gerado da planilha de 2026.')
  const base2025 = new Map(ler(BASE_2025).map((l) => [l.cnpj, l]))
  const anterior = new Map(ler(SAIDA).map((l) => [l.cnpj, l]))

  // soma em centavos por CNPJ; CPF (11 dígitos) fica de fora
  const porCnpj = new Map<string, { nome: string; centavos: number }>()
  let cpfs = 0
  for (const l of ler(entrada)) {
    const doc = (l['CNPJ / CPF'] ?? '').replace(/\D/g, '')
    if (doc.length !== 14) { cpfs++; continue }
    const valor = Math.round(Number(l['Apoio Real 2026']) * 100)
    if (!Number.isFinite(valor)) throw new Error(`valor inválido em ${doc}`)
    const atual = porCnpj.get(doc)
    porCnpj.set(doc, { nome: atual?.nome ?? semCpf(l.Incentivador ?? ''), centavos: (atual?.centavos ?? 0) + valor })
  }

  const linhas: Linha[] = [...porCnpj].sort((a, b) => b[1].centavos - a[1].centavos).map(([cnpj, v]) => {
    const fonte = base2025.get(cnpj) ?? anterior.get(cnpj)
    const linha: Linha = { cnpj, nome_planilha: v.nome, apoio_2026: (v.centavos / 100).toFixed(2), cadastro: '' }
    for (const c of CADASTRO) linha[c] = fonte?.[c] ?? ''
    if (base2025.has(cnpj)) linha.cadastro = 'base_2025'
    else if (anterior.get(cnpj)?.cadastro) linha.cadastro = anterior.get(cnpj)!.cadastro
    return linha
  })
  const soma = [...porCnpj.values()].reduce((s, v) => s + v.centavos, 0) / 100
  const faltam = linhas.filter((l) => !l.cadastro)
  console.log(`empresas: ${linhas.length} · soma 2026: ${soma.toFixed(2)} · linhas com CPF descartadas: ${cpfs}`)
  console.log(`já na base de 2025: ${linhas.filter((l) => l.cadastro === 'base_2025').length} · novas: ${linhas.length - linhas.filter((l) => l.cadastro === 'base_2025').length} · cadastro a buscar: ${faltam.length}`)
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
