# Slug URL + Presentation Title — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace random `access_token` URL with a memorable admin-editable `slug` per client, and fix the presentation list to show the actual title instead of `location_name`.

**Architecture:** Database column renamed from `access_token` to `slug` (already executed). All TypeScript types, server actions, route folder, page params, and admin UI are updated to match. The presentation list display is a single-file display swap.

**Tech Stack:** Next.js 16 (App Router), TypeScript, Supabase (server-only admin client), Tailwind.

**No test framework in this project.** Verification = `npm run build` (TS typecheck catches rename misses) + `npm run lint` + manual browser smoke test on dev server.

---

## File Map

| Path | Action | Purpose |
|------|--------|---------|
| `docs/migrations/20260427_replace_access_token_with_slug.sql` | CREATE | SQL versioning record (DB already migrated) |
| `src/types/index.ts` | MODIFY | `Client.access_token` → `Client.slug` |
| `src/app/actions/client-tokens.ts` | DELETE | replaced by client-slugs.ts |
| `src/app/actions/client-slugs.ts` | CREATE | `updateClientSlug` action |
| `src/app/actions/public-access.ts` | MODIFY | queries by slug, param renames |
| `src/app/acompanhamento/[token]/` | RENAME → `[slug]/` | route folder rename |
| `src/app/acompanhamento/[slug]/page.tsx` | MODIFY | param `token` → `slug` |
| `src/app/acompanhamento/[slug]/PublicDashboardView.tsx` | MODIFY | prop + href rename |
| `src/app/acompanhamento/[slug]/projeto/[id]/page.tsx` | MODIFY | param `token` → `slug` |
| `src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx` | MODIFY | prop + href rename + presentation title fix |
| `src/components/admin/AccessTokenSection.tsx` | DELETE | replaced |
| `src/components/admin/AccessSlugSection.tsx` | CREATE | editable slug input + save |
| `src/app/admin/clients/[id]/page.tsx` | MODIFY | swap import, pass `slug` prop |

---

## Task 1: Record the migration file

**Files:**
- Create: `docs/migrations/20260427_replace_access_token_with_slug.sql`

The SQL already ran in Supabase. This file only exists for version-control history (matching pattern of existing `docs/migrations/`).

- [ ] **Step 1: Create file with the exact SQL that ran**

Write to `docs/migrations/20260427_replace_access_token_with_slug.sql`:

```sql
-- Replace random access_token with editable slug per client.
-- Backfills existing clients by slugifying their name.

ALTER TABLE clients ADD COLUMN slug TEXT;

UPDATE clients
SET slug = lower(regexp_replace(name, '[^a-zA-Z0-9]+', '-', 'g'));

ALTER TABLE clients ALTER COLUMN slug SET NOT NULL;
ALTER TABLE clients ADD CONSTRAINT clients_slug_unique UNIQUE (slug);
ALTER TABLE clients ADD CONSTRAINT clients_slug_format CHECK (slug ~ '^[a-z0-9-]+$');

ALTER TABLE clients DROP COLUMN access_token;
```

- [ ] **Step 2: Commit**

```bash
git add docs/migrations/20260427_replace_access_token_with_slug.sql
git commit -m "docs: record access_token → slug migration"
```

---

## Task 2: Update Client type

**Files:**
- Modify: `src/types/index.ts`

- [ ] **Step 1: Replace `access_token` with `slug` in the Client type**

In `src/types/index.ts`, find the `Client` type and change the `access_token: string` line to `slug: string`. Final type:

```ts
export type Client = {
  id: string
  name: string
  company: string | null
  email: string | null
  slug: string
  created_at: string
}
```

**Note:** After this step `npm run build` will fail in 3 places (`client-tokens.ts`, `public-access.ts`, `AccessTokenSection.tsx`, admin page). Those are fixed in Tasks 3–8. Don't commit yet — commit at end of Task 8 to keep the build green at every commit boundary.

