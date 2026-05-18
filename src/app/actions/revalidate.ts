'use server'

import { revalidatePath } from 'next/cache'

export type RevalidateScope = 'projects' | 'tracking' | 'all'

export async function revalidatePublic(scope: RevalidateScope = 'all') {
  if (scope === 'projects' || scope === 'all') {
    revalidatePath('/')
    revalidatePath('/projetos')
    revalidatePath('/disponiveis')
    revalidatePath('/sitemap.xml')
  }
  if (scope === 'tracking' || scope === 'all') {
    revalidatePath('/')
    revalidatePath('/acompanhamento')
    revalidatePath('/acompanhamento/instancia/[id]', 'page')
  }
}
