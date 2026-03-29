'use server'

import { supabaseAdmin } from '@/lib/supabase-admin'

export async function linkClientUser(
  clientId: string,
  email: string
): Promise<{ success: true } | { error: string }> {
  try {
    // Buscar todos os usuários e filtrar por email
    // Nota: busca no máximo 1000 usuários. Adequado para uso atual (dezenas de clientes).
    const { data: { users }, error: listError } = await supabaseAdmin.auth.admin.listUsers({
      perPage: 1000,
    })
    if (listError) return { error: listError.message }

    const user = users.find((u) => u.email?.toLowerCase() === email.toLowerCase().trim())
    if (!user) {
      return {
        error: 'Usuário não encontrado. Peça para o cliente se cadastrar em /login primeiro.',
      }
    }

    // Verificar se já está vinculado
    const { data: existing } = await supabaseAdmin
      .from('client_users')
      .select('id')
      .eq('client_id', clientId)
      .eq('user_id', user.id)
      .maybeSingle()

    if (existing) return { error: 'Usuário já está vinculado a este cliente.' }

    // Inserir vínculo
    const { error: insertError } = await supabaseAdmin
      .from('client_users')
      .insert({ client_id: clientId, user_id: user.id, role: 'client' })

    if (insertError) return { error: insertError.message }

    return { success: true }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erro desconhecido.' }
  }
}

export async function getClientUserEmails(
  userIds: string[]
): Promise<Record<string, string>> {
  if (userIds.length === 0) return {}
  // Nota: busca no máximo 1000 usuários. Adequado para uso atual (dezenas de clientes).
  const { data: { users }, error } = await supabaseAdmin.auth.admin.listUsers({
    perPage: 1000,
  })
  if (error) return {}
  const result: Record<string, string> = {}
  for (const user of users) {
    if (userIds.includes(user.id)) {
      result[user.id] = user.email ?? user.id
    }
  }
  return result
}

export async function unlinkClientUser(
  clientUserId: string
): Promise<{ success: true } | { error: string }> {
  try {
    const { error } = await supabaseAdmin
      .from('client_users')
      .delete()
      .eq('id', clientUserId)
    if (error) return { error: error.message }
    return { success: true }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erro desconhecido.' }
  }
}
