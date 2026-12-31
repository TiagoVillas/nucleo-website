// Queries da base de patrocinadores da Lei Rouanet.
//
// Recebem o client por parâmetro para poderem rodar também em scripts (tsx).
// No app, use `src/services/rouanet.ts`, que injeta o `supabaseAdmin`
// (as tabelas `rouanet_*` têm RLS ligado e nenhuma policy).
import type { SupabaseClient } from '@supabase/supabase-js'
import type {
  RouanetAndamento,
  RouanetCompanyRow,
  RouanetFilterOptions,
  RouanetFilters,
  RouanetListResult,
  RouanetSort,
} from '@/types'
import { ROUANET_ANDAMENTO_LABEL } from '@/types'
import { escaparLike, interpretarBusca, sedeDaEmpresa } from '@/utils/rouanet-format'
import { formatarCnae } from '@/utils/cnae-segmentos'
import { anoValido, colunaApoio, colunaVariacao, recorte2025Valido, ROUANET_PARCIAL, type Recorte2025, type RouanetAno } from '@/utils/rouanet-anos'

export const ROUANET_PAGE_SIZE = 50
const LOTE = 1000 // limite de linhas por requisição do Supabase

const TABELA = 'rouanet_companies'
const COLUNAS_LISTA =
  'cnpj, nome, apoio_2025, macro_efetivo, segmento_efetivo, cidade, uf, matriz_cidade, matriz_uf, apoio_2024, variacao_2025_planilha, apoio_2026, variacao_2026, andamento, revisar, patrocinou_nucleo'
const COLUNAS_EXPORT =
  'cnpj, nome, apoio_2024, apoio_2025, apoio_2026, variacao_2025_planilha, variacao_2026, cnae, cnae_descricao, macro_efetivo, segmento_efetivo, cidade, uf, matriz_filial, matriz_cidade, matriz_uf, porte, andamento, revisar, motivo_revisao'

const ANDAMENTOS = Object.keys(ROUANET_ANDAMENTO_LABEL) as RouanetAndamento[]
const SORTS: RouanetSort[] = ['apoio_desc', 'apoio_asc', 'nome', 'variacao_desc', 'variacao_asc']

const texto = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 120) : undefined)
const numero = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null)

/** Filtros chegam do navegador: nunca confiar no formato. */
export function sanearFiltros(f: RouanetFilters | null | undefined): Required<Pick<RouanetFilters, 'sort' | 'page' | 'ano'>> & RouanetFilters {
  const bruto = f ?? {}
  const pagina = typeof bruto.page === 'number' && Number.isInteger(bruto.page) && bruto.page >= 1 ? bruto.page : 1
  const ano = anoValido(bruto.ano)
  return {
    ano,
    q: texto(bruto.q),
    macro: texto(bruto.macro),
    segmento: texto(bruto.segmento),
    uf: texto(bruto.uf),
    cidade: texto(bruto.cidade),
    apoioMin: numero(bruto.apoioMin),
    apoioMax: numero(bruto.apoioMax),
    andamento: ANDAMENTOS.includes(bruto.andamento as RouanetAndamento) ? bruto.andamento : undefined,
    soNucleo: bruto.soNucleo === true,
    incluirPF: bruto.incluirPF === true,
    soNovas: ano === 2026 && bruto.soNovas === true,
    sem2026: ano === 2025 && bruto.sem2026 === true,
    recorte2025: ano === 2025 ? recorte2025Valido(bruto.recorte2025) : undefined,
    sort: SORTS.includes(bruto.sort as RouanetSort) ? (bruto.sort as RouanetSort) : 'apoio_desc',
    page: pagina,
  }
}

/** `todosOsAnos` é só de uso interno (opções dos filtros); nunca vem do navegador. */
type FiltrosSaneados = RouanetFilters & { ano: RouanetAno; todosOsAnos?: boolean }

