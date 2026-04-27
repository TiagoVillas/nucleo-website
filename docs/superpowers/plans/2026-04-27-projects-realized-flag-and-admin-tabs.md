# `is_realized` + Admin Tabs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an independent `is_realized` flag to projects so a single project can show up in both `/disponiveis` and `/projetos`. Reorganize admin with 3 tabs (Disponíveis / Realizados / Todos), add category filter and sort dropdown, and show dual status badges.

**Architecture:** DB migration already executed by user. Types extended in `src/types/index.ts` and `services/admin.ts`. `getCompletedProjects` switches to filter by `is_realized`. Admin list page gains tabs + filters; both project forms gain a second toggle.

**Tech Stack:** Next.js 16 + Supabase. Verification = `npm run build` + manual.

---

## File Map

| Path | Action |
|------|--------|
| `docs/migrations/20260427_add_is_realized.sql` | CREATE — record SQL |
| `src/types/index.ts` | MODIFY — add `is_realized` to `Project` |
| `src/services/admin.ts` | MODIFY — add `is_realized` to `ProjectFormData` |
| `src/services/projects.ts` | MODIFY — `getCompletedProjects` queries by `is_realized` |
| `src/app/admin/projects/new/page.tsx` | MODIFY — add `is_realized` toggle |
| `src/app/admin/projects/[id]/page.tsx` | MODIFY — add `is_realized` toggle |
| `src/app/admin/projects/page.tsx` | MODIFY — tabs + filters + dual status badges |

---

## Task 1: Record migration + update types and services

**Files:**
- Create: `docs/migrations/20260427_add_is_realized.sql`
- Modify: `src/types/index.ts`
- Modify: `src/services/admin.ts`
- Modify: `src/services/projects.ts`

- [ ] **Step 1: Create migration record file**

Write to `docs/migrations/20260427_add_is_realized.sql`:

```sql
-- Adds an independent "is_realized" flag so a project can be both
-- available and realized at the same time. Backfills from existing
-- is_available (anything currently marked unavailable becomes realized).

ALTER TABLE projects ADD COLUMN is_realized BOOLEAN NOT NULL DEFAULT false;
UPDATE projects SET is_realized = NOT is_available;
```

- [ ] **Step 2: Add `is_realized` to `Project` type**

In `src/types/index.ts`, find:

```ts
export type Project = {
  id: string
  title: string
  slug: string
  description: string | null
  category_id: string | null
  cover_image: string | null
  is_available: boolean
  temporada: string | null
  cidades: number | null
  publico: number | null
  created_at: string
  category?: Category
}
```

Replace with:

```ts
export type Project = {
  id: string
  title: string
  slug: string
  description: string | null
  category_id: string | null
  cover_image: string | null
  is_available: boolean
  is_realized: boolean
  temporada: string | null
  cidades: number | null
  publico: number | null
  created_at: string
  category?: Category
}
```

- [ ] **Step 3: Add `is_realized` to `ProjectFormData`**

In `src/services/admin.ts`, find:

```ts
export type ProjectFormData = {
  title: string
  slug: string
  description: string | null
  category_id: string | null
  cover_image: string | null
  temporada: string | null
  is_available: boolean
}
```

Replace with:

```ts
export type ProjectFormData = {
  title: string
  slug: string
  description: string | null
  category_id: string | null
  cover_image: string | null
  temporada: string | null
  is_available: boolean
  is_realized: boolean
}
```

- [ ] **Step 4: Switch `getCompletedProjects` query**

In `src/services/projects.ts`, find:

```ts
export async function getCompletedProjects() {
  const { data, error } = await supabase
    .from('projects')
    .select('*, category:categories(*)')
    .eq('is_available', false)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data as Project[]
}
```

Replace with:

```ts
export async function getCompletedProjects() {
  const { data, error } = await supabase
    .from('projects')
    .select('*, category:categories(*)')
    .eq('is_realized', true)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data as Project[]
}
```

- [ ] **Step 5: Verify build (will fail in admin pages)**

```bash
npm run build
```

Expected: TypeScript errors in `new/page.tsx` and `[id]/page.tsx` because they pass `ProjectFormData` without `is_realized`. **Don't commit yet** — Task 2 fixes those.

---

## Task 2: Update both project forms

**Files:**
- Modify: `src/app/admin/projects/new/page.tsx`
- Modify: `src/app/admin/projects/[id]/page.tsx`

Both forms today have a single "Disponível" toggle. Add a sibling "Realizado" toggle right next to it, using the same visual style.

- [ ] **Step 1: Update `new/page.tsx` initial form state**

