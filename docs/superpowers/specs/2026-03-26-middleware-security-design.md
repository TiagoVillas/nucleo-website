# Middleware de Segurança — Design Spec

> **Projeto:** Nucleo Website
> **Data:** 2026-03-26
> **Status:** Aprovado

## Problema

As rotas `/admin/*` e `/dashboard/*` estão desprotegidas. A proteção atual é apenas client-side via `useEffect`, o que é insuficiente — um usuário pode acessar qualquer rota diretamente pelo browser. Além disso, o `auth/callback/route.ts` usa o browser singleton do Supabase para `exchangeCodeForSession`, o que não escreve cookies corretamente no servidor.

## Objetivo

Implementar um middleware Next.js que proteja rotas na borda da rede (antes da renderização), com três níveis de acesso:

1. `/admin/*` → requer usuário autenticado com `role = 'admin'`
2. `/dashboard/*` → requer usuário autenticado (qualquer role)
3. Público → livre

## Decisões de Design

### Pacote: @supabase/ssr
Usar `createServerClient` do `@supabase/ssr` — cliente oficial para App Router que lê/escreve cookies por request. O browser singleton em `supabase.ts` NÃO muda.

### Verificação de role: Query DB no middleware
O middleware consulta `client_users` para verificar o role admin. Mais simples que JWT custom claims, sem config extra no Supabase. Aceitável para o volume de tráfego esperado.

### Matcher explícito
Middleware roda APENAS em `/admin/:path*` e `/dashboard/:path*`. Rotas públicas, assets estáticos e `_next/*` ficam de fora — sem overhead desnecessário.

## Arquivos Afetados

| Arquivo | Ação | Motivo |
|---|---|---|
| `package.json` | instalar `@supabase/ssr` | nova dependência |
| `src/lib/supabase-server.ts` | CRIAR | factory functions para server/middleware clients |
| `middleware.ts` | CRIAR | gate central de segurança |
| `src/app/auth/callback/route.ts` | ATUALIZAR | fix necessário: browser singleton não persiste sessão via cookies |
| `src/lib/supabase.ts` | NÃO ALTERAR | browser singleton permanece para client components |

## Lógica do Middleware

```
/admin/*:
  → sem user: redirect /login?next=/admin/...
  → user sem row em client_users: redirect /
  → user com role 'client': redirect /
  → user com role 'admin': passa

/dashboard/*:
  → sem user: redirect /login?next=/dashboard/...
  → user autenticado: passa

Público: passa sempre
```

## Edge Cases

| Cenário | Comportamento |
|---|---|
| Logado mas sem row em `client_users` | `/admin` → redirect `/` |
| Role `client` tentando `/admin` | redirect `/` |
| Supabase DB indisponível no role check | `clientUser` null → redirect `/` (sem erro exposto) |
| OAuth com `?next=/admin` | callback persiste sessão → redirect `/admin` → middleware valida |
| Session expirada | `getUser()` retorna null → redirect `/login` |
