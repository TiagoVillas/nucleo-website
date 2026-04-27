# Admin Clients Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the `/admin/clients` table with a card grid showing per-client metrics (project count + people impacted), and clean dead "user linking" code from the edit modal. Add an "Abrir" button to `AccessSlugSection`.

**Architecture:** A new `getClientsWithStats()` service aggregates `project_instances` count and sum of `project_metrics.people_impacted` per client in two queries. The page then maps those rows into a card grid that exposes the public link with copy-and-open buttons. The edit modal is reduced from 4 sections to 3 (frontend-only — backend `client_users` code stays per pending decision).

**Tech Stack:** Next.js 16 (App Router) + TypeScript + Supabase. No test framework — verification = `npm run build` + `npm run lint` + manual browser smoke test.

---

## File Map

| Path | Action | Purpose |
|------|--------|---------|
| `src/services/admin.ts` | MODIFY | Add `ClientWithStats` type and `getClientsWithStats()` aggregation |
| `src/components/admin/AccessSlugSection.tsx` | MODIFY | Add "Abrir" button next to "Copiar" |
| `src/app/admin/clients/page.tsx` | REWRITE | Card grid + cleaned modal |

`src/app/actions/client-users.ts`, `getClientUsers` in `services/admin.ts`, and the `client_users` table are intentionally **not touched** — see "Decisões pendentes" in the spec.

---

## Task 1: Add `getClientsWithStats` to services/admin.ts

**Files:**
- Modify: `src/services/admin.ts`

The current `getClients()` only returns rows from `clients`. We need a variant that also returns per-client `instances_count` and `people_impacted`. Two queries (no embedded select) keep the implementation transparent.

- [ ] **Step 1: Add the type and function**

In `src/services/admin.ts`, immediately after the existing `getClients()` function (around line 113), insert:

```ts
export type ClientWithStats = Client & {
  instances_count: number
  people_impacted: number
}

export async function getClientsWithStats(): Promise<ClientWithStats[]> {
  const { data: clients, error: clientsError } = await supabase
    .from('clients')
    .select('*')
    .order('name')
  if (clientsError) throw new Error(clientsError.message)
  if (!clients || clients.length === 0) return []

  const clientIds = clients.map((c) => c.id)

  const { data: instances, error: instancesError } = await supabase
    .from('project_instances')
    .select('id, client_id, metrics:project_metrics(people_impacted)')
    .in('client_id', clientIds)
  if (instancesError) throw new Error(instancesError.message)

  const statsByClient = new Map<string, { count: number; impacted: number }>()
  for (const inst of instances ?? []) {
    const prev = statsByClient.get(inst.client_id) ?? { count: 0, impacted: 0 }
    const m = Array.isArray(inst.metrics) ? inst.metrics[0] : inst.metrics
    statsByClient.set(inst.client_id, {
      count: prev.count + 1,
      impacted: prev.impacted + (m?.people_impacted ?? 0),
    })
  }

  return clients.map((c) => {
    const s = statsByClient.get(c.id) ?? { count: 0, impacted: 0 }
    return { ...c, instances_count: s.count, people_impacted: s.impacted }
  })
}
```

The `Array.isArray(inst.metrics)` guard handles Supabase's quirk where joined relations sometimes come back as arrays even when 1:1 — this exact pattern is already used in `src/app/actions/public-access.ts` for the same `project_metrics` join.

- [ ] **Step 2: Verify build**

```bash
npm run build
```
Expected: passes clean.

- [ ] **Step 3: Commit**

```bash
git add src/services/admin.ts
git commit -m "feat(admin): add getClientsWithStats with project count + impact sum"
```

---

## Task 2: Add "Abrir" button to AccessSlugSection

**Files:**
- Modify: `src/components/admin/AccessSlugSection.tsx`

The URL preview row already has a "Copiar" button. Add a sibling "Abrir" button that opens the link in a new tab.

- [ ] **Step 1: Locate the URL preview row**

In `src/components/admin/AccessSlugSection.tsx`, find the `<div>` that contains the link preview and the "Copiar" button. It looks like this (around line 130–170):

```tsx
      <div
        style={{
          display: 'flex',
          gap: 8,
          alignItems: 'center',
          flexWrap: 'wrap',
          padding: '8px 12px',
          background: '#f8f9fa',
          borderRadius: 6,
          border: '1px solid #eee',
        }}
      >
        <span
          style={{
            fontSize: 12,
            color: '#1a1a1a',
            fontFamily: 'monospace',
            wordBreak: 'break-all',
            flex: 1,
          }}
        >
          {link}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          style={{
            padding: '4px 10px',
            borderRadius: 4,
            border: '1px solid #e0e0e0',
            background: copied ? '#dcfce7' : 'white',
            color: copied ? '#166534' : '#1a1a1a',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: 12,
            whiteSpace: 'nowrap',
          }}
        >
          {copied ? '✓ Copiado' : 'Copiar'}
        </button>
      </div>
```

