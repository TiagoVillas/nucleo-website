import { supabase } from '@/lib/supabase-browser'
import type { Project, ProjectInstance, Client, Category } from '@/types'

export type ProjectFormData = {
  title: string
  slug: string
  description: string | null
  category_id: string | null
  cover_image: string | null
  temporada: string | null
  is_available: boolean
}

export type InstanceFormData = {
  project_id: string
  client_id: string
  sponsor_name: string | null
  sponsor_logo: string | null
  start_date: string | null
  end_date: string | null
  status: 'running' | 'completed' | 'planned'
}

export type ClientFormData = {
  name: string
  company: string | null
  email: string | null
}

export async function getProjectById(id: string): Promise<Project | null> {
  const { data, error } = await supabase
    .from('projects')
    .select('*, category:categories(*)')
    .eq('id', id)
    .single()
  if (error && error.code !== 'PGRST116') throw new Error(error.message)
  return data
}

export async function getCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('name')
  if (error) throw new Error(error.message)
  return data ?? []
}

export async function createProject(data: ProjectFormData): Promise<Project> {
  const { data: project, error } = await supabase
    .from('projects')
    .insert(data)
    .select()
    .single()
  if (error) throw new Error(error.message)
  return project
}

export async function updateProject(id: string, data: ProjectFormData): Promise<void> {
  const { error } = await supabase
    .from('projects')
    .update(data)
    .eq('id', id)
  if (error) throw new Error(error.message)
}

export async function deleteProject(id: string): Promise<void> {
  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('id', id)
  if (error) throw new Error(error.message)
}

export async function getInstancesByProject(projectId: string): Promise<ProjectInstance[]> {
  const { data, error } = await supabase
    .from('project_instances')
    .select('*, client:clients(*)')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return data ?? []
}

export async function createInstance(data: InstanceFormData): Promise<ProjectInstance> {
  const { data: instance, error } = await supabase
    .from('project_instances')
    .insert(data)
    .select('*, client:clients(*)')
    .single()
  if (error) throw new Error(error.message)
  return instance
}

export async function getClients(): Promise<Client[]> {
  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .order('name')
  if (error) throw new Error(error.message)
  return data ?? []
}

export async function createClient(data: ClientFormData): Promise<Client> {
  const { data: client, error } = await supabase
    .from('clients')
    .insert(data)
    .select()
    .single()
  if (error) throw new Error(error.message)
  return client
}

export async function getAdminCounts(): Promise<{ projects: number; instances: number; clients: number }> {
  const [p, i, c] = await Promise.all([
    supabase.from('projects').select('id', { count: 'exact', head: true }),
    supabase.from('project_instances').select('id', { count: 'exact', head: true }),
    supabase.from('clients').select('id', { count: 'exact', head: true }),
  ])
  if (p.error) throw new Error(p.error.message)
  if (i.error) throw new Error(i.error.message)
  if (c.error) throw new Error(c.error.message)
  return { projects: p.count ?? 0, instances: i.count ?? 0, clients: c.count ?? 0 }
}
