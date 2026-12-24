// Anos da base de patrocinadores. Cada ano é uma coluna `apoio_<ano>` em
// `rouanet_companies` (o "Apoio Real" da planilha do Salic daquele ano).

export const ROUANET_ANOS = [2025, 2026] as const
export type RouanetAno = (typeof ROUANET_ANOS)[number]
export const ROUANET_ANO_PADRAO: RouanetAno = 2025

/**
 * Ano ainda aberto: a planilha vai só até `ate`. Ao carregar a planilha final,
 * troque para `null` (e renomeie a lista "Ainda não aportaram em 2026").
 */
export const ROUANET_PARCIAL: { ano: RouanetAno; ate: string } | null = { ano: 2026, ate: '22/12/2026' }

/** Valor vindo da URL ou do navegador: nunca confiar; fora da lista vira o padrão. */
export function anoValido(v: unknown): RouanetAno {
  const n = typeof v === 'string' && /^\d{4}$/.test(v) ? Number(v) : v
  return ROUANET_ANOS.includes(n as RouanetAno) ? (n as RouanetAno) : ROUANET_ANO_PADRAO
}

export const colunaApoio = (ano: RouanetAno) => `apoio_${ano}` as const
export const colunaVariacao = (ano: RouanetAno) => `variacao_${ano}` as const
export const anoEhParcial = (ano: RouanetAno) => ROUANET_PARCIAL?.ano === ano
export const rotuloAno = (ano: RouanetAno) => (ROUANET_PARCIAL?.ano === ano ? `${ano} (parcial até ${ROUANET_PARCIAL.ate})` : String(ano))
