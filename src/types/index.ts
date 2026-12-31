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
  /** Só para filial com matriz conhecida. */
  matriz_cidade: string | null
  matriz_uf: string | null
  /** Zero quando a empresa não aportou em 2024. */
  apoio_2024: number
  /** 2025 contra 2024, pelas planilhas; nulo quando não aportou em 2024. */
  variacao_2025_planilha: number | null
  /** Zero quando a empresa não aportou em 2026 (até a data do corte). */
  apoio_2026: number
  /** 2026 contra 2025, pelas planilhas; nulo quando não aportou em 2025. */
  variacao_2026: number | null
  andamento: RouanetAndamento
  revisar: boolean
  patrocinou_nucleo: boolean
}

export type RouanetSort = 'apoio_desc' | 'apoio_asc' | 'nome' | 'variacao_desc' | 'variacao_asc'

export type RouanetFilters = {
  /** Ano da planilha que a lista mostra, filtra e ordena. Padrão: 2025. */
  ano?: import('@/utils/rouanet-anos').RouanetAno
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
  /** Com ano 2026: só quem não aportou em 2025. */
  soNovas?: boolean
  /** Com ano 2025: só quem ainda não aportou em 2026. */
  sem2026?: boolean
  /** Com ano 2025: só quem entrou, cresceu ou encolheu em relação a 2024. */
  recorte2025?: import('@/utils/rouanet-anos').Recorte2025
  sort?: RouanetSort
  page?: number
}

export type RouanetListResult = {
  rows: RouanetCompanyRow[]
  total: number
  /** soma do apoio no ano escolhido */
  somaApoio: number
  ano: import('@/utils/rouanet-anos').RouanetAno
  page: number
  pageSize: number
}

export type RouanetFilterOptions = {
  macros: { macro: string; segmentos: string[] }[]
  ufs: { uf: string; cidades: string[] }[]
}

// ── Patrocinadores da Lei Rouanet — ficha da empresa (fase 2) ───────────────

export type RouanetProjeto = {
  pronac: string
  nome: string | null
  proponente: string | null
  proponente_cnpj: string | null
  uf: string | null
  municipio: string | null
  segmento_cultural: string | null
  enquadramento: string | null
  mecanismo: string | null
  situacao: string | null
  resumo: string | null
  valor_captado: number | null
  valor_aprovado: number | null
  data_inicio: string | null
  data_termino: string | null
  locais: { municipio: string; uf: string }[]
}

/** O que a ficha carrega de cada projeto; resumo, situação e locais vêm sob demanda. */
export type RouanetProjetoResumido = Omit<RouanetProjeto, 'resumo' | 'situacao' | 'locais'>
export type RouanetProjetoDetalhe = Pick<RouanetProjeto, 'pronac' | 'resumo' | 'situacao' | 'locais'>

export type RouanetDoacao = {
  pronac: string
  valor: number
  data_recibo: string
  nome_projeto: string | null
}

export type RouanetFicha = {
  cnpj: string
  cnpj_raiz: string
  nome: string
  /** Zero quando não aportou em 2024. */
  apoio_2024: number
  apoio_2025: number
  /** Zero quando não aportou em 2026 (até a data do corte). */
  apoio_2026: number
  grupo_em_2025: boolean
  cnae: string | null
  cnae_descricao: string | null
  cidade: string | null
  uf: string | null
  /** Só para filial com matriz conhecida. */
  matriz_cidade: string | null
  matriz_uf: string | null
  porte: string | null
  matriz_filial: string | null
  situacao: string | null
  macro_segmento: string | null
  segmento: string | null
  macro_ajuste: string | null
  segmento_ajuste: string | null
  macro_efetivo: string | null
  segmento_efetivo: string | null
  revisar: boolean
  motivo_revisao: string | null
  pessoa_fisica: boolean
  sem_cadastro: boolean
  patrocinou_nucleo: boolean
  andamento: RouanetAndamento
  notas: string | null
  andamento_atualizado_em: string | null
  historico_carregado_em: string | null
  total_2025: number | null
  doacoes: RouanetDoacao[]
  projetos: RouanetProjetoResumido[]
  unidadesDoGrupo: { cnpj: string; nome: string; cidade: string | null; uf: string | null; apoio_2024: number; apoio_2025: number; apoio_2026: number }[]
}

