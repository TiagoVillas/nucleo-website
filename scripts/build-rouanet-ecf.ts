/**
 * Monta `scripts/data/rouanet-ecf-2025.csv`: empresas que deduziram imposto por
 * outras leis de incentivo em 2025, não deduziram pela Rouanet e não estão na
 * nossa base de patrocinadores.
 *
 *   npx tsx scripts/build-rouanet-ecf.ts <caminho>/renuncia-irpj-csll-ecf.csv
 *   npx tsx scripts/build-rouanet-ecf.ts --cadastro            # completa cidade/UF
 *
 * Passo 1 (com o caminho): lê o arquivo público da Receita Federal (48 MB, fora
 * do repositório; pasta https://arquivos.receitafederal.gov.br/index.php/s/MPPfFit7g7zdA8C)
 * e grava o CSV sem cidade/UF, preservando o cadastro já buscado.
 * Passo 2 (--cadastro): busca no cadastro público do CNPJ (OpenCNPJ) só o que
 * falta. Pode ser interrompido e retomado. Do cadastro guardamos apenas cidade,
 * UF, situação e se é empresário individual; nunca sócios, e-mail ou telefone.
 */
import { createReadStream, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { parse } from 'csv-parse'
import { parse as parseSync } from 'csv-parse/sync'
import { agregarEcf, ECF_LEIS } from '../src/utils/rouanet-ecf'

const ANO = 2025
const SAIDA = `scripts/data/rouanet-ecf-${ANO}.csv`
const COLUNAS = ['cnpj', 'nome', 'cnae', ...ECF_LEIS.map((l) => l.campo), 'cidade', 'uf', 'situacao', 'pessoa_fisica', 'cadastro']
type Linha = Record<string, string>

const lerSaida = (): Linha[] => (existsSync(SAIDA) ? parseSync(readFileSync(SAIDA, 'utf8'), { columns: true, skip_empty_lines: true }) : [])
const celula = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
const gravar = (linhas: Linha[]) =>
  writeFileSync(SAIDA, [COLUNAS.join(','), ...linhas.map((l) => COLUNAS.map((c) => celula(l[c] ?? '')).join(','))].join('\n') + '\n')

async function montar(arquivo: string) {
  const base = new Set(
    // quem aportou pela Rouanet em qualquer ano da base não entra em "usam outra lei"
    ['scripts/data/rouanet-2025-empresas.csv', 'scripts/data/rouanet-2026-empresas.csv'].flatMap((f) =>
      (parseSync(readFileSync(f, 'utf8'), { columns: true, skip_empty_lines: true }) as Linha[]).map((l) => l.cnpj.slice(0, 8))
    )
  )
  const linhas: Linha[] = []
  const leitor = createReadStream(arquivo).pipe(parse({ columns: true, delimiter: '|', quote: null, bom: true }))
  for await (const l of leitor) linhas.push(l as Linha)
  const empresas = agregarEcf(linhas, base, ANO)
  const anterior = new Map(lerSaida().map((l) => [l.cnpj, l]))
  gravar(
    empresas.map((e) => {
      const a = anterior.get(e.cnpj)
      return {
        cnpj: e.cnpj, nome: e.nome, cnae: e.cnae ?? '',
        ...Object.fromEntries(ECF_LEIS.map((l) => [l.campo, e[l.campo].toFixed(2)])),
        cidade: a?.cidade ?? '', uf: a?.uf ?? '', situacao: a?.situacao ?? '', pessoa_fisica: a?.pessoa_fisica ?? '', cadastro: a?.cadastro ?? '',
      }
    })
  )
  const soma = empresas.reduce((s, e) => s + ECF_LEIS.reduce((t, l) => t + Math.round(e[l.campo] * 100), 0), 0) / 100
  console.log(`linhas lidas: ${linhas.length} · empresas na lista: ${empresas.length} · soma declarada: ${soma.toFixed(2)}`)
}

async function cadastro() {
  const linhas = lerSaida()
  const faltam = linhas.filter((l) => !l.cadastro)
  console.log(`a buscar: ${faltam.length} de ${linhas.length}`)
  let feitos = 0
  const proxima = async (): Promise<void> => {
    const l = faltam.shift()
    if (!l) return
    try {
      const r = await fetch(`https://api.opencnpj.org/${l.cnpj}`, { signal: AbortSignal.timeout(20000) })
      if (r.status === 404) l.cadastro = 'nao_encontrado'
      else if (!r.ok) throw new Error(`HTTP ${r.status}`)
      else {
        const d = (await r.json()) as Record<string, unknown>
        const texto = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
        l.cidade = texto(d.municipio)
        l.uf = /^[A-Z]{2}$/.test(texto(d.uf)) ? texto(d.uf) : ''
        l.situacao = texto(d.situacao_cadastral)
        l.pessoa_fisica = /empres[aá]rio.*individual/i.test(texto(d.natureza_juridica)) || texto(d.opcao_mei).toUpperCase() === 'S' ? '1' : '0'
        l.cadastro = 'ok'
      }
    } catch (e) {
      console.error(`\n${l.cnpj}: ${(e as Error).message}`)
      await new Promise((r) => setTimeout(r, 3000))
    }
    if (++feitos % 50 === 0) { gravar(linhas); process.stdout.write(`\r${feitos} feitos`) }
    await new Promise((r) => setTimeout(r, 400))
    return proxima()
  }
  await Promise.all([proxima(), proxima()])
  gravar(linhas)
  console.log(`\ncom cadastro: ${linhas.filter((l) => l.cadastro === 'ok').length} · não encontrados: ${linhas.filter((l) => l.cadastro === 'nao_encontrado').length} · pendentes: ${linhas.filter((l) => !l.cadastro).length}`)
}

const arg = process.argv[2]
if (!arg) { console.error('Informe o caminho do arquivo da Receita ou --cadastro.'); process.exit(1) }
;(arg === '--cadastro' ? cadastro() : montar(arg)).catch((e) => { console.error(e); process.exit(1) })
