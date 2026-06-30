import type { MetadataRoute } from 'next'
import { supabase } from '@/lib/supabase-browser'
import { supabaseAdmin } from '@/lib/supabase-admin'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.nucleocultural.com'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/patrocinadores`, lastModified: now, changeFrequency: 'monthly', priority: 0.95 },
    { url: `${SITE_URL}/projetos`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE_URL}/disponiveis`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE_URL}/acompanhamento`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
  ]

  let projectRoutes: MetadataRoute.Sitemap = []
  try {
    const { data } = await supabase
      .from('projects')
      .select('slug, created_at')
      .or('is_realized.eq.true,is_available.eq.true')
    projectRoutes = (data ?? []).map((p) => ({
      url: `${SITE_URL}/projetos/${p.slug}`,
      lastModified: p.created_at ? new Date(p.created_at) : now,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    }))
  } catch {
    // sitemap funciona sem os dinâmicos se Supabase falhar
  }

  let instanceRoutes: MetadataRoute.Sitemap = []
  try {
    const { data } = await supabaseAdmin
      .from('project_instances')
      .select('id, created_at')
      .in('status', ['running', 'completed'])
    instanceRoutes = (data ?? []).map((i) => ({
      url: `${SITE_URL}/acompanhamento/instancia/${i.id}`,
      lastModified: i.created_at ? new Date(i.created_at) : now,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    }))
  } catch {
    // sitemap funciona sem os dinâmicos se Supabase falhar
  }

  return [...staticRoutes, ...projectRoutes, ...instanceRoutes]
}