/**
 * Quem aportou em 2025 comparado com 2024, pelas planilhas. É o critério único
 * das listas de Oportunidades e do filtro da aba Empresas ("Ver todas"). Quem
 * aportou em 2024 e parou em 2025 não entra em "encolheram".
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function aplicarRecorte2025(q: any, recorte: Recorte2025) {
  const de2025 = q.gt('apoio_2025', 0)
  if (recorte === 'entraram') return de2025.eq('apoio_2024', 0)
  return recorte === 'cresceram' ? de2025.gt('variacao_2025_planilha', 0) : de2025.lt('variacao_2025_planilha', 0)
}

// O builder do supabase-js muda de tipo genérico a cada select(); os filtros
// são os mesmos para lista, soma e exportação.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function aplicarFiltros<Q extends { [k: string]: any }>(query: Q, f: FiltrosSaneados): Q {
  const apoio = colunaApoio(f.ano)
  // A lista do ano só traz quem aportou nele (a tabela guarda zero no ano em que a
  // empresa não aparece). Quem procura uma empresa pelo nome, pelo andamento ou
  // por "patrocinou o Núcleo" quer achá-la em qualquer ano. "Não abordada" não
  // conta como procura: é o estado de quase todas.
  const procuraEmpresa = !!f.q || (!!f.andamento && f.andamento !== 'nao_abordada') || !!f.soNucleo
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let q: any = query
  // opções dos filtros: só 2025 e 2026; cidade que só existe em 2024 não daria resultado
  if (f.todosOsAnos) q = q.or('apoio_2025.gt.0,apoio_2026.gt.0')
  else if (!procuraEmpresa) q = q.gt(apoio, 0)
  if (!f.incluirPF) q = q.eq('pessoa_fisica', false).eq('sem_cadastro', false)
  const busca = f.q ? interpretarBusca(f.q) : null
  if (busca?.tipo === 'cnpj') q = q.like('cnpj', `%${busca.digitos}%`)
  if (busca?.tipo === 'nome') q = q.like('nome_busca', `%${escaparLike(busca.termo)}%`)
  if (f.macro) q = q.eq('macro_efetivo', f.macro)
  if (f.segmento) q = q.eq('segmento_efetivo', f.segmento)
  if (f.uf) q = q.eq('uf', f.uf)
  if (f.cidade) q = q.eq('cidade', f.cidade)
  if (f.apoioMin != null) q = q.gte(apoio, f.apoioMin)
  if (f.apoioMax != null) q = q.lte(apoio, f.apoioMax)
  if (f.andamento) q = q.eq('andamento', f.andamento)
  if (f.soNucleo) q = q.eq('patrocinou_nucleo', true)
  if (f.soNovas) q = q.eq('apoio_2025', 0)
  if (f.sem2026) q = q.eq('apoio_2026', 0)
  if (f.recorte2025) q = aplicarRecorte2025(q, f.recorte2025)
  return q
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function aplicarOrdem<Q extends { [k: string]: any }>(query: Q, sort: RouanetSort, ano: RouanetAno): Q {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let q: any = query
  if (sort === 'apoio_desc') q = q.order(colunaApoio(ano), { ascending: false })
  if (sort === 'apoio_asc') q = q.order(colunaApoio(ano), { ascending: true })
  if (sort === 'nome') q = q.order('nome_busca', { ascending: true })
  if (sort === 'variacao_desc') q = q.order(colunaVariacao(ano), { ascending: false, nullsFirst: false })
  if (sort === 'variacao_asc') q = q.order(colunaVariacao(ano), { ascending: true, nullsFirst: false })
  return q.order('cnpj', { ascending: true }) // desempate estável para a paginação
}

/** Busca todas as linhas de uma consulta filtrada, em lotes de 1.000 em paralelo. */
async function buscarTudo<T>(
  db: SupabaseClient,
  colunas: string,
  f: FiltrosSaneados & { sort: RouanetSort },
  total: number
): Promise<T[]> {
  const lotes = Array.from({ length: Math.ceil(total / LOTE) }, (_, i) => i * LOTE)
  const partes = await Promise.all(
    lotes.map(async (de) => {
      const { data, error } = await aplicarOrdem(aplicarFiltros(db.from(TABELA).select(colunas), f), f.sort, f.ano).range(de, de + LOTE - 1)
      if (error) throw new Error(error.message)
      return (data ?? []) as T[]
    })
  )
  return partes.flat()
}

async function contar(db: SupabaseClient, f: FiltrosSaneados): Promise<number> {
  const { count, error } = await aplicarFiltros(db.from(TABELA).select('cnpj', { count: 'exact', head: true }), f)
  if (error) throw new Error(error.message)
  return count ?? 0
}

export async function queryRouanetCompanies(db: SupabaseClient, filtros: RouanetFilters): Promise<RouanetListResult> {
  const f = sanearFiltros(filtros)
  const de = (f.page - 1) * ROUANET_PAGE_SIZE

  const [total, pagina] = await Promise.all([
    contar(db, f),
    aplicarOrdem(aplicarFiltros(db.from(TABELA).select(COLUNAS_LISTA), f), f.sort, f.ano).range(de, de + ROUANET_PAGE_SIZE - 1),
  ])
  if (pagina.error) throw new Error(pagina.error.message)

  const apoio = colunaApoio(f.ano)
  const valores = await buscarTudo<Record<string, number>>(db, apoio, f, total)
  // soma em centavos para não acumular erro de ponto flutuante
  const somaApoio = valores.reduce((s, v) => s + Math.round(Number(v[apoio]) * 100), 0) / 100

  const rows = ((pagina.data ?? []) as unknown as RouanetCompanyRow[]).map((r) => ({
    ...r,
    apoio_2025: Number(r.apoio_2025),
    apoio_2024: Number(r.apoio_2024),
    variacao_2025_planilha: r.variacao_2025_planilha === null ? null : Number(r.variacao_2025_planilha),
    apoio_2026: Number(r.apoio_2026),
    variacao_2026: r.variacao_2026 === null ? null : Number(r.variacao_2026),
  }))
  return { rows, total, somaApoio, ano: f.ano, page: f.page, pageSize: ROUANET_PAGE_SIZE }
}