- [ ] **Step 2: Add the "Abrir" button**

Insert this `<button>` immediately BEFORE the existing "Copiar" button (so order is: span — Abrir — Copiar):

```tsx
        {slug.length >= 2 && (
          <button
            type="button"
            onClick={() => window.open(link, '_blank', 'noopener,noreferrer')}
            style={{
              padding: '4px 10px',
              borderRadius: 4,
              border: '1px solid #e0e0e0',
              background: 'white',
              color: '#1a1a1a',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: 12,
              whiteSpace: 'nowrap',
            }}
          >
            ↗ Abrir
          </button>
        )}
```

The `slug.length >= 2` guard hides the button while the slug is invalid (matches the same threshold already used by `updateClientSlug`).

- [ ] **Step 3: Verify build and lint**

```bash
npm run build && npm run lint
```
Expected: build passes; no NEW lint errors (3 pre-existing errors in unrelated files are OK).

- [ ] **Step 4: Commit**

```bash
git add src/components/admin/AccessSlugSection.tsx
git commit -m "feat(admin): add Abrir button to AccessSlugSection"
```

---

## Task 3: Rewrite admin/clients page (cards + cleaned modal)

**Files:**
- Modify: `src/app/admin/clients/page.tsx`

This is the main visual change. Replace the `<table>` with a card grid, swap `getClients` for `getClientsWithStats`, and remove the dead "Usuários com Acesso" section from the modal.

- [ ] **Step 1: Replace the entire file**

Overwrite `src/app/admin/clients/page.tsx` with the content below. This is a complete rewrite — easier to review than a series of diffs because the modal cleanup, the card refactor, and the import changes all interlock.

