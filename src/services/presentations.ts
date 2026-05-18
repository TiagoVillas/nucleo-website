import { supabase } from '@/lib/supabase-browser'
import type { Presentation } from '@/types'
import { revalidatePublic } from '@/app/actions/revalidate'

export type PresentationWithDetails = Presentation & {
  instance?: { project?: { id: string; title: string } | null } | null
}

export type InstanceMetricsSummary = {
  instance_id: string
  presentations_count: number
  people_impacted: number
  cities_count: number
}

// Calcula métricas direto das apresentações (sem depender de project_metrics)
export async function getMetricsSummaryForInstances(
  instanceIds: string[]
): Promise<Record<string, InstanceMetricsSummary>> {
  if (instanceIds.length === 0) return {}
  const { data, error } = await supabase
    .from('presentations')
    .select('project_instance_id, audience, city')
    .in('project_instance_id', instanceIds)
  if (error) throw new Error(error.message)

  const result: Record<string, InstanceMetricsSummary> = {}
  for (const id of instanceIds) {
    result[id] = { instance_id: id, presentations_count: 0, people_impacted: 0, cities_count: 0 }
  }
  const citySets: Record<string, Set<string>> = {}
  for (const row of data ?? []) {
    const id = row.project_instance_id
    if (!result[id]) continue
    result[id].presentations_count += 1
    result[id].people_impacted += row.audience ?? 0
    if (row.city) {
      if (!citySets[id]) citySets[id] = new Set()
      citySets[id].add(row.city)
    }
  }
  for (const id of instanceIds) {
    result[id].cities_count = citySets[id]?.size ?? 0
  }
  return result
}

export type PresentationFormData = {
  project_instance_id: string
  title: string | null
  location_name: string | null
  address: string | null
  city: string | null
  presentation_date: string | null
  audience: number | null
  status: 'scheduled' | 'completed' | 'rescheduled' | 'cancelled'
  image: string | null
}

export type MetricsFormData = {
  people_impacted: number
  cities_count: number
  presentations_count: number
}

export async function getAllPresentationsWithDetails(): Promise<PresentationWithDetails[]> {
  const { data, error } = await supabase
    .from('presentations')
    .select('*, instance:project_instances!project_instance_id(project:projects(id, title))')
    .order('presentation_date', { ascending: false })
  if (error) throw new Error(error.message)
  return (data ?? []) as PresentationWithDetails[]
}

export async function getPresentationsByInstance(instanceId: string): Promise<Presentation[]> {
  const { data, error } = await supabase
    .from('presentations')
    .select('*')
    .eq('project_instance_id', instanceId)
    .order('presentation_date', { ascending: false })
  if (error) throw new Error(error.message)
  return data ?? []
}

export async function createPresentation(data: PresentationFormData): Promise<Presentation> {
  const { data: presentation, error } = await supabase
    .from('presentations')
    .insert(data)
    .select()
    .single()
  if (error) throw new Error(error.message)
  await revalidatePublic('tracking')
  return presentation
}

export async function updatePresentation(id: string, data: PresentationFormData): Promise<void> {
  const { error } = await supabase
    .from('presentations')
    .update(data)
    .eq('id', id)
  if (error) throw new Error(error.message)
  await revalidatePublic('tracking')
}

export async function deletePresentation(id: string): Promise<void> {
  const { error } = await supabase
    .from('presentations')
    .delete()
    .eq('id', id)
  if (error) throw new Error(error.message)
  await revalidatePublic('tracking')
}

export async function getMetricsByInstance(instanceId: string): Promise<MetricsFormData | null> {
  const { data, error } = await supabase
    .from('project_metrics')
    .select('people_impacted, cities_count, presentations_count')
    .eq('project_instance_id', instanceId)
    .single()
  if (error) {
    if (error.code === 'PGRST116') return null
    throw new Error(error.message)
  }
  return data
}

export async function upsertMetrics(instanceId: string, data: MetricsFormData): Promise<void> {
  const { error } = await supabase
    .from('project_metrics')
    .upsert(
      { project_instance_id: instanceId, ...data, updated_at: new Date().toISOString() },
      { onConflict: 'project_instance_id' }
    )
  if (error) throw new Error(error.message)
  await revalidatePublic('tracking')
}
