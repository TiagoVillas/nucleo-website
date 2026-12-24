/**
 * Monta `scripts/data/rouanet-matrizes.csv`: cidade e UF da matriz de cada
 * empresa da base cujo CNPJ que aportou é de filial.
 *
 *   npx tsx scripts/build-rouanet-matrizes.ts
 *
 * Para cada raiz de CNPJ com filial na base, procura a matriz nesta ordem:
 * 1) outra linha da própria base, com a mesma raiz, marcada como Matriz;
 * 2) o estabelecimento 0001 no cadastro público (OpenCNPJ);
 * 3) os estabelecimentos 0002 a 0060, um a um, até achar o que é Matriz
 *    (a matriz deixa de ser o 0001 quando a sede muda de endereço).
 * Do cadastro guardamos só cidade e UF; nunca sócios, e-mail ou telefone.
 * Quem não é achado fica `nao_encontrada` e a tela mostra só a filial.
 * Pode ser interrompido e retomado: só busca o que ainda não tem resultado.
 * Depois de rodar, `npx tsx scripts/load-rouanet-companies.ts` leva ao banco.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { parse } from 'csv-parse/sync'
import { cnpjDoEstabelecimento } from '../src/utils/rouanet-format'

const ENTRADAS = ['scripts/data/rouanet-2025-empresas.csv', 'scripts/data/rouanet-2026-empresas.csv']
const SAIDA = 'scripts/data/rouanet-matrizes.csv'
const COLUNAS = ['cnpj_raiz', 'cidade', 'uf', 'resultado']
type Linha = Record<string, string>

const ler = (arquivo: string): Linha[] =>
  existsSync(arquivo) ? parse(readFileSync(arquivo, 'utf8'), { columns: true, skip_empty_lines: true }) : []
const celula = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
const gravar = (linhas: Linha[]) =>
  writeFileSync(SAIDA, [COLUNAS.join(','), ...linhas.map((l) => COLUNAS.map((c) => celula(l[c] ?? '')).join(','))].join('\n') + '\n')

const ULTIMA_ORDEM = 60

/** Cidade e UF do estabelecimento, se ele existir e for a matriz. */
async function matrizEm(cnpj: string): Promise<{ cidade: string; uf: string } | null> {
  for (let tentativa = 1; ; tentativa++) {
    try {
      const r = await fetch(`https://api.opencnpj.org/${cnpj}`, { signal: AbortSignal.timeout(20000) })
      await new Promise((ok) => setTimeout(ok, 300))
      if (r.status === 404) return null
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      const d = (await r.json()) as Record<string, unknown>
      const texto = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
      const uf = texto(d.uf)
      return texto(d.matriz_filial) === 'Matriz' && texto(d.municipio) && /^[A-Z]{2}$/.test(uf) ? { cidade: texto(d.municipio), uf } : null
    } catch (e) {
      if (tentativa === 3) throw e
      await new Promise((ok) => setTimeout(ok, 3000))
    }
  }
}

async function main() {
  const base = ENTRADAS.flatMap(ler)
  const matrizNaBase = new Map(base.filter((l) => l.matriz_filial === 'Matriz' && l.cidade && l.uf).map((l) => [l.cnpj.slice(0, 8), l]))
  const raizes = [...new Set(base.filter((l) => l.matriz_filial === 'Filial').map((l) => l.cnpj.slice(0, 8)))].sort()
  const feitas = new Map(ler(SAIDA).map((l) => [l.cnpj_raiz, l]))
  const linhas: Linha[] = raizes.map((raiz) => {
    const daBase = matrizNaBase.get(raiz)
    if (daBase) return { cnpj_raiz: raiz, cidade: daBase.cidade, uf: daBase.uf, resultado: 'ok' }
    return feitas.get(raiz) ?? { cnpj_raiz: raiz, cidade: '', uf: '', resultado: '' }
  })
  const faltam = linhas.filter((l) => !l.resultado)
  console.log(`raízes com filial na base: ${linhas.length} · matriz na própria base: ${linhas.filter((l) => matrizNaBase.has(l.cnpj_raiz)).length} · a buscar: ${faltam.length}`)

  let feitos = 0
  const proxima = async (): Promise<void> => {
    const l = faltam.shift()
    if (!l) return
    try {
      let achada: { cidade: string; uf: string } | null = null
      for (let ordem = 1; ordem <= ULTIMA_ORDEM && !achada; ordem++) achada = await matrizEm(cnpjDoEstabelecimento(l.cnpj_raiz, ordem))
      if (achada) Object.assign(l, achada, { resultado: 'ok' })
      else l.resultado = 'nao_encontrada'
    } catch (e) {
      console.error(`${l.cnpj_raiz}: ${(e as Error).message}`)
    }
    if (++feitos % 10 === 0) gravar(linhas)
    return proxima()
  }
  await Promise.all([proxima(), proxima(), proxima()])
  gravar(linhas)
  const conta = (r: string) => linhas.filter((l) => l.resultado === r).length
  console.log(`ok: ${conta('ok')} · não encontradas: ${conta('nao_encontrada')} · pendentes: ${conta('')}`)
}

main().catch((e) => { console.error(e); process.exit(1) })
