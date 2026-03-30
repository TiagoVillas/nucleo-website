# Admin Panel — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar o painel admin completo com layout sidebar, CRUD de projetos/instâncias/apresentações/clientes e upload de imagens.

**Architecture:** Client Components com browser Supabase singleton (`@/lib/supabase`). Admin layout separado do público via `src/app/admin/layout.tsx`. Serviços de mutação em `admin.ts` e `presentations.ts`. Rotas já protegidas pelo middleware da Fase 12.

**Tech Stack:** Next.js 16 App Router, TypeScript, Supabase JS 2.99, `uploadImage` de `@/services/upload.ts`

---

## File Map

| Arquivo | Ação | Responsabilidade |
|---|---|---|
| `src/utils/slug.ts` | CRIAR | Função `generateSlug` para auto-gerar slugs de projetos |
| `src/services/admin.ts` | CRIAR | CRUD projetos, instâncias, clientes, categorias |
| `src/services/presentations.ts` | CRIAR | CRUD apresentações + upsert métricas |
| `src/app/admin/layout.tsx` | MODIFICAR | Wrapper com sidebar (substituir placeholder) |
| `src/components/admin/AdminSidebar.tsx` | CRIAR | Sidebar fixa com nav + logout |
| `src/app/admin/page.tsx` | MODIFICAR | Overview com contagens |
| `src/app/admin/projects/page.tsx` | MODIFICAR | Tabela de projetos |
| `src/app/admin/projects/new/page.tsx` | MODIFICAR | Formulário de criação |
| `src/app/admin/projects/[id]/page.tsx` | MODIFICAR | Edição + instâncias |
| `src/app/admin/projects/[id]/presentations/page.tsx` | MODIFICAR | Seletor de instância + CRUD apresentações |
| `src/app/admin/clients/page.tsx` | MODIFICAR | Lista + formulário de cliente |

**Reusar existente:**
- `src/services/projects.ts` → `getProjects()` na lista de projetos do admin
- `src/services/upload.ts` → `uploadImage(file, folder)` nos formulários

---

## Task 1: Camada de serviços + utils

**Files:**
- Create: `src/utils/slug.ts`
- Create: `src/services/admin.ts`
- Create: `src/services/presentations.ts`

- [ ] **Step 1: Criar `src/utils/slug.ts`**

```typescript
export function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .trim()
}
```

- [ ] **Step 2: Criar `src/services/admin.ts`**

```typescript
import { supabase } from '@/lib/supabase'
import type { Project, ProjectInstance, Client, Category } from '@/types'

export type ProjectFormData = {
  title: string
  slug: string
  description: string | null
  category_id: string | null
  cover_image: string | null
  temporada: string | null
  is_available: boolean
}

export type InstanceFormData = {
  project_id: string
  client_id: string
  sponsor_name: string | null
  sponsor_logo: string | null
  start_date: string | null
  end_date: string | null
  status: 'running' | 'completed' | 'planned'
}

export type ClientFormData = {
  name: string
  company: string | null
  email: string | null
}

export async function getProjectById(id: string): Promise<Project | null> {
  const { data } = await supabase
    .from('projects')
    .select('*, category:categories(*)')
    .eq('id', id)
    .single()
  return data
}

export async function getCategories(): Promise<Category[]> {
  const { data } = await supabase
    .from('categories')
    .select('*')
    .order('name')
  return data ?? []
}

export async function createProject(data: ProjectFormData): Promise<Project> {
  const { data: project, error } = await supabase
    .from('projects')
    .insert(data)
    .select()
    .single()
  if (error) throw new Error(error.message)
  return project
}

export async function updateProject(id: string, data: ProjectFormData): Promise<void> {
  const { error } = await supabase
    .from('projects')
    .update(data)
    .eq('id', id)
  if (error) throw new Error(error.message)
}

export async function deleteProject(id: string): Promise<void> {
  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('id', id)
  if (error) throw new Error(error.message)
}

export async function getInstancesByProject(projectId: string): Promise<ProjectInstance[]> {
  const { data } = await supabase
    .from('project_instances')
    .select('*, client:clients(*)')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false })
  return data ?? []
}

export async function createInstance(data: InstanceFormData): Promise<ProjectInstance> {
  const { data: instance, error } = await supabase
    .from('project_instances')
    .insert(data)
    .select('*, client:clients(*)')
    .single()
  if (error) throw new Error(error.message)
  return instance
}

export async function getClients(): Promise<Client[]> {
  const { data } = await supabase
    .from('clients')
    .select('*')
    .order('name')
  return data ?? []
}

export async function createClient(data: ClientFormData): Promise<Client> {
  const { data: client, error } = await supabase
    .from('clients')
    .insert(data)
    .select()
    .single()
  if (error) throw new Error(error.message)
  return client
}
```

- [ ] **Step 3: Criar `src/services/presentations.ts`**

