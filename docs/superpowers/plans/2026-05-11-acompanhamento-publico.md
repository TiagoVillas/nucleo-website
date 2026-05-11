# Acompanhamento Público — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a public, indexable `/acompanhamento` page that aggregates all running + completed project instances (with totals hero), plus a public detail route `/acompanhamento/instancia/[id]`, and expose it in the main nav.

**Architecture:** Two new Server Components (`/acompanhamento/page.tsx` and `/acompanhamento/instancia/[id]/page.tsx`) read from two new server actions in `src/app/actions/public-access.ts`. The card visual from the existing per-client dashboard and the existing instance detail view are extracted into shared components in `src/components/acompanhamento/` and reused by both the new public routes and the existing slug-based routes (no behavior change for clients).

**Tech Stack:** Next.js App Router 16, TypeScript, Tailwind, Supabase (`supabaseAdmin` via service-role key, already wired).

**Testing note:** This codebase has no test framework configured. Each task verifies via `npm run lint` + `tsc --noEmit` (or `npm run build` at major checkpoints) plus a manual browser smoke check on `npm run dev`. There is no TDD layer in the steps below — type-check + visual check is the verification standard for this project.

**Working directory:** All paths are relative to `/Users/tvillas/Documents/MyPROJECTS/nucleo-website/website/`. The `website/` folder is the git repo (branch `main`).

---

## File map

**Create:**
- `src/components/acompanhamento/InstanceCard.tsx` — card visual (extracted)
- `src/components/acompanhamento/InstanceList.tsx` — list wrapper
- `src/components/acompanhamento/TotalsHero.tsx` — aggregate stats hero
- `src/components/acompanhamento/PublicInstanceView.tsx` — moved from `app/acompanhamento/[slug]/projeto/[id]/`
- `src/app/acompanhamento/page.tsx` — public index
- `src/app/acompanhamento/instancia/[id]/page.tsx` — public detail

**Modify:**
- `src/app/actions/public-access.ts` — add `getPublicTrackingOverview`, `getPublicInstanceById`
- `src/app/acompanhamento/[slug]/PublicDashboardView.tsx` — use `InstanceCard`/`InstanceList`
- `src/app/acompanhamento/[slug]/projeto/[id]/page.tsx` — import shared `PublicInstanceView`, pass `backHref`
- `src/components/layout/Header.tsx` — add nav link
- `src/components/layout/MobileMenu.tsx` — add nav link
- `src/app/sitemap.ts` — add `/acompanhamento` static + dynamic instance URLs

**Delete:**
- `src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx` (replaced by moved file)

---

## Task 1: Extract `InstanceCard` from `PublicDashboardView`

Refactor only. After this task, `/acompanhamento/[slug]` must render identically to before.

**Files:**
- Create: `src/components/acompanhamento/InstanceCard.tsx`
- Create: `src/components/acompanhamento/InstanceList.tsx`
- Modify: `src/app/acompanhamento/[slug]/PublicDashboardView.tsx`

- [ ] **Step 1: Create `InstanceCard.tsx`**

Create `src/components/acompanhamento/InstanceCard.tsx`:

```tsx
'use client'

import Image from 'next/image'
import Link from 'next/link'
import type { ProjectInstance } from '@/types'

export type InstanceCardProps = {
  instance: ProjectInstance
  completed: number
  peopleImpacted: number
  href: string
}

export default function InstanceCard({
  instance,
  completed,
  peopleImpacted,
  href,
}: InstanceCardProps) {
  const project = instance.project

  return (
    <Link
      href={href}
      className="bg-white rounded-xl border overflow-hidden cursor-pointer hover:shadow-md transition-shadow flex"
      style={{ borderColor: '#eeeeee', minHeight: 120 }}
    >
      <div
        className="relative shrink-0"
        style={{ width: '35%', minWidth: 120, maxWidth: 200 }}
      >
        {project?.cover_image ? (
          <Image
            src={project.cover_image}
            alt={project.title}
            fill
            className="object-cover"
            sizes="200px"
          />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center text-2xl font-bold"
            style={{
              backgroundColor: 'var(--color-primary-light)',
              color: 'var(--color-primary)',
            }}
          >
            {project?.title?.[0]?.toUpperCase() ?? 'P'}
          </div>
        )}
      </div>

      <div className="flex flex-col justify-between p-4 flex-1 min-w-0">
        <div>
          <div className="flex flex-wrap items-center gap-1.5 mb-1">
            {project?.category && (
              <span
                className="text-xs px-2 py-0.5 rounded-full"
                style={{
                  backgroundColor: 'var(--color-primary-light)',
                  color: 'var(--color-primary-dark)',
                }}
              >
                {project.category.name}
              </span>
            )}
          </div>
          <h3
            className="font-semibold text-base leading-snug mb-1"
            style={{ color: 'var(--color-text)' }}
          >
            {project?.title ?? 'Projeto'}
          </h3>
          {project?.description && (
            <p
              className="text-xs line-clamp-2"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              {project.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2 mt-3">
          <span
            className="text-xs px-2 py-0.5 rounded-full font-medium"
            style={{
              backgroundColor: completed > 0 ? '#dcfce7' : '#f3f4f6',
              color: completed > 0 ? '#166534' : '#6b7280',
            }}
          >
            {completed} {completed === 1 ? 'apresentação concluída' : 'apresentações concluídas'}
          </span>
          <span
            className="text-xs px-2 py-0.5 rounded-full font-medium"
            style={{
              backgroundColor: '#f3f4f6',
              color: '#6b7280',
            }}
          >
            {peopleImpacted.toLocaleString('pt-BR')} pessoas impactadas
          </span>
        </div>
      </div>
    </Link>
  )
}
```

