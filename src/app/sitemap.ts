import type { MetadataRoute } from 'next'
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

  // /projetos/[slug] fica fora do sitemap até a página deixar de ser stub —
  // hoje ela renderiza só "Projeto: {slug}" e estava indexando páginas vazias.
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

  return [...staticRoutes, ...instanceRoutes]
}