---

## Task 3: Replace token action with slug action

**Files:**
- Delete: `src/app/actions/client-tokens.ts`
- Create: `src/app/actions/client-slugs.ts`

- [ ] **Step 1: Delete the old action file**

```bash
rm src/app/actions/client-tokens.ts
```

- [ ] **Step 2: Create the new action file**

Write to `src/app/actions/client-slugs.ts`:

```ts
'use server'

import { supabaseAdmin } from '@/lib/supabase-admin'

const SLUG_REGEX = /^[a-z0-9-]+$/

function normalizeSlug(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export async function updateClientSlug(
  clientId: string,
  rawSlug: string
): Promise<{ slug: string } | { error: string }> {
  const slug = normalizeSlug(rawSlug)

  if (slug.length < 2) {
    return { error: 'Slug muito curto (mínimo 2 caracteres).' }
  }
  if (!SLUG_REGEX.test(slug)) {
    return { error: 'Slug inválido. Use apenas letras, números e hífens.' }
  }

  const { error } = await supabaseAdmin
    .from('clients')
    .update({ slug })
    .eq('id', clientId)

  if (error) {
    if (error.code === '23505') return { error: 'Este slug já está em uso.' }
    return { error: error.message }
  }

  return { slug }
}
```

`23505` is Postgres's unique-violation SQLSTATE — covers the `clients_slug_unique` constraint.

---

## Task 4: Update public-access queries

**Files:**
- Modify: `src/app/actions/public-access.ts`

- [ ] **Step 1: Replace `getPublicDashboard` to query by slug**

In `src/app/actions/public-access.ts`, replace the existing `getPublicDashboard` function (lines 18–72) with:

```ts
export async function getPublicDashboard(
  slug: string
): Promise<PublicDashboardData | null> {
  if (!slug || slug.length < 2) return null

  const { data: client, error: clientError } = await supabaseAdmin
    .from('clients')
    .select('*')
    .eq('slug', slug)
    .maybeSingle()

  if (clientError || !client) return null

  const { data: instances, error: instancesError } = await supabaseAdmin
    .from('project_instances')
    .select('*, project:projects(*, category:categories(*)), client:clients(*)')
    .eq('client_id', client.id)
    .order('created_at', { ascending: false })

  if (instancesError) throw new Error(instancesError.message)

  const ids = (instances ?? []).map((i) => i.id)

  const metricsByInstance: Record<string, ProjectMetrics> = {}
  const completedByInstance: Record<string, number> = {}

  if (ids.length > 0) {
    const [metricsRes, presRes] = await Promise.all([
      supabaseAdmin
        .from('project_metrics')
        .select('*')
        .in('project_instance_id', ids),
      supabaseAdmin
        .from('presentations')
        .select('project_instance_id')
        .in('project_instance_id', ids)
        .eq('status', 'completed'),
    ])

    for (const m of metricsRes.data ?? []) {
      metricsByInstance[m.project_instance_id] = m
    }
    for (const row of presRes.data ?? []) {
      completedByInstance[row.project_instance_id] =
        (completedByInstance[row.project_instance_id] ?? 0) + 1
    }
  }

  return {
    client: client as Client,
    instances: (instances ?? []) as ProjectInstance[],
    metricsByInstance,
    completedByInstance,
  }
}
```

- [ ] **Step 2: Replace `getPublicInstance` to query by slug**

Replace the existing `getPublicInstance` function (lines 81–123) with:

```ts
export async function getPublicInstance(
  slug: string,
  instanceId: string
): Promise<PublicInstanceData | null> {
  if (!slug || slug.length < 2) return null

  const { data: client } = await supabaseAdmin
    .from('clients')
    .select('*')
    .eq('slug', slug)
    .maybeSingle()

  if (!client) return null

  const { data: instance } = await supabaseAdmin
    .from('project_instances')
    .select('*, project:projects(*, category:categories(*)), client:clients(*)')
    .eq('id', instanceId)
    .eq('client_id', client.id)
    .maybeSingle()

  if (!instance) return null

  const [metricsRes, presRes] = await Promise.all([
    supabaseAdmin
      .from('project_metrics')
      .select('*')
      .eq('project_instance_id', instanceId)
      .maybeSingle(),
    supabaseAdmin
      .from('presentations')
      .select('*')
      .eq('project_instance_id', instanceId)
      .order('presentation_date', { ascending: true }),
  ])

  return {
    client: client as Client,
    instance: instance as ProjectInstance,
    metrics: (metricsRes.data as ProjectMetrics | null) ?? null,
    presentations: (presRes.data ?? []) as Presentation[],
  }
}
```

---

## Task 5: Rename route folder

**Files:**
- Move: `src/app/acompanhamento/[token]/` → `src/app/acompanhamento/[slug]/`

- [ ] **Step 1: Rename the folder via git mv**

```bash
git mv 'src/app/acompanhamento/[token]' 'src/app/acompanhamento/[slug]'
```

`git mv` preserves history. Verify with `ls 'src/app/acompanhamento/[slug]/'` — should list `PublicDashboardView.tsx`, `page.tsx`, `projeto/`.

---

## Task 6: Update page.tsx files (params token → slug)

**Files:**
- Modify: `src/app/acompanhamento/[slug]/page.tsx`
- Modify: `src/app/acompanhamento/[slug]/projeto/[id]/page.tsx`

- [ ] **Step 1: Update root page.tsx**

Replace the entire body of `src/app/acompanhamento/[slug]/page.tsx` with:

```tsx
import { notFound } from 'next/navigation'
import { getPublicDashboard } from '@/app/actions/public-access'
import PublicDashboardView from './PublicDashboardView'

export const metadata = {
  title: 'Acompanhamento — Núcleo Cultural',
  robots: { index: false, follow: false },
}

export default async function PublicDashboardPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const data = await getPublicDashboard(slug)
  if (!data) notFound()

  return <PublicDashboardView slug={slug} data={data} />
}
```

- [ ] **Step 2: Update instance page.tsx**

Replace the entire body of `src/app/acompanhamento/[slug]/projeto/[id]/page.tsx` with:

```tsx
import { notFound } from 'next/navigation'
import { getPublicInstance } from '@/app/actions/public-access'
import PublicInstanceView from './PublicInstanceView'

export const metadata = {
  title: 'Projeto — Núcleo Cultural',
  robots: { index: false, follow: false },
}

export default async function PublicInstancePage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>
}) {
  const { slug, id } = await params
  const data = await getPublicInstance(slug, id)
  if (!data) notFound()

  return <PublicInstanceView slug={slug} data={data} />
}
```

---

## Task 7: Update view components (props + hrefs + presentation title)

**Files:**
- Modify: `src/app/acompanhamento/[slug]/PublicDashboardView.tsx`
- Modify: `src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx`

- [ ] **Step 1: PublicDashboardView — rename prop and href**

In `src/app/acompanhamento/[slug]/PublicDashboardView.tsx`:

Replace lines 7–14 (component signature) with:

```tsx
export default function PublicDashboardView({
  slug,
  data,
}: {
  slug: string
  data: PublicDashboardData
}) {
```

Replace line 94 (the Link href):

```tsx
                  href={`/acompanhamento/${slug}/projeto/${instance.id}`}
```

- [ ] **Step 2: PublicInstanceView — rename prop and href**

In `src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx`:

Replace lines 32–38 (component signature) with:

```tsx
export default function PublicInstanceView({
  slug,
  data,
}: {
  slug: string
  data: PublicInstanceData
}) {
```

Replace line 93 (the back-link href):

```tsx
          href={`/acompanhamento/${slug}`}
```