- [ ] **Step 2: Create `InstanceList.tsx`**

Create `src/components/acompanhamento/InstanceList.tsx`:

```tsx
'use client'

import type { ProjectInstance } from '@/types'
import InstanceCard from './InstanceCard'

export type InstanceListProps = {
  instances: ProjectInstance[]
  completedByInstance: Record<string, number>
  peopleImpactedByInstance: Record<string, number>
  hrefFor: (instance: ProjectInstance) => string
  emptyTitle?: string
  emptyDescription?: string
}

export default function InstanceList({
  instances,
  completedByInstance,
  peopleImpactedByInstance,
  hrefFor,
  emptyTitle = 'Nenhum projeto registrado ainda',
  emptyDescription = 'Quando um projeto for adicionado, ele aparecerá aqui.',
}: InstanceListProps) {
  if (instances.length === 0) {
    return (
      <div
        className="rounded-xl border-2 border-dashed flex flex-col items-center justify-center py-20 text-center"
        style={{ borderColor: '#dddddd' }}
      >
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center mb-4"
          style={{ backgroundColor: 'var(--color-primary-light)' }}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ color: 'var(--color-primary)' }}
          >
            <path d="M3 3h18v18H3z" />
            <path d="M3 9h18M9 21V9" />
          </svg>
        </div>
        <p
          className="font-medium mb-1"
          style={{ color: 'var(--color-text)' }}
        >
          {emptyTitle}
        </p>
        <p
          className="text-sm"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          {emptyDescription}
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {instances.map((instance) => (
        <InstanceCard
          key={instance.id}
          instance={instance}
          completed={completedByInstance[instance.id] ?? 0}
          peopleImpacted={peopleImpactedByInstance[instance.id] ?? 0}
          href={hrefFor(instance)}
        />
      ))}
    </div>
  )
}
```

- [ ] **Step 3: Refactor `PublicDashboardView.tsx` to use `InstanceList`**

Replace the full contents of `src/app/acompanhamento/[slug]/PublicDashboardView.tsx`:

```tsx
'use client'

import type { PublicDashboardData } from '@/app/actions/public-access'
import InstanceList from '@/components/acompanhamento/InstanceList'

export default function PublicDashboardView({
  slug,
  data,
}: {
  slug: string
  data: PublicDashboardData
}) {
  const { client, instances, completedByInstance, peopleImpactedByInstance } = data

  return (
    <div
      className="min-h-[calc(100vh-64px)]"
      style={{ backgroundColor: 'var(--color-bg-alt)' }}
    >
      <div className="max-w-5xl mx-auto px-6 py-12">
        <div className="mb-10">
          <h1
            className="text-3xl font-bold mb-1"
            style={{
              color: 'var(--color-text)',
              fontFamily: 'var(--font-poppins)',
            }}
          >
            Olá, {client.name}
          </h1>
          <p
            className="text-sm"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            Acompanhe aqui os projetos monitorados pela sua organização.
          </p>
        </div>

        <h2
          className="text-sm font-semibold uppercase tracking-widest mb-6"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          Projetos monitorados
        </h2>

        <InstanceList
          instances={instances}
          completedByInstance={completedByInstance}
          peopleImpactedByInstance={peopleImpactedByInstance}
          hrefFor={(instance) => `/acompanhamento/${slug}/projeto/${instance.id}`}
          emptyTitle="Nenhum projeto registrado ainda"
          emptyDescription="Quando um projeto for associado à sua conta, ele aparecerá aqui."
        />
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 5: Verify lint passes**

Run: `npm run lint`
Expected: no errors related to changed files.

- [ ] **Step 6: Manual smoke check**

Run `npm run dev`, open `http://localhost:3000/acompanhamento/<any-existing-client-slug>`. Verify the page renders the same as before (same cards, same metrics, same empty state). Clicking a card still goes to `/acompanhamento/<slug>/projeto/<id>`.

