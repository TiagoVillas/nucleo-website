# Auditoria de Segurança — 2026-06-30

Revisão focada em Server Actions, autorização de rotas e dependências, após o site ganhar
área pública (formulário de leads) e ter a área admin em produção.

**Stack relevante:** Next.js (App Router) + Supabase (Auth + Postgres + RLS) + Vercel.
**Repositório:** privado (TiagoVillas/nucleo-website).

> ⚠️ Conceito-chave: **Server Actions (`'use server'`) são endpoints HTTP públicos.** Qualquer
> pessoa na internet pode invocá-los. Toda action que faz operação privilegiada **precisa
> verificar a identidade/role de quem chamou** — nunca confiar em "a UI só mostra pra admin".
> Além disso, `supabaseAdmin` usa a `service_role`, que **ignora o RLS** do Postgres.

## Resumo

| # | Severidade | Problema | Arquivo | Status |
|---|---|---|---|---|
| 1 | 🔴 Crítico | `addAdmin` sem autorização → escalonamento de privilégio | `src/app/actions/admin-users.ts` | ✅ Corrigido (`ae91e5a`) |
| 2 | 🔴 Alto | Cookie de role forjável no middleware | `middleware.ts` | ✅ Corrigido |
| 3 | 🔴 Alto | CVE de bypass de middleware no Next.js | `package.json` (next) | ✅ Corrigido (16.1.6→16.2.9) |
| 4 | 🟠 Médio | `updateClientSlug` sem autorização → adulteração | `src/app/actions/client-slugs.ts` | ✅ Corrigido |
| 5 | 🟠 Médio | `select('*')` expõe linhas inteiras em endpoints públicos | `src/app/actions/public-access.ts` | ✅ Corrigido (removido `clients.email`) |
| 6 | 🟡 Baixo | Formulário de leads sem rate limit | `src/app/actions/leads.ts` | ✅ Resolvido (throttle/IP + Vercel Firewall 10/60s, testado: 429) |
| 7 | 🟡 Baixo | `revalidatePublic` sem auth (DoS leve) | `src/app/actions/revalidate.ts` | ✅ Corrigido |
| 8 | 🟡 Baixo | Vulns transitivas do `npm audit` (esbuild, picomatch) | deps | 🟡 Aceito (monitorar) |

> **Status (2026-06-30):** 7 de 8 corrigidos; #8 aceito e em monitoramento. ✅ Login admin
> confirmado pós-bump do Next. ✅ Vercel Firewall ativo (regra de rate limit no `/patrocinadores`,
> 10 POSTs/60s por IP → 429, testado em produção). Auditoria encerrada.

---

## 1. 🔴 CRÍTICO — `addAdmin` sem autorização (escalonamento de privilégio)
**Arquivo:** `src/app/actions/admin-users.ts` (`addAdmin`, `getAdmins`)

A action `addAdmin(email)` insere um registro `client_users { role: 'admin' }` via `supabaseAdmin`
(ignora RLS) **sem verificar se quem está chamando já é admin**. Como Server Actions são públicos,
um usuário que se cadastre no `/login` e consiga invocar a action pode se tornar admin do sistema.

- **Impacto:** controle total do painel admin (gerenciar projetos, clientes, dados).
- **Caminho de exploração:** cadastrar conta → invocar `addAdmin` com o próprio e-mail → vira admin.
  A descoberta do ID da action é facilitada pelo item #2 (forjar o cookie pra carregar `/admin/admins`)
  e pelo fato de chunks `/_next/static/*` não passarem pelo middleware.
- **Correção:** criar helper `assertAdmin()` (lê a sessão via cookies server-side, confirma role no
  banco) e chamar no início de `addAdmin`, `getAdmins` e qualquer action de escrita admin.
- **Nota de bootstrap:** o primeiro admin deve ser criado manualmente no Supabase (SQL), já que a
  action passará a exigir um admin pré-existente.

## 2. 🔴 ALTO — Cookie de role forjável no middleware
**Arquivo:** `middleware.ts` (linhas ~47-74)

O middleware protege `/admin`, mas usa um atalho de cache: confia no cookie `x-user-role` no formato
`userId:admin` **sem assinatura/HMAC**. `httpOnly` impede leitura por JavaScript, mas **não impede o
próprio usuário** de definir o cookie via DevTools ou proxy. Um usuário autenticado não-admin pode
forjar `<seu-id>:admin` e passar pela checagem sem consultar o banco.

