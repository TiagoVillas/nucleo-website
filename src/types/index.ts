export type Category = {
  id: string
  name: string
  slug: string
  created_at: string
}

export type Project = {
  id: string
  title: string
  slug: string
  description: string | null
  category_id: string | null
  cover_image: string | null
  is_available: boolean
  is_realized: boolean
  temporada: string | null
  cidades: number | null
  publico: number | null
  created_at: string
  category?: Category
}

export type Client = {
  id: string
  name: string
  company: string | null
  email: string | null
  slug: string
  created_at: string
}

export type ProjectInstance = {
  id: string
  project_id: string
  client_id: string
  sponsor_name: string | null
  sponsor_logo: string | null
  start_date: string | null
  end_date: string | null
  status: 'running' | 'completed' | 'planned'
  created_at: string
  project?: Project
  client?: Client
  metrics?: Array<{ presentations_count: number; people_impacted: number; cities_count: number }> | null
}

export type Presentation = {
  id: string
  project_instance_id: string
  title: string | null
  location_name: string | null
  address: string | null
  city: string | null
  audience: number | null
  presentation_date: string | null
  status: 'scheduled' | 'completed' | 'rescheduled' | 'cancelled'
  image: string | null
  created_at: string
}

export type Sponsor = {
  id: string
  name: string
  logo_url: string
  created_at: string
}

export type ProjectMetrics = {
  id: string
  project_instance_id: string
  people_impacted: number
  cities_count: number
  presentations_count: number
  updated_at: string
}

// ── Patrocinadores da Lei Rouanet (admin) ───────────────────────────────────

export type RouanetAndamento =
  | 'nao_abordada'
  | 'em_conversa'
  | 'proposta_enviada'
  | 'fechou'
  | 'recusou'
  | 'nao_faz_sentido'

export const ROUANET_ANDAMENTO_LABEL: Record<RouanetAndamento, string> = {
  nao_abordada: 'Não abordada',
  em_conversa: 'Em conversa',
  proposta_enviada: 'Proposta enviada',
  fechou: 'Fechou',
  recusou: 'Recusou',
  nao_faz_sentido: 'Não faz sentido',
}

/** Linha da lista de empresas (só as colunas que a tabela mostra). */
export type RouanetCompanyRow = {
  cnpj: string
  nome: string
  apoio_2025: number
  macro_efetivo: string | null
  segmento_efetivo: string | null
  cidade: string | null
  uf: string | null
  variacao_2025: number | null
  andamento: RouanetAndamento
  revisar: boolean
  patrocinou_nucleo: boolean
}

export type RouanetSort = 'apoio_desc' | 'apoio_asc' | 'nome' | 'variacao_desc' | 'variacao_asc'

export type RouanetFilters = {
  q?: string
  macro?: string
  segmento?: string
  uf?: string
  cidade?: string
  apoioMin?: number | null
  apoioMax?: number | null
  andamento?: RouanetAndamento
  soNucleo?: boolean
  incluirPF?: boolean
  sort?: RouanetSort
  page?: number
}

export type RouanetListResult = {
  rows: RouanetCompanyRow[]
  total: number
  somaApoio: number
  page: number
  pageSize: number
}

export type RouanetFilterOptions = {
  macros: { macro: string; segmentos: string[] }[]
  ufs: { uf: string; cidades: string[] }[]
}
