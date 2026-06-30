import 'server-only'

import { cookies } from 'next/headers'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { supabaseAdmin } from '@/lib/supabase-admin'

/**
 * Erro lançado quando o chamador não é um admin autenticado.
 */
export class NotAuthorizedError extends Error {
  constructor(message = 'Acesso restrito a administradores.') {
    super(message)
    this.name = 'NotAuthorizedError'
  }
}

/**
 * Garante que quem está chamando é um admin autenticado.
 *
 * Use no INÍCIO de toda Server Action privilegiada — Server Actions são
 * endpoints públicos, então a autorização precisa ser feita aqui, no servidor,
 * e nunca confiando na UI.
 *
 * - `auth.getUser()` valida o JWT no servidor do Supabase (não dá pra forjar).
 * - A role é conferida no banco via `supabaseAdmin` (independe do RLS).
 *
 * @returns o id do usuário admin
 * @throws {NotAuthorizedError} se não houver sessão ou a role não for admin
 */
export async function requireAdmin(): Promise<string> {
  const cookieStore = await cookies()
  const supabase = createSupabaseServerClient(cookieStore)

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new NotAuthorizedError('Você precisa estar logado.')
  }

  const { data, error } = await supabaseAdmin
    .from('client_users')
    .select('role')
    .eq('user_id', user.id)
    .eq('role', 'admin')
    .maybeSingle()

  if (error || !data) {
    throw new NotAuthorizedError()
  }

  return user.id
}
