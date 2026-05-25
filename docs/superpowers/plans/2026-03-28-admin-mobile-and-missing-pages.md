# Admin Mobile + Páginas Faltando — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tornar o painel admin responsivo no mobile (drawer sidebar) e criar as páginas faltantes (categorias, edição de cliente, vínculo de usuário, editar/excluir instância).

**Architecture:** Hook `useIsMobile` compartilhado para detectar breakpoint; `AdminLayout` vira Client Component com drawer controlado por estado; novas páginas seguem o padrão existente (Client Components com inline styles, chamadas via `src/services/admin.ts`); vínculo de usuário usa Server Action com service role key.

**Tech Stack:** Next.js App Router, TypeScript, Supabase JS v2, inline styles (sem Tailwind no admin)

---

## Mapa de Arquivos

| Arquivo | Ação | Responsabilidade |
|---------|------|-----------------|
| `src/hooks/useIsMobile.ts` | Criar | Hook que retorna `true` abaixo de 768px |
| `src/lib/supabase-admin.ts` | Criar | Client Supabase com service role key (server-only) |
| `src/app/admin/layout.tsx` | Modificar | Adicionar estado drawer + topbar mobile |
| `src/components/admin/AdminSidebar.tsx` | Modificar | Aceitar `onClose`, botão ✕ mobile |
| `src/app/admin/page.tsx` | Modificar | Grid responsivo |
| `src/app/admin/projects/page.tsx` | Modificar | Tabela com overflow-x: auto |
| `src/app/admin/clients/page.tsx` | Modificar | Tabela + form responsivos, botão editar |
| `src/app/admin/projects/[id]/page.tsx` | Modificar | Grids responsivos + editar/excluir instância |
| `src/app/admin/projects/[id]/presentations/page.tsx` | Modificar | Grids responsivos |
| `src/services/admin.ts` | Modificar | Adicionar 8 novas funções |
| `src/app/admin/categories/page.tsx` | Criar | CRUD de categorias |
| `src/app/admin/clients/[id]/page.tsx` | Criar | Editar cliente + vincular usuários |
| `src/app/actions/client-users.ts` | Criar | Server Actions com service role key |

---

## Task 1: Hook `useIsMobile` + Client Supabase Admin

**Files:**
- Criar: `website/src/hooks/useIsMobile.ts`
- Criar: `website/src/lib/supabase-admin.ts`

- [ ] **Step 1: Criar hook `useIsMobile`**

Criar o arquivo `website/src/hooks/useIsMobile.ts`:

```ts
'use client'

import { useState, useEffect } from 'react'

export function useIsMobile(threshold = 768): boolean {
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < threshold)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [threshold])

  return isMobile
}
```

- [ ] **Step 2: Criar client Supabase admin (server-only)**

Criar o arquivo `website/src/lib/supabase-admin.ts`:

```ts
import { createClient } from '@supabase/supabase-js'

// Este arquivo só deve ser importado em Server Components ou Server Actions.
// Nunca importar em arquivos com 'use client'.
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)
```

- [ ] **Step 3: Adicionar `SUPABASE_SERVICE_ROLE_KEY` ao `.env.local`**

Abrir `website/.env.local` e adicionar na última linha:

```
SUPABASE_SERVICE_ROLE_KEY=<sua_service_role_key>
```

A service role key está em: Supabase dashboard → Project Settings → API → `service_role` (secret).

**Atenção:** sem prefixo `NEXT_PUBLIC_` — esta key nunca deve ser exposta ao browser.

- [ ] **Step 4: Commit**

```bash
cd website
git add src/hooks/useIsMobile.ts src/lib/supabase-admin.ts
git commit -m "feat: add useIsMobile hook and supabase admin client"
```

---

## Task 2: Mobile Sidebar — Drawer com Hambúrguer

**Files:**
- Modificar: `website/src/app/admin/layout.tsx`
- Modificar: `website/src/components/admin/AdminSidebar.tsx`

- [ ] **Step 1: Atualizar `AdminSidebar` para aceitar props de controle mobile**

Substituir o conteúdo de `website/src/components/admin/AdminSidebar.tsx`:

