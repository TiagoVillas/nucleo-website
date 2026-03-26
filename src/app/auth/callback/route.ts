import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const rawNext = searchParams.get('next') ?? ''
  const explicitNext = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : ''

  if (!code) {
    return NextResponse.redirect(`${origin}/dashboard`)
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

  const { data: { user } } = await supabase.auth.exchangeCodeForSession(code)

  // Determina destino: ?next= explícito tem prioridade; senão decide pela role
  let destination = explicitNext || '/dashboard'

  if (user && !explicitNext) {
    const { data: clientUser } = await supabase
      .from('client_users')
      .select('role')
      .eq('user_id', user.id)
      .single()

    destination = clientUser?.role === 'admin' ? '/admin' : '/dashboard'
  }

  // Cria a response final com o destino correto e aplica todos os cookies de sessão
  const response = NextResponse.redirect(`${origin}${destination}`)
  pendingCookies.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options as Parameters<typeof response.cookies.set>[2])
  })

  return response
}
