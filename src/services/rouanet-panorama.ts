// Panorama e oportunidades. Recebem o client por parâmetro (ver rouanet.ts).
import type { SupabaseClient } from '@supabase/supabase-js'
import type { RouanetOportunidadeRow, RouanetOportunidades, RouanetOportunidadeTipo, RouanetOutraLei, RouanetOutraLeiRow } from '@/types'
import { ECF_LEIS, type EcfCampo } from '@/utils/rouanet-ecf'
import { agregarPanorama, type Panorama } from '@/utils/rouanet-panorama'

const TABELA = 'rouanet_companies'
const LOTE = 1000
export const OPORTUNIDADES_LIMITE = 100
export const OPORTUNIDADE_TIPOS: RouanetOportunidadeTipo[] = ['encolheram', 'cresceram', 'novas', 'fieis', 'fora_dezembro']

export type FiltroRegiao = { uf?: string; macro?: string }

export function sanearRegiao(f: unknown): FiltroRegiao {
  const o = (f && typeof f === 'object' ? f : {}) as Record<string, unknown>
  const texto = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 120) : undefined)
  return { uf: texto(o.uf), macro: texto(o.macro) }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function base(query: any, f: FiltroRegiao) {
  let q = query.eq('pessoa_fisica', false).eq('sem_cadastro', false)
  if (f.uf) q = q.eq('uf', f.uf)
  if (f.macro) q = q.eq('macro_efetivo', f.macro)
  return q
}

export async function queryPanorama(db: SupabaseClient, filtro: unknown): Promise<Panorama> {
  const f = sanearRegiao(filtro)
  const { count, error } = await base(db.from(TABELA).select('cnpj', { count: 'exact', head: true }), f)
  if (error) throw new Error(error.message)
  const lotes = Array.from({ length: Math.ceil((count ?? 0) / LOTE) }, (_, i) => i * LOTE)
  const partes = await Promise.all(
    lotes.map(async (de) => {
      const { data, error: erro } = await base(db.from(TABELA).select('macro_efetivo, segmento_efetivo, uf, apoio_2025'), f)
        .order('cnpj')
        .range(de, de + LOTE - 1)
      if (erro) throw new Error(erro.message)
      return data ?? []
    })
  )
  return agregarPanorama(partes.flat())
}

const COLUNAS =
  'cnpj, nome, macro_efetivo, segmento_efetivo, cidade, uf, matriz_cidade, matriz_uf, apoio_2025, total_2024, total_2025, variacao_2025, anos_ativos_4, pct_dezembro, andamento'

