import { supabase } from '@/lib/supabase'
import type { Project } from '@/types'

export async function getProjects() {
  const { data, error } = await supabase
    .from('projects')
    .select('*, category:categories(*)')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data as Project[]
}

export async function getProjectBySlug(slug: string) {
  const { data, error } = await supabase
    .from('projects')
    .select('*, category:categories(*)')
    .eq('slug', slug)
    .single()

  if (error) throw error
  return data as Project
}

export async function getAvailableProjects() {
  const { data, error } = await supabase
    .from('projects')
    .select('*, category:categories(*)')
    .eq('is_available', true)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data as Project[]
}

export async function getCompletedProjects() {
  const { data, error } = await supabase
    .from('projects')
    .select('*, category:categories(*)')
    .eq('is_available', false)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data as Project[]
}
