import { supabase } from '@/lib/supabase-browser'
import type { Presentation } from '@/types'

export type PresentationWithDetails = Presentation & {
  instance?: { project?: { id: string; title: string } | null } | null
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
  return presentation
}

export async function updatePresentation(id: string, data: PresentationFormData): Promise<void> {
  const { error } = await supabase
    .from('presentations')
    .update(data)
    .eq('id', id)
  if (error) throw new Error(error.message)
}

export async function deletePresentation(id: string): Promise<void> {
  const { error } = await supabase
    .from('presentations')
    .delete()
    .eq('id', id)
  if (error) throw new Error(error.message)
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
}
