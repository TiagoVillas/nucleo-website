import { supabase } from '@/lib/supabase'
import type { ProjectInstance, Presentation, ProjectMetrics } from '@/types'

export async function getClientInstances(clientId: string) {
  const { data, error } = await supabase
    .from('project_instances')
    .select('*, project:projects(*), client:clients(*)')
    .eq('client_id', clientId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data as ProjectInstance[]
}

export async function getInstancePresentations(instanceId: string) {
  const { data, error } = await supabase
    .from('presentations')
    .select('*')
    .eq('project_instance_id', instanceId)
    .order('presentation_date', { ascending: false })

  if (error) throw error
  return data as Presentation[]
}

export async function getInstanceMetrics(instanceId: string) {
  const { data, error } = await supabase
    .from('project_metrics')
    .select('*')
    .eq('project_instance_id', instanceId)
    .single()

  if (error) throw error
  return data as ProjectMetrics
}