- [ ] **Step 3: PublicInstanceView — fix presentation title and add location_name to info row**

Same file. Replace line 197 (the title span):

```tsx
                        <span
                          className="font-semibold truncate"
                          style={{ color: 'var(--color-text)' }}
                        >
                          {p.title ?? 'Apresentação'}
                        </span>
```

Replace lines 208–219 (the info row div) with:

```tsx
                    <div
                      className="flex flex-wrap gap-x-4 gap-y-1 text-xs"
                      style={{ color: 'var(--color-text-secondary)' }}
                    >
                      {p.location_name && <span>{p.location_name}</span>}
                      {p.city && <span>{p.city}</span>}
                      {p.presentation_date && (
                        <span>{formatDate(p.presentation_date)}</span>
                      )}
                      {p.audience && (
                        <span>{p.audience.toLocaleString('pt-BR')} pessoas</span>
                      )}
                    </div>
```

`p.address` block below stays unchanged.

---

## Task 8: Replace admin token component with slug component

**Files:**
- Delete: `src/components/admin/AccessTokenSection.tsx`
- Create: `src/components/admin/AccessSlugSection.tsx`
- Modify: `src/app/admin/clients/[id]/page.tsx`

- [ ] **Step 1: Delete the old component**

```bash
rm src/components/admin/AccessTokenSection.tsx
```

- [ ] **Step 2: Create the new component**

Write to `src/components/admin/AccessSlugSection.tsx`:

```tsx
'use client'

import { useState } from 'react'
import { updateClientSlug } from '@/app/actions/client-slugs'

type Props = {
  clientId: string
  initialSlug: string
  onSlugChanged?: (newSlug: string) => void
}

export default function AccessSlugSection({
  clientId,
  initialSlug,
  onSlugChanged,
}: Props) {
  const [slug, setSlug] = useState(initialSlug)
  const [draft, setDraft] = useState(initialSlug)
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : ''
  const link = `${baseUrl}/acompanhamento/${slug}`
  const dirty = draft.trim() !== slug

  async function handleSave() {
    setSaving(true)
    setError('')
    setSuccess('')
    const result = await updateClientSlug(clientId, draft)
    if ('error' in result) {
      setError(result.error)
    } else {
      setSlug(result.slug)
      setDraft(result.slug)
      setSuccess('Slug salvo!')
      onSlugChanged?.(result.slug)
      setTimeout(() => setSuccess(''), 2000)
    }
    setSaving(false)
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Não foi possível copiar.')
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <h3
        style={{
          fontSize: 14,
          fontWeight: 700,
          color: '#555',
          textTransform: 'uppercase',
          letterSpacing: 1,
          margin: 0,
        }}
      >
        Link de Acompanhamento
      </h3>
      <p style={{ fontSize: 12, color: '#888', margin: 0 }}>
        Defina um identificador memorável (ex: <code>petrobras</code>). Apenas letras minúsculas, números e hífens.
      </p>

      <div
        style={{
          display: 'flex',
          gap: 8,
          alignItems: 'stretch',
          flexWrap: 'wrap',
        }}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="petrobras"
          style={{
            flex: '1 1 240px',
            padding: '8px 12px',
            border: '1px solid #ddd',
            borderRadius: 6,
            fontSize: 13,
            background: 'white',
            color: '#1a1a1a',
            fontFamily: 'monospace',
            minWidth: 0,
          }}
        />
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || !dirty}
          style={{
            padding: '8px 14px',
            borderRadius: 6,
            border: 'none',
            background: saving || !dirty ? '#aaa' : '#1a1a1a',
            color: 'white',
            cursor: saving || !dirty ? 'default' : 'pointer',
            fontWeight: 600,
            fontSize: 13,
            whiteSpace: 'nowrap',
          }}
        >
          {saving ? 'Salvando...' : 'Salvar'}
        </button>
      </div>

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

      {error && (
        <p style={{ color: '#e53e3e', fontSize: 12, margin: 0 }}>{error}</p>
      )}
      {success && (
        <p style={{ color: '#166534', fontSize: 12, margin: 0 }}>{success}</p>
      )}
    </div>
  )
}
```

