// Leitura e marcação dos editais do PNCP.
//
// Recebem o client por parâmetro para poderem ser testadas com uma query falsa.
// No app, use `src/services/editais.ts`, que injeta o `supabaseAdmin`
// (as tabelas `pncp_*` têm RLS ligado e nenhuma policy).
import type { SupabaseClient } from '@supabase/supabase-js'
import type { EditaisFiltros, EditaisResultado, EditalEstado, EditalLinha } from '@/types'
import { linkPncp } from '@/utils/pncp'

const COLUNAS =
  'pncp_id, orgao_cnpj, orgao_nome, municipio, esfera, modalidade, objeto, valor_estimado, abertura, encerramento, ano, sequencial, link_origem, truks, ciencia, estado, visto_em, ultima_rodada'
const LIMITE = 500 // a amostra real tem dezenas de linhas por lista; isto é só um teto

const LISTAS = ['truks', 'ciencia'] as const
const ADERENCIAS = ['alta', 'media', 'todas'] as const
const ESTADOS_FILTRO = ['ativos', 'interessa', 'descartados'] as const
const ESTADOS: EditalEstado[] = ['novo', 'interessa', 'descartado']

const umDe = <T extends string>(lista: readonly T[], v: unknown, padrao: T): T =>
  lista.includes(v as T) ? (v as T) : padrao

/** Filtros chegam do navegador: nunca confiar no formato. */
export function sanearFiltrosEditais(bruto: unknown): EditaisFiltros {
  const b = (bruto && typeof bruto === 'object' ? bruto : {}) as Record<string, unknown>
  return {
    lista: umDe(LISTAS, b.lista, 'truks'),
    soPrefeituras: b.soPrefeituras !== false,
    aderencia: umDe(ADERENCIAS, b.aderencia, 'todas'),
    estado: umDe(ESTADOS_FILTRO, b.estado, 'ativos'),
  }
}

export function estadoValido(v: unknown): EditalEstado | null {
  return ESTADOS.includes(v as EditalEstado) ? (v as EditalEstado) : null
}

/** Número de controle do PNCP: CNPJ-1-sequencial/ano. */
export function pncpIdValido(v: unknown): v is string {
  return typeof v === 'string' && /^\d{14}-\d{1,2}-\d{1,8}\/\d{4}$/.test(v)
}

export function naoVistoNaUltima(rodadaDoEdital: number | null, ultimaCompleta: number | null): boolean {
  if (ultimaCompleta === null) return false
  return rodadaDoEdital === null || rodadaDoEdital < ultimaCompleta
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function aplicarFiltrosEditais<Q extends { [k: string]: any }>(query: Q, f: EditaisFiltros, agora: string): Q {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let q: any = query.gte('encerramento', agora)
  q = f.aderencia === 'todas' ? q.not(f.lista, 'is', null) : q.eq(f.lista, f.aderencia)
  if (f.soPrefeituras) q = q.eq('esfera', 'M')
  if (f.estado === 'ativos') q = q.neq('estado', 'descartado')
  if (f.estado === 'interessa') q = q.eq('estado', 'interessa')
  if (f.estado === 'descartados') q = q.eq('estado', 'descartado')
  return q
}

function exigir(error: { message: string } | null, onde: string): void {
  if (error) throw new Error(`[editais] ${onde}: ${error.message}`)
}

async function contar(db: SupabaseClient, f: EditaisFiltros, agora: string): Promise<number> {
  const { count, error } = await aplicarFiltrosEditais(
    db.from('pncp_editais').select('pncp_id', { count: 'exact', head: true }),
    f,
    agora
  )
  exigir(error, 'contar')
  return count ?? 0
}

export async function queryEditais(db: SupabaseClient, bruto: unknown, agora = new Date()): Promise<EditaisResultado> {
  const f = sanearFiltrosEditais(bruto)
  const iso = agora.toISOString()

  const [lista, truks, ciencia, rodada] = await Promise.all([
    aplicarFiltrosEditais(db.from('pncp_editais').select(COLUNAS), f, iso)
      .order('encerramento', { ascending: true })
      .limit(LIMITE),
    // As abas contam com os mesmos filtros, menos a aderência.
    contar(db, { ...f, lista: 'truks', aderencia: 'todas' }, iso),
    contar(db, { ...f, lista: 'ciencia', aderencia: 'todas' }, iso),
    db.from('pncp_coletas').select('id, concluida_em').not('concluida_em', 'is', null).order('id', { ascending: false }).limit(1).maybeSingle(),
  ])
  exigir(lista.error, 'listar')
  exigir(rodada.error, 'ler última rodada')

  const ultima: number | null = rodada.data?.id ?? null
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const linhas: EditalLinha[] = ((lista.data ?? []) as any[]).map((e) => ({
    pncp_id: e.pncp_id,
    orgao_nome: e.orgao_nome,
    municipio: e.municipio,
    esfera: e.esfera,
    modalidade: e.modalidade,
    objeto: e.objeto,
    valor_estimado: e.valor_estimado === null ? null : Number(e.valor_estimado),
    abertura: e.abertura,
    encerramento: e.encerramento,
    link_origem: e.link_origem,
    link_pncp: linkPncp(e),
    aderencia: e[f.lista],
    estado: e.estado,
    visto_em: e.visto_em,
    naoVistoNaUltima: naoVistoNaUltima(e.ultima_rodada, ultima),
  }))

  return { linhas, contagem: { truks, ciencia }, ultimaRodada: rodada.data?.concluida_em ?? null }
}

export async function queryMarcarEdital(db: SupabaseClient, pncpId: string, estado: EditalEstado): Promise<void> {
  const { error } = await db.from('pncp_editais').update({ estado }).eq('pncp_id', pncpId)
  exigir(error, 'marcar')
}
