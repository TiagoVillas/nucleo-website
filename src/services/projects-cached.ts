// Versões cacheadas para uso em Server Components.
// Admin (client components) continua importando de `./projects` direto.
import { unstable_cache } from 'next/cache'
import {
  getProjects as getProjectsRaw,
  getCompletedProjects as getCompletedProjectsRaw,
  getAvailableProjects as getAvailableProjectsRaw,
} from './projects'

const CACHE_TTL = 3600

export const getProjects = unstable_cache(getProjectsRaw, ['projects:all'], {
  tags: ['projects'],
  revalidate: CACHE_TTL,
})

export const getCompletedProjects = unstable_cache(getCompletedProjectsRaw, ['projects:completed'], {
  tags: ['projects'],
  revalidate: CACHE_TTL,
})

export const getAvailableProjects = unstable_cache(getAvailableProjectsRaw, ['projects:available'], {
  tags: ['projects'],
  revalidate: CACHE_TTL,
})