- **Impacto:** acesso às páginas `/admin/*` sem ser admin.
- **Correção:** não confiar no cookie para autorização. Opção simples (recomendada): **sempre
  consultar `client_users` no banco** a cada request de `/admin` (rota de baixíssimo tráfego). Opção
  alternativa: assinar o cookie com HMAC usando um segredo do servidor.

## 3. 🔴 ALTO — CVE de bypass de middleware no Next.js
**Origem:** `npm audit` — GHSA-26hh-7cqf-hhc6 (Middleware/Proxy bypass via segment-prefetch no App Router).

Como **toda** a proteção do `/admin` depende do middleware, um bypass conhecido é grave.

- **Correção:** atualizar o Next.js para a versão corrigida (`npm update next` / ajustar versão no
  `package.json`) e **rodar o build** pra confirmar que nada quebrou.

## 4. 🟠 MÉDIO — `updateClientSlug` sem autorização
**Arquivo:** `src/app/actions/client-slugs.ts`

Altera o `slug` de **qualquer** cliente (dado um `clientId`) via `supabaseAdmin`, sem checar admin.
Permite adulterar/sequestrar slugs e quebrar links de dashboards públicos.

- **Correção:** chamar `assertAdmin()` no início da action.

## 5. 🟠 MÉDIO — Exposição de dados em endpoints públicos (`select('*')`)
**Arquivo:** `src/app/actions/public-access.ts`

As actions públicas (`getPublicDashboard`, `getPublicInstance`, `getPublicTrackingOverview`,
`getPublicInstanceById`) fazem `select('*')` em `clients`, `project_instances`, `project_metrics` e
`presentations` e devolvem a **linha inteira** pra qualquer um com o slug ou UUID da instância.

- **Impacto:** se essas tabelas tiverem colunas sensíveis (contato, valores, notas internas), elas
  vazam publicamente.
- **Correção:** revisar o schema dessas tabelas e trocar `select('*')` por listas explícitas só com
  os campos exibidos publicamente. (Requer conhecer as colunas — ver `sql-idea.md`.)

## 6. 🟡 BAIXO — Formulário de leads sem rate limit
**Arquivo:** `src/app/actions/leads.ts`

`submitLead` é público e só tem honeypot. Pode ser scriptado pra floodar `contato@nucleocultural.com`
e queimar a cota do Resend.

- **Correção:** rate limit por IP. Em serverless, o ideal é um store compartilhado (ex.: Upstash
  Redis) ou usar a proteção/Firewall da Vercel. Mínimo viável: limitar por IP + reforçar honeypot.

## 7. 🟡 BAIXO — `revalidatePublic` sem auth
**Arquivo:** `src/app/actions/revalidate.ts`

Permite que qualquer um dispare revalidação de cache repetidamente (DoS leve / custo de origem).

- **Correção:** exigir admin (ou um token secreto) — pode entrar junto com o `assertAdmin()`.

## 8. 🟡 BAIXO — Vulnerabilidades transitivas (`npm audit`)
Após o bump do Next (#3), restam ~11 advisories, **todos transitivos de ferramentas** e de baixo
impacto real em produção:
- **postcss** — embutido no `next`. ⚠️ `npm audit fix --force` quer **rebaixar o next pra 9.3.3**
  (breaking, reintroduziria tudo) — **NÃO fazer**. Aguardar patch do next.
- **esbuild** — só afeta o dev server no Windows (não roda em produção).
- **picomatch / brace-expansion** — ReDoS/DoS transitivos em ferramentas de build.

- **Correção:** monitorar; aplicar só fixes não-disruptivos. Não rodar `audit fix --force`.

---

## Ordem de remediação combinada
1. **#1** `assertAdmin()` + fechar `addAdmin` / `updateClientSlug` / `getAdmins` (#4 junto).
2. **#2** middleware — checar role no banco (parar de confiar no cookie).
3. **#3** atualizar Next.js + build de verificação.
4. **#5** tighten `select('*')` (precisa revisar colunas sensíveis).
5. **#6 / #7 / #8** rate limit, auth no revalidate, `npm audit fix`.

> Trabalhar **um item por vez**, com build/verificação a cada passo, pra não trancar o admin pra fora.