```tsx
'use client'

import { useEffect, useState } from 'react'
import {
  getClientsWithStats,
  createClient,
  getClientById,
  updateClient,
  deleteClient,
} from '@/services/admin'
import AccessSlugSection from '@/components/admin/AccessSlugSection'
import type { Client } from '@/types'
import type { ClientFormData, ClientWithStats } from '@/services/admin'

function TrashIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#e53e3e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v6" /><path d="M14 11v6" />
      <path d="M9 6V4h6v2" />
    </svg>
  )
}

function PencilIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#555" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
    </svg>
  )
}

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '8px 12px', border: '1px solid #ddd',
  borderRadius: 6, fontSize: 14, boxSizing: 'border-box',
}
const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: 13, color: '#555', marginBottom: 4, fontWeight: 500,
}

// ─── Card de cliente ─────────────────────────────────────────────────────────
function ClientCard({
  client,
  onEdit,
  onDelete,
  deleting,
}: {
  client: ClientWithStats
  onEdit: () => void
  onDelete: () => void
  deleting: boolean
}) {
  const [copied, setCopied] = useState(false)
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : ''
  const link = `${baseUrl}/acompanhamento/${client.slug}`

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // silencioso — admin tooltip
    }
  }

  return (
    <div
      style={{
        background: 'white',
        borderRadius: 10,
        border: '1px solid #e0e0e0',
        padding: 18,
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        transition: 'box-shadow 150ms',
      }}
      onMouseEnter={(e) => (e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)')}
      onMouseLeave={(e) => (e.currentTarget.style.boxShadow = 'none')}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <h3 style={{ fontSize: 17, fontWeight: 700, color: '#1a1a1a', margin: 0, lineHeight: 1.3 }}>
            {client.name}
          </h3>
          {(client.company || client.email) && (
            <p style={{ fontSize: 12, color: '#888', margin: '4px 0 0', wordBreak: 'break-word' }}>
              {[client.company, client.email].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>
        <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
          <button
            onClick={onEdit}
            title="Editar"
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 6, display: 'flex', alignItems: 'center' }}
          >
            <PencilIcon />
          </button>
          <button
            onClick={onDelete}
            disabled={deleting}
            title="Excluir"
            style={{ background: 'none', border: 'none', cursor: deleting ? 'default' : 'pointer', opacity: deleting ? 0.4 : 1, padding: 6, display: 'flex', alignItems: 'center' }}
          >
            <TrashIcon />
          </button>
        </div>
      </div>

      <div
        style={{
          background: '#f8f9fa',
          border: '1px solid #eee',
          borderRadius: 6,
          padding: '8px 12px',
          display: 'flex',
          gap: 8,
          alignItems: 'center',
          flexWrap: 'wrap',
        }}
      >
        <span style={{ fontSize: 12, fontFamily: 'monospace', color: '#1a1a1a', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {link}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          style={{
            padding: '4px 10px',
            borderRadius: 4,
            border: '1px solid #e0e0e0',
            background: copied ? '#dcfce7' : 'white',
            color: copied ? '#166534' : '#1a1a1a',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: 12,
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          {copied ? '✓ Copiado' : 'Copiar link'}
        </button>
      </div>

      <div style={{ display: 'flex', gap: 24, paddingTop: 4 }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#1a1a1a', lineHeight: 1 }}>
            {client.instances_count.toLocaleString('pt-BR')}
          </div>
          <div style={{ fontSize: 11, color: '#888', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 4 }}>
            {client.instances_count === 1 ? 'Projeto' : 'Projetos'}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#1a1a1a', lineHeight: 1 }}>
            {client.people_impacted.toLocaleString('pt-BR')}
          </div>
          <div style={{ fontSize: 11, color: '#888', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 4 }}>
            Pessoas Impactadas
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Modal de edição (sem seção de Usuários com Acesso) ───────────────────────
function ClientEditModal({ clientId, onClose, onDeleted }: {
  clientId: string
  onClose: (updated?: Client) => void
  onDeleted: (id: string) => void
}) {
  const [client, setClient] = useState<Client | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [form, setForm] = useState<ClientFormData>({ name: '', company: null, email: null })
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    async function load() {
      try {
        const c = await getClientById(clientId)
        if (!c) { setLoadError('Cliente não encontrado.'); return }
        setClient(c)
        setForm({ name: c.name, company: c.company, email: c.email })
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : 'Erro ao carregar cliente.')
      } finally {
        setLoading(false)
      }
    }
    load()

    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [clientId, onClose])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) { setSaveError('Nome é obrigatório.'); return }
    setSaving(true); setSaveError('')
    try {
      await updateClient(clientId, { name: form.name, company: form.company || null, email: form.email || null })
      const updated = { ...client!, name: form.name, company: form.company || null, email: form.email || null }
      setClient(updated)
      onClose(updated)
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
      onDeleted(clientId)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Erro ao excluir cliente.')
    }
  }

  return (
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
      onClick={() => onClose()}
    >
      <div
        style={{ background: 'white', borderRadius: 10, width: '100%', maxWidth: 560, maxHeight: '90vh', overflowY: 'auto', position: 'relative' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ padding: '20px 24px 16px', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, background: 'white', zIndex: 1 }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, color: '#1a1a1a', margin: 0 }}>
            {loading ? 'Carregando...' : (client?.name ?? '—')}
          </h2>
          <button onClick={() => onClose()} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: '#888', lineHeight: 1, padding: '0 4px' }}>✕</button>
        </div>

        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          {loadError && <p style={{ color: '#e53e3e', fontSize: 13 }}>{loadError}</p>}

          {!loading && client && (
            <>
              {/* Dados */}
              <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <h3 style={{ fontSize: 14, fontWeight: 700, color: '#555', textTransform: 'uppercase', letterSpacing: 1, margin: 0 }}>Dados do Cliente</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                  <div>
                    <label style={labelStyle}>Nome *</label>
                    <input style={inputStyle} value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required />
                  </div>
                  <div>
                    <label style={labelStyle}>Empresa</label>
                    <input style={inputStyle} value={form.company ?? ''} onChange={(e) => setForm((p) => ({ ...p, company: e.target.value || null }))} />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={labelStyle}>Email</label>
                    <input type="email" style={inputStyle} value={form.email ?? ''} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value || null }))} />
                  </div>
                </div>
                {saveError && <p style={{ color: '#e53e3e', fontSize: 13, margin: 0 }}>{saveError}</p>}
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" disabled={saving} style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: saving ? '#aaa' : '#95c13d', color: 'white', cursor: saving ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}>
                    {saving ? 'Salvando...' : 'Salvar'}
                  </button>
                </div>
              </form>

              <hr style={{ border: 'none', borderTop: '1px solid #f0f0f0', margin: 0 }} />

              {/* Link de acompanhamento */}
              <AccessSlugSection
                clientId={clientId}
                initialSlug={client.slug}
                onSlugChanged={(s) => setClient((prev) => (prev ? { ...prev, slug: s } : prev))}
              />

              <hr style={{ border: 'none', borderTop: '1px solid #fecaca', margin: 0 }} />

              {/* Excluir */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <p style={{ fontSize: 13, color: '#888', margin: 0 }}>Excluir remove todos os dados associados.</p>
                <button onClick={handleDelete} style={{ padding: '7px 16px', borderRadius: 6, border: 'none', background: '#e53e3e', color: 'white', cursor: 'pointer', fontWeight: 600, fontSize: 13 }}>
                  Excluir cliente
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Página principal ─────────────────────────────────────────────────────────
export default function AdminClientsPage() {
  const [clients, setClients] = useState<ClientWithStats[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<ClientFormData>({ name: '', company: null, email: null, slug: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [editingClientId, setEditingClientId] = useState<string | null>(null)

  useEffect(() => {
    getClientsWithStats()
      .then((data) => setClients(data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Erro ao carregar clientes.'))
      .finally(() => setLoading(false))
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) { setError('Nome é obrigatório.'); return }
    setSaving(true); setError('')
    try {
      const client = await createClient({
        name: form.name,
        company: form.company || null,
        email: form.email || null,
        slug: form.slug?.trim() || undefined,
      })
      setClients((prev) => [{ ...client, instances_count: 0, people_impacted: 0 }, ...prev])
      setForm({ name: '', company: null, email: null, slug: '' })
      setShowForm(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar cliente.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Excluir o cliente "${name}"? Esta ação não pode ser desfeita.`)) return
    setDeletingId(id)
    try {
      await deleteClient(id)
      setClients((prev) => prev.filter((c) => c.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir cliente.')
    } finally {
      setDeletingId(null)
    }
  }

  function handleModalClose(updated?: Client) {
    if (updated) {
      setClients((prev) => prev.map((c) =>
        c.id === updated.id
          ? { ...c, name: updated.name, company: updated.company, email: updated.email, slug: updated.slug }
          : c
      ))
    }
    setEditingClientId(null)
  }

  function handleDeleted(id: string) {
    setClients((prev) => prev.filter((c) => c.id !== id))
    setEditingClientId(null)
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a' }}>Clientes</h1>
        <button
          onClick={() => { setShowForm((v) => !v); setError('') }}
          style={{ background: '#95c13d', color: 'white', padding: '8px 16px', borderRadius: 6, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 14 }}
        >
          {showForm ? '✕ Cancelar' : '+ Novo Cliente'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 20, marginBottom: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: '#1a1a1a', margin: 0 }}>Novo Cliente</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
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
            <div>
              <label style={labelStyle}>Slug do link</label>
              <input
                style={inputStyle}
                value={form.slug ?? ''}
                onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                placeholder={form.name ? `ex: ${form.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30)}` : 'ex: petrobras'}
              />
              <p style={{ fontSize: 11, color: '#888', marginTop: 4, marginBottom: 0 }}>
                Identificador da URL pública. Se vazio, será gerado do nome.
              </p>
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

      {error && !showForm && <p style={{ color: '#e53e3e', marginBottom: 16 }}>{error}</p>}

      {loading ? (
        <p style={{ color: '#555' }}>Carregando...</p>
      ) : clients.length === 0 ? (
        <div style={{ background: 'white', borderRadius: 10, border: '1px dashed #ddd', padding: 40, textAlign: 'center' }}>
          <p style={{ color: '#1a1a1a', fontSize: 15, fontWeight: 500, margin: 0 }}>Nenhum cliente cadastrado ainda.</p>
          <p style={{ color: '#888', fontSize: 13, margin: '6px 0 0' }}>Clique em <strong>+ Novo Cliente</strong> para começar.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 16 }}>
          {clients.map((c) => (
            <ClientCard
              key={c.id}
              client={c}
              onEdit={() => setEditingClientId(c.id)}
              onDelete={() => handleDelete(c.id, c.name)}
              deleting={deletingId === c.id}
            />
          ))}
        </div>
      )}

      {editingClientId && (
        <ClientEditModal
          clientId={editingClientId}
          onClose={handleModalClose}
          onDeleted={handleDeleted}
        />
      )}
    </div>
  )
}
```

**Notable changes vs. previous file:**
- Imports drop `linkClientUser`, `getClientUserEmails`, `unlinkClientUser`, `getClientUsers`, `ClientUser`. Adds `getClientsWithStats` and `ClientWithStats`.
- `ClientCard` is a new sub-component (~110 LOC) handling the card layout, link copy, and stats display.
- `PencilIcon` is a new local SVG (sibling of `TrashIcon`).
- `ClientEditModal` is reduced from 4 sections to 3 — all state/handlers/JSX for the user-linking section are gone.
- The list rendering (the `<table>`, the `<tr>` map, the empty-state row) is replaced by a CSS grid of `ClientCard`s plus a dedicated empty-state block.
- `clients` state is now `ClientWithStats[]` instead of `Client[]`. Optimistic updates after create wrap the new client with `instances_count: 0, people_impacted: 0`. After modal save, the reducer preserves the existing stats and only updates the non-stat fields.
- `handleDelete` no longer takes a `MouseEvent` (no row click to stop propagation).

- [ ] **Step 2: Verify build**

```bash
npm run build
```
Expected: passes clean. If TypeScript flags any unused-import warning, the leftover comes from the removal of user-linking imports — confirm and remove.

- [ ] **Step 3: Verify lint**

```bash
npm run lint
```
Expected: no NEW errors. Pre-existing errors (`Math.random` in some `page.tsx`, `<a>`/`<img>` warnings) are unchanged.

- [ ] **Step 4: Self-check via grep**

```bash
grep -n "linkClientUser\|getClientUserEmails\|unlinkClientUser\|getClientUsers" src/app/admin/clients/page.tsx
```
Expected: zero matches in `page.tsx`. (Other files like `services/admin.ts` should still have `getClientUsers` — that's intentional, see "Decisões pendentes" in the spec.)

```bash
grep -n "ClientCard\|ClientWithStats" src/app/admin/clients/page.tsx
```
Expected: at least one match for each.

- [ ] **Step 5: Commit**

```bash
git add src/app/admin/clients/page.tsx
git commit -m "$(cat <<'EOF'
feat(admin): card grid for clients page with metrics, clean modal

