'use server'

import { supabaseAdmin } from '@/lib/supabase-admin'
import type {
  Client,
  ProjectInstance,
  ProjectMetrics,
  PublicPresentation,
} from '@/types'

/* ---------------------------------------------------------------------------
 * ALLOWLIST DE COLUNAS PÚBLICAS (2026-08-19)
 *
 * Estas queries rodam com a service_role key, que ignora RLS. Por isso um
 * `select('*')` aqui significa "publicar na internet toda coluna que existir na
 * tabela" — inclusive as que forem criadas no futuro (telefone de contato,
 * e-mail do responsável, valor do contrato...). A allowlist explícita é a única
 * defesa: coluna nova só vaza se alguém a adicionar aqui de propósito.
 *
 * Regra: ao criar coluna nova, NÃO adicione aqui por reflexo. Pergunte se ela
 * pode ser lida por um estranho.
 * ------------------------------------------------------------------------- */

const CLIENT_COLUMNS = 'id, name, company, slug'

const CATEGORY_COLUMNS = 'id, name, slug, created_at'

const PROJECT_COLUMNS =
  'id, title, slug, description, category_id, cover_image, is_available, is_realized, temporada, cidades, publico, created_at'

const INSTANCE_COLUMNS =
  'id, project_id, client_id, sponsor_name, sponsor_logo, start_date, end_date, status, created_at'

/** Instância + relações, todas com colunas explícitas. */
const INSTANCE_WITH_RELATIONS = `${INSTANCE_COLUMNS}, project:projects(${PROJECT_COLUMNS}, category:categories(${CATEGORY_COLUMNS})), client:clients(${CLIENT_COLUMNS})`

/** `address` (logradouro completo) fica FORA de propósito: o visitante não
 *  precisa do endereço da escola/teatro, e a lista completa era um mapa pronto
 *  de onde a operação passa. Cidade + nome do local bastam. */
const PRESENTATION_COLUMNS =
  'id, project_instance_id, title, location_name, city, audience, presentation_date, status, image, created_at'

const METRICS_COLUMNS =
  'id, project_instance_id, people_impacted, cities_count, presentations_count, updated_at'

export type PublicDashboardData = {
  client: Client
  instances: ProjectInstance[]
  metricsByInstance: Record<string, ProjectMetrics>
  completedByInstance: Record<string, number>
  peopleImpactedByInstance: Record<string, number>
}

export async function getPublicDashboard(
  slug: string
): Promise<PublicDashboardData | null> {
  if (!slug || slug.length < 2) return null

  const { data: client, error: clientError } = await supabaseAdmin
    .from('clients')
    .select(CLIENT_COLUMNS)
    .eq('slug', slug)
    .maybeSingle()

  if (clientError || !client) return null

  const { data: instances, error: instancesError } = await supabaseAdmin
    .from('project_instances')
    .select(INSTANCE_WITH_RELATIONS)
    .eq('client_id', client.id)
    .order('created_at', { ascending: false })

  if (instancesError) throw new Error(instancesError.message)

  const ids = (instances ?? []).map((i) => i.id)

  const metricsByInstance: Record<string, ProjectMetrics> = {}
  const completedByInstance: Record<string, number> = {}
  const peopleImpactedByInstance: Record<string, number> = {}

  if (ids.length > 0) {
    const [metricsRes, presRes] = await Promise.all([
      supabaseAdmin
        .from('project_metrics')
        .select(METRICS_COLUMNS)
        .in('project_instance_id', ids),
      supabaseAdmin
        .from('presentations')
        .select('project_instance_id, audience')
        .in('project_instance_id', ids)
        .eq('status', 'completed'),
    ])

    for (const m of metricsRes.data ?? []) {
      metricsByInstance[m.project_instance_id] = m
    }
    for (const row of presRes.data ?? []) {
      completedByInstance[row.project_instance_id] =
        (completedByInstance[row.project_instance_id] ?? 0) + 1
      peopleImpactedByInstance[row.project_instance_id] =
        (peopleImpactedByInstance[row.project_instance_id] ?? 0) + (row.audience ?? 0)
    }
  }

  return {
    client: client as Client,
    instances: (instances ?? []) as unknown as ProjectInstance[],
    metricsByInstance,
    completedByInstance,
    peopleImpactedByInstance,
  }
}

export type PublicInstanceData = {
  client: Client
  instance: ProjectInstance
  metrics: ProjectMetrics | null
  presentations: PublicPresentation[]
}

