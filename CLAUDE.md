# Nucleo Website — Contexto do Projeto

## O que é
Plataforma institucional + área autenticada de acompanhamento de projetos sociais.
- Site público: apresentação e SEO
- Dashboard cliente: acompanhar apresentações e métricas dos projetos
- Painel admin: gerenciar projetos, instâncias, apresentações, clientes

## Stack
- **Next.js** (App Router, TypeScript)
- **Tailwind CSS** + shadcn/ui
- **Supabase** (PostgreSQL + Auth + Storage)
- **Vercel** (deploy automático via GitHub)

## Estrutura de pastas
```
src/
  app/           → rotas Next.js
  components/    → componentes reutilizáveis
  lib/           → supabase.ts (client)
  services/      → lógica de dados (projects.ts, dashboard.ts)
  types/         → tipos TypeScript (index.ts)
  utils/         → funções auxiliares
```

## Rotas
| Rota | Acesso |
|------|--------|
| `/` | público |
| `/projetos` | público |
| `/projetos/[slug]` | público |
| `/disponiveis` | público |
| `/login` | público |
| `/dashboard` | autenticado (cliente) |
| `/dashboard/projeto/[id]` | autenticado (cliente) |
| `/admin/*` | autenticado (admin) |

## Banco de dados (Supabase)
Tabelas: `categories`, `projects`, `clients`, `client_users`, `project_instances`, `presentations`, `project_metrics`
- Auth via `auth.users` (Supabase nativo)
- Roles: `admin` | `client` (campo `client_users.role`)
- Storage bucket: `project-images`

## Variáveis de ambiente (.env.local)
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

## Convenções
- Sempre usar `src/services/` para queries ao Supabase — nunca chamar `supabase` direto nos componentes
- Tipos em `src/types/index.ts`
- Componentes de UI em `src/components/`
- Idioma: português brasileiro
