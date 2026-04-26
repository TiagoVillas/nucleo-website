'use server'

import { randomBytes } from 'crypto'
import { supabaseAdmin } from '@/lib/supabase-admin'

function generateAccessToken(): string {
  return randomBytes(32).toString('hex')
}

export async function regenerateClientAccessToken(
  clientId: string
): Promise<{ token: string } | { error: string }> {
  try {
    const newToken = generateAccessToken()
    const { error } = await supabaseAdmin
      .from('clients')
      .update({ access_token: newToken })
      .eq('id', clientId)
    if (error) return { error: error.message }
    return { token: newToken }
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Erro ao gerar token.',
    }
  }
}
