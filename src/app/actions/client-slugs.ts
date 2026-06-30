'use server'

import { supabaseAdmin } from '@/lib/supabase-admin'
import { requireAdmin } from '@/lib/require-admin'
import { normalizeSlug, isReservedSlug } from '@/utils/slug'

const SLUG_REGEX = /^[a-z0-9-]+$/

export async function updateClientSlug(
  clientId: string,
  rawSlug: string
): Promise<{ slug: string } | { error: string }> {
  try {
    await requireAdmin()
  } catch {
    return { error: 'Acesso restrito a administradores.' }
  }

  const slug = normalizeSlug(rawSlug)

  if (slug.length < 2) {
    return { error: 'Slug muito curto (mínimo 2 caracteres).' }
  }
  if (!SLUG_REGEX.test(slug)) {
    return { error: 'Slug inválido. Use apenas letras, números e hífens.' }
  }
  if (isReservedSlug(slug)) {
    return { error: 'Este slug é reservado. Escolha outro.' }
  }

  const { error } = await supabaseAdmin
    .from('clients')
    .update({ slug })
    .eq('id', clientId)

  if (error) {
    if (error.code === '23505') return { error: 'Este slug já está em uso.' }
    return { error: error.message }
  }

  return { slug }
}
