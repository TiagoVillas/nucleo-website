// middleware.ts
import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseMiddlewareClient } from '@/lib/supabase-server'

const ROLE_COOKIE = 'x-user-role'

export async function middleware(request: NextRequest) {
  const response = NextResponse.next({
    request: { headers: request.headers },
  })

  // OBRIGATÓRIO: getUser() em cada request para renovar o cookie de sessão.
  const supabase = createSupabaseMiddlewareClient(request, response)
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

    // Usa cookie de role se disponível (evita query ao banco em cada request)
    const cachedRole = request.cookies.get(ROLE_COOKIE)?.value

    if (cachedRole === 'admin') {
      return response
    }

    // Sem cache — busca no banco e seta o cookie
    const { data: clientUser } = await supabase
      .from('client_users')
      .select('role')
      .eq('user_id', user.id)
      .single()

    if (!clientUser || clientUser.role !== 'admin') {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }

    // Guarda a role num cookie para os próximos requests (1 hora)
    response.cookies.set(ROLE_COOKIE, 'admin', {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 60 * 60,
      path: '/',
    })
    return response
  }

  // --- NÍVEL 2: /dashboard/* — requer qualquer auth ---
  if (pathname.startsWith('/dashboard')) {
    if (!user) {
      const redirectUrl = request.nextUrl.clone()
      redirectUrl.pathname = '/login'
      redirectUrl.searchParams.set('next', pathname + request.nextUrl.search)
      return NextResponse.redirect(redirectUrl)
    }
    return response
  }

  // --- NÍVEL 3: Público — livre ---
  return response
}

export const config = {
  matcher: ['/admin', '/admin/:path*', '/dashboard', '/dashboard/:path*'],
}