/**
 * Critério de cada lista. Todas valem só para empresas com histórico carregado
 * e usam os totais do Salic (nunca o valor da planilha) para comparar anos.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function criterio(q: any, tipo: RouanetOportunidadeTipo) {
  const comHistorico = q.not('historico_carregado_em', 'is', null)
  switch (tipo) {
    case 'encolheram': // aportou menos em 2025 que em 2024; as que mais davam primeiro
      return comHistorico.lt('variacao_2025', 0).order('total_2024', { ascending: false })
    case 'cresceram':
      return comHistorico.gt('variacao_2025', 0).order('total_2025', { ascending: false })
    case 'novas': // aportou em 2025 e em nenhum dos três anos anteriores
      return comHistorico.eq('anos_ativos_4', 1).gt('total_2025', 0).order('total_2025', { ascending: false })
    case 'fieis': // aportou em pelo menos 3 dos 4 anos de 2022 a 2025
      return comHistorico.gte('anos_ativos_4', 3).order('total_2025', { ascending: false })
    case 'fora_dezembro': // no máximo um quarto do valor de 2022–2025 foi pago em dezembro
      return comHistorico.gte('anos_ativos_4', 2).lte('pct_dezembro', 0.25).order('total_2025', { ascending: false })
  }
}

const num = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v))

export async function queryOportunidades(db: SupabaseClient, tipo: unknown, filtro: unknown): Promise<RouanetOportunidades | null> {
  if (typeof tipo !== 'string' || !OPORTUNIDADE_TIPOS.includes(tipo as RouanetOportunidadeTipo)) return null
  const t = tipo as RouanetOportunidadeTipo
  const f = sanearRegiao(filtro)

  const [linhas, total, comHistorico] = await Promise.all([
    criterio(base(db.from(TABELA).select(COLUNAS), f), t).order('cnpj').limit(OPORTUNIDADES_LIMITE),
    criterio(base(db.from(TABELA).select('cnpj', { count: 'exact', head: true }), f), t),
    base(db.from(TABELA).select('cnpj', { count: 'exact', head: true }), f).not('historico_carregado_em', 'is', null),
  ])
  for (const r of [linhas, total, comHistorico]) if (r.error) throw new Error(r.error.message)

  const rows = ((linhas.data ?? []) as Record<string, unknown>[]).map((r) => ({
    ...(r as unknown as RouanetOportunidadeRow),
    apoio_2025: Number(r.apoio_2025),
    total_2024: num(r.total_2024),
    total_2025: num(r.total_2025),
    variacao_2025: num(r.variacao_2025),
    pct_dezembro: num(r.pct_dezembro),
  }))
  return { tipo: t, rows, total: total.count ?? 0, comHistorico: comHistorico.count ?? 0 }
}

// ── Usam outra lei de incentivo (Receita Federal) ───────────────────────────

const TABELA_ECF = 'rouanet_outra_lei'
const ECF_ANO = 2025
const COLUNAS_ECF = 'cnpj, nome, macro_segmento, segmento, cidade, uf, situacao, crianca, idoso, esporte, audiovisual, pronon, pronas, total'

export type FiltroOutraLei = FiltroRegiao & { lei?: EcfCampo }

export function sanearOutraLei(f: unknown): FiltroOutraLei {
  const lei = (f && typeof f === 'object' ? (f as Record<string, unknown>).lei : undefined) as unknown
  return { ...sanearRegiao(f), lei: ECF_LEIS.find((l) => l.campo === lei)?.campo }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function baseEcf(query: any, f: FiltroOutraLei) {
  let q = query.eq('pessoa_fisica', false).eq('ano', ECF_ANO)
  if (f.uf) q = q.eq('uf', f.uf)
  if (f.macro) q = q.eq('macro_segmento', f.macro)
  if (f.lei) q = q.gt(f.lei, 0)
  return q
}

export async function queryOutraLei(db: SupabaseClient, filtro: unknown): Promise<RouanetOutraLei> {
  const f = sanearOutraLei(filtro)
  // com uma lei escolhida, a ordem e a soma são do valor dessa lei, não do total da empresa
  const valor = f.lei ?? 'total'
  const [linhas, contagem] = await Promise.all([
    baseEcf(db.from(TABELA_ECF).select(COLUNAS_ECF), f).order(valor, { ascending: false }).order('cnpj').limit(OPORTUNIDADES_LIMITE),
    baseEcf(db.from(TABELA_ECF).select('cnpj', { count: 'exact', head: true }), f),
  ])
  for (const r of [linhas, contagem]) if (r.error) throw new Error(r.error.message)
  const total = contagem.count ?? 0

  const lotes = Array.from({ length: Math.ceil(total / LOTE) }, (_, i) => i * LOTE)
  const valores = await Promise.all(
    lotes.map(async (de) => {
      const { data, error } = await baseEcf(db.from(TABELA_ECF).select(valor), f).order('cnpj').range(de, de + LOTE - 1)
      if (error) throw new Error(error.message)
      return (data ?? []) as unknown as Record<string, number | string>[]
    })
  )
  const somaDeclarada = valores.flat().reduce((s, v) => s + Math.round(Number(v[valor]) * 100), 0) / 100

  const rows = ((linhas.data ?? []) as Record<string, unknown>[]).map((r) => ({
    ...(r as unknown as RouanetOutraLeiRow),
    ...Object.fromEntries(ECF_LEIS.map((l) => [l.campo, Number(r[l.campo])])),
    total: Number(r.total),
  })) as RouanetOutraLeiRow[]
  return { ano: ECF_ANO, lei: f.lei ?? null, rows, total, somaDeclarada }
}
