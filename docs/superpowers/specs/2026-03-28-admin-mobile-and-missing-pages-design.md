# Design: Admin Mobile + Páginas Faltando

**Data:** 2026-03-28
**Status:** Aprovado

---

## Escopo

Duas frentes independentes:
1. Tornar o painel admin utilizável no mobile (sidebar colapsável + responsividade)
2. Criar páginas admin que estavam faltando (categorias, edição de cliente, vínculo de usuário, edição de instância)

---

## 1. Mobile Sidebar — Drawer com Hambúrguer

### Problema
`AdminLayout` é Server Component. `AdminSidebar` tem `width: 240px` fixo, sempre visível. No mobile, ocupa espaço crítico sem nenhum controle de visibilidade.

### Solução

**`AdminLayout`** vira Client Component com estado `sidebarOpen` (default `false`).

Comportamento por breakpoint:
- **Mobile (<768px):** sidebar oculta por padrão. Topbar fina (altura ~52px) com botão hambúrguer (☰) e título "Painel Admin". Ao clicar: sidebar desliza como drawer por cima do conteúdo com overlay escuro (`rgba(0,0,0,0.5)`) atrás.
- **Desktop (≥768px):** comportamento atual — sidebar sempre visível, sem topbar mobile, sem overlay.

**`AdminSidebar`** recebe props:
- `onClose: () => void` — chamado ao clicar em qualquer `NavItem` (fecha o drawer no mobile)
- Inclui botão "✕" no topo (visível apenas mobile) para fechar

Fechar drawer: clicar no overlay, clicar em qualquer link do nav, ou clicar no "✕".

Detecção de mobile: via `useIsMobile()` hook (escuta `resize`, threshold 768px).

---

## 2. Responsividade das Páginas Existentes

Todas as correções usam o hook `useIsMobile()` para ajustar inline styles dinamicamente. Não há mudança de estrutura.

| Página | Problema | Fix |
|--------|----------|-----|
| `/admin` | Grid `repeat(3, 1fr)` quebra | `repeat(auto-fit, minmax(140px, 1fr))` |
| `/admin/projects` | Tabela transborda | Envolver em `div` com `overflow-x: auto` |
| `/admin/clients` | Tabela transborda + form 3 colunas | `overflow-x: auto` + colapsar form para 1 coluna no mobile |
| `/admin/projects/[id]` | Grids de 2 colunas nos formulários | Colapsar para 1 coluna no mobile |
| `/admin/projects/[id]/presentations` | Grid métricas `repeat(3, 1fr)` + grid form 2 col | Colapsar ambos para 1 coluna no mobile |

---

## 3. Página: `/admin/categories`

### Funcionalidade
- Listar categorias existentes (nome, slug) em tabela
- Criar nova categoria: form inline com campo nome → slug gerado automaticamente (editável)
- Excluir categoria: `confirm()` + delete. Sem edição de slug (usado em URLs de projetos)
- Link "Categorias" adicionado ao nav da `AdminSidebar`

### Novos serviços (`src/services/admin.ts`)
```ts
createCategory(data: { name: string; slug: string }): Promise<Category>
deleteCategory(id: string): Promise<void>
```

`getCategories()` já existe.

---

## 4. Página: `/admin/clients/[id]`

### Funcionalidade

**Seção 1 — Editar dados do cliente:**
- Campos: nome, empresa, email
- Botão "Salvar"
- Botão "Excluir cliente" (rodapé, vermelho) com `confirm()` → redireciona para `/admin/clients`

**Seção 2 — Usuários vinculados:**
- Lista os registros de `client_users` para este cliente, mostrando `user_id` e role
- Para exibir o email: Server Action busca os usuários via service role key e retorna `{ user_id, email }[]`
- Botão "Desvincular" em cada linha → remove da tabela `client_users`

**Seção 3 — Vincular novo usuário (opção C):**
- Input de email + botão "Vincular"
- Server Action `linkClientUser(clientId, email)`:
  1. Usa `SUPABASE_SERVICE_ROLE_KEY` para chamar `supabase.auth.admin.listUsers()` e filtrar por email
  2. Se não encontrado: retorna erro "Usuário não encontrado. Peça para o cliente se cadastrar em /login primeiro."
  3. Se já vinculado: retorna erro "Usuário já está vinculado a este cliente."
  4. Se encontrado: insere `{ client_id, user_id, role: 'client' }` em `client_users`

### Mudanças em `/admin/clients`
- Cada linha da tabela ganha botão ✏️ → `/admin/clients/[id]`

### Novos serviços (`src/services/admin.ts`)
```ts
getClientById(id: string): Promise<Client | null>
updateClient(id: string, data: ClientFormData): Promise<void>
deleteClient(id: string): Promise<void>
getClientUsers(clientId: string): Promise<ClientUser[]>
unlinkClientUser(clientUserId: string): Promise<void>
```

### Nova Server Action
`src/app/actions/link-client-user.ts`
- Usa `SUPABASE_SERVICE_ROLE_KEY` (env var server-side, nunca exposta ao cliente)
- Retorna `{ success: true }` ou `{ error: string }`

### Nova variável de ambiente necessária
`SUPABASE_SERVICE_ROLE_KEY` em `.env.local` (sem prefixo `NEXT_PUBLIC_`)

---

## 5. Editar/Excluir Instância (dentro de `/admin/projects/[id]`)

### Funcionalidade
Cada instância na lista ganha dois botões novos:
- **✏️ Editar:** abre form inline de edição (mesmos campos do create: cliente, status, patrocinador, logo, datas). Salvar chama `updateInstance`.
- **🗑️ Excluir:** `confirm()` + `deleteInstance(id)` → remove da lista local

### Novos serviços (`src/services/admin.ts`)
```ts
updateInstance(id: string, data: Omit<InstanceFormData, 'project_id'>): Promise<ProjectInstance>
deleteInstance(id: string): Promise<void>
```

---

## Ordem de implementação sugerida

1. Hook `useIsMobile` (compartilhado por tudo)
2. `AdminLayout` + `AdminSidebar` — mobile drawer
3. Responsividade das páginas existentes
4. Serviços novos em `admin.ts`
5. `/admin/categories`
6. Instância edit/delete em `/admin/projects/[id]`
7. Server Action `link-client-user.ts`
8. `/admin/clients/[id]`
9. Botão editar na listagem `/admin/clients`
10. Sidebar: adicionar link Categorias

---

## Fora de escopo

- Editar slug de categoria (risco de quebrar URLs de projetos)
- Criar usuários novos via admin (opção A — fica para depois)
- Middleware de autenticação (Fase 12 do roadmap — separado)
- Páginas públicas (sem alteração)
