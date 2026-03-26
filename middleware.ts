// middleware.ts
import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseMiddlewareClient } from '@/lib/supabase-server'

export async function middleware(request: NextRequest) {
  // Criar response base — será retornada (passthrough) ou substituída (redirect)
  const response = NextResponse.next({
    request: { headers: request.headers },
  })

  // OBRIGATÓRIO: criar client e chamar getUser() em CADA request.
  // Isso aciona o setAll() callback que renova o cookie de sessão.
  // Pular este passo causa perda de sessão.
  const supabase = createSupabaseMiddlewareClient(request, response)
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl

  // --- NÍVEL 1: /admin/* — requer auth + role admin ---
  if (pathname.startsWith('/admin')) {
    if (!user) {
      const redirectUrl = request.nextUrl.clone()
      redirectUrl.pathname = '/login'
      redirectUrl.searchParams.set('next', pathname)
      return NextResponse.redirect(redirectUrl)
    }

    // Buscar role do usuário na tabela client_users
    const { data: clientUser } = await supabase
      .from('client_users')
      .select('role')
      .eq('user_id', user.id)
      .single()

    // Edge cases: sem row em client_users OU role !== 'admin'
    if (!clientUser || clientUser.role !== 'admin') {
      return NextResponse.redirect(new URL('/', request.url))
    }

    return response
  }

  // --- NÍVEL 2: /dashboard/* — requer qualquer auth ---
  if (pathname.startsWith('/dashboard')) {
    if (!user) {
      const redirectUrl = request.nextUrl.clone()
      redirectUrl.pathname = '/login'
      redirectUrl.searchParams.set('next', pathname)
      return NextResponse.redirect(redirectUrl)
    }
    return response
  }

  // --- NÍVEL 3: Público — livre ---
  return response
}

export const config = {
  // Middleware roda APENAS nestas rotas.
  // Assets estáticos, _next/*, e rotas públicas ficam de fora.
  matcher: ['/admin/:path*', '/dashboard/:path*'],
}