- [ ] **Step 7: Commit**

```bash
git add src/components/acompanhamento/InstanceCard.tsx src/components/acompanhamento/InstanceList.tsx src/app/acompanhamento/[slug]/PublicDashboardView.tsx
git commit -m "refactor: extract InstanceCard and InstanceList from PublicDashboardView"
```

---

## Task 2: Move `PublicInstanceView` to shared, add `backHref` prop

Refactor only. After this task, `/acompanhamento/[slug]/projeto/[id]` must render identically.

**Files:**
- Create: `src/components/acompanhamento/PublicInstanceView.tsx`
- Delete: `src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx`
- Modify: `src/app/acompanhamento/[slug]/projeto/[id]/page.tsx`

- [ ] **Step 1: Create the moved `PublicInstanceView.tsx` with `backHref` prop**

Create `src/components/acompanhamento/PublicInstanceView.tsx` with the full body below (it's the current file from `app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx`, but with `slug` replaced by `backHref`):

```tsx
'use client'

import Image from 'next/image'
import Link from 'next/link'
import type { PublicInstanceData } from '@/app/actions/public-access'

const STATUS_LABEL: Record<string, string> = {
  completed: 'Concluída',
  scheduled: 'Agendada',
  rescheduled: 'Remarcada',
  cancelled: 'Cancelada',
}

const STATUS_DOT_COLOR: Record<string, string> = {
  completed: '#22c55e',
  scheduled: '#3b82f6',
  rescheduled: '#eab308',
  cancelled: '#ef4444',
}

const STATUS_BG_COLOR: Record<string, string> = {
  completed: 'rgba(34, 197, 94, 0.2)',
  scheduled: 'rgba(59, 130, 246, 0.2)',
  rescheduled: 'rgba(234, 179, 8, 0.2)',
  cancelled: 'rgba(239, 68, 68, 0.2)',
}

const STATUS_BORDER_COLOR: Record<string, string> = {
  completed: 'rgba(34, 197, 94, 0.4)',
  scheduled: 'rgba(59, 130, 246, 0.4)',
  rescheduled: 'rgba(234, 179, 8, 0.4)',
  cancelled: 'rgba(239, 68, 68, 0.4)',
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return null
  return new Date(dateStr).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function PublicInstanceView({
  backHref,
  data,
}: {
  backHref: string
  data: PublicInstanceData
}) {
  const { instance, presentations } = data
  const completedPresentations = presentations.filter((p) => p.status === 'completed')
  const completedCount = completedPresentations.length
  const peopleImpacted = completedPresentations.reduce(
    (sum, p) => sum + (p.audience ?? 0),
    0
  )
  const project = instance.project

  return (
    <div
      className="min-h-[calc(100vh-64px)]"
      style={{ backgroundColor: 'var(--color-bg-alt)' }}
    >
      <div
        className="relative w-full overflow-hidden"
        style={{ height: '80vh', backgroundColor: 'var(--color-bg-alt)' }}
      >
        {project?.cover_image ? (
          <Image
            src={project.cover_image}
            alt={project?.title ?? ''}
            fill
            className="object-contain"
            sizes="100vw"
            priority
          />
        ) : (
          <div
            className="w-full h-full"
            style={{ backgroundColor: 'var(--color-bg-dark)' }}
          />
        )}
        <Link
          href={backHref}
          className="absolute top-4 left-4 md:top-6 md:left-6 flex items-center gap-1 text-sm text-white font-medium px-3 py-1.5 rounded-lg transition-colors"
          style={{ backgroundColor: 'rgba(0,0,0,0.35)' }}
        >
          ← Voltar
        </Link>
      </div>

      {instance.sponsor_logo && (
        <div className="w-full flex items-center justify-center py-12 px-6">
          <Image
            src={instance.sponsor_logo}
            alt={instance.sponsor_name ?? 'Patrocinador'}
            width={1200}
            height={420}
            className="object-contain"
            style={{ maxHeight: 420, width: 'auto', maxWidth: 840 }}
          />
        </div>
      )}

      <div className="max-w-4xl mx-auto px-6 py-10 flex flex-col gap-10">
        <div>
          {project?.category && (
            <span
              className="inline-block text-xs px-2 py-0.5 rounded-full mb-3 font-medium"
              style={{
                backgroundColor: 'var(--color-primary)',
                color: 'white',
              }}
            >
              {project.category.name}
            </span>
          )}
          <h1
            className="text-2xl md:text-3xl font-bold"
            style={{ color: 'var(--color-text)', fontFamily: 'var(--font-poppins)' }}
          >
            {project?.title ?? 'Projeto'}
          </h1>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div
            className="bg-white rounded-xl border p-6 text-center"
            style={{ borderColor: '#eeeeee' }}
          >
            <p
              className="font-bold mb-1"
              style={{
                fontSize: '2rem',
                color: 'var(--color-text)',
                fontFamily: 'var(--font-poppins)',
              }}
            >
              {completedCount}
            </p>
            <p
              className="text-xs font-medium uppercase tracking-wide"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              Apresentações Concluídas
            </p>
          </div>
          <div
            className="bg-white rounded-xl border p-6 text-center"
            style={{ borderColor: '#eeeeee' }}
          >
            <p
              className="font-bold mb-1"
              style={{
                fontSize: '2rem',
                color: 'var(--color-text)',
                fontFamily: 'var(--font-poppins)',
              }}
            >
              {peopleImpacted.toLocaleString('pt-BR')}
            </p>
            <p
              className="text-xs font-medium uppercase tracking-wide"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              Pessoas Impactadas
            </p>
          </div>
        </div>

        <div>
          <h2
            className="text-lg font-bold mb-4"
            style={{
              color: 'var(--color-text)',
              fontFamily: 'var(--font-poppins)',
            }}
          >
            Apresentações
          </h2>

          {presentations.length === 0 ? (
            <p
              className="text-sm"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              Nenhuma apresentação registrada ainda.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {presentations.map((p, idx) => {
                const showImage = p.status === 'completed' && p.image
                return (
                  <div
                    key={p.id}
                    className="bg-white rounded-xl border p-5 flex gap-4"
                    style={{ borderColor: '#eeeeee' }}
                  >
                    {showImage && (
                      <div
                        className="relative shrink-0 overflow-hidden rounded-lg"
                        style={{ width: 96, height: 96 }}
                      >
                        <Image
                          src={p.image!}
                          alt={p.title ?? 'Apresentação'}
                          fill
                          className="object-cover"
                          sizes="96px"
                        />
                      </div>
                    )}
                    <div className="flex-1 min-w-0 flex flex-col gap-2">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="text-sm font-bold shrink-0"
                            style={{
                              color: 'var(--color-primary)',
                              fontFamily: 'var(--font-poppins)',
                            }}
                          >
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span
                            className="font-semibold truncate"
                            style={{ color: 'var(--color-text)' }}
                          >
                            {p.title ?? 'Apresentação'}
                          </span>
                        </div>
                        <span
                          className="inline-flex items-center gap-2 text-xs px-2.5 py-1 rounded-full font-medium shrink-0"
                          style={{
                            backgroundColor: STATUS_BG_COLOR[p.status] ?? STATUS_BG_COLOR.scheduled,
                            border: `1px solid ${STATUS_BORDER_COLOR[p.status] ?? STATUS_BORDER_COLOR.scheduled}`,
                            color: 'var(--color-text)',
                          }}
                        >
                          <span
                            className="rounded-full shrink-0"
                            style={{ width: 8, height: 8, backgroundColor: STATUS_DOT_COLOR[p.status] ?? STATUS_DOT_COLOR.scheduled }}
                          />
                          {STATUS_LABEL[p.status] ?? p.status}
                        </span>
                      </div>

                      <div className="flex justify-between items-start gap-3 text-xs">
                        <div
                          className="flex flex-wrap items-center gap-x-3 gap-y-1"
                          style={{ color: 'var(--color-text-secondary)' }}
                        >
                          {p.location_name && <span>{p.location_name}</span>}
                          {p.city && <span>{p.city}</span>}
                          {p.audience && (
                            <span
                              className="px-2.5 py-1 rounded-full font-medium"
                              style={{
                                backgroundColor: '#f3f4f6',
                                color: 'var(--color-text-secondary)',
                              }}
                            >
                              {p.audience.toLocaleString('pt-BR')} pessoas
                            </span>
                          )}
                        </div>
                        {p.presentation_date && (
                          <span
                            className="px-2.5 py-1 rounded-full font-medium shrink-0"
                            style={{
                              backgroundColor: '#f3f4f6',
                              color: 'var(--color-text-secondary)',
                            }}
                          >
                            {formatDate(p.presentation_date)}
                          </span>
                        )}
                      </div>

                      {p.address && (
                        <p
                          className="text-xs"
                          style={{ color: '#aaaaaa' }}
                        >
                          {p.address}
                        </p>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Delete the old `PublicInstanceView.tsx`**

```bash
git rm 'src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx'
```

This both removes the file from disk and stages the deletion.

- [ ] **Step 3: Update the slug-based route to import shared view and pass `backHref`**

Replace `src/app/acompanhamento/[slug]/projeto/[id]/page.tsx`:

```tsx
import { notFound } from 'next/navigation'
import { getPublicInstance } from '@/app/actions/public-access'
import PublicInstanceView from '@/components/acompanhamento/PublicInstanceView'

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

  return <PublicInstanceView backHref={`/acompanhamento/${slug}`} data={data} />
}
```

- [ ] **Step 4: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 5: Verify lint passes**

Run: `npm run lint`
Expected: no errors related to changed files.

- [ ] **Step 6: Manual smoke check**

`npm run dev`. Visit `http://localhost:3000/acompanhamento/<slug>/projeto/<instance-id>` (use a real slug + instance ID). Verify:
- Page renders identically to before.
- "← Voltar" goes back to `/acompanhamento/<slug>`.
- Presentations, metrics, sponsor logo all visible.

