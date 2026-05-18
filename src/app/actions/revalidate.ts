'use server'

import { revalidatePath, updateTag } from 'next/cache'

export type RevalidateScope = 'projects' | 'sponsors' | 'tracking' | 'all'

export async function revalidatePublic(scope: RevalidateScope = 'all') {
  if (scope === 'projects' || scope === 'all') {
    updateTag('projects')
    revalidatePath('/')
    revalidatePath('/projetos')
    revalidatePath('/disponiveis')
    revalidatePath('/sitemap.xml')
  }
  if (scope === 'sponsors' || scope === 'all') {
    updateTag('sponsors')
    revalidatePath('/')
  }
  if (scope === 'tracking' || scope === 'all') {
    revalidatePath('/')
    revalidatePath('/acompanhamento')
    revalidatePath('/acompanhamento/instancia/[id]', 'page')
  }
}
