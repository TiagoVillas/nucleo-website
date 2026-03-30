import { supabase } from '@/lib/supabase-browser'
import type { Client, ProjectInstance, Presentation, ProjectMetrics } from '@/types'

export async function getClientByUserId(userId: string): Promise<Client | null> {
  const { data, error } = await supabase
    .from('client_users')
    .select('client:clients(*)')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) throw error
  return (data?.client as unknown as Client) ?? null
}

export async function getClientInstances(clientId: string) {
  const { data, error } = await supabase
    .from('project_instances')
    .select('*, project:projects(*, category:categories(*)), client:clients(*)')
    .eq('client_id', clientId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data as ProjectInstance[]
}

export async function getInstancePresentations(instanceId: string): Promise<Presentation[]> {
  const { data, error } = await supabase
    .from('presentations')
    .select('*')
    .eq('project_instance_id', instanceId)
    .order('presentation_date', { ascending: true })

  if (error) throw error
  return data ?? []
}

export async function getInstanceMetrics(instanceId: string): Promise<ProjectMetrics | null> {
  const { data, error } = await supabase
    .from('project_metrics')
    .select('*')
    .eq('project_instance_id', instanceId)
    .maybeSingle()

  if (error) throw error
  return data
}

export async function getInstanceById(instanceId: string): Promise<ProjectInstance | null> {
  const { data, error } = await supabase
    .from('project_instances')
    .select('*, project:projects(*, category:categories(*)), client:clients(*)')
    .eq('id', instanceId)
    .maybeSingle()
  if (error) throw error
  return data as ProjectInstance | null
}

export async function getAllInstances(): Promise<ProjectInstance[]> {
  const { data, error } = await supabase
    .from('project_instances')
    .select('*, project:projects(*, category:categories(*)), client:clients(*)')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data as ProjectInstance[]
}

// Busca métricas de várias instâncias de uma vez (para o dashboard)
export async function getMetricsByInstances(
  instanceIds: string[]
): Promise<ProjectMetrics[]> {
  if (instanceIds.length === 0) return []
  const { data, error } = await supabase
    .from('project_metrics')
    .select('*')
    .in('project_instance_id', instanceIds)
  if (error) throw error
  return data ?? []
}

// Retorna { [instanceId]: completedCount } para várias instâncias
export async function getCompletedCountByInstances(
  instanceIds: string[]
): Promise<Record<string, number>> {
  if (instanceIds.length === 0) return {}
  const { data, error } = await supabase
    .from('presentations')
    .select('project_instance_id')
    .in('project_instance_id', instanceIds)
    .eq('status', 'completed')
  if (error) throw error
  const result: Record<string, number> = {}
  for (const row of data ?? []) {
    result[row.project_instance_id] = (result[row.project_instance_id] ?? 0) + 1
  }
  return result
}
