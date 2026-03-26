import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  // Suporta redirect customizado via ?next= (ex: /auth/callback?next=/admin)
  const rawNext = searchParams.get('next') ?? '/dashboard'
  // Ensure next is a safe relative path: must start with / but not //
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/dashboard'

  if (code) {
    // Cria a response de redirect primeiro para poder setar cookies nela
    const response = NextResponse.redirect(`${origin}${next}`)

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll(cookiesToSet) {
            // Seta os cookies de sessão diretamente na response de redirect
            cookiesToSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, options)
            )
          },
        },
      }
    )

    const { data: { user } } = await supabase.auth.exchangeCodeForSession(code)

    // Se não há ?next= explícito, decide o destino com base na role do usuário
    if (user && !searchParams.get('next')) {
      const { data: clientUser } = await supabase
        .from('client_users')
        .select('role')
        .eq('user_id', user.id)
        .single()

      const destination = clientUser?.role === 'admin' ? '/admin' : '/dashboard'
      return NextResponse.redirect(`${origin}${destination}`, {
        headers: response.headers,
      })
    }

    return response
  }

  return NextResponse.redirect(`${origin}${next}`)
}