Find:

```ts
  const [form, setForm] = useState({
    title: '',
    slug: '',
    description: '',
    category_id: '',
    cover_image: '',
    temporada: '',
    is_available: true,
  })
```

Replace with:

```ts
  const [form, setForm] = useState({
    title: '',
    slug: '',
    description: '',
    category_id: '',
    cover_image: '',
    temporada: '',
    is_available: true,
    is_realized: false,
  })
```

- [ ] **Step 2: Update `new/page.tsx` createProject call**

Find:

```ts
      await createProject({
        title: form.title,
        slug: form.slug,
        description: form.description || null,
        category_id: form.category_id || null,
        cover_image: cover_image || null,
        temporada: form.temporada || null,
        is_available: form.is_available,
      })
```

Replace with:

```ts
      await createProject({
        title: form.title,
        slug: form.slug,
        description: form.description || null,
        category_id: form.category_id || null,
        cover_image: cover_image || null,
        temporada: form.temporada || null,
        is_available: form.is_available,
        is_realized: form.is_realized,
      })
```

- [ ] **Step 3: Update `new/page.tsx` JSX — add Realizado toggle next to Disponível**

Find the existing toggle block:

```tsx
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
```

Replace with:

```tsx
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <label style={{ ...labelStyle, marginBottom: 0 }}>Realizado</label>
            <button
              type="button"
              onClick={() => setForm((p) => ({ ...p, is_realized: !p.is_realized }))}
              style={{ padding: '4px 14px', borderRadius: 10, border: 'none', cursor: 'pointer', background: form.is_realized ? '#3b82f6' : '#e0e0e0', color: form.is_realized ? 'white' : '#555', fontWeight: 600, fontSize: 13 }}
            >
              {form.is_realized ? 'Sim' : 'Não'}
            </button>
          </div>
        </div>
```

- [ ] **Step 4: Update `[id]/page.tsx` initial form state**

Find:

```ts
  const [form, setForm] = useState<Omit<ProjectFormData, 'cover_image'> & { cover_image: string }>({
    title: '', slug: '', description: '', category_id: '', cover_image: '', temporada: '', is_available: true,
  })
```

Replace with:

```ts
  const [form, setForm] = useState<Omit<ProjectFormData, 'cover_image'> & { cover_image: string }>({
    title: '', slug: '', description: '', category_id: '', cover_image: '', temporada: '', is_available: true, is_realized: false,
  })
```

- [ ] **Step 5: Update `[id]/page.tsx` form hydration from project**

Find:

```ts
        if (p) {
          setProject(p)
          setForm({ title: p.title, slug: p.slug, description: p.description ?? '', category_id: p.category_id ?? '', cover_image: p.cover_image ?? '', temporada: p.temporada ?? '', is_available: p.is_available })
        }
```

Replace with:

```ts
        if (p) {
          setProject(p)
          setForm({ title: p.title, slug: p.slug, description: p.description ?? '', category_id: p.category_id ?? '', cover_image: p.cover_image ?? '', temporada: p.temporada ?? '', is_available: p.is_available, is_realized: p.is_realized })
        }
```

- [ ] **Step 6: Update `[id]/page.tsx` JSX — add Realizado toggle next to Disponível**

Find the existing toggle block:

```tsx
        {/* Disponível */}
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
```

Replace with:

```tsx
        {/* Status flags */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <label style={{ ...labelStyle, marginBottom: 0 }}>Realizado</label>
            <button
              type="button"
              onClick={() => setForm((p) => ({ ...p, is_realized: !p.is_realized }))}
              style={{ padding: '4px 14px', borderRadius: 10, border: 'none', cursor: 'pointer', background: form.is_realized ? '#3b82f6' : '#e0e0e0', color: form.is_realized ? 'white' : '#555', fontWeight: 600, fontSize: 13 }}
            >
              {form.is_realized ? 'Sim' : 'Não'}
            </button>
          </div>
        </div>
```

- [ ] **Step 7: Verify build (still expect failures in list page)**

```bash
npm run build
```

Build still fails because of `is_realized` not being handled in admin list page filters. Task 3 fixes that. **Still don't commit.**

---

## Task 3: Admin list — tabs + filters + dual badges

**Files:**
- Modify: `src/app/admin/projects/page.tsx`

Replace the entire file. Tabs replace the previous "Todos / Disponíveis / Realizados" filter row. Search + category + sort sit below the tabs. Status column shows 0/1/2 badges.

- [ ] **Step 1: Replace the file**

Overwrite `src/app/admin/projects/page.tsx` with:

```tsx
'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { getProjects } from '@/services/projects'
import { deleteProject, getCategories } from '@/services/admin'
import type { Project, Category } from '@/types'

const TABS = [
  { key: 'available', label: 'Disponíveis' },
  { key: 'realized', label: 'Realizados' },
  { key: 'all', label: 'Todos' },
] as const

type Tab = typeof TABS[number]['key']

const SORT_OPTIONS = [
  { key: 'az', label: 'A-Z' },
  { key: 'za', label: 'Z-A' },
  { key: 'newest', label: 'Mais recentes' },
  { key: 'oldest', label: 'Mais antigos' },
] as const

type Sort = typeof SORT_OPTIONS[number]['key']

function TrashIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#e53e3e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M9 6V4h6v2" />
    </svg>
  )
}

export default function AdminProjectsPage() {
  const router = useRouter()
  const [projects, setProjects] = useState<Project[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const [tab, setTab] = useState<Tab>('available')
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<string>('')
  const [sort, setSort] = useState<Sort>('az')

  useEffect(() => {
    Promise.all([getProjects(), getCategories()])
      .then(([p, c]) => {
        setProjects(p)
        setCategories(c)
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Erro ao carregar projetos.'))
      .finally(() => setLoading(false))
  }, [])

  async function handleDelete(e: React.MouseEvent, id: string, title: string) {
    e.stopPropagation()
    if (!confirm(`Excluir o projeto "${title}"? Esta ação não pode ser desfeita.`)) return
    setDeletingId(id)
    try {
      await deleteProject(id)
      setProjects((prev) => prev.filter((p) => p.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir projeto.')
    } finally {
      setDeletingId(null)
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    let list = projects.filter((p) => {
      const matchesTab =
        tab === 'all' ||
        (tab === 'available' ? p.is_available : p.is_realized)
      const matchesSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        (p.category?.name ?? '').toLowerCase().includes(q)
      const matchesCategory = !categoryId || p.category_id === categoryId
      return matchesTab && matchesSearch && matchesCategory
    })

    const sorters: Record<Sort, (a: Project, b: Project) => number> = {
      az: (a, b) => a.title.localeCompare(b.title, 'pt-BR'),
      za: (a, b) => b.title.localeCompare(a.title, 'pt-BR'),
      newest: (a, b) => b.created_at.localeCompare(a.created_at),
      oldest: (a, b) => a.created_at.localeCompare(b.created_at),
    }

    return [...list].sort(sorters[sort])
  }, [projects, tab, search, categoryId, sort])

  const tabBtnStyle = (active: boolean): React.CSSProperties => ({
    padding: '10px 18px',
    background: 'none',
    border: 'none',
    borderBottom: `2px solid ${active ? '#95c13d' : 'transparent'}`,
    color: active ? '#1a1a1a' : '#888',
    fontWeight: active ? 700 : 500,
    fontSize: 14,
    cursor: 'pointer',
    transition: 'all 0.15s',
  })

  const filterInputStyle: React.CSSProperties = {
    padding: '9px 12px',
    border: '1px solid #e0e0e0',
    borderRadius: 6,
    fontSize: 14,
    background: 'white',
    outline: 'none',
    boxSizing: 'border-box',
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a' }}>Projetos</h1>
        <Link href="/admin/projects/new" style={{ background: '#95c13d', color: 'white', padding: '8px 16px', borderRadius: 6, textDecoration: 'none', fontWeight: 600, fontSize: 14 }}>
          + Novo Projeto
        </Link>
      </div>

      {/* Abas */}
      <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid #e0e0e0', marginBottom: 16 }}>
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} style={tabBtnStyle(tab === t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Filtros */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 20, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 220px' }}>
          <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#aaa', fontSize: 15, pointerEvents: 'none' }}>🔍</span>
          <input
            type="text"
            placeholder="Buscar por título ou categoria..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ ...filterInputStyle, width: '100%', padding: '9px 12px 9px 36px' }}
          />
        </div>
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          style={{ ...filterInputStyle, minWidth: 180 }}
        >
          <option value="">Todas as categorias</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as Sort)}
          style={{ ...filterInputStyle, minWidth: 160 }}
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.key} value={o.key}>{o.label}</option>
          ))}
        </select>
      </div>

      {error && <p style={{ color: '#e53e3e', marginBottom: 16 }}>{error}</p>}

      {loading ? (
        <p style={{ color: '#555' }}>Carregando...</p>
      ) : (
        <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', overflow: 'hidden', overflowX: 'auto' }}>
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
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ padding: '20px 16px', color: '#888', textAlign: 'center' }}>
                    {search || categoryId ? 'Nenhum projeto encontrado para os filtros selecionados.' : 'Nenhum projeto nesta aba.'}
                  </td>
                </tr>
              ) : filtered.map((project) => (
                <tr
                  key={project.id}
                  onClick={() => router.push(`/admin/projects/${project.id}`)}
                  style={{ borderBottom: '1px solid #f0f0f0', cursor: 'pointer' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#fafafa')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  <td style={{ padding: '12px 16px', fontWeight: 500, color: '#1a1a1a' }}>{project.title}</td>
                  <td style={{ padding: '12px 16px', color: '#555' }}>{project.category?.name ?? '—'}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {project.is_available && (
                        <span style={{ background: '#eef4e1', color: '#7aa832', padding: '2px 10px', borderRadius: 10, fontSize: 12 }}>
                          Disponível
                        </span>
                      )}
                      {project.is_realized && (
                        <span style={{ background: '#dbeafe', color: '#1e40af', padding: '2px 10px', borderRadius: 10, fontSize: 12 }}>
                          Realizado
                        </span>
                      )}
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <button
                      onClick={(e) => handleDelete(e, project.id, project.title)}
                      disabled={deletingId === project.id}
                      style={{
                        background: 'none', border: 'none',
                        cursor: deletingId === project.id ? 'default' : 'pointer',
                        opacity: deletingId === project.id ? 0.4 : 1,
                        padding: 4,
                        borderRadius: 4,
                        display: 'flex', alignItems: 'center',
                      }}
                      title="Excluir"
                    >
                      <TrashIcon />
                    </button>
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

- [ ] **Step 2: Verify build**

```bash
npm run build
```
Expected: passes clean.

- [ ] **Step 3: Verify lint**

```bash
npm run lint
```
Expected: no NEW errors.

- [ ] **Step 4: Self-check via grep**

```bash
grep -n "is_available, false" src/services/projects.ts
```
Expected: ZERO matches.

```bash
grep -c "is_realized" src/types/index.ts src/services/admin.ts src/services/projects.ts src/app/admin/projects/new/page.tsx 'src/app/admin/projects/[id]/page.tsx' src/app/admin/projects/page.tsx
```
Expected: at least 1 in each.

- [ ] **Step 5: Commit everything (Tasks 1+2+3)**

```bash
git add -A
git commit -m "$(cat <<'EOF'
feat(admin): is_realized flag + tabbed projects view with filters