```typescript
import { supabase } from '@/lib/supabase'
import type { Presentation } from '@/types'

export type PresentationFormData = {
  project_instance_id: string
  title: string | null
  location_name: string | null
  address: string | null
  city: string | null
  presentation_date: string | null
  audience: number | null
  status: 'scheduled' | 'completed' | 'rescheduled' | 'cancelled'
  image: string | null
}

export type MetricsFormData = {
  people_impacted: number
  cities_count: number
  presentations_count: number
}

export async function getPresentationsByInstance(instanceId: string): Promise<Presentation[]> {
  const { data } = await supabase
    .from('presentations')
    .select('*')
    .eq('project_instance_id', instanceId)
    .order('presentation_date', { ascending: false })
  return data ?? []
}

export async function createPresentation(data: PresentationFormData): Promise<Presentation> {
  const { data: presentation, error } = await supabase
    .from('presentations')
    .insert(data)
    .select()
    .single()
  if (error) throw new Error(error.message)
  return presentation
}

export async function updatePresentation(id: string, data: PresentationFormData): Promise<void> {
  const { error } = await supabase
    .from('presentations')
    .update(data)
    .eq('id', id)
  if (error) throw new Error(error.message)
}

export async function deletePresentation(id: string): Promise<void> {
  const { error } = await supabase
    .from('presentations')
    .delete()
    .eq('id', id)
  if (error) throw new Error(error.message)
}

export async function getMetricsByInstance(instanceId: string): Promise<MetricsFormData | null> {
  const { data } = await supabase
    .from('project_metrics')
    .select('people_impacted, cities_count, presentations_count')
    .eq('project_instance_id', instanceId)
    .single()
  return data ?? null
}

export async function upsertMetrics(instanceId: string, data: MetricsFormData): Promise<void> {
  const { error } = await supabase
    .from('project_metrics')
    .upsert(
      { project_instance_id: instanceId, ...data, updated_at: new Date().toISOString() },
      { onConflict: 'project_instance_id' }
    )
  if (error) throw new Error(error.message)
}
```

- [ ] **Step 4: Verificar TypeScript**

```bash
cd /Users/tvillas/Documents/MyPROJECTS/nucleo-website/website
npx tsc --noEmit
```

Expected: zero erros.

- [ ] **Step 5: Commit**

```bash
git add src/utils/slug.ts src/services/admin.ts src/services/presentations.ts
git commit -m "feat: add admin and presentations service layer"
```

---

## Task 2: Admin Layout + AdminSidebar

**Files:**
- Create: `src/components/admin/AdminSidebar.tsx`
- Modify: `src/app/admin/layout.tsx`

- [ ] **Step 1: Criar `src/components/admin/AdminSidebar.tsx`**

```typescript
'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function AdminSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const [email, setEmail] = useState('')

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user?.email) setEmail(user.email)
    })
  }, [])

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const linkStyle = (path: string): React.CSSProperties => ({
    padding: '6px 10px',
    borderRadius: 4,
    background: pathname.startsWith(path) ? '#333' : 'transparent',
    color: pathname.startsWith(path) ? 'white' : '#ccc',
    textDecoration: 'none',
    display: 'flex',
    gap: 6,
    fontSize: 14,
  })

  return (
    <aside style={{
      width: 180,
      background: '#1a1a1a',
      color: '#ccc',
      padding: '16px 12px',
      display: 'flex',
      flexDirection: 'column',
      gap: 4,
      minHeight: '100vh',
      flexShrink: 0,
    }}>
      <div style={{ color: '#95c13d', fontWeight: 700, fontSize: 14, marginBottom: 16, letterSpacing: 0.5 }}>
        ⬡ Núcleo Admin
      </div>

      <Link href="/admin/projects" style={linkStyle('/admin/projects')}>
        📁 Projetos
      </Link>
      <Link href="/admin/clients" style={linkStyle('/admin/clients')}>
        👥 Clientes
      </Link>

      <div style={{ marginTop: 'auto', borderTop: '1px solid #333', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ color: '#888', fontSize: 11, padding: '4px 10px', wordBreak: 'break-all' }}>
          {email}
        </span>
        <button
          onClick={handleLogout}
          style={{ padding: '6px 10px', color: '#888', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: 14 }}
        >
          ← Sair
        </button>
      </div>
    </aside>
  )
}
```

- [ ] **Step 2: Substituir `src/app/admin/layout.tsx`**

```typescript
import AdminSidebar from '@/components/admin/AdminSidebar'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <AdminSidebar />
      <main style={{ flex: 1, background: '#f8f9fa', padding: 24, overflowY: 'auto' }}>
        {children}
      </main>
    </div>
  )
}
```

**Nota:** O layout do admin não deve exportar `metadata` (não é um Server Component com dados). Não importar nem usar `ConditionalHeader`/`ConditionalFooter` — o admin tem layout próprio.

- [ ] **Step 3: Verificar TypeScript**

```bash
npx tsc --noEmit
```

Expected: zero erros.

- [ ] **Step 4: Testar no browser**

Iniciar `npm run dev`, navegar para `http://localhost:3000/admin/projects` (logado como admin). Verificar:
- Sidebar aparece à esquerda com fundo `#1a1a1a`
- Links "📁 Projetos" e "👥 Clientes" visíveis
- Email do usuário e botão "← Sair" no rodapé da sidebar
- "📁 Projetos" destaca com `background: #333` quando em `/admin/projects`

- [ ] **Step 5: Commit**

```bash
git add src/components/admin/AdminSidebar.tsx src/app/admin/layout.tsx
git commit -m "feat: add admin layout with sidebar navigation"
```

---

## Task 3: Página /admin (overview)

**Files:**
- Modify: `src/app/admin/page.tsx`

- [ ] **Step 1: Substituir `src/app/admin/page.tsx`**

