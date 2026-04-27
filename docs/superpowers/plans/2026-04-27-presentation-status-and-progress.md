# Status pill + Progress section Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle status badges in `PublicInstanceView` (white pill + colored dot) and replace the broken top metrics grid with a new "Progresso" section below the sponsor logo, computed from presentations data.

**Architecture:** Single-file change. The "metrics computed from `project_metrics`" dependency disappears — the new section sums what's already available from the `presentations` array.

**Tech Stack:** Next.js 16 + TypeScript + Tailwind. No test framework — verification = `npm run build` + manual browser check.

---

## File Map

| Path | Action | Purpose |
|------|--------|---------|
| `src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx` | MODIFY | Status pill restyle + remove top grid + add progress section |

---

## Task 1: Restyle status pill + replace metrics grid with progress section

**Files:**
- Modify: `src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx`

Both changes land in one commit since they're a single visual redesign of the same page.

- [ ] **Step 1: Replace `STATUS_STYLE` map with `STATUS_DOT_COLOR`**

In `src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx`, replace lines 14-19:

```tsx
const STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  completed: { bg: '#dcfce7', color: '#166534' },
  scheduled: { bg: '#dbeafe', color: '#1e40af' },
  rescheduled: { bg: '#fef9c3', color: '#854d0e' },
  cancelled: { bg: '#fee2e2', color: '#991b1b' },
}
```

with:

```tsx
const STATUS_DOT_COLOR: Record<string, string> = {
  completed: '#22c55e',
  scheduled: '#3b82f6',
  rescheduled: '#eab308',
  cancelled: '#ef4444',
}
```

- [ ] **Step 2: Drop `metrics` from the data destructure and compute progress numbers**

Replace line 39:

```tsx
  const { instance, metrics, presentations } = data
```

with:

```tsx
  const { instance, presentations } = data
  const completedPresentations = presentations.filter((p) => p.status === 'completed')
  const completedCount = completedPresentations.length
  const peopleImpacted = completedPresentations.reduce(
    (sum, p) => sum + (p.audience ?? 0),
    0
  )
```

- [ ] **Step 3: Remove the broken top metrics grid**

Delete lines 102-136 entirely. The block to delete starts with:

```tsx
        {metrics && (
          <div className="grid grid-cols-3 gap-4">
```

and ends with the closing `)}` after the third map item — the entire `{metrics && (...)}` JSX expression and its closing.

- [ ] **Step 4: Insert the new "Progresso" section after the sponsor logo block**

The sponsor logo block currently ends around line 152 with `)}` (closing of `{instance.sponsor_logo && (...)}`). Immediately AFTER that closing, BEFORE the `<div>` that wraps the "Apresentações" heading (the one with `<h2>Apresentações</h2>`), insert:

```tsx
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
```

This block has NO conditional wrapper — it always renders, even with `0/0`.

- [ ] **Step 5: Replace the status pill JSX inside the presentations map**

Find the `<span>` element that currently renders the status pill (originally around line 200-205, may have shifted after Steps 3-4). It looks like:

```tsx
                      <span
                        className="text-xs px-2 py-0.5 rounded-full font-medium shrink-0"
                        style={{ backgroundColor: style.bg, color: style.color }}
                      >
                        {STATUS_LABEL[p.status] ?? p.status}
                      </span>
```

Replace that entire `<span>` with:

```tsx
                      <span
                        className="inline-flex items-center gap-2 text-xs px-2.5 py-1 rounded-full font-medium shrink-0"
                        style={{ backgroundColor: 'white', border: '1px solid #e5e7eb', color: 'var(--color-text)' }}
                      >
                        <span
                          className="rounded-full shrink-0"
                          style={{ width: 8, height: 8, backgroundColor: STATUS_DOT_COLOR[p.status] ?? STATUS_DOT_COLOR.scheduled }}
                        />
                        {STATUS_LABEL[p.status] ?? p.status}
                      </span>
```