- [ ] **Step 7: Commit**

```bash
git add src/components/acompanhamento/PublicInstanceView.tsx 'src/app/acompanhamento/[slug]/projeto/[id]/page.tsx'
git commit -m "refactor: move PublicInstanceView to shared, accept backHref"
```

The deletion from Step 2 is already staged.

---

## Task 3: Add server actions for public aggregate + by-id lookup

**Files:**
- Modify: `src/app/actions/public-access.ts`

- [ ] **Step 1: Append the new types and functions**

Open `src/app/actions/public-access.ts`. Append (after the existing `getPublicInstance` function, at the end of the file):

```ts
export type PublicTrackingTotals = {
  presentations: number
  peopleImpacted: number
  cities: number
  activeProjects: number
}

export type PublicTrackingOverview = {
  totals: PublicTrackingTotals
  instances: ProjectInstance[]
  completedByInstance: Record<string, number>
  peopleImpactedByInstance: Record<string, number>
}

export async function getPublicTrackingOverview(): Promise<PublicTrackingOverview> {
  const { data: instances, error: instancesError } = await supabaseAdmin
    .from('project_instances')
    .select('*, project:projects(*, category:categories(*)), client:clients(*)')
    .in('status', ['running', 'completed'])
    .order('created_at', { ascending: false })

  if (instancesError) throw new Error(instancesError.message)

  const list = (instances ?? []) as ProjectInstance[]
  const instanceIds = list.map((i) => i.id)

  const completedByInstance: Record<string, number> = {}
  const peopleImpactedByInstance: Record<string, number> = {}
  const cities = new Set<string>()
  let totalPresentations = 0
  let totalPeople = 0

  if (instanceIds.length > 0) {
    const { data: pres, error: presError } = await supabaseAdmin
      .from('presentations')
      .select('project_instance_id, audience, city')
      .in('project_instance_id', instanceIds)
      .eq('status', 'completed')

    if (presError) throw new Error(presError.message)

    for (const row of pres ?? []) {
      totalPresentations += 1
      const audience = row.audience ?? 0
      totalPeople += audience
      if (row.city) cities.add(row.city)
      completedByInstance[row.project_instance_id] =
        (completedByInstance[row.project_instance_id] ?? 0) + 1
      peopleImpactedByInstance[row.project_instance_id] =
        (peopleImpactedByInstance[row.project_instance_id] ?? 0) + audience
    }
  }

  const activeProjects = new Set(list.map((i) => i.project_id)).size

  return {
    totals: {
      presentations: totalPresentations,
      peopleImpacted: totalPeople,
      cities: cities.size,
      activeProjects,
    },
    instances: list,
    completedByInstance,
    peopleImpactedByInstance,
  }
}

export async function getPublicInstanceById(
  instanceId: string
): Promise<PublicInstanceData | null> {
  if (!instanceId) return null

  const { data: instance } = await supabaseAdmin
    .from('project_instances')
    .select('*, project:projects(*, category:categories(*)), client:clients(*)')
    .eq('id', instanceId)
    .in('status', ['running', 'completed'])
    .maybeSingle()

  if (!instance) return null

  const client = (instance as ProjectInstance).client
  if (!client) return null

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

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Verify lint passes**

Run: `npm run lint`
Expected: no errors related to changed file.

- [ ] **Step 4: Commit**

```bash
git add src/app/actions/public-access.ts
git commit -m "feat: add public tracking overview and by-id server actions"
```

---

## Task 4: Create `TotalsHero` component

**Files:**
- Create: `src/components/acompanhamento/TotalsHero.tsx`

- [ ] **Step 1: Create `TotalsHero.tsx`**

Create `src/components/acompanhamento/TotalsHero.tsx`:

```tsx
import type { PublicTrackingTotals } from '@/app/actions/public-access'