```typescript
'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'

export default function AdminPage() {
  const [counts, setCounts] = useState({ projects: 0, instances: 0, clients: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchCounts() {
      const [p, i, c] = await Promise.all([
        supabase.from('projects').select('id', { count: 'exact', head: true }),
        supabase.from('project_instances').select('id', { count: 'exact', head: true }),
        supabase.from('clients').select('id', { count: 'exact', head: true }),
      ])
      setCounts({
        projects: p.count ?? 0,
        instances: i.count ?? 0,
        clients: c.count ?? 0,
      })
      setLoading(false)
    }
    fetchCounts()
  }, [])

  const card = (value: number, label: string, href: string) => (
    <Link href={href} style={{ textDecoration: 'none' }}>
      <div style={{ background: 'white', borderRadius: 8, padding: 24, border: '1px solid #e0e0e0', cursor: 'pointer' }}>
        <div style={{ fontSize: 36, fontWeight: 700, color: '#95c13d' }}>{loading ? '—' : value}</div>
        <div style={{ color: '#555', marginTop: 4, fontSize: 14 }}>{label}</div>
      </div>
    </Link>
  )

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a', marginBottom: 24 }}>Dashboard</h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
        {card(counts.projects, 'Projetos', '/admin/projects')}
        {card(counts.instances, 'Instâncias', '/admin/projects')}
        {card(counts.clients, 'Clientes', '/admin/clients')}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verificar TypeScript**

```bash
npx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add src/app/admin/page.tsx
git commit -m "feat: add admin overview page with project/instance/client counts"
```

---

## Task 4: /admin/projects — lista de projetos

**Files:**
- Modify: `src/app/admin/projects/page.tsx`

- [ ] **Step 1: Substituir `src/app/admin/projects/page.tsx`**

```typescript
'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { getProjects } from '@/services/projects'
import { deleteProject } from '@/services/admin'
import type { Project } from '@/types'