export async function getPublicInstance(
  slug: string,
  instanceId: string
): Promise<PublicInstanceData | null> {
  if (!slug || slug.length < 2) return null

  const { data: client } = await supabaseAdmin
    .from('clients')
    .select(CLIENT_COLUMNS)
    .eq('slug', slug)
    .maybeSingle()

  if (!client) return null

  const { data: instance } = await supabaseAdmin
    .from('project_instances')
    .select(INSTANCE_WITH_RELATIONS)
    .eq('id', instanceId)
    .eq('client_id', client.id)
    .maybeSingle()

  if (!instance) return null

  const [metricsRes, presRes] = await Promise.all([
    supabaseAdmin
      .from('project_metrics')
      .select(METRICS_COLUMNS)
      .eq('project_instance_id', instanceId)
      .maybeSingle(),
    // Só apresentações já REALIZADAS vão pro público: agenda futura com local e
    // data é informação operacional, não vitrine.
    supabaseAdmin
      .from('presentations')
      .select(PRESENTATION_COLUMNS)
      .eq('project_instance_id', instanceId)
      .eq('status', 'completed')
      .order('presentation_date', { ascending: true }),
  ])

  return {
    client: client as Client,
    instance: instance as unknown as ProjectInstance,
    metrics: (metricsRes.data as ProjectMetrics | null) ?? null,
    presentations: (presRes.data ?? []) as PublicPresentation[],
  }
}

export type PublicTrackingTotals = {
  presentations: number
  peopleImpacted: number
  cities: number
  activeProjects: number
}

export type PublicTrackingOverview = {
  totals: PublicTrackingTotals
  instances: ProjectInstance[]
  completedByInstance: Record<string, number>
  peopleImpactedByInstance: Record<string, number>
}

export async function getPublicTrackingOverview(): Promise<PublicTrackingOverview> {
  const { data: instances, error: instancesError } = await supabaseAdmin
    .from('project_instances')
    .select(INSTANCE_WITH_RELATIONS)
    .in('status', ['running', 'completed'])
    .order('created_at', { ascending: false })

  if (instancesError) throw new Error(instancesError.message)

  const list = (instances ?? []) as unknown as ProjectInstance[]
  const instanceIds = list.map((i) => i.id)

  const completedByInstance: Record<string, number> = {}
  const peopleImpactedByInstance: Record<string, number> = {}
  const cities = new Set<string>()
  let totalPresentations = 0
  let totalPeople = 0

  if (instanceIds.length > 0) {
    const { data: pres, error: presError } = await supabaseAdmin
      .from('presentations')
      .select('project_instance_id, audience, city')
      .in('project_instance_id', instanceIds)
      .eq('status', 'completed')

    if (presError) throw new Error(presError.message)

    for (const row of pres ?? []) {
      totalPresentations += 1
      const audience = row.audience ?? 0
      totalPeople += audience
      if (row.city) cities.add(row.city)
      completedByInstance[row.project_instance_id] =
        (completedByInstance[row.project_instance_id] ?? 0) + 1
      peopleImpactedByInstance[row.project_instance_id] =
        (peopleImpactedByInstance[row.project_instance_id] ?? 0) + audience
    }
  }

  const activeProjects = new Set(list.map((i) => i.project_id)).size

  return {
    totals: {
      presentations: totalPresentations,
      peopleImpacted: totalPeople,
      cities: cities.size,
      activeProjects,
    },
    instances: list,
    completedByInstance,
    peopleImpactedByInstance,
  }
}

export async function getPublicInstanceById(
  instanceId: string
): Promise<PublicInstanceData | null> {
  if (!instanceId) return null

  const { data: instance } = await supabaseAdmin
    .from('project_instances')
    .select(INSTANCE_WITH_RELATIONS)
    .eq('id', instanceId)
    .in('status', ['running', 'completed'])
    .maybeSingle()

  if (!instance) return null

  const client = (instance as unknown as ProjectInstance).client
  if (!client) return null

  const [metricsRes, presRes] = await Promise.all([
    supabaseAdmin
      .from('project_metrics')
      .select(METRICS_COLUMNS)
      .eq('project_instance_id', instanceId)
      .maybeSingle(),
    // Só apresentações já REALIZADAS vão pro público: agenda futura com local e
    // data é informação operacional, não vitrine.
    supabaseAdmin
      .from('presentations')
      .select(PRESENTATION_COLUMNS)
      .eq('project_instance_id', instanceId)
      .eq('status', 'completed')
      .order('presentation_date', { ascending: true }),
  ])

  return {
    client: client as Client,
    instance: instance as unknown as ProjectInstance,
    metrics: (metricsRes.data as ProjectMetrics | null) ?? null,
    presentations: (presRes.data ?? []) as PublicPresentation[],
  }
}
