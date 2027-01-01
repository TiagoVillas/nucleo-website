// Ficha da empresa: leitura e gravação do histórico de aportes, andamento e
// ajustes. Recebem o client por parâmetro (app: `src/services/rouanet.ts`;
// scripts: client próprio com service role).
import type { SupabaseClient } from '@supabase/supabase-js'
import type { RouanetAndamento, RouanetDoacao, RouanetFicha, RouanetProjetoDetalhe, RouanetProjetoResumido } from '@/types'
import { ROUANET_ANDAMENTO_LABEL } from '@/types'
import type { SalicDoacao, SalicProjeto } from '@/lib/salic'

const LOTE = 1000
const COLUNAS_FICHA =
  'cnpj, cnpj_raiz, nome, apoio_2024, apoio_2025, apoio_2026, grupo_em_2025, cnae, cnae_descricao, cidade, uf, matriz_cidade, matriz_uf, porte, matriz_filial, situacao, ' +
  'macro_segmento, segmento, macro_ajuste, segmento_ajuste, macro_efetivo, segmento_efetivo, revisar, motivo_revisao, ' +
  'pessoa_fisica, sem_cadastro, patrocinou_nucleo, andamento, notas, andamento_atualizado_em, historico_carregado_em, total_2025'
// Sem resumo, situação e locais: numa empresa com milhares de projetos eles
// fariam a resposta passar do limite da Vercel. Vêm por `queryProjetoDetalhe`.
const COLUNAS_PROJETO =
  'pronac, nome, proponente, proponente_cnpj, uf, municipio, segmento_cultural, enquadramento, mecanismo, ' +
  'valor_captado, valor_aprovado, data_inicio, data_termino'

export const cnpjValido = (cnpj: unknown): cnpj is string => typeof cnpj === 'string' && /^\d{14}$/.test(cnpj)
const pedacos = <T>(lista: T[], n: number): T[][] =>
  Array.from({ length: Math.ceil(lista.length / n) }, (_, i) => lista.slice(i * n, (i + 1) * n))
const num = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v))

function projetoDaLinha(l: Record<string, unknown>): RouanetProjetoResumido {
  return { ...(l as unknown as RouanetProjetoResumido), valor_captado: num(l.valor_captado), valor_aprovado: num(l.valor_aprovado) }
}

export async function queryProjetoDetalhe(db: SupabaseClient, pronac: string): Promise<RouanetProjetoDetalhe | null> {
  if (typeof pronac !== 'string' || !/^\d{5,8}$/.test(pronac)) return null
  const { data, error } = await db.from('rouanet_projects').select('pronac, resumo, situacao, locais').eq('pronac', pronac).maybeSingle()
  if (error) throw error
  if (!data) return null
  return { pronac: data.pronac, resumo: data.resumo, situacao: data.situacao, locais: Array.isArray(data.locais) ? data.locais : [] }
}

export async function queryRouanetFicha(db: SupabaseClient, cnpj: string): Promise<RouanetFicha | null> {
  if (!cnpjValido(cnpj)) return null
  const { data: empresa, error } = await db.from('rouanet_companies').select(COLUNAS_FICHA).eq('cnpj', cnpj).maybeSingle()
  if (error) throw error
  if (!empresa) return null
  const e = empresa as unknown as Record<string, unknown>

  const doacoes: RouanetDoacao[] = []
  for (let de = 0; ; de += LOTE) {
    const { data, error: erro } = await db
      .from('rouanet_donations')
      .select('pronac, valor, data_recibo, nome_projeto')
      .eq('cnpj', cnpj)
      .order('data_recibo', { ascending: false })
      .order('id', { ascending: false })
      .range(de, de + LOTE - 1)
    if (erro) throw erro
    for (const d of data ?? []) doacoes.push({ ...d, valor: Number(d.valor) })
    if (!data || data.length < LOTE) break
  }

  const pronacs = [...new Set(doacoes.map((d) => d.pronac))]
  const projetos: RouanetProjetoResumido[] = []
  for (const grupo of pedacos(pronacs, 200)) {
    const { data, error: erro } = await db.from('rouanet_projects').select(COLUNAS_PROJETO).in('pronac', grupo)
    if (erro) throw erro
    for (const p of data ?? []) projetos.push(projetoDaLinha(p as unknown as Record<string, unknown>))
  }

  const { data: unidades, error: erroU } = await db
    .from('rouanet_companies')
    .select('cnpj, nome, cidade, uf, apoio_2024, apoio_2025, apoio_2026')
    .eq('cnpj_raiz', e.cnpj_raiz as string)
    .neq('cnpj', cnpj)
    .eq('pessoa_fisica', false)
    .order('apoio_2025', { ascending: false })
    .limit(50)
  if (erroU) throw erroU

  return {
    ...(e as unknown as RouanetFicha),
    apoio_2024: Number(e.apoio_2024),
    apoio_2025: Number(e.apoio_2025),
    apoio_2026: Number(e.apoio_2026),
    total_2025: num(e.total_2025),
    doacoes,
    projetos,
    unidadesDoGrupo: (unidades ?? [])
      .map((u) => ({ ...u, apoio_2024: Number(u.apoio_2024), apoio_2025: Number(u.apoio_2025), apoio_2026: Number(u.apoio_2026) }))
      .sort((a, b) => Math.max(b.apoio_2025, b.apoio_2026) - Math.max(a.apoio_2025, a.apoio_2026)),
  }
}

