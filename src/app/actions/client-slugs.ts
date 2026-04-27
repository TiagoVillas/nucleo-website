'use server'

import { supabaseAdmin } from '@/lib/supabase-admin'

const SLUG_REGEX = /^[a-z0-9-]+$/

function normalizeSlug(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export async function updateClientSlug(
  clientId: string,
  rawSlug: string
): Promise<{ slug: string } | { error: string }> {
  const slug = normalizeSlug(rawSlug)

  if (slug.length < 2) {
    return { error: 'Slug muito curto (mínimo 2 caracteres).' }
  }
  if (!SLUG_REGEX.test(slug)) {
    return { error: 'Slug inválido. Use apenas letras, números e hífens.' }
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
