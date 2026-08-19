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

/** Apresentação como ela é servida nas rotas PÚBLICAS (/acompanhamento).
 *  Sem `address`: o logradouro completo dos locais não é publicado — só
 *  `location_name` + `city`. Ver a allowlist em src/app/actions/public-access.ts. */
export type PublicPresentation = Omit<Presentation, 'address'>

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
