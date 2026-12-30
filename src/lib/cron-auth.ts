import { timingSafeEqual } from 'node:crypto'

/**
 * A Vercel chama a rota do cron com `Authorization: Bearer $CRON_SECRET`.
 * Sem segredo configurado a rota recusa tudo — senão `Bearer undefined` passaria.
 */
export function autorizado(header: string | null, segredo: string | undefined): boolean {
  // O valor colado no painel da Vercel pode vir com quebra de linha no fim.
  const limpo = segredo?.trim()
  if (!limpo || !header) return false
  const esperado = Buffer.from(`Bearer ${limpo}`)
  const recebido = Buffer.from(header)
  return recebido.length === esperado.length && timingSafeEqual(recebido, esperado)
}
