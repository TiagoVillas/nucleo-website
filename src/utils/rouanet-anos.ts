// Anos da base de patrocinadores. Cada ano é uma coluna `apoio_<ano>` em
// `rouanet_companies` (o "Apoio Real" da planilha do Salic daquele ano).

export const ROUANET_ANOS = [2025, 2026] as const
export type RouanetAno = (typeof ROUANET_ANOS)[number]
export const ROUANET_ANO_PADRAO: RouanetAno = 2025

/**
 * Ano ainda aberto: a planilha vai só até `ate`. Ao carregar a planilha final,
 * troque para `null` (e renomeie a lista "Ainda não aportaram em 2026").
 */
export const ROUANET_PARCIAL: { ano: RouanetAno; ate: string } | null = { ano: 2026, ate: '30/12/2026' }

/** Valor vindo da URL ou do navegador: nunca confiar; fora da lista vira o padrão. */
export function anoValido(v: unknown): RouanetAno {
  const n = typeof v === 'string' && /^\d{4}$/.test(v) ? Number(v) : v
  return ROUANET_ANOS.includes(n as RouanetAno) ? (n as RouanetAno) : ROUANET_ANO_PADRAO
}

export const colunaApoio = (ano: RouanetAno) => `apoio_${ano}` as const
/**
 * Variação sobre o ano anterior, sempre pelas planilhas. A de 2025 tem outro nome
 * porque `variacao_2025` é a do histórico do Salic, que só parte das empresas tem.
 */
export const colunaVariacao = (ano: RouanetAno) => (ano === 2025 ? 'variacao_2025_planilha' : 'variacao_2026')
export const anoEhParcial = (ano: RouanetAno) => ROUANET_PARCIAL?.ano === ano
export const rotuloAno = (ano: RouanetAno) => (ROUANET_PARCIAL?.ano === ano ? `${ano} (parcial até ${ROUANET_PARCIAL.ate})` : String(ano))

/** 2024 é só referência de comparação: não entra em `ROUANET_ANOS` nem no seletor. */
export const RECORTES_2025 = ['entraram', 'cresceram', 'encolheram'] as const
/** Quem aportou em 2025, comparado com 2024. */
export type Recorte2025 = (typeof RECORTES_2025)[number]
/** Lista de Oportunidades → recorte: vale para o critério da lista e para o link "Ver todas". */
export const RECORTE_DA_LISTA = { novas: 'entraram', cresceram: 'cresceram', encolheram: 'encolheram' } as const satisfies Record<string, Recorte2025>
export const recorte2025Valido = (v: unknown): Recorte2025 | undefined => RECORTES_2025.find((r) => r === v)

/** Aportou em 2026 e não em 2025: nova, ou voltou (tinha aportado em 2024)? */
export function situacaoEm2026(e: { apoio_2024: number; apoio_2025: number; apoio_2026: number }): 'nova' | 'voltou' | null {
  if (!(e.apoio_2026 > 0) || e.apoio_2025 > 0) return null
  return e.apoio_2024 > 0 ? 'voltou' : 'nova'
}