- new is_realized boolean (independent of is_available)
- /projetos public lists by is_realized; /disponiveis unchanged
- admin /admin/projects: 3 tabs (Disponíveis/Realizados/Todos)
- admin filters: search, category dropdown, sort (A-Z/Z-A/newest/oldest)
- admin status column: 0/1/2 badges depending on flags
- both project forms: independent Realizado toggle next to Disponível
EOF
)"
```

Single commit because all 7 files form an atomic surface (TypeScript wouldn't compile partway).

---

## Task 4: Smoke test + push

- [ ] **Step 1: Start dev server**

```bash
npm run dev
```

- [ ] **Step 2: Admin smoke**

`http://localhost:3000/admin/projects`

Verify:
- 3 abas no topo, "Disponíveis" ativa por padrão
- Abaixo: busca + dropdown de categoria + dropdown de ordenação
- Tabela: cada linha mostra 0, 1 ou 2 badges (Verde "Disponível" e/ou Azul "Realizado")
- Mudar de aba: lista filtra
- Selecionar categoria: lista filtra junto
- Mudar ordem: lista reordena (A-Z, Z-A, mais recentes, mais antigos)

- [ ] **Step 3: Form smoke**

Click em qualquer projeto para editar:
- Tem 2 toggles lado a lado: "Disponível" (verde) e "Realizado" (azul)
- Marcar ambos → salvar → volta pro admin → projeto aparece em "Disponíveis" E em "Realizados"

Criar novo:
- 2 toggles, defaults Disponível=Sim, Realizado=Não
- Funcionam de forma independente

- [ ] **Step 4: Public smoke**

- `/disponiveis` — lista os com `is_available = true`
- `/projetos` — lista os com `is_realized = true`
- Um projeto marcado como ambos aparece nas duas

- [ ] **Step 5: Push**

```bash
git push origin main
```

---

## Out of Scope

- Auto-merge de duplicados existentes (admin faz manualmente)
- Persistir aba/filtros na URL
- Bulk edit
- "Realizado" derivado de instâncias (decisão do user: manual)