```tsx
'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase-browser'

type Props = {
  onClose: () => void
  isMobile: boolean
}

export default function AdminSidebar({ onClose, isMobile }: Props) {
  const pathname = usePathname()
  const router = useRouter()
  const [email, setEmail] = useState('')

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user?.email) setEmail(user.email)
    })
  }, [])

  async function handleLogout() {
    try {
      await supabase.auth.signOut()
    } catch {
      // signOut failed — proceed to redirect anyway
    }
    router.push('/login')
  }

  const isActive = (path: string) =>
    pathname === path || pathname.startsWith(path + '/')

  return (
    <aside
      aria-label="Navegação administrativa"
      style={{
        width: 240,
        background: '#111111',
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        flexShrink: 0,
        borderRight: '1px solid #222',
      }}
    >
      {/* Logo + botão fechar no mobile */}
      <div style={{ padding: '28px 24px 20px', borderBottom: '1px solid #222', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <Image
            src="/nucleo_logo.png"
            alt="Núcleo Cultural"
            width={110}
            height={36}
            style={{ objectFit: 'contain', filter: 'brightness(0) invert(1)' }}
          />
          <div style={{ marginTop: 6, fontSize: 11, color: '#555', letterSpacing: 1, textTransform: 'uppercase' }}>
            Painel Admin
          </div>
        </div>
        {isMobile && (
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: '#888', fontSize: 20, cursor: 'pointer', padding: 4, lineHeight: 1 }}
            aria-label="Fechar menu"
          >
            ✕
          </button>
        )}
      </div>

      {/* Nav */}
      <nav style={{ padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
        <NavItem href="/admin" active={pathname === '/admin'} icon="▤" onClick={onClose}>
          Dashboard
        </NavItem>
        <NavItem href="/admin/projects" active={isActive('/admin/projects')} icon="📁" onClick={onClose}>
          Projetos
        </NavItem>
        <NavItem href="/admin/categories" active={isActive('/admin/categories')} icon="🏷️" onClick={onClose}>
          Categorias
        </NavItem>
        <NavItem href="/admin/clients" active={isActive('/admin/clients')} icon="👥" onClick={onClose}>
          Clientes
        </NavItem>
      </nav>

      {/* Footer */}
      <div style={{ padding: '16px 12px', borderTop: '1px solid #222' }}>
        <div style={{ padding: '8px 12px', marginBottom: 4, overflow: 'hidden' }}>
          <div style={{ fontSize: 11, color: '#555', marginBottom: 2 }}>Logado como</div>
          <div style={{ fontSize: 12, color: '#888', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {email}
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          style={{
            width: '100%',
            padding: '8px 12px',
            color: '#888',
            background: 'none',
            border: '1px solid #222',
            borderRadius: 6,
            cursor: 'pointer',
            textAlign: 'left',
            fontSize: 13,
            transition: 'background 0.15s',
          }}
          onMouseEnter={e => (e.currentTarget.style.background = '#1a1a1a')}
          onMouseLeave={e => (e.currentTarget.style.background = 'none')}
        >
          ← Sair
        </button>
      </div>
    </aside>
  )
}

function NavItem({
  href,
  active,
  icon,
  onClick,
  children,
}: {
  href: string
  active: boolean
  icon: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '9px 12px',
        borderRadius: 6,
        background: active ? '#1e1e1e' : 'transparent',
        color: active ? '#ffffff' : '#999',
        textDecoration: 'none',
        fontSize: 14,
        fontWeight: active ? 600 : 400,
        borderLeft: active ? '2px solid #95c13d' : '2px solid transparent',
        transition: 'background 0.15s, color 0.15s',
      }}
    >
      <span style={{ fontSize: 15 }}>{icon}</span>
      {children}
    </Link>
  )
}
```

- [ ] **Step 2: Atualizar `AdminLayout` para controlar o drawer**

Substituir o conteúdo de `website/src/app/admin/layout.tsx`:

```tsx
'use client'

import { useState } from 'react'
import AdminSidebar from '@/components/admin/AdminSidebar'
import { useIsMobile } from '@/hooks/useIsMobile'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const isMobile = useIsMobile()

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Overlay escuro ao abrir drawer no mobile */}
      {isMobile && sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            zIndex: 40,
          }}
        />
      )}

      {/* Sidebar: drawer fixo no mobile, estático no desktop */}
      <div
        style={
          isMobile
            ? {
                position: 'fixed',
                top: 0,
                left: 0,
                bottom: 0,
                zIndex: 50,
                transform: sidebarOpen ? 'translateX(0)' : 'translateX(-100%)',
                transition: 'transform 0.25s ease',
              }
            : {}
        }
      >
        <AdminSidebar onClose={() => setSidebarOpen(false)} isMobile={isMobile} />
      </div>

      {/* Área principal */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Topbar apenas no mobile */}
        {isMobile && (
          <div
            style={{
              height: 52,
              background: '#111',
              borderBottom: '1px solid #222',
              display: 'flex',
              alignItems: 'center',
              padding: '0 16px',
              position: 'sticky',
              top: 0,
              zIndex: 30,
              flexShrink: 0,
            }}
          >
            <button
              onClick={() => setSidebarOpen(true)}
              style={{
                background: 'none',
                border: 'none',
                color: 'white',
                fontSize: 22,
                cursor: 'pointer',
                padding: '4px 8px 4px 0',
                lineHeight: 1,
              }}
              aria-label="Abrir menu"
            >
              ☰
            </button>
            <span style={{ color: '#fff', fontWeight: 600, fontSize: 14 }}>Painel Admin</span>
          </div>
        )}

        <main
          style={{
            flex: 1,
            background: '#f8f9fa',
            padding: isMobile ? 16 : 24,
            overflowY: 'auto',
          }}
        >
          {children}
        </main>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Verificar no browser**

Iniciar dev server: `npm run dev` dentro de `website/`.

- Acessar `/admin` no desktop (≥768px): sidebar deve aparecer normalmente à esquerda, sem topbar
- Reduzir a janela abaixo de 768px: topbar com ☰ deve aparecer, sidebar sumindo
- Clicar ☰: sidebar desliza da esquerda com overlay escuro atrás
- Clicar no overlay ou em qualquer link: sidebar fecha
- Clicar ✕ no topo da sidebar: fecha

- [ ] **Step 4: Commit**

```bash
git add src/app/admin/layout.tsx src/components/admin/AdminSidebar.tsx
git commit -m "feat: admin sidebar mobile drawer with hamburger toggle"
```

---

## Task 3: Responsividade das Páginas Existentes

**Files:**
- Modificar: `website/src/app/admin/page.tsx`
- Modificar: `website/src/app/admin/projects/page.tsx`
- Modificar: `website/src/app/admin/clients/page.tsx`
- Modificar: `website/src/app/admin/projects/[id]/page.tsx`
- Modificar: `website/src/app/admin/projects/[id]/presentations/page.tsx`

- [ ] **Step 1: Dashboard — grid responsivo**

Em `website/src/app/admin/page.tsx`, adicionar `useIsMobile` e ajustar o grid.

Adicionar import no topo (após os existentes):
```tsx
import { useIsMobile } from '@/hooks/useIsMobile'
```

Dentro do componente, após os useState existentes, adicionar:
```tsx
const isMobile = useIsMobile()
```

Localizar a linha do grid (linha ~35):
```tsx
<div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
```
Substituir por:
```tsx
<div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: 16 }}>
```

- [ ] **Step 2: Lista de projetos — tabela com scroll horizontal**

Em `website/src/app/admin/projects/page.tsx`, localizar a div que envolve a `<table>` (linha ~63):
```tsx
<div style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', overflow: 'hidden' }}>
```
Substituir por:
```tsx
<div style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', overflow: 'hidden', overflowX: 'auto' }}>
```

- [ ] **Step 3: Lista de clientes — tabela + form responsivos**

Em `website/src/app/admin/clients/page.tsx`, adicionar import e hook:
```tsx
import { useIsMobile } from '@/hooks/useIsMobile'
```
```tsx
const isMobile = useIsMobile()
```

Localizar o grid do form de novo cliente (linha ~55):
```tsx
<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
```
Substituir por:
```tsx
<div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr', gap: 14 }}>
```

Localizar a div da tabela (linha ~81):
```tsx
<div style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', overflow: 'hidden' }}>
```
Substituir por:
```tsx
<div style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', overflow: 'hidden', overflowX: 'auto' }}>
```

- [ ] **Step 4: Editar projeto — grids de formulário responsivos**

Em `website/src/app/admin/projects/[id]/page.tsx`, adicionar import e hook:
```tsx
import { useIsMobile } from '@/hooks/useIsMobile'
```
```tsx
const isMobile = useIsMobile()
```

Localizar o grid categoria + temporada (linha ~139):
```tsx
<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
```
Substituir pela versão responsiva:
```tsx
<div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 16 }}>
```

Localizar o grid do form de instância — cliente + status (linha ~225):
```tsx
<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
```
Substituir por:
```tsx
<div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 12 }}>
```

- [ ] **Step 5: Apresentações — grids responsivos**

Em `website/src/app/admin/projects/[id]/presentations/page.tsx`, adicionar import e hook:
```tsx
import { useIsMobile } from '@/hooks/useIsMobile'
```
```tsx
const isMobile = useIsMobile()
```

Localizar o grid do form de apresentação (linha ~175):
```tsx
<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
```
Substituir por:
```tsx
<div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 12 }}>
```

Localizar o grid de métricas (linha ~252):
```tsx
<div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
```
Substituir por:
```tsx
<div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: 16 }}>
```

- [ ] **Step 6: Verificar no browser em viewport mobile (375px)**

Redimensionar para ~375px de largura e verificar:
- Dashboard: cards empilhados verticalmente
- Projetos: tabela com scroll horizontal
- Clientes: form de novo cliente em coluna única + tabela scrollável
- Editar projeto: campos em coluna única
- Apresentações: campos e métricas em coluna única

- [ ] **Step 7: Commit**

```bash
git add src/app/admin/page.tsx \
        src/app/admin/projects/page.tsx \
        src/app/admin/clients/page.tsx \
        src/app/admin/projects/[id]/page.tsx \
        src/app/admin/projects/[id]/presentations/page.tsx
git commit -m "fix: responsive layout for admin pages on mobile"
```

---

## Task 4: Novas Funções de Serviço em `admin.ts`

**Files:**
- Modificar: `website/src/services/admin.ts`

- [ ] **Step 1: Adicionar as 8 novas funções ao final de `admin.ts`**

Adicionar ao final de `website/src/services/admin.ts`:

```ts
// --- Categories ---

export async function createCategory(data: { name: string; slug: string }): Promise<Category> {
  const { data: category, error } = await supabase
    .from('categories')
    .insert(data)
    .select()
    .single()
  if (error) throw new Error(error.message)
  return category
}

export async function deleteCategory(id: string): Promise<void> {
  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('id', id)
  if (error) throw new Error(error.message)
}

// --- Clients (detail) ---

export async function getClientById(id: string): Promise<Client | null> {
  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .eq('id', id)
    .single()
  if (error && error.code !== 'PGRST116') throw new Error(error.message)
  return data
}

export async function updateClient(id: string, data: ClientFormData): Promise<void> {
  const { error } = await supabase
    .from('clients')
    .update(data)
    .eq('id', id)
  if (error) throw new Error(error.message)
}

export async function deleteClient(id: string): Promise<void> {
  const { error } = await supabase
    .from('clients')
    .delete()
    .eq('id', id)
  if (error) throw new Error(error.message)
}

export async function getClientUsers(clientId: string): Promise<ClientUser[]> {
  const { data, error } = await supabase
    .from('client_users')
    .select('*')
    .eq('client_id', clientId)
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return data ?? []
}

export async function unlinkClientUser(clientUserId: string): Promise<void> {
  const { error } = await supabase
    .from('client_users')
    .delete()
    .eq('id', clientUserId)
  if (error) throw new Error(error.message)
}

// --- Instances ---

export async function updateInstance(
  id: string,
  data: Omit<InstanceFormData, 'project_id'>
): Promise<ProjectInstance> {
  const { data: instance, error } = await supabase
    .from('project_instances')
    .update(data)
    .eq('id', id)
    .select('*, client:clients(*)')
    .single()
  if (error) throw new Error(error.message)
  return instance
}

