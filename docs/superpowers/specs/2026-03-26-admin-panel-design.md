# Painel Admin — Design Spec

> **Projeto:** Nucleo Website — Fase 11
> **Data:** 2026-03-26
> **Status:** Aprovado

## Problema

Todas as páginas `/admin/*` são placeholders (`<div>Admin</div>`). Não há layout, navegação, serviços de mutação (CREATE/UPDATE/DELETE) ou formulários. O admin não consegue cadastrar projetos, clientes, instâncias nem apresentações.

## Objetivo

Implementar o painel admin completo com:
- Layout com sidebar de navegação fixa
- CRUD de projetos com upload de imagem
- Gerenciamento de instâncias por projeto
- Gerenciamento de apresentações por instância (com imagens e métricas)
- Listagem e cadastro de clientes

## Decisões de Design

- **Client Components**: formulários e interações usam `useState` + browser Supabase singleton (`@/lib/supabase`), consistente com login e dashboard existentes
- **Admin Layout separado**: `src/app/admin/layout.tsx` com sidebar — não herda o Header/Footer público
- **Instâncias dentro do projeto**: `/admin/projects/[id]` tem seção de instâncias abaixo do formulário de edição
- **Apresentações por instância**: `/admin/projects/[id]/presentations` tem seletor de instância, depois lista/formulário de apresentações da instância selecionada
- **`uploadImage` reutilizado**: da Fase 10 (`src/services/upload.ts`). Os valores `'projects'`, `'presentations'` e `'sponsors'` são subpastas dentro do bucket único `project-images`, não buckets separados.
- **Rotas `/admin/*` já protegidas**: pelo middleware da Fase 12 (`middleware.ts`). Nenhuma verificação adicional necessária nas páginas.

## Estrutura de Arquivos

### Novos arquivos de serviço

| Arquivo | Responsabilidade |
|---|---|
| `src/services/admin.ts` | CRUD de projetos, instâncias, clientes, categorias |
| `src/services/presentations.ts` | CRUD de apresentações, upsert de métricas |

### Layout e componentes

| Arquivo | Responsabilidade |
|---|---|
| `src/app/admin/layout.tsx` | Wrapper do admin: sidebar + área de conteúdo. Sem Header/Footer público. |
| `src/components/admin/AdminSidebar.tsx` | Sidebar fixa com links (Projetos, Clientes), email do usuário, botão logout |

### Páginas

| Arquivo | Rota | Conteúdo |
|---|---|---|
| `src/app/admin/page.tsx` | `/admin` | Overview: totais de projetos, instâncias, clientes |
| `src/app/admin/projects/page.tsx` | `/admin/projects` | Tabela de projetos com ações editar/excluir |
| `src/app/admin/projects/new/page.tsx` | `/admin/projects/new` | Formulário de criação de projeto |
| `src/app/admin/projects/[id]/page.tsx` | `/admin/projects/[id]` | Formulário de edição + seção de instâncias |
| `src/app/admin/projects/[id]/presentations/page.tsx` | `/admin/projects/[id]/presentations` | Seletor de instância + CRUD de apresentações |
| `src/app/admin/clients/page.tsx` | `/admin/clients` | Tabela de clientes + formulário de criação inline |

## Serviços — admin.ts

```typescript
// Projetos
getProjectById(id: string): Promise<Project | null>
getCategories(): Promise<Category[]>
createProject(data: ProjectFormData): Promise<Project>
updateProject(id: string, data: ProjectFormData): Promise<void>
deleteProject(id: string): Promise<void>

// Instâncias
getInstancesByProject(projectId: string): Promise<ProjectInstance[]>
createInstance(data: InstanceFormData): Promise<ProjectInstance>
// Nota: updateInstance fora do escopo V1 (sem UI de edição de instância)

// Clientes
getClients(): Promise<Client[]>
createClient(data: ClientFormData): Promise<Client>
```

**Reusar de `src/services/projects.ts`**: `getProjects()` — já busca projetos com categoria.

