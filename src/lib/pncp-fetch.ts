// Busca uma página da consulta pública do PNCP, com limite de tempo e uma nova
// tentativa. O PNCP é lento (20 a 40 s por página em 29/12/2026) e devolve 429
// quando consultado depressa.
import type { Pagina } from '../services/editais-coleta'

const TIMEOUT_MS = 45_000
const TENTATIVAS = 2
const ESPERA_MS = 5_000

const dormir = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms))

export async function buscarPaginaPncp(
  url: string,
  f: typeof fetch = fetch,
  pausa: (ms: number) => Promise<void> = dormir
): Promise<Pagina> {
  let motivo = 'PNCP não respondeu'
  for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa++) {
    if (tentativa > 1) await pausa(ESPERA_MS)
    let r: Response
    try {
      r = await f(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { accept: 'application/json' }, cache: 'no-store' })
    } catch (e) {
      motivo = `PNCP não respondeu (${e instanceof Error ? e.name : 'erro'})`
      continue
    }
    if (r.status === 204) return { itens: [], totalPaginas: 0 }
    if (r.ok) {
      // Corpo cortado pelo limite de tempo, HTML de erro ou JSON sem a lista NÃO é página
      // vazia: página vazia encerra a modalidade, e isso pularia o resto dela em silêncio.
      const corpo = (await r.json().catch(() => null)) as { data?: unknown; totalPaginas?: unknown } | null
      if (!corpo || !Array.isArray(corpo.data)) {
        motivo = 'PNCP mandou corpo ilegível'
        continue
      }
      const itens = corpo.data
      const total = Number(corpo.totalPaginas)
      if (!itens.length) return { itens, totalPaginas: 0 }
      // Sem total confiável, segue até o PNCP devolver uma página vazia (204).
      return { itens, totalPaginas: Number.isFinite(total) && total > 0 ? total : Number.MAX_SAFE_INTEGER }
    }
    motivo = `PNCP respondeu ${r.status}`
    if (r.status !== 429 && r.status < 500) break
  }
  throw new Error(motivo)
}
