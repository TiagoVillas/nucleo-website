// middleware.ts
import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'

export async function middleware(request: NextRequest) {
  // `response` pode ser recriado pelo setAll quando o token de sessão é renovado.
  // Isso garante que os cookies atualizados sejam enviados ao browser.
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // OBRIGATÓRIO: getUser() em cada request para renovar o cookie de sessão.
  const { data: { user } } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl

  // --- NÍVEL 1: /admin/* — requer auth + role admin ---
  if (pathname.startsWith('/admin')) {
    if (!user) {
      const redirectUrl = request.nextUrl.clone()
      redirectUrl.pathname = '/login'
      redirectUrl.searchParams.set('next', pathname + request.nextUrl.search)
      return NextResponse.redirect(redirectUrl)
    }

    // Confere a role SEMPRE no banco. NÃO usamos cookie de role: um cookie sem
    // assinatura é forjável pelo próprio usuário (httpOnly não impede isso via
    // DevTools/proxy), o que permitiria escalonamento de privilégio. /admin tem
    // tráfego baixo, então uma consulta por request é aceitável e segura.
    const { data: clientUser } = await supabase
      .from('client_users')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle()

    if (!clientUser || clientUser.role !== 'admin') {
      return NextResponse.redirect(new URL('/', request.url))
    }

    return response
  }

  // --- NÍVEL 2: demais rotas do matcher — só renova a sessão ---
  // /redefinir-senha confere a role na própria página.
  return response
}

export const config = {
  matcher: ['/admin', '/admin/:path*', '/redefinir-senha'],
}