export async function deleteInstance(id: string): Promise<void> {
  const { error } = await supabase
    .from('project_instances')
    .delete()
    .eq('id', id)
  if (error) throw new Error(error.message)
}
```

O import de `ClientUser` já existe em `src/types/index.ts` — verificar que está exportado lá (está).

- [ ] **Step 2: Commit**

```bash
git add src/services/admin.ts
git commit -m "feat: add service functions for categories, client detail, and instance CRUD"
```

---

## Task 5: Página `/admin/categories`

**Files:**
- Criar: `website/src/app/admin/categories/page.tsx`

- [ ] **Step 1: Criar a página de categorias**

Criar o arquivo `website/src/app/admin/categories/page.tsx`:

```tsx
'use client'

import { useEffect, useState } from 'react'
import { getCategories, createCategory, deleteCategory } from '@/services/admin'
import { useIsMobile } from '@/hooks/useIsMobile'
import type { Category } from '@/types'

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
}

export default function AdminCategoriesPage() {
  const isMobile = useIsMobile()
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', slug: '' })
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch((err) => setError(err instanceof Error ? err.message : 'Erro ao carregar categorias.'))
      .finally(() => setLoading(false))
  }, [])

  function handleNameChange(name: string) {
    setForm({ name, slug: generateSlug(name) })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) { setError('Nome é obrigatório.'); return }
    if (!form.slug.trim()) { setError('Slug é obrigatório.'); return }
    setSaving(true)
    setError('')
    try {
      const created = await createCategory({ name: form.name.trim(), slug: form.slug.trim() })
      setCategories((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)))
      setForm({ name: '', slug: '' })
      setShowForm(false)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao criar categoria.'
      setError(msg.includes('23505') ? 'Já existe uma categoria com esse nome ou slug.' : msg)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Excluir a categoria "${name}"? Projetos vinculados perderão a categoria.`)) return
    setDeletingId(id)
    try {
      await deleteCategory(id)
      setCategories((prev) => prev.filter((c) => c.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir categoria.')
    } finally {
      setDeletingId(null)
    }
  }

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '8px 12px', border: '1px solid #ddd',
    borderRadius: 6, fontSize: 14, boxSizing: 'border-box',
  }
  const labelStyle: React.CSSProperties = {
    display: 'block', fontSize: 13, color: '#555', marginBottom: 4, fontWeight: 500,
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a' }}>Categorias</h1>
        <button
          onClick={() => { setShowForm((v) => !v); setError('') }}
          style={{ background: '#95c13d', color: 'white', padding: '8px 16px', borderRadius: 6, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 14 }}
        >
          {showForm ? '✕ Cancelar' : '+ Nova Categoria'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 20, marginBottom: 24, display: 'flex', flexDirection: 'column', gap: 14 }}
        >
          <h2 style={{ fontSize: 15, fontWeight: 700, color: '#1a1a1a', margin: 0 }}>Nova Categoria</h2>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 14 }}>
            <div>
              <label style={labelStyle}>Nome *</label>
              <input
                style={inputStyle}
                value={form.name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="ex: Teatro"
                required
              />
            </div>
            <div>
              <label style={labelStyle}>Slug</label>
              <input
                style={inputStyle}
                value={form.slug}
                onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                placeholder="ex: teatro"
              />
              <p style={{ fontSize: 11, color: '#aaa', marginTop: 4 }}>Gerado automaticamente. Não alterar após criar projetos nesta categoria.</p>
            </div>
          </div>
          {error && <p style={{ color: '#e53e3e', fontSize: 13 }}>{error}</p>}
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="submit"
              disabled={saving}
              style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: saving ? '#aaa' : '#95c13d', color: 'white', cursor: saving ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}
            >
              {saving ? 'Criando...' : 'Criar Categoria'}
            </button>
          </div>
        </form>
      )}

      {error && !showForm && <p style={{ color: '#e53e3e', marginBottom: 16 }}>{error}</p>}

      {loading ? (
        <p style={{ color: '#555' }}>Carregando...</p>
      ) : (
        <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', overflow: 'hidden', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ background: '#f8f9fa', borderBottom: '1px solid #e0e0e0' }}>
                <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Nome</th>
                <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Slug</th>
                <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {categories.length === 0 && (
                <tr>
                  <td colSpan={3} style={{ padding: '20px 16px', color: '#888', textAlign: 'center' }}>Nenhuma categoria cadastrada.</td>
                </tr>
              )}
              {categories.map((cat) => (
                <tr key={cat.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                  <td style={{ padding: '12px 16px', fontWeight: 500, color: '#1a1a1a' }}>{cat.name}</td>
                  <td style={{ padding: '12px 16px', color: '#888', fontFamily: 'monospace', fontSize: 13 }}>{cat.slug}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <button
                      onClick={() => handleDelete(cat.id, cat.name)}
                      disabled={deletingId === cat.id}
                      style={{ background: 'none', border: 'none', cursor: deletingId === cat.id ? 'default' : 'pointer', color: '#e53e3e', fontSize: 16, opacity: deletingId === cat.id ? 0.4 : 1 }}
                      title="Excluir"
                    >
                      🗑️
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

- [ ] **Step 2: Verificar no browser**

Acessar `/admin/categories`:
- Lista de categorias existentes aparece
- Clicar "+ Nova Categoria": form expande
- Digitar nome → slug gerado automaticamente
- Salvar → categoria aparece na lista
- Clicar 🗑️ → confirm → categoria removida
- Funciona no mobile (form em coluna única, tabela scrollável)

- [ ] **Step 3: Commit**

```bash
git add src/app/admin/categories/page.tsx
git commit -m "feat: admin categories CRUD page"
```

---

## Task 6: Editar e Excluir Instâncias

**Files:**
- Modificar: `website/src/app/admin/projects/[id]/page.tsx`

- [ ] **Step 1: Adicionar estado de edição de instância**

Em `website/src/app/admin/projects/[id]/page.tsx`, adicionar novos imports ao topo:
```tsx
import { getProjectById, getCategories, updateProject, getInstancesByProject, createInstance, getClients, updateInstance, deleteInstance } from '@/services/admin'
```

Adicionar novos estados após os existentes (após `sponsorLogoFile`):
```tsx
const [editingInstanceId, setEditingInstanceId] = useState<string | null>(null)
const [editInstanceForm, setEditInstanceForm] = useState<Omit<InstanceFormData, 'project_id'>>({
  client_id: '', sponsor_name: '', sponsor_logo: null, start_date: '', end_date: '', status: 'planned',
})
const [editSponsorLogoFile, setEditSponsorLogoFile] = useState<File | null>(null)
const [savingEditInstance, setSavingEditInstance] = useState(false)
const [editInstanceError, setEditInstanceError] = useState('')
const [deletingInstanceId, setDeletingInstanceId] = useState<string | null>(null)
```

- [ ] **Step 2: Adicionar handlers de edição e exclusão de instância**

Adicionar após a função `handleCreateInstance`:
```tsx
function handleStartEditInstance(inst: ProjectInstance) {
  setEditingInstanceId(inst.id)
  setEditInstanceForm({
    client_id: inst.client_id,
    sponsor_name: inst.sponsor_name,
    sponsor_logo: inst.sponsor_logo,
    start_date: inst.start_date ?? '',
    end_date: inst.end_date ?? '',
    status: inst.status,
  })
  setEditSponsorLogoFile(null)
  setEditInstanceError('')
}