/** Dos PRONACs informados, quais ainda não têm os dados do projeto guardados. */
export async function queryPronacsDesconhecidos(db: SupabaseClient, pronacs: string[]): Promise<string[]> {
  const unicos = [...new Set(pronacs.filter((p) => typeof p === 'string' && /^\d{5,8}$/.test(p)))].slice(0, 5000)
  const conhecidos = new Set<string>()
  for (const grupo of pedacos(unicos, 200)) {
    const { data, error } = await db.from('rouanet_projects').select('pronac').in('pronac', grupo)
    if (error) throw error
    for (const p of data ?? []) conhecidos.add(p.pronac)
  }
  return unicos.filter((p) => !conhecidos.has(p))
}

/**
 * Grava o histórico já VALIDADO (ver `validarHistorico`): projetos por upsert e
 * aportes pela função SQL que troca todos os do CNPJ e recalcula os agregados.
 */
export class HistoricoVazioRecusado extends Error {
  constructor() { super('O MinC devolveu uma lista vazia para uma empresa que já tem aportes guardados; o histórico atual foi mantido') }
}

export async function gravarProjetos(db: SupabaseClient, projetos: SalicProjeto[]): Promise<void> {
  for (const grupo of pedacos(projetos, 500)) {
    const { error } = await db
      .from('rouanet_projects')
      .upsert(grupo.map((p) => ({ ...p, carregado_em: new Date().toISOString() })), { onConflict: 'pronac' })
    if (error) throw error
  }
}

export async function gravarHistorico(
  db: SupabaseClient,
  cnpj: string,
  doacoes: SalicDoacao[],
  projetos: SalicProjeto[]
): Promise<number> {
  await gravarProjetos(db, projetos)
  if (doacoes.length === 0) {
    // Uma leitura ruim do Salic pode parecer "sem aportes". Nunca trocar um
    // histórico que existe por um vazio; quem quiser zerar faz isso no banco.
    const { count, error: erro } = await db.from('rouanet_donations').select('id', { count: 'exact', head: true }).eq('cnpj', cnpj)
    if (erro) throw erro
    if ((count ?? 0) > 0) throw new HistoricoVazioRecusado()
  }
  const { data, error } = await db.rpc('rouanet_replace_donations', { p_cnpj: cnpj, p_rows: doacoes })
  if (error) throw error
  return Number(data)
}

async function atualizar(db: SupabaseClient, cnpj: string, campos: Record<string, unknown>): Promise<void> {
  if (!cnpjValido(cnpj)) throw new Error('CNPJ inválido')
  const { data, error } = await db.from('rouanet_companies').update(campos).eq('cnpj', cnpj).select('cnpj')
  if (error) throw error
  if (!data?.length) throw new Error('Empresa não encontrada')
}

export function sanearAndamento(andamento: unknown, notas: unknown): { andamento: RouanetAndamento; notas: string | null } | null {
  if (typeof andamento !== 'string' || !Object.hasOwn(ROUANET_ANDAMENTO_LABEL, andamento)) return null
  if (notas !== null && notas !== undefined && typeof notas !== 'string') return null
  const texto = (notas ?? '').trim()
  if (texto.length > 5000) return null
  return { andamento: andamento as RouanetAndamento, notas: texto || null }
}

export async function salvarAndamento(db: SupabaseClient, cnpj: string, andamento: RouanetAndamento, notas: string | null, por: string) {
  await atualizar(db, cnpj, { andamento, notas, andamento_atualizado_em: new Date().toISOString(), andamento_atualizado_por: por })
}

/** Ajuste manual de segmento; os dois nulos desfazem o ajuste (volta ao derivado do CNAE). */
export function sanearSegmento(macro: unknown, segmento: unknown): { macro: string | null; segmento: string | null } | null {
  const limpar = (v: unknown) => (typeof v === 'string' ? v.trim().toUpperCase() : v === null || v === undefined ? '' : null)
  const m = limpar(macro)
  const s = limpar(segmento)
  if (m === null || s === null || m.length > 60 || s.length > 60) return null
  if (!m && !s) return { macro: null, segmento: null }
  if (!m || !s) return null // ajuste pela metade não faz sentido
  return { macro: m, segmento: s }
}

export async function salvarSegmento(db: SupabaseClient, cnpj: string, macro: string | null, segmento: string | null) {
  await atualizar(db, cnpj, { macro_ajuste: macro, segmento_ajuste: segmento })
}

export async function marcarPatrocinouNucleo(db: SupabaseClient, cnpj: string, valor: boolean) {
  await atualizar(db, cnpj, { patrocinou_nucleo: valor })
}
