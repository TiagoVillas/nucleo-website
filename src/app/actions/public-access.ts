'use server'

import { supabaseAdmin } from '@/lib/supabase-admin'
import type {
  Client,
  ProjectInstance,
  ProjectMetrics,
  Presentation,
} from '@/types'

export type PublicDashboardData = {
  client: Client
  instances: ProjectInstance[]
  metricsByInstance: Record<string, ProjectMetrics>
  completedByInstance: Record<string, number>
}

export async function getPublicDashboard(
  token: string
): Promise<PublicDashboardData | null> {
  if (!token || token.length < 16) return null

  const { data: client, error: clientError } = await supabaseAdmin
    .from('clients')
    .select('*')
    .eq('access_token', token)
    .maybeSingle()

  if (clientError || !client) return null

  const { data: instances, error: instancesError } = await supabaseAdmin
    .from('project_instances')
    .select('*, project:projects(*, category:categories(*)), client:clients(*)')
    .eq('client_id', client.id)
    .order('created_at', { ascending: false })

  if (instancesError) throw new Error(instancesError.message)

  const ids = (instances ?? []).map((i) => i.id)

  const metricsByInstance: Record<string, ProjectMetrics> = {}
  const completedByInstance: Record<string, number> = {}

  if (ids.length > 0) {
    const [metricsRes, presRes] = await Promise.all([
      supabaseAdmin
        .from('project_metrics')
        .select('*')
        .in('project_instance_id', ids),
      supabaseAdmin
        .from('presentations')
        .select('project_instance_id')
        .in('project_instance_id', ids)
        .eq('status', 'completed'),
    ])

    for (const m of metricsRes.data ?? []) {
      metricsByInstance[m.project_instance_id] = m
    }
    for (const row of presRes.data ?? []) {
      completedByInstance[row.project_instance_id] =
        (completedByInstance[row.project_instance_id] ?? 0) + 1
    }
  }

  return {
    client: client as Client,
    instances: (instances ?? []) as ProjectInstance[],
    metricsByInstance,
    completedByInstance,
  }
}

export type PublicInstanceData = {
  client: Client
  instance: ProjectInstance
  metrics: ProjectMetrics | null
  presentations: Presentation[]
}

export async function getPublicInstance(
  token: string,
  instanceId: string
): Promise<PublicInstanceData | null> {
  if (!token || token.length < 16) return null

  const { data: client } = await supabaseAdmin
    .from('clients')
    .select('*')
    .eq('access_token', token)
    .maybeSingle()

  if (!client) return null

  const { data: instance } = await supabaseAdmin
    .from('project_instances')
    .select('*, project:projects(*, category:categories(*)), client:clients(*)')
    .eq('id', instanceId)
    .eq('client_id', client.id)
    .maybeSingle()

  if (!instance) return null

  const [metricsRes, presRes] = await Promise.all([
    supabaseAdmin
      .from('project_metrics')
      .select('*')
      .eq('project_instance_id', instanceId)
      .maybeSingle(),
    supabaseAdmin
      .from('presentations')
      .select('*')
      .eq('project_instance_id', instanceId)
      .order('presentation_date', { ascending: true }),
  ])

  return {
    client: client as Client,
    instance: instance as ProjectInstance,
    metrics: (metricsRes.data as ProjectMetrics | null) ?? null,
    presentations: (presRes.data ?? []) as Presentation[],
  }
}
