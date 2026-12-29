import { timingSafeEqual } from 'node:crypto'

/**
 * A Vercel chama a rota do cron com `Authorization: Bearer $CRON_SECRET`.
 * Sem segredo configurado a rota recusa tudo — senão `Bearer undefined` passaria.
 */
export function autorizado(header: string | null, segredo: string | undefined): boolean {
  if (!segredo || !segredo.trim() || !header) return false
  const esperado = Buffer.from(`Bearer ${segredo}`)
  const recebido = Buffer.from(header)
  return recebido.length === esperado.length && timingSafeEqual(recebido, esperado)
}
