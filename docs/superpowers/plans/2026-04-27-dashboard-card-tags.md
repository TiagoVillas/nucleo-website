# Dashboard Card Tags Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the two pills on each dashboard card always render with real numbers computed from presentations, not from the rarely-filled `project_metrics` table.

**Architecture:** `getPublicDashboard` server action gains `peopleImpactedByInstance`; `PublicDashboardView` consumes it instead of `metrics`.

**Tech Stack:** Next.js 16 + Supabase. Verification = `npm run build`.

---

## File Map

| Path | Action |
|------|--------|
| `src/app/actions/public-access.ts` | MODIFY — extend query + return type |
| `src/app/acompanhamento/[slug]/PublicDashboardView.tsx` | MODIFY — consume new field, simplify pills |

---

## Task 1: Backend — extend `getPublicDashboard`

**Files:** `src/app/actions/public-access.ts`

- [ ] **Step 1: Extend `PublicDashboardData` type**

Find:

```ts
export type PublicDashboardData = {
  client: Client
  instances: ProjectInstance[]
  metricsByInstance: Record<string, ProjectMetrics>
  completedByInstance: Record<string, number>
}
```

Replace with:

```ts
export type PublicDashboardData = {
  client: Client
  instances: ProjectInstance[]
  metricsByInstance: Record<string, ProjectMetrics>
  completedByInstance: Record<string, number>
  peopleImpactedByInstance: Record<string, number>
}
```

- [ ] **Step 2: Extend the presentations query to include `audience`**

Inside `getPublicDashboard`, find the second item of the `Promise.all`:

```ts
      supabaseAdmin
        .from('presentations')
        .select('project_instance_id')
        .in('project_instance_id', ids)
        .eq('status', 'completed'),
```

Replace with:

```ts
      supabaseAdmin
        .from('presentations')
        .select('project_instance_id, audience')
        .in('project_instance_id', ids)
        .eq('status', 'completed'),
```

- [ ] **Step 3: Compute and accumulate per-instance impact**

Find:

```ts
    const metricsByInstance: Record<string, ProjectMetrics> = {}
    const completedByInstance: Record<string, number> = {}

    if (ids.length > 0) {
      const [metricsRes, presRes] = await Promise.all([
```

Insert `peopleImpactedByInstance` declaration alongside, so it becomes:

```ts
    const metricsByInstance: Record<string, ProjectMetrics> = {}
    const completedByInstance: Record<string, number> = {}
    const peopleImpactedByInstance: Record<string, number> = {}

    if (ids.length > 0) {
      const [metricsRes, presRes] = await Promise.all([
```

Then find the loop:

```ts
      for (const row of presRes.data ?? []) {
        completedByInstance[row.project_instance_id] =
          (completedByInstance[row.project_instance_id] ?? 0) + 1
      }
```

Replace with:

```ts
      for (const row of presRes.data ?? []) {
        completedByInstance[row.project_instance_id] =
          (completedByInstance[row.project_instance_id] ?? 0) + 1
        peopleImpactedByInstance[row.project_instance_id] =
          (peopleImpactedByInstance[row.project_instance_id] ?? 0) + (row.audience ?? 0)
      }
```

- [ ] **Step 4: Move `peopleImpactedByInstance` declaration outside the `if (ids.length > 0)` block**