async function handleSaveEditInstance(e: React.FormEvent) {
  e.preventDefault()
  if (!editingInstanceId) return
  setSavingEditInstance(true)
  setEditInstanceError('')
  try {
    let sponsor_logo = editInstanceForm.sponsor_logo
    if (editSponsorLogoFile) sponsor_logo = await uploadImage(editSponsorLogoFile, 'sponsors')
    const updated = await updateInstance(editingInstanceId, {
      ...editInstanceForm,
      sponsor_logo,
      start_date: editInstanceForm.start_date || null,
      end_date: editInstanceForm.end_date || null,
      sponsor_name: editInstanceForm.sponsor_name || null,
    })
    setInstances((prev) => prev.map((inst) => inst.id === editingInstanceId ? updated : inst))
    setEditingInstanceId(null)
  } catch (err) {
    setEditInstanceError(err instanceof Error ? err.message : 'Erro ao salvar instância.')
  } finally {
    setSavingEditInstance(false)
  }
}

async function handleDeleteInstance(id: string) {
  if (!confirm('Excluir esta instância? Apresentações e métricas vinculadas também serão excluídas.')) return
  setDeletingInstanceId(id)
  try {
    await deleteInstance(id)
    setInstances((prev) => prev.filter((inst) => inst.id !== id))
  } catch (err) {
    setInstanceError(err instanceof Error ? err.message : 'Erro ao excluir instância.')
  } finally {
    setDeletingInstanceId(null)
  }
}
```

- [ ] **Step 3: Atualizar o render de cada instância**

Localizar o bloco que mapeia instâncias (o `instances.map(...)`, começando por volta da linha 271) e substituir pelo seguinte (que adiciona edição inline + botões ✏️ e 🗑️):

```tsx
{instances.map((inst) => (
  <div key={inst.id}>
    {editingInstanceId === inst.id ? (
      /* Form de edição inline */
      <form
        onSubmit={handleSaveEditInstance}
        style={{ background: '#f0f4e8', borderRadius: 6, padding: 16, marginBottom: 8, display: 'flex', flexDirection: 'column', gap: 12, border: '1px solid #c5d89a' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: 600, fontSize: 14, color: '#1a1a1a' }}>Editando instância</span>
          <button
            type="button"
            onClick={() => setEditingInstanceId(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#888', fontSize: 13 }}
          >
            ✕ Cancelar
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 12 }}>
          <div>
            <label style={labelStyle}>Cliente *</label>
            <select style={inputStyle} value={editInstanceForm.client_id} onChange={(e) => setEditInstanceForm((p) => ({ ...p, client_id: e.target.value }))} required>
              <option value="">Selecionar...</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Status</label>
            <select style={inputStyle} value={editInstanceForm.status} onChange={(e) => setEditInstanceForm((p) => ({ ...p, status: e.target.value as InstanceFormData['status'] }))}>
              <option value="planned">Planejada</option>
              <option value="running">Em execução</option>
              <option value="completed">Concluída</option>
            </select>
          </div>
          <div>
            <label style={labelStyle}>Patrocinador</label>
            <input style={inputStyle} value={editInstanceForm.sponsor_name ?? ''} onChange={(e) => setEditInstanceForm((p) => ({ ...p, sponsor_name: e.target.value }))} />
          </div>
          <div>
            <label style={labelStyle}>Logo do Patrocinador</label>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setEditSponsorLogoFile(e.target.files?.[0] ?? null)} style={{ fontSize: 13 }} />
          </div>
          <div>
            <label style={labelStyle}>Data Início</label>
            <input type="date" style={inputStyle} value={editInstanceForm.start_date ?? ''} onChange={(e) => setEditInstanceForm((p) => ({ ...p, start_date: e.target.value }))} />
          </div>
          <div>
            <label style={labelStyle}>Data Fim</label>
            <input type="date" style={inputStyle} value={editInstanceForm.end_date ?? ''} onChange={(e) => setEditInstanceForm((p) => ({ ...p, end_date: e.target.value }))} />
          </div>
        </div>
        {editInstanceError && <p style={{ color: '#e53e3e', fontSize: 13 }}>{editInstanceError}</p>}
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" disabled={savingEditInstance} style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: savingEditInstance ? '#aaa' : '#95c13d', color: 'white', cursor: savingEditInstance ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}>
            {savingEditInstance ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </form>
    ) : (
      /* Card de exibição */
      <div style={{ background: '#f8f9fa', borderRadius: 6, padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <div>
          <div style={{ fontWeight: 600, fontSize: 14, color: '#1a1a1a' }}>
            {inst.sponsor_name ?? 'Sem patrocinador'} — {inst.client?.name ?? ''}
          </div>
          <div style={{ color: '#888', fontSize: 12, marginTop: 2 }}>
            {statusLabels[inst.status]} · {inst.start_date ?? '?'} → {inst.end_date ?? '?'}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            onClick={() => handleStartEditInstance(inst)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 15 }}
            title="Editar instância"
          >
            ✏️
          </button>
          <button
            onClick={() => handleDeleteInstance(inst.id)}
            disabled={deletingInstanceId === inst.id}
            style={{ background: 'none', border: 'none', cursor: deletingInstanceId === inst.id ? 'default' : 'pointer', fontSize: 15, color: '#e53e3e', opacity: deletingInstanceId === inst.id ? 0.4 : 1 }}
            title="Excluir instância"
          >
            🗑️
          </button>
          <Link href={`/admin/projects/${projectId}/presentations?instance=${inst.id}`} style={{ color: '#95c13d', fontWeight: 600, fontSize: 13, textDecoration: 'none' }}>
            Ver apresentações →
          </Link>
        </div>
      </div>
    )}
  </div>
))}
```

- [ ] **Step 4: Verificar no browser**

Acessar `/admin/projects/[algum-id]`, seção Instâncias:
- Botões ✏️ e 🗑️ aparecem em cada instância
- Clicar ✏️: form de edição aparece com dados preenchidos
- Salvar: card atualizado na lista
- Clicar 🗑️: confirm → instância removida

- [ ] **Step 5: Commit**

```bash
git add src/app/admin/projects/[id]/page.tsx
git commit -m "feat: edit and delete project instances inline"
```

---

## Task 7: Server Actions para Vínculo de Usuário

**Files:**
- Criar: `website/src/app/actions/client-users.ts`

- [ ] **Step 1: Criar Server Actions**

Criar o arquivo `website/src/app/actions/client-users.ts`:

```ts
'use server'

import { supabaseAdmin } from '@/lib/supabase-admin'

export async function linkClientUser(
  clientId: string,
  email: string
): Promise<{ success: true } | { error: string }> {
  try {
    // Buscar todos os usuários e filtrar por email
    const { data: { users }, error: listError } = await supabaseAdmin.auth.admin.listUsers({
      perPage: 1000,
    })
    if (listError) return { error: listError.message }

    const user = users.find((u) => u.email?.toLowerCase() === email.toLowerCase().trim())
    if (!user) {
      return {
        error: 'Usuário não encontrado. Peça para o cliente se cadastrar em /login primeiro.',
      }
    }

    // Verificar se já está vinculado
    const { data: existing } = await supabaseAdmin
      .from('client_users')
      .select('id')
      .eq('client_id', clientId)
      .eq('user_id', user.id)
      .maybeSingle()

    if (existing) return { error: 'Usuário já está vinculado a este cliente.' }

    // Inserir vínculo
    const { error: insertError } = await supabaseAdmin
      .from('client_users')
      .insert({ client_id: clientId, user_id: user.id, role: 'client' })

    if (insertError) return { error: insertError.message }

    return { success: true }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erro desconhecido.' }
  }
}

export async function getClientUserEmails(
  userIds: string[]
): Promise<Record<string, string>> {
  if (userIds.length === 0) return {}
  const { data: { users }, error } = await supabaseAdmin.auth.admin.listUsers({
    perPage: 1000,
  })
  if (error) throw new Error(error.message)
  const result: Record<string, string> = {}
  for (const user of users) {
    if (userIds.includes(user.id)) {
      result[user.id] = user.email ?? user.id
    }
  }
  return result
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/actions/client-users.ts
git commit -m "feat: server actions for client user linking and email lookup"
```

---

## Task 8: Página `/admin/clients/[id]`

**Files:**
- Criar: `website/src/app/admin/clients/[id]/page.tsx`
- Modificar: `website/src/app/admin/clients/page.tsx`

- [ ] **Step 1: Criar página de detalhe do cliente**

Criar `website/src/app/admin/clients/[id]/page.tsx`:

```tsx
'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { getClientById, updateClient, deleteClient, getClientUsers, unlinkClientUser } from '@/services/admin'
import { linkClientUser, getClientUserEmails } from '@/app/actions/client-users'
import { useIsMobile } from '@/hooks/useIsMobile'
import type { Client, ClientUser } from '@/types'
import type { ClientFormData } from '@/services/admin'

export default function ClientDetailPage() {
  const params = useParams()
  const router = useRouter()
  const clientId = params.id as string
  const isMobile = useIsMobile()

  const [client, setClient] = useState<Client | null>(null)
  const [clientUsers, setClientUsers] = useState<ClientUser[]>([])
  const [userEmails, setUserEmails] = useState<Record<string, string>>({})
  const [loadingPage, setLoadingPage] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [form, setForm] = useState<ClientFormData>({ name: '', company: null, email: null })
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState('')

  const [linkEmail, setLinkEmail] = useState('')
  const [linking, setLinking] = useState(false)
  const [linkError, setLinkError] = useState('')
  const [linkSuccess, setLinkSuccess] = useState('')

  const [unlinkingId, setUnlinkingId] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const [c, users] = await Promise.all([
          getClientById(clientId),
          getClientUsers(clientId),
        ])
        if (!c) { setLoadError('Cliente não encontrado.'); return }
        setClient(c)
        setForm({ name: c.name, company: c.company, email: c.email })
        setClientUsers(users)
        if (users.length > 0) {
          const emails = await getClientUserEmails(users.map((u) => u.user_id))
          setUserEmails(emails)
        }
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : 'Erro ao carregar cliente.')
      } finally {
        setLoadingPage(false)
      }
    }
    load()
  }, [clientId])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) { setSaveError('Nome é obrigatório.'); return }
    setSaving(true)
    setSaveError('')
    setSaveSuccess('')
    try {
      await updateClient(clientId, { name: form.name, company: form.company || null, email: form.email || null })
      setSaveSuccess('Cliente salvo com sucesso!')
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Erro ao salvar.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!confirm(`Excluir o cliente "${client?.name}"? Esta ação não pode ser desfeita.`)) return
    try {
      await deleteClient(clientId)
      router.push('/admin/clients')
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Erro ao excluir cliente.')
    }
  }

  async function handleLink(e: React.FormEvent) {
    e.preventDefault()
    if (!linkEmail.trim()) return
    setLinking(true)
    setLinkError('')
    setLinkSuccess('')
    const result = await linkClientUser(clientId, linkEmail.trim())
    if ('error' in result) {
      setLinkError(result.error)
    } else {
      setLinkSuccess('Usuário vinculado com sucesso!')
      setLinkEmail('')
      // Recarregar client_users e emails
      const users = await getClientUsers(clientId)
      setClientUsers(users)
      if (users.length > 0) {
        const emails = await getClientUserEmails(users.map((u) => u.user_id))
        setUserEmails(emails)
      }
    }
    setLinking(false)
  }

  async function handleUnlink(clientUserId: string) {
    if (!confirm('Desvincular este usuário?')) return
    setUnlinkingId(clientUserId)
    try {
      await unlinkClientUser(clientUserId)
      setClientUsers((prev) => prev.filter((u) => u.id !== clientUserId))
    } catch (err) {
      setLinkError(err instanceof Error ? err.message : 'Erro ao desvincular.')
    } finally {
      setUnlinkingId(null)
    }
  }

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '8px 12px', border: '1px solid #ddd',
    borderRadius: 6, fontSize: 14, boxSizing: 'border-box',
  }
  const labelStyle: React.CSSProperties = {
    display: 'block', fontSize: 13, color: '#555', marginBottom: 4, fontWeight: 500,
  }

  if (loadingPage) return <p style={{ color: '#555' }}>Carregando...</p>
  if (loadError) return <p style={{ color: '#e53e3e' }}>{loadError}</p>
  if (!client) return null

  return (
    <div style={{ maxWidth: 640 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <button
          onClick={() => router.push('/admin/clients')}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#555', fontSize: 20 }}
        >
          ←
        </button>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a' }}>{client.name}</h1>
      </div>

      {/* Seção 1: Editar dados */}
      <form
        onSubmit={handleSave}
        style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 24, marginBottom: 24, display: 'flex', flexDirection: 'column', gap: 16 }}
      >
        <h2 style={{ fontSize: 16, fontWeight: 700, color: '#1a1a1a', margin: 0 }}>Dados do Cliente</h2>
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 16 }}>
          <div>
            <label style={labelStyle}>Nome *</label>
            <input style={inputStyle} value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required />
          </div>
          <div>
            <label style={labelStyle}>Empresa</label>
            <input style={inputStyle} value={form.company ?? ''} onChange={(e) => setForm((p) => ({ ...p, company: e.target.value || null }))} />
          </div>
          <div style={isMobile ? {} : { gridColumn: '1 / -1' }}>
            <label style={labelStyle}>Email</label>
            <input type="email" style={inputStyle} value={form.email ?? ''} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value || null }))} />
          </div>
        </div>
        {saveError && <p style={{ color: '#e53e3e', fontSize: 13 }}>{saveError}</p>}
        {saveSuccess && <p style={{ color: '#95c13d', fontSize: 13 }}>{saveSuccess}</p>}
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="submit"
            disabled={saving}
            style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: saving ? '#aaa' : '#95c13d', color: 'white', cursor: saving ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}
          >
            {saving ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </form>

      {/* Seção 2: Usuários vinculados */}
      <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 24, marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, color: '#1a1a1a', marginBottom: 16 }}>Usuários com Acesso</h2>

        {clientUsers.length === 0 ? (
          <p style={{ color: '#888', fontSize: 14 }}>Nenhum usuário vinculado.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
            {clientUsers.map((cu) => (
              <div
                key={cu.id}
                style={{ background: '#f8f9fa', borderRadius: 6, padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
              >
                <div>
                  <div style={{ fontWeight: 500, fontSize: 14, color: '#1a1a1a' }}>
                    {userEmails[cu.user_id] ?? cu.user_id}
                  </div>
                  <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>role: {cu.role}</div>
                </div>
                <button
                  onClick={() => handleUnlink(cu.id)}
                  disabled={unlinkingId === cu.id}
                  style={{ background: 'none', border: '1px solid #e0e0e0', borderRadius: 6, padding: '4px 10px', cursor: unlinkingId === cu.id ? 'default' : 'pointer', color: '#e53e3e', fontSize: 12, opacity: unlinkingId === cu.id ? 0.4 : 1 }}
                >
                  Desvincular
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Vincular novo usuário */}
        <form onSubmit={handleLink} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            type="email"
            placeholder="email@exemplo.com"
            value={linkEmail}
            onChange={(e) => setLinkEmail(e.target.value)}
            style={{ ...inputStyle, flex: 1, minWidth: 200 }}
          />
          <button
            type="submit"
            disabled={linking}
            style={{ padding: '8px 16px', borderRadius: 6, border: 'none', background: linking ? '#aaa' : '#1a1a1a', color: 'white', cursor: linking ? 'default' : 'pointer', fontWeight: 600, fontSize: 14, whiteSpace: 'nowrap' }}
          >
            {linking ? 'Vinculando...' : 'Vincular usuário'}
          </button>
        </form>
        {linkError && <p style={{ color: '#e53e3e', fontSize: 13, marginTop: 8 }}>{linkError}</p>}
        {linkSuccess && <p style={{ color: '#95c13d', fontSize: 13, marginTop: 8 }}>{linkSuccess}</p>}
      </div>

      {/* Seção 3: Zona de perigo */}
      <div style={{ background: 'white', borderRadius: 8, border: '1px solid #fecaca', padding: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, color: '#c53030', marginBottom: 8 }}>Zona de Perigo</h2>
        <p style={{ fontSize: 13, color: '#888', marginBottom: 16 }}>Excluir o cliente remove todos os dados associados permanentemente.</p>
        <button
          onClick={handleDelete}
          style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: '#e53e3e', color: 'white', cursor: 'pointer', fontWeight: 600, fontSize: 14 }}
        >
          Excluir Cliente
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Adicionar botão de editar na listagem de clientes**

Em `website/src/app/admin/clients/page.tsx`, adicionar import:
```tsx
import { useRouter } from 'next/navigation'
```

Adicionar dentro do componente:
```tsx
const router = useRouter()
```

Localizar o `<thead>` da tabela e adicionar coluna "Ações":
```tsx
<th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Ações</th>
```
(Adicionar após o th de Email)

Localizar o bloco de render de cada cliente (`clients.map`) e adicionar célula de ação:
```tsx
<td style={{ padding: '12px 16px' }}>
  <button
    onClick={() => router.push(`/admin/clients/${c.id}`)}
    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#555', fontSize: 16 }}
    title="Editar cliente"
  >
    ✏️
  </button>
</td>
```
(Adicionar após o td de email)

- [ ] **Step 3: Verificar no browser**

Acessar `/admin/clients`:
- Coluna "Ações" com ✏️ aparece na tabela
- Clicar ✏️ → vai para `/admin/clients/[id]`

Acessar `/admin/clients/[id]`:
- Dados do cliente carregados no form
- Editar nome/empresa/email + salvar funciona
- Seção "Usuários com Acesso": lista vazia inicialmente
- Digitar email de usuário existente + clicar "Vincular": usuário aparece na lista com email
- Digitar email inexistente: erro "Usuário não encontrado..."
- Clicar "Desvincular": usuário removido da lista
- Clicar "Excluir Cliente": confirm → redireciona para `/admin/clients`

- [ ] **Step 4: Commit**

```bash
git add src/app/admin/clients/[id]/page.tsx src/app/admin/clients/page.tsx
git commit -m "feat: client detail page with edit, user linking, and delete"
```

---

## Self-Review

**Spec coverage:**
- [x] Mobile sidebar drawer com hambúrguer → Task 2
- [x] Overlay escuro + fechar ao clicar overlay/link/✕ → Task 2
- [x] Desktop sem mudança → Task 2 (condicional `isMobile`)
- [x] Dashboard grid responsivo → Task 3
- [x] Tabelas com overflow-x: auto → Task 3
- [x] Grids de formulário colapsando → Task 3 e Task 6
- [x] `/admin/categories` CRUD → Task 5
- [x] Link "Categorias" no sidebar → Task 2 (Step 1)
- [x] `createCategory`, `deleteCategory` → Task 4
- [x] `/admin/clients/[id]` editar dados → Task 8
- [x] Excluir cliente → Task 8
- [x] Listar usuários vinculados com emails → Task 8 (via `getClientUserEmails`)
- [x] Vincular usuário por email (opção C) → Task 7 + Task 8
- [x] Desvincular usuário → Task 8
- [x] Botão ✏️ na listagem de clientes → Task 8 Step 2
- [x] Editar instância inline → Task 6
- [x] Excluir instância → Task 6
- [x] `updateInstance`, `deleteInstance` → Task 4
- [x] `SUPABASE_SERVICE_ROLE_KEY` → Task 1 Step 3

**Nenhum placeholder, TBD ou TODO encontrado.**

**Consistência de tipos:**
- `InstanceFormData` usado em Task 6 corresponde ao tipo definido em `admin.ts` (Task 4 não altera o tipo)
- `ClientUser` importado de `@/types` em Task 8 corresponde ao tipo em `index.ts`
- `updateInstance` retorna `ProjectInstance` — consistente com o uso no Task 6 (`setInstances((prev) => prev.map(...))`)
- `linkClientUser` retorna `{ success: true } | { error: string }` — checado corretamente em Task 8 com `'error' in result`
- `getClientUserEmails` retorna `Record<string, string>` — acessado como `userEmails[cu.user_id]` em Task 8