// ── Patrocinadores da Lei Rouanet — oportunidades (fase 3) ──────────────────

export type RouanetOportunidadeTipo =
  | 'fieis' | 'fora_dezembro' // histórico do Salic, até 2025
  | 'encolheram' | 'cresceram' | 'novas' // planilha de 2025 contra a de 2024
  | 'novas_2026' | 'sem_2026' | 'acima_2025' | 'abaixo_2025' // planilha de 2026 contra a de 2025

export type RouanetOportunidadeRow = {
  cnpj: string
  nome: string
  macro_efetivo: string | null
  segmento_efetivo: string | null
  cidade: string | null
  uf: string | null
  /** Só para filial com matriz conhecida. */
  matriz_cidade: string | null
  matriz_uf: string | null
  apoio_2024: number
  apoio_2025: number
  apoio_2026: number
  /** Pelas planilhas; nulas quando não aportou no ano anterior. */
  variacao_2025_planilha: number | null
  variacao_2026: number | null
  /** Entrou em 2025, mas outro CNPJ do mesmo grupo já aportava em 2024. */
  grupo_em_2024: boolean
  /** Nova em 2026, mas outro CNPJ do mesmo grupo já aportava em 2025. */
  grupo_em_2025: boolean
  total_2025: number | null
  anos_ativos_4: number | null
  pct_dezembro: number | null
  andamento: RouanetAndamento
}

export type RouanetOportunidades = {
  tipo: RouanetOportunidadeTipo
  rows: RouanetOportunidadeRow[]
  total: number
  /** empresas (dentro do filtro) com histórico de aportes já carregado: o universo destas listas */
  comHistorico: number
}

// ── Patrocinadores — empresas que usam outra lei de incentivo (fase 3b) ─────

export type RouanetOutraLeiRow = {
  cnpj: string
  nome: string
  macro_segmento: string | null
  segmento: string | null
  cidade: string | null
  uf: string | null
  situacao: string | null
  crianca: number
  idoso: number
  esporte: number
  audiovisual: number
  pronon: number
  pronas: number
  total: number
}

export type RouanetOutraLei = {
  ano: number
  rows: RouanetOutraLeiRow[]
  total: number
  /** lei escolhida no filtro (campo de ECF_LEIS) ou null */
  lei: string | null
  /** soma declarada pelas empresas do filtro (todas, não só as mostradas); com `lei`, só o valor dessa lei */
  somaDeclarada: number
}

// ── Editais de prefeituras (admin) ──────────────────────────────────────────

export type EditalEstado = 'novo' | 'interessa' | 'descartado'

export type EditaisFiltros = {
  lista: 'truks' | 'ciencia'
  soPrefeituras: boolean
  aderencia: 'alta' | 'media' | 'todas'
  estado: 'ativos' | 'interessa' | 'descartados'
}

export type EditalLinha = {
  pncp_id: string
  orgao_nome: string
  municipio: string
  esfera: string
  modalidade: string
  objeto: string
  valor_estimado: number | null
  abertura: string | null
  encerramento: string
  link_origem: string | null
  link_pncp: string
  aderencia: 'alta' | 'media'
  estado: EditalEstado
  visto_em: string
  /** Não apareceu na última rodada completa: pode ter sido retirado do PNCP. */
  naoVistoNaUltima: boolean
}

export type EditaisResultado = {
  linhas: EditalLinha[]
  contagem: { truks: number; ciencia: number }
  /** Quando terminou a última rodada completa da coleta; nulo se nenhuma terminou. */
  ultimaRodada: string | null
}
