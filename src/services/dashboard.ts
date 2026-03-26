import { supabase } from '@/lib/supabase-browser'
import type { Client, ProjectInstance, Presentation, ProjectMetrics } from '@/types'

export async function getClientByUserId(userId: string) {
  const { data, error } = await supabase
    .from('client_users')
    .select('client:clients(*)')
    .eq('user_id', userId)
    .single()

  if (error) throw error
  return data.client as unknown as Client
}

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
