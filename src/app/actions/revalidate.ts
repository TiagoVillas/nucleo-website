'use server'

import { revalidatePath, updateTag } from 'next/cache'
import { requireAdmin } from '@/lib/require-admin'

export type RevalidateScope = 'projects' | 'sponsors' | 'tracking' | 'all'

export async function revalidatePublic(scope: RevalidateScope = 'all') {
  // Só admin pode disparar revalidação (evita DoS de cache por terceiros).
  // Se não autorizado, ignora em silêncio — não quebra o fluxo do admin.
  try {
    await requireAdmin()
  } catch {
    return
  }

  if (scope === 'projects' || scope === 'all') {
    // updateTag = expiração imediata da tag (mesmo store do unstable_cache);
    // no Next 16 é a API p/ Server Actions — revalidateTag exige um profile SWR.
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
    revalidatePath('/acompanhamento/[slug]', 'page')
    revalidatePath('/acompanhamento/[slug]/projeto/[id]', 'page')
  }
}
