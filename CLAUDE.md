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
| `/patrocinadores` | público (captação: WhatsApp + formulário de leads via Resend) |
| `/acompanhamento` | público |
| `/acompanhamento/instancia/[id]` | público |
| `/login` | público (só admin — signup desabilitado) |
| `/redefinir-senha` | admin com sessão (link do e-mail de reset ou já logado) |
| `/admin/*` | autenticado (admin) |
| `/api/cron/editais` | só a Vercel (cron; exige `CRON_SECRET`) |

> Login de cliente foi descontinuado (2026-04). As rotas `/dashboard` não existem mais;
> o acompanhamento de projetos é público via `/acompanhamento`. Segurança: ver
> `docs/security-audit-2026-06.md`. Variáveis de ambiente novas: ver `.env.example`.

## Banco de dados (Supabase)
Tabelas: `categories`, `projects`, `clients`, `client_users`, `project_instances`, `presentations`, `project_metrics`
- Auth via `auth.users` (Supabase nativo)
- Roles: `admin` | `client` (campo `client_users.role`)
- Storage bucket: `project-images`

## Variáveis de ambiente (.env.local)
Lista completa e comentada em **`.env.example`** (mantenha em sincronia ao adicionar vars).
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=        # server-only (admin)
NEXT_PUBLIC_SITE_URL=             # domínio live (.com) — NÃO usar .com.br
NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=
NEXT_PUBLIC_WHATSAPP_NUMBER=      # opcional (tem fallback no código)
RESEND_API_KEY=                   # envio do formulário de leads
LEAD_NOTIFICATION_EMAIL=          # opcional (default contato@nucleocultural.com)
CRON_SECRET=                      # segredo do cron da Vercel (coleta de editais)
```

## Convenções
- Sempre usar `src/services/` para queries ao Supabase — nunca chamar `supabase` direto nos componentes
- Tipos em `src/types/index.ts`
- Componentes de UI em `src/components/`
- Idioma: português brasileiro