export async function queryRouanetFilterOptions(db: SupabaseClient): Promise<RouanetFilterOptions> {
  // opções dos filtros: de todas as empresas de 2025 ou 2026
  const f = { ...sanearFiltros({ sort: 'apoio_desc' }), todosOsAnos: true }
  const total = await contar(db, f)
  const linhas = await buscarTudo<{ macro_efetivo: string | null; segmento_efetivo: string | null; uf: string | null; cidade: string | null }>(
    db, 'macro_efetivo, segmento_efetivo, uf, cidade', f, total
  )

  const macros = new Map<string, Set<string>>()
  const ufs = new Map<string, Set<string>>()
  for (const l of linhas) {
    if (l.macro_efetivo) {
      if (!macros.has(l.macro_efetivo)) macros.set(l.macro_efetivo, new Set())
      if (l.segmento_efetivo) macros.get(l.macro_efetivo)!.add(l.segmento_efetivo)
    }
    if (l.uf) {
      if (!ufs.has(l.uf)) ufs.set(l.uf, new Set())
      if (l.cidade) ufs.get(l.uf)!.add(l.cidade)
    }
  }
  const ordenar = (a: string, b: string) => a.localeCompare(b, 'pt-BR')
  return {
    macros: [...macros].sort((a, b) => ordenar(a[0], b[0])).map(([macro, s]) => ({ macro, segmentos: [...s].sort(ordenar) })),
    ufs: [...ufs].sort((a, b) => ordenar(a[0], b[0])).map(([uf, s]) => ({ uf, cidades: [...s].sort(ordenar) })),
  }
}

type LinhaExport = {
  cnpj: string; nome: string; apoio_2024: number; apoio_2025: number; apoio_2026: number; variacao_2025_planilha: number | null; variacao_2026: number | null; cnae: string | null; cnae_descricao: string | null
  macro_efetivo: string | null; segmento_efetivo: string | null; cidade: string | null; uf: string | null
  matriz_filial: string | null; matriz_cidade: string | null; matriz_uf: string | null
  porte: string | null; andamento: RouanetAndamento; revisar: boolean; motivo_revisao: string | null
}

/** CSV para abrir direto no Excel em português: `;`, BOM e vírgula decimal. */
export async function queryRouanetExportCsv(db: SupabaseClient, filtros: RouanetFilters): Promise<string> {
  const f = sanearFiltros(filtros)
  const total = await contar(db, f)
  const linhas = await buscarTudo<LinhaExport>(db, COLUNAS_EXPORT, f, total)

  const reais = (v: number) => Number(v).toFixed(2).replace('.', ',')
  const porcento = (v: number) => `${(Number(v) * 100).toFixed(1).replace('.', ',')}%`
  const celula = (v: string | null | undefined) => `"${(v ?? '').replace(/"/g, '""')}"`
  const parcial = ROUANET_PARCIAL?.ano === 2026 ? ` (parcial até ${ROUANET_PARCIAL.ate})` : ''
  const cabecalho = ['CNPJ', 'Empresa', 'Apoio 2024', 'Apoio 2025', `Apoio 2026${parcial}`, 'Variação 2025 x 2024', `Variação 2026${parcial ? ' (parcial)' : ''} x 2025`, 'CNAE', 'Descrição do CNAE', 'Macro-segmento', 'Segmento', 'Cidade', 'UF', 'Matriz ou filial', 'Cidade da matriz', 'UF da matriz', 'Porte', 'Andamento', 'Revisar', 'Motivo da revisão']
  const corpo = linhas.map((l) =>
    [
      // CNPJ como texto: sem isso o Excel converte para número e corta zeros
      celula(l.cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5')),
      celula(l.nome),
      reais(l.apoio_2024),
      reais(l.apoio_2025),
      reais(l.apoio_2026),
      l.variacao_2025_planilha === null ? '' : porcento(l.variacao_2025_planilha),
      // sem aporte em 2026 não é queda de 100% enquanto o ano está aberto: fica em branco
      l.variacao_2026 === null || Number(l.apoio_2026) === 0 ? '' : porcento(l.variacao_2026),
      celula(l.cnae ? formatarCnae(l.cnae) : ''),
      celula(l.cnae_descricao),
      celula(l.macro_efetivo),
      celula(l.segmento_efetivo),
      celula(l.cidade),
      celula(l.uf),
      celula(l.matriz_filial),
      celula(sedeDaEmpresa(l).cidade),
      celula(sedeDaEmpresa(l).uf),
      celula(l.porte),
      celula(ROUANET_ANDAMENTO_LABEL[l.andamento]),
      celula(l.revisar ? 'SIM' : ''),
      celula(l.motivo_revisao),
    ].join(';')
  )
  return '\uFEFF' + [cabecalho.map(celula).join(';'), ...corpo].join('\r\n') + '\r\n'
}
