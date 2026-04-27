export function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .trim()
}

export function normalizeSlug(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export const RESERVED_SLUGS = new Set([
  'admin',
  'api',
  'dashboard',
  'login',
  'logout',
  'auth',
  'projetos',
  'projeto',
  'disponiveis',
  'acompanhamento',
  'cliente',
  'clientes',
  'novo',
  'edit',
  'editar',
  'public',
  'static',
  '_next',
  'favicon',
  'sitemap',
  'robots',
])

export function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUGS.has(slug)
}