- ClientCard sub-component with public link copy + project/impact stats
- Page uses getClientsWithStats for project_instances count + people_impacted sum
- Modal reduced to Dados → Slug → Excluir (user-linking section removed)
- client_users backend untouched per pending decision (see spec)
EOF
)"
```

---

## Task 4: Manual smoke test

**Files:** none (verification only)

- [ ] **Step 1: Start dev server**

```bash
npm run dev
```
Wait for "Ready" log line.

- [ ] **Step 2: Verify page renders as cards**

Browser → `http://localhost:3000/admin/clients`

Check:
- Header "Clientes" + green "+ Novo Cliente" button (unchanged)
- Below: card grid (NOT a table)
- Each card shows: name (large, bold), company · email line (gray) if present, link box with truncated URL + Copiar button, two stats ("N Projetos" + "N Pessoas Impactadas") at the bottom
- Hover on a card → soft shadow appears
- The two action icons (✏️ pencil, 🗑️ trash) sit in the top-right corner of each card

- [ ] **Step 3: Verify metrics**

Pick a client you know has project instances. The card should show:
- "Projetos" count = number of `project_instances` with that `client_id` in Supabase
- "Pessoas Impactadas" = sum of `project_metrics.people_impacted` across those instances

Pick a fresh client with no instances → both should read `0`.