## Serviços — presentations.ts

```typescript
getPresentationsByInstance(instanceId: string): Promise<Presentation[]>
createPresentation(data: PresentationFormData): Promise<Presentation>
updatePresentation(id: string, data: PresentationFormData): Promise<void>
deletePresentation(id: string): Promise<void>
upsertMetrics(instanceId: string, data: MetricsFormData): Promise<void>
```

## Campos dos Formulários

### Projeto (criar/editar)
- `title` — texto obrigatório
- `slug` — auto-gerado a partir do título (editável)
- `description` — textarea
- `category_id` — select (lista de categorias)
- `cover_image` — upload de imagem via `uploadImage(file, 'projects')`
- `temporada` — texto (ex: "2024")
- `is_available` — toggle boolean

### Instância (criar dentro do projeto)
- `project_id` — injetado da URL (`/admin/projects/[id]`), não é campo visível
- `client_id` — select (lista de clientes)
- `sponsor_name` — texto
- `sponsor_logo` — upload via `uploadImage(file, 'sponsors')`
- `start_date` — date input
- `end_date` — date input
- `status` — select: 'running' | 'completed' | 'planned'

### Apresentação (criar/editar)
- `project_instance_id` — injetado do state da instância selecionada, não é campo visível
- `title` — texto
- `location_name` — texto
- `address` — texto
- `city` — texto
- `presentation_date` — date input
- `audience` — número
- `status` — select: 'scheduled' | 'completed' | 'rescheduled' | 'cancelled'
- `image` — upload via `uploadImage(file, 'presentations')`

### Métricas (upsert por instância — dentro da página de apresentações)
- `people_impacted` — número
- `cities_count` — número
- `presentations_count` — número inserido manualmente pelo admin (não auto-calculado)

### Cliente (criar)
- `name` — texto obrigatório
- `company` — texto
- `email` — texto email

## Layout do Admin

```
┌─────────────────────────────────────────────┐
│ SIDEBAR (180px, fundo #1a1a1a)              │ CONTEÚDO (flex-1, fundo #f8f9fa)
│                                             │
│ ⬡ Núcleo Admin                             │ [Breadcrumb]
│                                             │
│ 📁 Projetos          ←ativo→ bg #333       │ [Page title]  [Botão principal]
│ 👥 Clientes                                │
│                                             │ [Tabela ou formulário]
│                                             │
│ ─────────────────                           │
│ admin@email.com                             │
│ ← Sair                                     │
└─────────────────────────────────────────────┘
```

**Cores**: sidebar usa `--color-bg-dark (#1a1a1a)`, item ativo `#333`, texto links `#ccc`, brand `--color-primary (#95c13d)`.

## Slug Auto-gerado

```typescript
function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove acentos
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .trim()
}
```

## Dados Adicionais

### Página /admin (overview)
Chamar em paralelo: `getProjects()`, `getClients()`, `getInstancesByProject` não é viável globalmente — usar contagens diretas:
```typescript
// Counts via supabase
supabase.from('projects').select('id', { count: 'exact', head: true })
supabase.from('clients').select('id', { count: 'exact', head: true })
supabase.from('project_instances').select('id', { count: 'exact', head: true })
```

### Logout (AdminSidebar)
```typescript
await supabase.auth.signOut()
router.push('/login')
```

### Slug duplicado
Se `createProject` ou `updateProject` retornar erro com código `23505` (unique violation), exibir mensagem: "Esse slug já existe. Escolha outro título ou edite o slug manualmente."

## Tratamento de Erros

- Erros de mutação exibidos inline abaixo do formulário (não toast)
- Upload de imagem usa try/catch e exibe mensagem em português da `uploadImage()`
- Loading states: botões ficam `disabled` durante submissão

## O que NÃO está no escopo deste ciclo

- Deletar clientes
- Deletar instâncias
- Editor de texto rico (Tiptap — Fase 13)
- Paginação de tabelas (suficiente com scroll para o volume atual)
- Exportar dados