export default function AdminProjectsPage() {
  const router = useRouter()
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getProjects().then((data) => {
      setProjects(data)
      setLoading(false)
    })
  }, [])

  async function handleDelete(id: string, title: string) {
    if (!confirm(`Excluir o projeto "${title}"? Esta ação não pode ser desfeita.`)) return
    try {
      await deleteProject(id)
      setProjects((prev) => prev.filter((p) => p.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir projeto.')
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a' }}>Projetos</h1>
        <Link href="/admin/projects/new" style={{ background: '#95c13d', color: 'white', padding: '8px 16px', borderRadius: 6, textDecoration: 'none', fontWeight: 600, fontSize: 14 }}>
          + Novo Projeto
        </Link>
      </div>

      {error && <p style={{ color: '#e53e3e', marginBottom: 16 }}>{error}</p>}

      {loading ? (
        <p style={{ color: '#555' }}>Carregando...</p>
      ) : (
        <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ background: '#f8f9fa', borderBottom: '1px solid #e0e0e0' }}>
                <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Título</th>
                <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Categoria</th>
                <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Status</th>
                <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {projects.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ padding: '20px 16px', color: '#888', textAlign: 'center' }}>
                    Nenhum projeto cadastrado.
                  </td>
                </tr>
              )}
              {projects.map((project) => (
                <tr key={project.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                  <td style={{ padding: '12px 16px', fontWeight: 500, color: '#1a1a1a' }}>{project.title}</td>
                  <td style={{ padding: '12px 16px', color: '#555' }}>{project.category?.name ?? '—'}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{
                      background: project.is_available ? '#eef4e1' : '#f0f0f0',
                      color: project.is_available ? '#7aa832' : '#888',
                      padding: '2px 10px',
                      borderRadius: 10,
                      fontSize: 12,
                    }}>
                      {project.is_available ? 'Disponível' : 'Esgotado'}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', gap: 12 }}>
                      <button
                        onClick={() => router.push(`/admin/projects/${project.id}`)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#555', fontSize: 16 }}
                        title="Editar"
                      >✏️</button>
                      <button
                        onClick={() => handleDelete(project.id, project.title)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#e53e3e', fontSize: 16 }}
                        title="Excluir"
                      >🗑️</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Verificar TypeScript**

```bash
npx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add src/app/admin/projects/page.tsx
git commit -m "feat: add admin projects list page"
```

---

## Task 5: /admin/projects/new — criar projeto

**Files:**
- Modify: `src/app/admin/projects/new/page.tsx`

- [ ] **Step 1: Substituir `src/app/admin/projects/new/page.tsx`**

```typescript
'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createProject, getCategories } from '@/services/admin'
import { uploadImage } from '@/services/upload'
import { generateSlug } from '@/utils/slug'
import type { Category } from '@/types'

export default function NewProjectPage() {
  const router = useRouter()
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    title: '',
    slug: '',
    description: '',
    category_id: '',
    cover_image: '',
    temporada: '',
    is_available: true,
  })
  const [imageFile, setImageFile] = useState<File | null>(null)

  useEffect(() => {
    getCategories().then(setCategories)
  }, [])

  function handleTitleChange(title: string) {
    setForm((prev) => ({ ...prev, title, slug: generateSlug(title) }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.title.trim()) { setError('Título é obrigatório.'); return }
    setLoading(true)
    setError('')
    try {
      let cover_image = form.cover_image
      if (imageFile) {
        cover_image = await uploadImage(imageFile, 'projects')
      }
      await createProject({
        title: form.title,
        slug: form.slug,
        description: form.description || null,
        category_id: form.category_id || null,
        cover_image: cover_image || null,
        temporada: form.temporada || null,
        is_available: form.is_available,
      })
      router.push('/admin/projects')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao criar projeto.'
      if (msg.includes('23505')) {
        setError('Esse slug já existe. Escolha outro título ou edite o slug manualmente.')
      } else {
        setError(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  const inputStyle: React.CSSProperties = { width: '100%', padding: '8px 12px', border: '1px solid #ddd', borderRadius: 6, fontSize: 14, boxSizing: 'border-box' }
  const labelStyle: React.CSSProperties = { display: 'block', fontSize: 13, color: '#555', marginBottom: 4, fontWeight: 500 }

  return (
    <div style={{ maxWidth: 640 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <button onClick={() => router.push('/admin/projects')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#555', fontSize: 20 }}>←</button>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a' }}>Novo Projeto</h1>
      </div>

      <form onSubmit={handleSubmit} style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label style={labelStyle}>Título *</label>
          <input style={inputStyle} value={form.title} onChange={(e) => handleTitleChange(e.target.value)} required />
        </div>

        <div>
          <label style={labelStyle}>Slug</label>
          <input style={inputStyle} value={form.slug} onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))} />
        </div>

        <div>
          <label style={labelStyle}>Descrição</label>
          <textarea style={{ ...inputStyle, minHeight: 80, resize: 'vertical' }} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div>
            <label style={labelStyle}>Categoria</label>
            <select style={inputStyle} value={form.category_id} onChange={(e) => setForm((p) => ({ ...p, category_id: e.target.value }))}>
              <option value="">Selecionar...</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Temporada</label>
            <input style={inputStyle} placeholder="ex: 2024" value={form.temporada} onChange={(e) => setForm((p) => ({ ...p, temporada: e.target.value }))} />
          </div>
        </div>

        <div>
          <label style={labelStyle}>Imagem de Capa</label>
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setImageFile(e.target.files?.[0] ?? null)} style={{ fontSize: 14 }} />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <label style={{ ...labelStyle, marginBottom: 0 }}>Disponível</label>
          <button
            type="button"
            onClick={() => setForm((p) => ({ ...p, is_available: !p.is_available }))}
            style={{ padding: '4px 14px', borderRadius: 10, border: 'none', cursor: 'pointer', background: form.is_available ? '#95c13d' : '#e0e0e0', color: form.is_available ? 'white' : '#555', fontWeight: 600, fontSize: 13 }}
          >
            {form.is_available ? 'Sim' : 'Não'}
          </button>
        </div>

        {error && <p style={{ color: '#e53e3e', fontSize: 13 }}>{error}</p>}

        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
          <button type="button" onClick={() => router.push('/admin/projects')} style={{ padding: '8px 20px', borderRadius: 6, border: '1px solid #ddd', background: 'white', cursor: 'pointer', fontSize: 14 }}>Cancelar</button>
          <button type="submit" disabled={loading} style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: loading ? '#aaa' : '#95c13d', color: 'white', cursor: loading ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}>
            {loading ? 'Salvando...' : 'Criar Projeto'}
          </button>
        </div>
      </form>
    </div>
  )
}
```

- [ ] **Step 2: Verificar TypeScript**

```bash
npx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add src/app/admin/projects/new/page.tsx
git commit -m "feat: add new project form with image upload and slug generation"
```

---

## Task 6: /admin/projects/[id] — editar projeto + instâncias

**Files:**
- Modify: `src/app/admin/projects/[id]/page.tsx`

- [ ] **Step 1: Substituir `src/app/admin/projects/[id]/page.tsx`**

```typescript
'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { getProjectById, getCategories, updateProject, getInstancesByProject, createInstance, getClients } from '@/services/admin'
import { uploadImage } from '@/services/upload'
import { generateSlug } from '@/utils/slug'
import type { Project, Category, ProjectInstance, Client } from '@/types'
import type { ProjectFormData, InstanceFormData } from '@/services/admin'

export default function EditProjectPage() {
  const router = useRouter()
  const params = useParams()
  const projectId = params.id as string

  const [project, setProject] = useState<Project | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [instances, setInstances] = useState<ProjectInstance[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [loadingPage, setLoadingPage] = useState(true)
  const [savingProject, setSavingProject] = useState(false)
  const [savingInstance, setSavingInstance] = useState(false)
  const [projectError, setProjectError] = useState('')
  const [projectSuccess, setProjectSuccess] = useState('')
  const [instanceError, setInstanceError] = useState('')
  const [showInstanceForm, setShowInstanceForm] = useState(false)
  const [imageFile, setImageFile] = useState<File | null>(null)

  const [form, setForm] = useState<Omit<ProjectFormData, 'cover_image'> & { cover_image: string }>({
    title: '', slug: '', description: '', category_id: '', cover_image: '', temporada: '', is_available: true,
  })

  const [instanceForm, setInstanceForm] = useState<Omit<InstanceFormData, 'project_id'>>({
    client_id: '', sponsor_name: '', sponsor_logo: null, start_date: '', end_date: '', status: 'planned',
  })
  const [sponsorLogoFile, setSponsorLogoFile] = useState<File | null>(null)

  useEffect(() => {
    async function load() {
      const [p, cats, insts, cls] = await Promise.all([
        getProjectById(projectId),
        getCategories(),
        getInstancesByProject(projectId),
        getClients(),
      ])
      if (p) {
        setProject(p)
        setForm({ title: p.title, slug: p.slug, description: p.description ?? '', category_id: p.category_id ?? '', cover_image: p.cover_image ?? '', temporada: p.temporada ?? '', is_available: p.is_available })
      }
      setCategories(cats)
      setInstances(insts)
      setClients(cls)
      setLoadingPage(false)
    }
    load()
  }, [projectId])

  async function handleSaveProject(e: React.FormEvent) {
    e.preventDefault()
    setSavingProject(true)
    setProjectError('')
    setProjectSuccess('')
    try {
      let cover_image = form.cover_image
      if (imageFile) cover_image = await uploadImage(imageFile, 'projects')
      await updateProject(projectId, { ...form, cover_image: cover_image || null, description: form.description || null, category_id: form.category_id || null, temporada: form.temporada || null })
      setProjectError('')
      setProjectSuccess('Projeto salvo com sucesso!')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar.'
      setProjectError(msg.includes('23505') ? 'Esse slug já existe.' : msg)
    } finally {
      setSavingProject(false)
    }
  }

  async function handleCreateInstance(e: React.FormEvent) {
    e.preventDefault()
    if (!instanceForm.client_id) { setInstanceError('Selecione um cliente.'); return }
    setSavingInstance(true)
    setInstanceError('')
    try {
      let sponsor_logo = instanceForm.sponsor_logo
      if (sponsorLogoFile) sponsor_logo = await uploadImage(sponsorLogoFile, 'sponsors')
      const inst = await createInstance({ project_id: projectId, ...instanceForm, sponsor_logo, start_date: instanceForm.start_date || null, end_date: instanceForm.end_date || null, sponsor_name: instanceForm.sponsor_name || null })
      setInstances((prev) => [inst, ...prev])
      setShowInstanceForm(false)
      setInstanceForm({ client_id: '', sponsor_name: '', sponsor_logo: null, start_date: '', end_date: '', status: 'planned' })
      setSponsorLogoFile(null)
    } catch (err) {
      setInstanceError(err instanceof Error ? err.message : 'Erro ao criar instância.')
    } finally {
      setSavingInstance(false)
    }
  }

  if (loadingPage) return <p style={{ color: '#555' }}>Carregando...</p>
  if (!project) return <p style={{ color: '#e53e3e' }}>Projeto não encontrado.</p>

  const inputStyle: React.CSSProperties = { width: '100%', padding: '8px 12px', border: '1px solid #ddd', borderRadius: 6, fontSize: 14, boxSizing: 'border-box' }
  const labelStyle: React.CSSProperties = { display: 'block', fontSize: 13, color: '#555', marginBottom: 4, fontWeight: 500 }

  const statusLabels: Record<string, string> = { running: 'Em execução', completed: 'Concluída', planned: 'Planejada' }

  return (
    <div style={{ maxWidth: 700 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <button onClick={() => router.push('/admin/projects')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#555', fontSize: 20 }}>←</button>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a' }}>Editar Projeto</h1>
      </div>

      {/* Formulário do projeto */}
      <form onSubmit={handleSaveProject} style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 24, display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, color: '#1a1a1a', margin: 0 }}>Dados do Projeto</h2>

        <div>
          <label style={labelStyle}>Título *</label>
          <input style={inputStyle} value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value, slug: generateSlug(e.target.value) }))} required />
        </div>

        <div>
          <label style={labelStyle}>Slug</label>
          <input style={inputStyle} value={form.slug} onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))} />
        </div>

        <div>
          <label style={labelStyle}>Descrição</label>
          <textarea style={{ ...inputStyle, minHeight: 80, resize: 'vertical' }} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div>
            <label style={labelStyle}>Categoria</label>
            <select style={inputStyle} value={form.category_id} onChange={(e) => setForm((p) => ({ ...p, category_id: e.target.value }))}>
              <option value="">Selecionar...</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Temporada</label>
            <input style={inputStyle} value={form.temporada} onChange={(e) => setForm((p) => ({ ...p, temporada: e.target.value }))} />
          </div>
        </div>

        <div>
          <label style={labelStyle}>Imagem de Capa</label>
          {form.cover_image && <img src={form.cover_image} alt="Capa atual" style={{ height: 60, borderRadius: 4, marginBottom: 8, display: 'block' }} />}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setImageFile(e.target.files?.[0] ?? null)} style={{ fontSize: 14 }} />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <label style={{ ...labelStyle, marginBottom: 0 }}>Disponível</label>
          <button type="button" onClick={() => setForm((p) => ({ ...p, is_available: !p.is_available }))} style={{ padding: '4px 14px', borderRadius: 10, border: 'none', cursor: 'pointer', background: form.is_available ? '#95c13d' : '#e0e0e0', color: form.is_available ? 'white' : '#555', fontWeight: 600, fontSize: 13 }}>
            {form.is_available ? 'Sim' : 'Não'}
          </button>
        </div>

        {projectError && <p style={{ color: '#e53e3e', fontSize: 13 }}>{projectError}</p>}

        {projectSuccess && <p style={{ color: '#95c13d', fontSize: 13, marginBottom: 8 }}>{projectSuccess}</p>}
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" disabled={savingProject} style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: savingProject ? '#aaa' : '#95c13d', color: 'white', cursor: savingProject ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}>
            {savingProject ? 'Salvando...' : 'Salvar Projeto'}
          </button>
        </div>
      </form>

      {/* Seção de instâncias */}
      <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: '#1a1a1a', margin: 0 }}>Instâncias</h2>
          <button onClick={() => setShowInstanceForm((v) => !v)} style={{ padding: '6px 14px', borderRadius: 6, border: 'none', background: '#1a1a1a', color: 'white', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
            {showInstanceForm ? '✕ Cancelar' : '+ Nova Instância'}
          </button>
        </div>

        {showInstanceForm && (
          <form onSubmit={handleCreateInstance} style={{ background: '#f8f9fa', borderRadius: 6, padding: 16, marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={labelStyle}>Cliente *</label>
                <select style={inputStyle} value={instanceForm.client_id} onChange={(e) => setInstanceForm((p) => ({ ...p, client_id: e.target.value }))} required>
                  <option value="">Selecionar...</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Status</label>
                <select style={inputStyle} value={instanceForm.status} onChange={(e) => setInstanceForm((p) => ({ ...p, status: e.target.value as InstanceFormData['status'] }))}>
                  <option value="planned">Planejada</option>
                  <option value="running">Em execução</option>
                  <option value="completed">Concluída</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Patrocinador</label>
                <input style={inputStyle} value={instanceForm.sponsor_name ?? ''} onChange={(e) => setInstanceForm((p) => ({ ...p, sponsor_name: e.target.value }))} />
              </div>
              <div>
                <label style={labelStyle}>Logo do Patrocinador</label>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setSponsorLogoFile(e.target.files?.[0] ?? null)} style={{ fontSize: 13 }} />
              </div>
              <div>
                <label style={labelStyle}>Data Início</label>
                <input type="date" style={inputStyle} value={instanceForm.start_date ?? ''} onChange={(e) => setInstanceForm((p) => ({ ...p, start_date: e.target.value }))} />
              </div>
              <div>
                <label style={labelStyle}>Data Fim</label>
                <input type="date" style={inputStyle} value={instanceForm.end_date ?? ''} onChange={(e) => setInstanceForm((p) => ({ ...p, end_date: e.target.value }))} />
              </div>
            </div>
            {instanceError && <p style={{ color: '#e53e3e', fontSize: 13 }}>{instanceError}</p>}
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" disabled={savingInstance} style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: savingInstance ? '#aaa' : '#95c13d', color: 'white', cursor: savingInstance ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}>
                {savingInstance ? 'Criando...' : 'Criar Instância'}
              </button>
            </div>
          </form>
        )}

        {instances.length === 0 ? (
          <p style={{ color: '#888', fontSize: 14 }}>Nenhuma instância criada.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {instances.map((inst) => (
              <div key={inst.id} style={{ background: '#f8f9fa', borderRadius: 6, padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14, color: '#1a1a1a' }}>
                    {inst.sponsor_name ?? 'Sem patrocinador'} — {inst.client?.name ?? ''}
                  </div>
                  <div style={{ color: '#888', fontSize: 12, marginTop: 2 }}>
                    {statusLabels[inst.status]} · {inst.start_date ?? '?'} → {inst.end_date ?? '?'}
                  </div>
                </div>
                <Link href={`/admin/projects/${projectId}/presentations?instance=${inst.id}`} style={{ color: '#95c13d', fontWeight: 600, fontSize: 13, textDecoration: 'none' }}>
                  Ver apresentações →
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verificar TypeScript**

```bash
npx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add "src/app/admin/projects/[id]/page.tsx"
git commit -m "feat: add project edit page with instance management"
```

---

## Task 7: /admin/projects/[id]/presentations

**Files:**
- Modify: `src/app/admin/projects/[id]/presentations/page.tsx`

- [ ] **Step 1: Substituir `src/app/admin/projects/[id]/presentations/page.tsx`**

```typescript
'use client'

import { useEffect, useState } from 'react'
import { useParams, useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { getInstancesByProject } from '@/services/admin'
import { getPresentationsByInstance, getMetricsByInstance, createPresentation, updatePresentation, deletePresentation, upsertMetrics } from '@/services/presentations'
import { uploadImage } from '@/services/upload'
import type { ProjectInstance, Presentation } from '@/types'
import type { PresentationFormData, MetricsFormData } from '@/services/presentations'

const STATUS_LABELS: Record<string, string> = {
  scheduled: 'Agendada', completed: 'Realizada', rescheduled: 'Remarcada', cancelled: 'Cancelada',
}

const emptyForm = (): Omit<PresentationFormData, 'project_instance_id'> => ({
  title: null, location_name: null, address: null, city: null,
  presentation_date: null, audience: null, status: 'scheduled', image: null,
})

export default function PresentationsPage() {
  const params = useParams()
  const searchParams = useSearchParams()
  const router = useRouter()
  const projectId = params.id as string
  const preselectedInstance = searchParams.get('instance')

  const [instances, setInstances] = useState<ProjectInstance[]>([])
  const [selectedInstanceId, setSelectedInstanceId] = useState(preselectedInstance ?? '')
  const [presentations, setPresentations] = useState<Presentation[]>([])
  const [loadingPage, setLoadingPage] = useState(true)
  const [loadingPresentations, setLoadingPresentations] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm())
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [metrics, setMetrics] = useState<MetricsFormData>({ people_impacted: 0, cities_count: 0, presentations_count: 0 })
  const [savingMetrics, setSavingMetrics] = useState(false)
  const [metricsError, setMetricsError] = useState('')
  const [metricsSuccess, setMetricsSuccess] = useState('')
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    getInstancesByProject(projectId).then((data) => {
      setInstances(data)
      setLoadingPage(false)
    })
  }, [projectId])

  useEffect(() => {
    if (!selectedInstanceId) { setPresentations([]); return }
    setLoadingPresentations(true)
    getPresentationsByInstance(selectedInstanceId).then((data) => {
      setPresentations(data)
      setLoadingPresentations(false)
    })
    setMetricsSuccess('')
    setMetricsError('')
    getMetricsByInstance(selectedInstanceId).then((data) => {
      if (data) setMetrics(data)
      else setMetrics({ people_impacted: 0, cities_count: 0, presentations_count: 0 })
    })
  }, [selectedInstanceId])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      let image = form.image
      if (imageFile) image = await uploadImage(imageFile, 'presentations')
      const data: PresentationFormData = { project_instance_id: selectedInstanceId, ...form, image }
      if (editingId) {
        await updatePresentation(editingId, data)
        setPresentations((prev) => prev.map((p) => p.id === editingId ? { ...p, ...data } : p))
      } else {
        const created = await createPresentation(data)
        setPresentations((prev) => [created, ...prev])
      }
      setShowForm(false)
      setEditingId(null)
      setForm(emptyForm())
      setImageFile(null)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erro ao salvar.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Excluir esta apresentação?')) return
    setDeleteError('')
    try {
      await deletePresentation(id)
      setPresentations((prev) => prev.filter((p) => p.id !== id))
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Erro ao excluir.')
    }
  }

  function handleEdit(p: Presentation) {
    setFormError('')
    setForm({ title: p.title, location_name: p.location_name, address: p.address, city: p.city, presentation_date: p.presentation_date, audience: p.audience, status: p.status, image: p.image })
    setEditingId(p.id)
    setShowForm(true)
    setImageFile(null)
  }

  async function handleSaveMetrics(e: React.FormEvent) {
    e.preventDefault()
    setSavingMetrics(true)
    setMetricsError('')
    try {
      await upsertMetrics(selectedInstanceId, metrics)
      setMetricsSuccess('Métricas salvas!')
    } catch (err) {
      setMetricsError(err instanceof Error ? err.message : 'Erro ao salvar métricas.')
    } finally {
      setSavingMetrics(false)
    }
  }

  if (loadingPage) return <p style={{ color: '#555' }}>Carregando...</p>

  const inputStyle: React.CSSProperties = { width: '100%', padding: '8px 12px', border: '1px solid #ddd', borderRadius: 6, fontSize: 14, boxSizing: 'border-box' }
  const labelStyle: React.CSSProperties = { display: 'block', fontSize: 13, color: '#555', marginBottom: 4, fontWeight: 500 }

  return (
    <div style={{ maxWidth: 760 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <button onClick={() => router.push(`/admin/projects/${projectId}`)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#555', fontSize: 20 }}>←</button>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a' }}>Apresentações</h1>
      </div>

      {/* Seletor de instância */}
      <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 16, marginBottom: 24 }}>
        <label style={labelStyle}>Instância</label>
        <select style={inputStyle} value={selectedInstanceId} onChange={(e) => setSelectedInstanceId(e.target.value)}>
          <option value="">Selecionar instância...</option>
          {instances.map((inst) => (
            <option key={inst.id} value={inst.id}>
              {inst.sponsor_name ?? 'Sem patrocinador'} — {inst.client?.name ?? ''}
            </option>
          ))}
        </select>
      </div>

      {selectedInstanceId && (
        <>
          {/* Lista de apresentações */}
          <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 24, marginBottom: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700, color: '#1a1a1a', margin: 0 }}>Apresentações</h2>
              <button onClick={() => { setShowForm((v) => !v); setEditingId(null); setForm(emptyForm()) }} style={{ padding: '6px 14px', borderRadius: 6, border: 'none', background: '#95c13d', color: 'white', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                {showForm ? '✕ Cancelar' : '+ Nova Apresentação'}
              </button>
            </div>
            {deleteError && <p style={{ color: '#e53e3e', fontSize: 13, marginBottom: 12 }}>{deleteError}</p>}

            {showForm && (
              <form onSubmit={handleSubmit} style={{ background: '#f8f9fa', borderRadius: 6, padding: 16, marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={labelStyle}>Título</label>
                    <input style={inputStyle} value={form.title ?? ''} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value || null }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Status</label>
                    <select style={inputStyle} value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as PresentationFormData['status'] }))}>
                      <option value="scheduled">Agendada</option>
                      <option value="completed">Realizada</option>
                      <option value="rescheduled">Remarcada</option>
                      <option value="cancelled">Cancelada</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Local</label>
                    <input style={inputStyle} value={form.location_name ?? ''} onChange={(e) => setForm((p) => ({ ...p, location_name: e.target.value || null }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Cidade</label>
                    <input style={inputStyle} value={form.city ?? ''} onChange={(e) => setForm((p) => ({ ...p, city: e.target.value || null }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Endereço</label>
                    <input style={inputStyle} value={form.address ?? ''} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value || null }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Data</label>
                    <input type="date" style={inputStyle} value={form.presentation_date ?? ''} onChange={(e) => setForm((p) => ({ ...p, presentation_date: e.target.value || null }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Público</label>
                    <input type="number" style={inputStyle} value={form.audience ?? ''} onChange={(e) => setForm((p) => ({ ...p, audience: e.target.value ? Number(e.target.value) : null }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Imagem</label>
                    {form.image && <img src={form.image} alt="" style={{ height: 40, borderRadius: 4, marginBottom: 4, display: 'block' }} />}
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setImageFile(e.target.files?.[0] ?? null)} style={{ fontSize: 13 }} />
                  </div>
                </div>
                {formError && <p style={{ color: '#e53e3e', fontSize: 13 }}>{formError}</p>}
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" disabled={saving} style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: saving ? '#aaa' : '#95c13d', color: 'white', cursor: saving ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}>
                    {saving ? 'Salvando...' : editingId ? 'Atualizar' : 'Criar Apresentação'}
                  </button>
                </div>
              </form>
            )}

            {loadingPresentations ? (
              <p style={{ color: '#555', fontSize: 14 }}>Carregando...</p>
            ) : presentations.length === 0 ? (
              <p style={{ color: '#888', fontSize: 14 }}>Nenhuma apresentação cadastrada.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {presentations.map((p) => (
                  <div key={p.id} style={{ background: '#f8f9fa', borderRadius: 6, padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14, color: '#1a1a1a' }}>{p.title ?? 'Sem título'}</div>
                      <div style={{ color: '#888', fontSize: 12, marginTop: 2 }}>
                        {p.city} · {p.presentation_date ?? '?'} · {STATUS_LABELS[p.status]}
                        {p.audience ? ` · ${p.audience} pessoas` : ''}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 12 }}>
                      <button onClick={() => handleEdit(p)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 16 }}>✏️</button>
                      <button onClick={() => handleDelete(p.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: '#e53e3e' }}>🗑️</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Métricas */}
          <form onSubmit={handleSaveMetrics} style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 24 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: '#1a1a1a', marginBottom: 16 }}>Métricas da Instância</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
              <div>
                <label style={labelStyle}>Pessoas impactadas</label>
                <input type="number" style={inputStyle} value={metrics.people_impacted} onChange={(e) => setMetrics((p) => ({ ...p, people_impacted: Number(e.target.value) }))} min={0} />
              </div>
              <div>
                <label style={labelStyle}>Cidades</label>
                <input type="number" style={inputStyle} value={metrics.cities_count} onChange={(e) => setMetrics((p) => ({ ...p, cities_count: Number(e.target.value) }))} min={0} />
              </div>
              <div>
                <label style={labelStyle}>Apresentações</label>
                <input type="number" style={inputStyle} value={metrics.presentations_count} onChange={(e) => setMetrics((p) => ({ ...p, presentations_count: Number(e.target.value) }))} min={0} />
              </div>
            </div>
            {metricsError && <p style={{ color: '#e53e3e', fontSize: 13, marginTop: 8 }}>{metricsError}</p>}
            {metricsSuccess && <p style={{ color: '#95c13d', fontSize: 13, marginTop: 8 }}>{metricsSuccess}</p>}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
              <button type="submit" disabled={savingMetrics} style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: savingMetrics ? '#aaa' : '#1a1a1a', color: 'white', cursor: savingMetrics ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}>
                {savingMetrics ? 'Salvando...' : 'Salvar Métricas'}
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Verificar TypeScript**

```bash
npx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add "src/app/admin/projects/[id]/presentations/page.tsx"
git commit -m "feat: add presentations management page with metrics"
```

---

## Task 8: /admin/clients — lista e cadastro de clientes

**Files:**
- Modify: `src/app/admin/clients/page.tsx`

- [ ] **Step 1: Substituir `src/app/admin/clients/page.tsx`**

```typescript
'use client'

import { useEffect, useState } from 'react'
import { getClients, createClient } from '@/services/admin'
import type { Client } from '@/types'
import type { ClientFormData } from '@/services/admin'

export default function AdminClientsPage() {
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<ClientFormData>({ name: '', company: null, email: null })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    getClients().then((data) => { setClients(data); setLoading(false) })
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) { setError('Nome é obrigatório.'); return }
    setSaving(true)
    setError('')
    try {
      const client = await createClient({ name: form.name, company: form.company || null, email: form.email || null })
      setClients((prev) => [client, ...prev])
      setForm({ name: '', company: null, email: null })
      setShowForm(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar cliente.')
    } finally {
      setSaving(false)
    }
  }

  const inputStyle: React.CSSProperties = { width: '100%', padding: '8px 12px', border: '1px solid #ddd', borderRadius: 6, fontSize: 14, boxSizing: 'border-box' }
  const labelStyle: React.CSSProperties = { display: 'block', fontSize: 13, color: '#555', marginBottom: 4, fontWeight: 500 }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a' }}>Clientes</h1>
        <button onClick={() => setShowForm((v) => !v)} style={{ background: '#95c13d', color: 'white', padding: '8px 16px', borderRadius: 6, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 14 }}>
          {showForm ? '✕ Cancelar' : '+ Novo Cliente'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 20, marginBottom: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: '#1a1a1a', margin: 0 }}>Novo Cliente</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
            <div>
              <label style={labelStyle}>Nome *</label>
              <input style={inputStyle} value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required />
            </div>
            <div>
              <label style={labelStyle}>Empresa</label>
              <input style={inputStyle} value={form.company ?? ''} onChange={(e) => setForm((p) => ({ ...p, company: e.target.value || null }))} />
            </div>
            <div>
              <label style={labelStyle}>Email</label>
              <input type="email" style={inputStyle} value={form.email ?? ''} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value || null }))} />
            </div>
          </div>
          {error && <p style={{ color: '#e53e3e', fontSize: 13 }}>{error}</p>}
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" disabled={saving} style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: saving ? '#aaa' : '#95c13d', color: 'white', cursor: saving ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}>
              {saving ? 'Criando...' : 'Criar Cliente'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p style={{ color: '#555' }}>Carregando...</p>
      ) : (
        <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ background: '#f8f9fa', borderBottom: '1px solid #e0e0e0' }}>
                <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Nome</th>
                <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Empresa</th>
                <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Email</th>
              </tr>
            </thead>
            <tbody>
              {clients.length === 0 && (
                <tr>
                  <td colSpan={3} style={{ padding: '20px 16px', color: '#888', textAlign: 'center' }}>Nenhum cliente cadastrado.</td>
                </tr>
              )}
              {clients.map((c) => (
                <tr key={c.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                  <td style={{ padding: '12px 16px', fontWeight: 500, color: '#1a1a1a' }}>{c.name}</td>
                  <td style={{ padding: '12px 16px', color: '#555' }}>{c.company ?? '—'}</td>
                  <td style={{ padding: '12px 16px', color: '#555' }}>{c.email ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Verificar TypeScript**

```bash
npx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add src/app/admin/clients/page.tsx
git commit -m "feat: add admin clients page with list and create form"
```

---

## Verificação End-to-End

- [ ] Iniciar `npm run dev`
- [ ] Logar como admin → sidebar aparece em todas as páginas `/admin/*`
- [ ] `/admin` → mostra contagens
- [ ] `/admin/projects` → lista projetos, botão excluir funciona
- [ ] `/admin/projects/new` → criar projeto com imagem → aparece na lista
- [ ] `/admin/projects/[id]` → editar projeto, criar instância → instância aparece na seção
- [ ] Clicar "Ver apresentações →" → vai para `/admin/projects/[id]/presentations?instance=...`
- [ ] `/admin/projects/[id]/presentations` → instância pré-selecionada, criar/editar/excluir apresentação funciona
- [ ] Salvar métricas → sem erro
- [ ] `/admin/clients` → listar clientes, criar novo cliente aparece na lista
- [ ] Logout → redireciona para `/login`
- [ ] `npm run build` → zero erros
