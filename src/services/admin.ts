import { supabase } from '@/lib/supabase-browser'
import type { Project, ProjectInstance, Client, Category, ClientUser } from '@/types'
import { normalizeSlug, isReservedSlug } from '@/utils/slug'

export type ProjectFormData = {
  title: string
  slug: string
  description: string | null
  category_id: string | null
  cover_image: string | null
  temporada: string | null
  is_available: boolean
  is_realized: boolean
  cidades: number | null
  publico: number | null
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
  slug?: string  // optional — if not provided, createClient derives from name
}

export async function getProjects(): Promise<Pick<Project, 'id' | 'title'>[]> {
  const { data, error } = await supabase
    .from('projects')
    .select('id, title')
    .order('title')
  if (error) throw new Error(error.message)
  return data ?? []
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

export type ClientWithStats = Client & {
  instances_count: number
  people_impacted: number
}

export async function getClientsWithStats(): Promise<ClientWithStats[]> {
  const { data: clients, error: clientsError } = await supabase
    .from('clients')
    .select('*')
    .order('name')
  if (clientsError) throw new Error(clientsError.message)
  if (!clients || clients.length === 0) return []

  const clientIds = clients.map((c) => c.id)

  const { data: instances, error: instancesError } = await supabase
    .from('project_instances')
    .select('id, client_id, metrics:project_metrics(people_impacted)')
    .in('client_id', clientIds)
  if (instancesError) throw new Error(instancesError.message)

  const statsByClient = new Map<string, { count: number; impacted: number }>()
  for (const inst of instances ?? []) {
    const prev = statsByClient.get(inst.client_id) ?? { count: 0, impacted: 0 }
    const m = Array.isArray(inst.metrics) ? inst.metrics[0] : inst.metrics
    statsByClient.set(inst.client_id, {
      count: prev.count + 1,
      impacted: prev.impacted + (m?.people_impacted ?? 0),
    })
  }

  return clients.map((c) => {
    const s = statsByClient.get(c.id) ?? { count: 0, impacted: 0 }
    return { ...c, instances_count: s.count, people_impacted: s.impacted }
  })
}

export async function createClient(data: ClientFormData): Promise<Client> {
  const rawSlug = data.slug?.trim() ? data.slug : data.name
  const slug = normalizeSlug(rawSlug)
  if (slug.length < 2) throw new Error('Nome ou slug inválido para gerar identificador.')
  if (isReservedSlug(slug)) throw new Error('Este slug é reservado. Escolha outro.')
  const { data: client, error } = await supabase
    .from('clients')
    .insert({ name: data.name, company: data.company, email: data.email, slug })
    .select()
    .single()
  if (error) {
    if (error.code === '23505') throw new Error('Já existe um cliente com este slug. Escolha outro.')
    throw new Error(error.message)
  }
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

// --- Categories ---

export async function createCategory(data: { name: string; slug: string }): Promise<Category> {
  const { data: category, error } = await supabase
    .from('categories')
    .insert(data)
    .select()
    .single()
  if (error) throw new Error(error.message)
  return category
}

export async function deleteCategory(id: string): Promise<void> {
  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('id', id)
  if (error) throw new Error(error.message)
}

// --- Clients (detail) ---

export async function getClientById(id: string): Promise<Client | null> {
  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .eq('id', id)
    .single()
  if (error && error.code !== 'PGRST116') throw new Error(error.message)
  return data
}

export async function updateClient(id: string, data: ClientFormData): Promise<void> {
  const { error } = await supabase
    .from('clients')
    .update(data)
    .eq('id', id)
  if (error) throw new Error(error.message)
}

export async function deleteClient(id: string): Promise<void> {
  const { error } = await supabase
    .from('clients')
    .delete()
    .eq('id', id)
  if (error) throw new Error(error.message)
}

export async function getClientUsers(clientId: string): Promise<ClientUser[]> {
  const { data, error } = await supabase
    .from('client_users')
    .select('*')
    .eq('client_id', clientId)
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return data ?? []
}

export async function unlinkClientUser(clientUserId: string): Promise<void> {
  const { error } = await supabase
    .from('client_users')
    .delete()
    .eq('id', clientUserId)
  if (error) throw new Error(error.message)
}

// --- Instances ---

export async function getAllInstancesWithDetails(): Promise<ProjectInstance[]> {
  const { data, error } = await supabase
    .from('project_instances')
    .select('*, project:projects(id, title), client:clients(id, name), metrics:project_metrics(presentations_count, people_impacted, cities_count)')
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return data ?? []
}

export async function updateInstance(
  id: string,
  data: Omit<InstanceFormData, 'project_id'>
): Promise<ProjectInstance> {
  const { data: instance, error } = await supabase
    .from('project_instances')
    .update(data)
    .eq('id', id)
    .select('*, client:clients(*)')
    .single()
  if (error) throw new Error(error.message)
  return instance
}

export async function deleteInstance(id: string): Promise<void> {
  const { error } = await supabase
    .from('project_instances')
    .delete()
    .eq('id', id)
  if (error) throw new Error(error.message)
}
