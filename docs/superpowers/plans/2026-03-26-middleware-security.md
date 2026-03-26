# Middleware de Segurança — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Proteger rotas `/admin/*` e `/dashboard/*` com middleware Next.js baseado em Supabase Auth + role check no banco de dados.

**Architecture:** Instalar `@supabase/ssr` e criar dois artefatos: `src/lib/supabase-server.ts` com factory functions para clients server-side, e `middleware.ts` na raiz com três níveis de acesso. O `auth/callback/route.ts` é atualizado como fix necessário para que o OAuth persista a sessão via cookies corretamente.

**Tech Stack:** Next.js 16 (App Router), TypeScript, `@supabase/ssr`, Supabase JS 2.99

---

## File Map

| Arquivo | Ação | Responsabilidade |
|---|---|---|
| `package.json` | modificar | adicionar `@supabase/ssr` |
| `src/lib/supabase-server.ts` | criar | factory functions: `createSupabaseServerClient` + `createSupabaseMiddlewareClient` |
| `middleware.ts` | criar | gate de segurança com três níveis |
| `src/app/auth/callback/route.ts` | modificar | usar server client para `exchangeCodeForSession` |

---

## Task 1: Instalar @supabase/ssr

**Files:**
- Modify: `package.json` + `package-lock.json` (auto-updated by npm)

- [ ] **Step 1: Instalar o pacote**

```bash
cd /Users/tvillas/Documents/MyPROJECTS/nucleo-website/website
npm install @supabase/ssr
```

Expected: pacote instalado sem conflitos de peer deps.

- [ ] **Step 2: Verificar instalação**

```bash
cat package.json | grep supabase
```

Expected: ver `"@supabase/ssr"` e `"@supabase/supabase-js"` listados.

- [ ] **Step 3: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore: install @supabase/ssr for server-side auth"
```

---

## Task 2: Criar src/lib/supabase-server.ts

**Files:**
- Create: `src/lib/supabase-server.ts`

Este arquivo exporta dois factory functions. O browser singleton em `src/lib/supabase.ts` NÃO é modificado.

- [ ] **Step 1: Criar o arquivo**

```typescript
// src/lib/supabase-server.ts
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { NextRequest, NextResponse } from 'next/server'

/**
 * Para Server Components e Route Handlers.
 * Uso: const cookieStore = await cookies(); const supabase = createSupabaseServerClient(cookieStore)
 */
export function createSupabaseServerClient(
  cookieStore: Awaited<ReturnType<typeof cookies>>
) {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          )
        },
      },
    }
  )
}

/**
 * Para middleware.ts — lê do request, escreve no response.
 * Escrever em AMBOS é obrigatório pelo @supabase/ssr para o refresh da sessão funcionar.
 */
export function createSupabaseMiddlewareClient(
  request: NextRequest,
  response: NextResponse
) {
  return createServerClient(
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
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )
}
```

- [ ] **Step 2: Verificar TypeScript**

```bash
cd /Users/tvillas/Documents/MyPROJECTS/nucleo-website/website
npx tsc --noEmit
```

Expected: zero erros de tipo.

- [ ] **Step 3: Commit**

```bash
git add src/lib/supabase-server.ts
git commit -m "feat: add supabase server-side client factories"
```

---

## Task 3: Criar middleware.ts

**Files:**
- Create: `middleware.ts` (na raiz do projeto Next.js, ao lado do `package.json`)

- [ ] **Step 1: Criar o arquivo**

```typescript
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
```

- [ ] **Step 2: Verificar TypeScript**

```bash
npx tsc --noEmit
```

Expected: zero erros.

- [ ] **Step 3: Commit**

```bash
git add middleware.ts
git commit -m "feat: add security middleware with 3-level route protection"
```

---

## Task 4: Atualizar auth/callback/route.ts

**Files:**
- Modify: `src/app/auth/callback/route.ts`

O arquivo atual (linha 2) importa o browser singleton e chama `exchangeCodeForSession` nele — isso não escreve cookies no HTTP response, então a sessão OAuth é perdida após o redirect. Este fix é necessário para que o login com Google funcione corretamente com o middleware.

Arquivo atual:
```typescript
import { supabase } from '@/lib/supabase'  // ← browser singleton, errado para server
// ...
await supabase.auth.exchangeCodeForSession(code)  // ← não salva cookie
return NextResponse.redirect(`${origin}/dashboard`)  // ← sempre /dashboard
```

- [ ] **Step 1: Substituir o conteúdo do arquivo**

```typescript
// src/app/auth/callback/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createSupabaseServerClient } from '@/lib/supabase-server'

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  // Suporta redirect customizado via ?next= (ex: /auth/callback?next=/admin)
  const next = searchParams.get('next') ?? '/dashboard'

  if (code) {
    const cookieStore = await cookies()
    const supabase = createSupabaseServerClient(cookieStore)
    await supabase.auth.exchangeCodeForSession(code)
  }

  return NextResponse.redirect(`${origin}${next}`)
}
```

- [ ] **Step 2: Verificar TypeScript**

```bash
npx tsc --noEmit
```

Expected: zero erros.

- [ ] **Step 3: Commit**

```bash
git add src/app/auth/callback/route.ts
git commit -m "fix: use server client in auth callback to properly persist session cookies"
```

---

## Task 5: Verificação End-to-End

**Files:** Nenhum arquivo novo — apenas testes manuais.

- [ ] **Step 1: Iniciar o servidor de desenvolvimento**

```bash
npm run dev
```

Expected: servidor rodando em http://localhost:3000

- [ ] **Step 2: Testar rota pública (sem login)**

Abrir http://localhost:3000/projetos no browser.
Expected: página carrega normalmente (200 OK, sem redirect).

- [ ] **Step 3: Testar dashboard sem login**

Abrir http://localhost:3000/dashboard sem estar logado.
Expected: redirect para `/login?next=/dashboard`.

- [ ] **Step 4: Testar /admin sem login**

Abrir http://localhost:3000/admin sem estar logado.
Expected: redirect para `/login?next=/admin`.

- [ ] **Step 5: Testar /admin com user client**

Logar com um usuário que tem `role = 'client'` em `client_users`.
Navegar para http://localhost:3000/admin.
Expected: redirect para `/` (home).

- [ ] **Step 6: Testar /admin com user admin**

Logar com um usuário que tem `role = 'admin'` em `client_users`.
(Para criar um admin no Supabase Studio: primeiro garanta que exista um row em `clients`, depois `INSERT INTO client_users (client_id, user_id, role) VALUES ('<client_id válido>', '<user_id do auth>', 'admin')`)
Navegar para http://localhost:3000/admin.
Expected: página admin placeholder renderiza (sem redirect).

- [ ] **Step 7: Testar /dashboard com qualquer usuário logado**

Logar com qualquer usuário.
Navegar para http://localhost:3000/dashboard.
Expected: dashboard renderiza normalmente.

- [ ] **Step 8: Verificar build de produção**

```bash
npm run build
```

Expected: build completo sem erros de TypeScript ou de compilação.
