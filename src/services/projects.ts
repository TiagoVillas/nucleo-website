import { supabase } from '@/lib/supabase'
import type { Project } from '@/types'

// Listagem: campos exibidos em cards + modal (description, temporada, cidades, publico)
const LIST_COLUMNS = 'id, title, slug, description, cover_image, temporada, cidades, publico, is_available, is_realized, category:categories(id, name)'

export async function getProjects() {
  const { data, error } = await supabase
    .from('projects')
    .select(LIST_COLUMNS)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data as unknown as Project[]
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
    .select(LIST_COLUMNS)
    .eq('is_available', true)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data as unknown as Project[]
}

export async function getCompletedProjects() {
  const { data, error } = await supabase
    .from('projects')
    .select(LIST_COLUMNS)
    .eq('is_realized', true)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data as unknown as Project[]
}
