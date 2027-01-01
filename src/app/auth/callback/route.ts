import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { destinoDoCallback, type Acesso } from '@/utils/redefinir-senha'

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next')

  // Sem código: o Supabase recusou o link (vencido, já usado) ou o login do Google.
  if (!code) {
    console.warn('[auth/callback] Sem código:', searchParams.get('error_code') ?? 'sem detalhe')
    return NextResponse.redirect(`${origin}${destinoDoCallback({ next, acesso: 'falhou' })}`)
  }

  // Captura os cookies gerados pelo exchangeCodeForSession antes de criar a response final
  const pendingCookies: Array<{ name: string; value: string; options: Record<string, unknown> }> = []

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            pendingCookies.push({ name, value, options: options ?? {} })
          })
        },
      },
    }
  )

  const { data: { user }, error } = await supabase.auth.exchangeCodeForSession(code)

  // Apenas admins podem entrar pelo login. Não-admins são deslogados.
  let acesso: Acesso = 'falhou'

  if (error || !user) {
    console.warn('[auth/callback] Troca do código falhou:', error?.code ?? error?.name)
  } else {
    const { data: clientUser } = await supabase
      .from('client_users')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle()

    acesso = clientUser?.role === 'admin' ? 'admin' : 'negado'
    if (acesso === 'negado') await supabase.auth.signOut()
  }

  // Cria a response final com o destino correto e aplica todos os cookies de sessão
  const response = NextResponse.redirect(`${origin}${destinoDoCallback({ next, acesso })}`)
  pendingCookies.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options as Parameters<typeof response.cookies.set>[2])
  })

  return response
}