const STATS: Array<{
  key: keyof PublicTrackingTotals
  label: string
  format: (n: number) => string
}> = [
  { key: 'presentations', label: 'Apresentações realizadas', format: (n) => n.toLocaleString('pt-BR') },
  { key: 'peopleImpacted', label: 'Pessoas impactadas', format: (n) => n.toLocaleString('pt-BR') },
  { key: 'cities', label: 'Cidades alcançadas', format: (n) => n.toLocaleString('pt-BR') },
  { key: 'activeProjects', label: 'Projetos ativos', format: (n) => n.toLocaleString('pt-BR') },
]

export default function TotalsHero({ totals }: { totals: PublicTrackingTotals }) {
  return (
    <section
      className="py-16 px-6"
      style={{
        background:
          'linear-gradient(160deg, var(--color-primary-light) 0%, var(--color-bg) 60%)',
      }}
    >
      <div className="max-w-5xl mx-auto">
        <p
          className="text-sm font-semibold uppercase tracking-widest mb-3"
          style={{ color: 'var(--color-primary)' }}
        >
          Acompanhamento
        </p>
        <h1
          className="text-4xl md:text-5xl font-bold mb-4"
          style={{
            fontFamily: 'var(--font-poppins), sans-serif',
            color: 'var(--color-text)',
          }}
        >
          Impacto em tempo real
        </h1>
        <p
          className="text-lg max-w-2xl mb-10"
          style={{
            fontFamily: 'var(--font-inter), sans-serif',
            color: 'var(--color-text-secondary)',
          }}
        >
          Os números do trabalho que realizamos com nossos parceiros — apresentações, pessoas e cidades alcançadas.
        </p>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {STATS.map((stat) => (
            <div
              key={stat.key}
              className="bg-white rounded-xl border p-6 text-center"
              style={{ borderColor: '#eeeeee' }}
            >
              <p
                className="font-bold mb-1"
                style={{
                  fontSize: '2rem',
                  color: 'var(--color-text)',
                  fontFamily: 'var(--font-poppins)',
                }}
              >
                {stat.format(totals[stat.key])}
              </p>
              <p
                className="text-xs font-medium uppercase tracking-wide"
                style={{ color: 'var(--color-text-secondary)' }}
              >
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/acompanhamento/TotalsHero.tsx
git commit -m "feat: add TotalsHero component for public tracking page"
```

---

## Task 5: Create `/acompanhamento` public index page

**Files:**
- Create: `src/app/acompanhamento/page.tsx`

- [ ] **Step 1: Create the page**

Create `src/app/acompanhamento/page.tsx`:

```tsx
import { getPublicTrackingOverview } from '@/app/actions/public-access'
import TotalsHero from '@/components/acompanhamento/TotalsHero'
import InstanceList from '@/components/acompanhamento/InstanceList'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Acompanhamento de Projetos | Núcleo Cultural',
  description:
    'Acompanhe em tempo real o impacto dos projetos culturais e sociais executados pela Núcleo Cultural em parceria com clientes e patrocinadores.',
  robots: { index: true, follow: true },
}

export default async function AcompanhamentoPage() {
  const overview = await getPublicTrackingOverview()

  return (
    <main style={{ backgroundColor: 'var(--color-bg)' }}>
      <TotalsHero totals={overview.totals} />

      <section className="max-w-5xl mx-auto px-6 py-12">
        <h2
          className="text-sm font-semibold uppercase tracking-widest mb-6"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          Projetos em acompanhamento
        </h2>

        <InstanceList
          instances={overview.instances}
          completedByInstance={overview.completedByInstance}
          peopleImpactedByInstance={overview.peopleImpactedByInstance}
          hrefFor={(instance) => `/acompanhamento/instancia/${instance.id}`}
          emptyTitle="Nenhum projeto em acompanhamento no momento"
          emptyDescription="Quando um projeto for iniciado, ele aparecerá aqui."
        />
      </section>
    </main>
  )
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Manual smoke check**

`npm run dev`. Visit `http://localhost:3000/acompanhamento`. Verify:
- Hero renders with 4 stat cards.
- The totals match expectations (do a quick mental sanity check against the admin instances page at `/admin/instances`).
- Below the hero, the list of running + completed instances renders.
- Instances with status `planned` do **not** appear.
- Clicking a card navigates to `/acompanhamento/instancia/<id>` (which 404s for now — that's Task 6).

- [ ] **Step 4: Commit**

```bash
git add src/app/acompanhamento/page.tsx
git commit -m "feat: add public /acompanhamento index page with totals hero"
```

---

## Task 6: Create `/acompanhamento/instancia/[id]` public detail page

**Files:**
- Create: `src/app/acompanhamento/instancia/[id]/page.tsx`

- [ ] **Step 1: Create the page**

Create `src/app/acompanhamento/instancia/[id]/page.tsx`:

```tsx
import { notFound } from 'next/navigation'
import { getPublicInstanceById } from '@/app/actions/public-access'
import PublicInstanceView from '@/components/acompanhamento/PublicInstanceView'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Projeto em Acompanhamento | Núcleo Cultural',
  description:
    'Veja o impacto deste projeto — apresentações realizadas, pessoas alcançadas, e o trabalho em parceria com clientes e patrocinadores.',
  robots: { index: true, follow: true },
}

export default async function PublicInstancePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const data = await getPublicInstanceById(id)
  if (!data) notFound()

  return <PublicInstanceView backHref="/acompanhamento" data={data} />
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Manual smoke check**

`npm run dev`.
- From `/acompanhamento`, click any card → goes to `/acompanhamento/instancia/<id>` and renders the detail view (cover, sponsor logo if any, metrics, presentations list).
- "← Voltar" button goes back to `/acompanhamento`.
- Visit `/acompanhamento/instancia/some-bogus-uuid` → should render the 404 page.
- Visit `/acompanhamento/instancia/<id-of-a-planned-instance>` → should 404 (planned instances are not public).
- Visit `/acompanhamento/<existing-client-slug>/projeto/<id>` → still works exactly like before, "Voltar" still goes to `/acompanhamento/<slug>`.

- [ ] **Step 4: Commit**

```bash
git add 'src/app/acompanhamento/instancia/[id]/page.tsx'
git commit -m "feat: add public /acompanhamento/instancia/[id] detail page"
```

---

## Task 7: Add "Acompanhamento" nav link (desktop + mobile)

**Files:**
- Modify: `src/components/layout/Header.tsx`
- Modify: `src/components/layout/MobileMenu.tsx`

- [ ] **Step 1: Add link to desktop `Header.tsx`**

Open `src/components/layout/Header.tsx`. Find the desktop nav block (around lines 63–93):

```tsx
            <nav className="hidden md:flex items-center gap-8">
              <Link
                href="/projetos"
                className="text-sm font-medium transition-opacity hover:opacity-60"
                style={{ color: "var(--color-text)" }}
              >
                Projetos Realizados
              </Link>
              <Link
                href="/disponiveis"
```

Insert a new `<Link>` between the "Projetos Realizados" link and the "Projetos Disponíveis" link. After the change the block reads:

```tsx
            <nav className="hidden md:flex items-center gap-8">
              <Link
                href="/projetos"
                className="text-sm font-medium transition-opacity hover:opacity-60"
                style={{ color: "var(--color-text)" }}
              >
                Projetos Realizados
              </Link>
              <Link
                href="/acompanhamento"
                className="text-sm font-medium transition-opacity hover:opacity-60"
                style={{ color: "var(--color-text)" }}
              >
                Acompanhamento
              </Link>
              <Link
                href="/disponiveis"
```

- [ ] **Step 2: Add link to `MobileMenu.tsx`**

Open `src/components/layout/MobileMenu.tsx`. Find the nav block (around lines 72–89):

```tsx
            <nav className="flex-1 px-6 py-8 flex flex-col gap-2">
              <Link
                href="/projetos"
                onClick={onClose}
                className="py-3 text-base font-medium border-b border-gray-100 transition-opacity hover:opacity-60"
                style={{ color: "var(--color-text)" }}
              >
                Projetos Realizados
              </Link>
              <Link
                href="/disponiveis"
```

Insert a new link in the same position. After the change:

```tsx
            <nav className="flex-1 px-6 py-8 flex flex-col gap-2">
              <Link
                href="/projetos"
                onClick={onClose}
                className="py-3 text-base font-medium border-b border-gray-100 transition-opacity hover:opacity-60"
                style={{ color: "var(--color-text)" }}
              >
                Projetos Realizados
              </Link>
              <Link
                href="/acompanhamento"
                onClick={onClose}
                className="py-3 text-base font-medium border-b border-gray-100 transition-opacity hover:opacity-60"
                style={{ color: "var(--color-text)" }}
              >
                Acompanhamento
              </Link>
              <Link
                href="/disponiveis"
```

- [ ] **Step 3: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Verify lint passes**

Run: `npm run lint`
Expected: no errors related to changed files.

- [ ] **Step 5: Manual smoke check**

`npm run dev`.
- On desktop (≥768px width), "Acompanhamento" appears between "Projetos Realizados" and "Projetos Disponíveis" in the header. Clicking it navigates to `/acompanhamento`.
- On mobile, open the hamburger menu — "Acompanhamento" is listed between "Projetos Realizados" and "Projetos Disponíveis". Clicking it closes the menu and navigates to `/acompanhamento`.

- [ ] **Step 6: Commit**

```bash
git add src/components/layout/Header.tsx src/components/layout/MobileMenu.tsx
git commit -m "feat: add Acompanhamento link to header and mobile menu"
```

---

## Task 8: Add new routes to sitemap

**Files:**
- Modify: `src/app/sitemap.ts`

- [ ] **Step 1: Replace `src/app/sitemap.ts`**

Replace the full file with:

```ts
import type { MetadataRoute } from 'next'
import { supabase } from '@/lib/supabase-browser'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://nucleocultural.com.br'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/projetos`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE_URL}/disponiveis`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE_URL}/acompanhamento`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
  ]

  let projectRoutes: MetadataRoute.Sitemap = []
  try {
    const { data } = await supabase
      .from('projects')
      .select('slug, created_at')
      .or('is_realized.eq.true,is_available.eq.true')
    projectRoutes = (data ?? []).map((p) => ({
      url: `${SITE_URL}/projetos/${p.slug}`,
      lastModified: p.created_at ? new Date(p.created_at) : now,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    }))
  } catch {
    // sitemap funciona sem os dinâmicos se Supabase falhar
  }

  let instanceRoutes: MetadataRoute.Sitemap = []
  try {
    const { data } = await supabase
      .from('project_instances')
      .select('id, created_at, status')
      .in('status', ['running', 'completed'])
    instanceRoutes = (data ?? []).map((i) => ({
      url: `${SITE_URL}/acompanhamento/instancia/${i.id}`,
      lastModified: i.created_at ? new Date(i.created_at) : now,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    }))
  } catch {
    // sitemap funciona sem os dinâmicos se Supabase falhar
  }

  return [...staticRoutes, ...projectRoutes, ...instanceRoutes]
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Manual smoke check**

`npm run dev`. Visit `http://localhost:3000/sitemap.xml`. Verify:
- `/acompanhamento` appears in the static block.
- One `<url>` entry per running/completed instance: `/acompanhamento/instancia/<id>`.
- The slug-based routes (`/acompanhamento/<slug>/*`) do **not** appear.

- [ ] **Step 4: Commit**

```bash
git add src/app/sitemap.ts
git commit -m "feat: add /acompanhamento and instance URLs to sitemap"
```

---

## Task 9: Final full-build verification

Catch anything `tsc --noEmit` doesn't (Next.js route collection, server bundle issues).

- [ ] **Step 1: Run full build**

Run: `npm run build`
Expected: build completes with no errors. The route list should include:
- `/acompanhamento` (route, dynamic)
- `/acompanhamento/[slug]` (route, dynamic)
- `/acompanhamento/[slug]/projeto/[id]` (route, dynamic)
- `/acompanhamento/instancia/[id]` (route, dynamic)

- [ ] **Step 2: Run lint over the full project**

Run: `npm run lint`
Expected: no errors.

- [ ] **Step 3: End-to-end manual walkthrough**

`npm run dev`. Walk through:
1. `/` → header shows "Acompanhamento" between the other links.
2. Click "Acompanhamento" → `/acompanhamento` renders with hero + totals + list.
3. Click any instance card → `/acompanhamento/instancia/<id>` opens with cover, sponsor, metrics, presentations.
4. "← Voltar" returns to `/acompanhamento`.
5. Visit `/acompanhamento/<existing-client-slug>` → still works (per-client dashboard).
6. Click a card there → `/acompanhamento/<slug>/projeto/<id>` opens, "Voltar" returns to `/acompanhamento/<slug>` (not `/acompanhamento`).
7. View page source of `/acompanhamento` → `<meta name="robots" content="index, follow">`.
8. View page source of `/acompanhamento/<slug>` → `<meta name="robots" content="noindex, nofollow">`.
9. `/sitemap.xml` → contains `/acompanhamento` and instance URLs.

- [ ] **Step 4: No commit needed — verification only.**

If anything failed, go back to the corresponding task, fix, and re-verify.