- [ ] **Step 4: Verify Copiar link works**

Click "Copiar link" on a card → button shows "✓ Copiado" green for 2s. Paste somewhere — should match the URL shown in the card.

- [ ] **Step 5: Verify edit modal is cleaned**

Click ✏️ on a card → modal opens with EXACTLY 3 sections:
- "Dados do Cliente" (form)
- "Link de Acompanhamento" (`AccessSlugSection`)
- "Excluir cliente" row

The "Usuários com Acesso (opcional)" section from before should NOT appear.

- [ ] **Step 6: Verify Abrir button in modal**

Inside `AccessSlugSection`, the URL preview row now has TWO buttons: "↗ Abrir" then "Copiar". Click "↗ Abrir" → opens the public dashboard in a new tab.

- [ ] **Step 7: Verify create flow**

Click "+ Novo Cliente" → form opens (4 fields, unchanged). Create a test client. New card appears at the top of the grid with "0 Projetos / 0 Pessoas Impactadas".

- [ ] **Step 8: Verify delete**

Click 🗑️ on the test client → confirm dialog → card disappears from grid.

- [ ] **Step 9: Verify mobile**

Resize browser to ~400px wide → cards stack to a single column. All buttons remain usable.

- [ ] **Step 10: Push to deploy**

```bash
git push origin main
```
Vercel auto-deploys. Re-run a quick visual check on production after deploy.

---

## Out of Scope

- Search / filter / sort UI
- Real-time refresh of stats
- Mobile-specific layout switching (`useIsMobile`) — pure CSS grid handles it
- Skeleton loaders
- Edition of slug from the card itself (stays in modal)
- Cleanup of `client_users` backend (waits for user decision after their meeting)
