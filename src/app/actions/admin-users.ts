'use server'

import { supabaseAdmin } from '@/lib/supabase-admin'
import { requireAdmin } from '@/lib/require-admin'

export async function getAdmins(): Promise<{ id: string; userId: string; email: string }[]> {
  try {
    await requireAdmin()

    const { data: adminRows, error } = await supabaseAdmin
      .from('client_users')
      .select('id, user_id')
      .eq('role', 'admin')
      .order('created_at', { ascending: false })

    if (error || !adminRows || adminRows.length === 0) return []

    const { data: { users } } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 })
    const emailMap: Record<string, string> = {}
    for (const u of users) emailMap[u.id] = u.email ?? u.id

    return adminRows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      email: emailMap[r.user_id] ?? r.user_id,
    }))
  } catch {
    return []
  }
}

export async function addAdmin(
  email: string
): Promise<{ success: true } | { error: string }> {
  try {
    await requireAdmin()

    const { data: { users }, error: listError } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 })
    if (listError) return { error: listError.message }

    const user = users.find((u) => u.email?.toLowerCase() === email.toLowerCase().trim())
    if (!user) return { error: 'Usuário não encontrado. A pessoa precisa se cadastrar em /login primeiro.' }

    const { data: existing } = await supabaseAdmin
      .from('client_users')
      .select('id')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .maybeSingle()

    if (existing) return { error: 'Este usuário já é admin.' }

    const { error: insertError } = await supabaseAdmin
      .from('client_users')
      .insert({ user_id: user.id, role: 'admin' } as never)

    if (insertError) return { error: insertError.message }
    return { success: true }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erro desconhecido.' }
  }
}