- [ ] **Step 6: Remove the now-unused `style` lookup inside the map**

Earlier in the same map there's a line like:

```tsx
              {presentations.map((p, idx) => {
                const style = STATUS_STYLE[p.status] ?? STATUS_STYLE.scheduled
                return (
```

Remove the `const style = ...` line (it referenced the deleted `STATUS_STYLE` map):

```tsx
              {presentations.map((p, idx) => {
                return (
```

If the resulting arrow body becomes a single expression, the engineer can compress to `(p, idx) => (` but is not required to.

- [ ] **Step 7: Verify build**

```bash
npm run build
```

Expected: passes clean. Likely failure modes if you slipped:
- "Cannot find name 'STATUS_STYLE'" → step 6 not done
- "metrics is declared but never used" → step 2 not applied
- "Cannot find name 'completedCount' / 'peopleImpacted'" → step 2 not applied before step 4

- [ ] **Step 8: Verify lint**

```bash
npm run lint
```

Expected: no NEW errors. (3 pre-existing errors in unrelated files are OK.)

- [ ] **Step 9: Self-check via grep**

```bash
grep -n "STATUS_STYLE\|metrics &&" src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx
```

Expected: ZERO matches (both legacy patterns gone).

```bash
grep -n "STATUS_DOT_COLOR\|completedCount\|peopleImpacted\|Apresentações Concluídas\|Pessoas Impactadas" src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx
```

Expected: at least one match for each.

- [ ] **Step 10: Commit**

```bash
git add src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx
git commit -m "$(cat <<'EOF'
feat(public): status pill with dot + progress section from presentations

- status badges replaced with white pill + colored dot
- removed broken top metrics grid (depended on unused project_metrics rows)
- new 2-card progress section under sponsor logo, computed from presentations
EOF
)"
```

---

## Task 2: Manual smoke test + push

**Files:** none (verification only)

- [ ] **Step 1: Start dev server**

```bash
npm run dev
```

Wait for "Ready" log line.

- [ ] **Step 2: Open a project instance page**

In browser: `http://localhost:3000/acompanhamento/<slug>/projeto/<instance-id>` for any client+instance with at least one completed presentation.

Check:
- The 3-card metrics grid that previously sat right under the cover image is GONE
- The sponsor logo (if present) sits right under the cover image
- BELOW the sponsor logo: TWO cards side by side — "Apresentações Concluídas" + "Pessoas Impactadas" with real numbers
- BELOW that: the "Apresentações" heading and list

- [ ] **Step 3: Verify metric numbers match data**

The two card numbers should equal:
- Concluídas: count of presentations with `status = 'completed'` for this instance
- Pessoas Impactadas: sum of `audience` across those completed presentations (formatted with `pt-BR` separators, e.g. `4.380`)

Spot-check against Supabase if uncertain.

- [ ] **Step 4: Verify status pills**

In the presentations list, each card has a status pill on the right that's:
- White background
- Thin gray border (very light)
- Small filled colored dot on the LEFT (8px)
- Status label on the RIGHT

Color matrix:
- Concluída → green dot
- Agendada → blue dot
- Remarcada → amber/yellow dot
- Cancelada → red dot

- [ ] **Step 5: Verify zero-state**

Open an instance with NO completed presentations (or no presentations at all). The progress section should still render with "0" and "0".

- [ ] **Step 6: Mobile check**

Resize to ~400px wide. Both progress cards should stay side by side (2 columns). Status pills wrap below the title if the title is long.

- [ ] **Step 7: Stop dev server**

Ctrl+C.

- [ ] **Step 8: Push to deploy**

```bash
git push origin main
```

Vercel auto-deploys. Re-run a quick visual check on production after deploy.

---

## Out of Scope

- Removing the `metrics` field from `getPublicInstance` query (pure overhead removal — defer)
- Adding more progress metrics (cidades, agendadas, etc.)
- Hover/animation on the new cards
- Status pill color customization beyond the 4 defined statuses