- [ ] **Step 3: Wire the new component in the admin page**

In `src/app/admin/clients/[id]/page.tsx`:

Replace line 8 (import):

```tsx
import AccessSlugSection from '@/components/admin/AccessSlugSection'
```

Replace lines 192–198 (the wrapper `<div>` with the old component) with:

```tsx
      {/* Seção: Link de acompanhamento */}
      <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 24, marginBottom: 24 }}>
        <AccessSlugSection
          clientId={clientId}
          initialSlug={client.slug}
          onSlugChanged={(s) => setClient((prev) => (prev ? { ...prev, slug: s } : prev))}
        />
      </div>
```

- [ ] **Step 4: Run typecheck/build**

```bash
npm run build
```

Expected: build succeeds. If it fails, the error will name the file/line — fix it before continuing. Likely culprits: leftover `access_token` reference, `params.token` not renamed, missing import.

- [ ] **Step 5: Run lint**

```bash
npm run lint
```

Expected: no errors.

- [ ] **Step 6: Commit the entire refactor**

```bash
git add -A
git commit -m "$(cat <<'EOF'
feat: replace access_token with editable slug + fix presentation title

- clients.access_token → clients.slug (admin-editable)
- /acompanhamento/[token] → /acompanhamento/[slug]
- new AccessSlugSection component with save/copy
- presentation list uses title as headline, location_name moved to info row
EOF
)"
```

---

## Task 9: Manual smoke test on dev server

**Files:** none (verification only)

- [ ] **Step 1: Start dev server**

```bash
npm run dev
```

Wait for "Ready" log line.

- [ ] **Step 2: Verify admin slug editor**

In browser: `http://localhost:3000/admin/clients/<any-client-id>`

Check:
- "Link de Acompanhamento" section shows the current slug in the input
- URL preview below shows `http://localhost:3000/acompanhamento/<slug>`
- Edit slug to something new (e.g., "petrobras-test"), click Salvar — should see "Slug salvo!" green
- Try saving an invalid slug ("Pet Robras!") — should normalize to "pet-robras" and save
- Try saving an empty / one-char slug — should show error "Slug muito curto"

- [ ] **Step 3: Verify public dashboard route**

In browser: `http://localhost:3000/acompanhamento/<the-slug-you-just-saved>`

Check:
- Page renders with "Olá, <client name>"
- Project instance cards show as before
- Clicking a card navigates to `/acompanhamento/<slug>/projeto/<id>`

- [ ] **Step 4: Verify presentation title fix**

On instance page (from Step 3), in "Apresentações" section:
- Each presentation card shows the **title** (from `presentations.title`) as the bold headline
- Below the title: `location_name · city · date · audience` in the gray info row
- `address` (if any) on its own line below

If a presentation has no `title` set in the DB, the headline shows "Apresentação" (defensive fallback).

- [ ] **Step 5: Verify old token URL returns 404**

In browser: `http://localhost:3000/acompanhamento/somerandomstring` → should 404. (No `access_token` column anymore.)

- [ ] **Step 6: Stop dev server**

Ctrl+C the `npm run dev` process.

- [ ] **Step 7: Push to deploy**

```bash
git push origin main
```

Vercel auto-deploys. Check the deployment in Vercel dashboard, then re-run smoke test (Steps 2–5) on the production URL.

---

## Out of Scope

- Reserved-slug validation (admin, api, etc.) — add only if a conflict actually surfaces
- Redirect from old `/acompanhamento/[token]` URLs — old links die intentionally; admin shares new ones
- Slug history / aliases when admin renames — not requested
- Tests — project has no test framework; setting one up just for this refactor is YAGNI