Wait — re-read step 3. The declarations of `metricsByInstance`, `completedByInstance`, and now `peopleImpactedByInstance` are ALREADY outside the `if` block (they're declared before it). So step 3's placement is correct. No further reorder needed.

- [ ] **Step 5: Add to return value**

Find the final return statement of `getPublicDashboard`:

```ts
    return {
      client: client as Client,
      instances: (instances ?? []) as ProjectInstance[],
      metricsByInstance,
      completedByInstance,
    }
```

Replace with:

```ts
    return {
      client: client as Client,
      instances: (instances ?? []) as ProjectInstance[],
      metricsByInstance,
      completedByInstance,
      peopleImpactedByInstance,
    }
```

- [ ] **Step 6: Verify build**

```bash
npm run build
```
Expected: passes clean. (TypeScript error in `PublicDashboardView` is OK at this point — Task 2 fixes it.)

If build fails ONLY because `peopleImpactedByInstance` is missing in `PublicDashboardView` consumption, that's expected — proceed to Task 2 without committing.

---

## Task 2: Frontend — consume new field, simplify pills

**Files:** `src/app/acompanhamento/[slug]/PublicDashboardView.tsx`

- [ ] **Step 1: Update destructure**

Find:

```ts
  const { client, instances, metricsByInstance, completedByInstance } = data
```

Replace with:

```ts
  const { client, instances, completedByInstance, peopleImpactedByInstance } = data
```

(`metricsByInstance` removed from destructure — the field still exists on the type, just unused here.)

- [ ] **Step 2: Update per-instance variables in the map**

Find inside the `instances.map((instance) => {`:

```ts
              const metrics = metricsByInstance[instance.id]
              const completed = completedByInstance[instance.id] ?? 0
```

Replace with:

```ts
              const completed = completedByInstance[instance.id] ?? 0
              const peopleImpacted = peopleImpactedByInstance[instance.id] ?? 0
```

- [ ] **Step 3: Replace the conditional pill block**

Find the entire block:

```tsx
                    {metrics && (
                      <div className="flex flex-wrap gap-2 mt-3">
                        <span
                          className="text-xs px-2 py-0.5 rounded-full font-medium"
                          style={{
                            backgroundColor:
                              completed > 0 ? '#dcfce7' : '#f3f4f6',
                            color: completed > 0 ? '#166534' : '#6b7280',
                          }}
                        >
                          {completed}/{metrics.presentations_count} apresentações concluídas
                        </span>
                        <span
                          className="text-xs px-2 py-0.5 rounded-full font-medium"
                          style={{
                            backgroundColor: '#f3f4f6',
                            color: '#6b7280',
                          }}
                        >
                          {metrics.people_impacted.toLocaleString('pt-BR')} pessoas impactadas
                        </span>
                      </div>
                    )}
```

Replace with:

```tsx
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
```

Diffs:
- Wrapper sem condicional (`{metrics && (...)}` removido)
- Texto da primeira pill: usa `completed` em vez de `completed/metrics.presentations_count`, com plural correto
- Segunda pill: usa `peopleImpacted` em vez de `metrics.people_impacted`

- [ ] **Step 4: Verify build**

```bash
npm run build
```
Expected: passes clean.

- [ ] **Step 5: Verify lint**

```bash
npm run lint
```
Expected: no NEW errors.

- [ ] **Step 6: Self-check via grep**

```bash
grep -c "metricsByInstance\|metrics &&" 'src/app/acompanhamento/[slug]/PublicDashboardView.tsx'
```
Expected: 0.

```bash
grep -c "peopleImpactedByInstance\|peopleImpacted" 'src/app/acompanhamento/[slug]/PublicDashboardView.tsx'
```
Expected: at least 2 (destructure + map var + usage).

```bash
grep -c "peopleImpactedByInstance" src/app/actions/public-access.ts
```
Expected: at least 3 (type field + declaration + return).

- [ ] **Step 7: Commit (both files together)**

```bash
git add src/app/actions/public-access.ts 'src/app/acompanhamento/[slug]/PublicDashboardView.tsx'
git commit -m "$(cat <<'EOF'
feat(public): dashboard card tags from presentations data

- getPublicDashboard returns peopleImpactedByInstance (sum of completed audience)
- card pills always render: "N apresentações concluídas" + "Y pessoas impactadas"
- removes dependency on rarely-filled project_metrics rows for these tags
EOF
)"
```

---

## Task 3: Smoke test + push

- [ ] **Step 1: Start dev server**

```bash
npm run dev
```

- [ ] **Step 2: Visit dashboard**

`http://localhost:3000/acompanhamento/<slug>`

Verify each card shows BOTH pills:
- "X apresentações concluídas" (or "1 apresentação concluída" se for 1)
- "Y pessoas impactadas" (formatado pt-BR)

Inclusive em instâncias sem nenhuma apresentação concluída → "0 apresentações concluídas / 0 pessoas impactadas".

- [ ] **Step 3: Numeric sanity**

Pick 1 instance with known completed presentations. Compare card numbers to:
- Count of `presentations` rows where `project_instance_id = X` and `status = 'completed'`
- Sum of `audience` from same rows

- [ ] **Step 4: Push**

```bash
git push origin main
```

---

## Out of Scope

- Removing `metricsByInstance` from `PublicDashboardData` (intentionally kept — porta aberta)
- Showing meta `presentations_count` (usuário escolheu simplificar)
- Same treatment in other dashboards
