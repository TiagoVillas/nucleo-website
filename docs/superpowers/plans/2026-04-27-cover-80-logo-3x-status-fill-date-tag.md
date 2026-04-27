# Cover 80vh + Logo 3x + Status Fill + Date Tag Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Apply 4 visual tweaks in `PublicInstanceView.tsx` — cover 80vh, sponsor logo 3x bigger, status pills with 20% colored fill, date as a tag in the info row.

**Architecture:** Single file, four atomic edits, single commit.

**Tech Stack:** Next.js 16 + Tailwind. Verification = `npm run build`.

---

## File Map

| Path | Action |
|------|--------|
| `src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx` | MODIFY |

---

## Task 1: Apply the 4 edits

**Files:**
- Modify: `src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx`

- [ ] **Step 1: Cover height 90vh → 80vh**

Find:
```tsx
        style={{ height: '90vh', backgroundColor: 'var(--color-bg-alt)' }}
```
Replace with:
```tsx
        style={{ height: '80vh', backgroundColor: 'var(--color-bg-alt)' }}
```

- [ ] **Step 2: Sponsor logo block — 3x bigger**

Find the entire sponsor block (between the cover wrapper and the `max-w-4xl` content container):

```tsx
      {instance.sponsor_logo && (
        <div className="w-full flex items-center justify-center py-8 px-6">
          <Image
            src={instance.sponsor_logo}
            alt={instance.sponsor_name ?? 'Patrocinador'}
            width={400}
            height={140}
            className="object-contain"
            style={{ maxHeight: 140, width: 'auto', maxWidth: 280 }}
          />
        </div>
      )}
```

Replace with:

```tsx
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
```

- [ ] **Step 3: Add `STATUS_BG_COLOR` and `STATUS_BORDER_COLOR` maps; restyle status pill**

Find the existing `STATUS_DOT_COLOR` map (lines 14-19):

```tsx
const STATUS_DOT_COLOR: Record<string, string> = {
  completed: '#22c55e',
  scheduled: '#3b82f6',
  rescheduled: '#eab308',
  cancelled: '#ef4444',
}
```

Insert immediately AFTER it:

```tsx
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
```

Then find the status pill `<span>` inside the presentations map:

```tsx
                      <span
                        className="inline-flex items-center gap-2 text-xs px-2.5 py-1 rounded-full font-medium shrink-0"
                        style={{ backgroundColor: 'white', border: '1px solid #e5e7eb', color: 'var(--color-text)' }}
                      >
```

Replace its `style` prop with:

```tsx
                      <span
                        className="inline-flex items-center gap-2 text-xs px-2.5 py-1 rounded-full font-medium shrink-0"
                        style={{
                          backgroundColor: STATUS_BG_COLOR[p.status] ?? STATUS_BG_COLOR.scheduled,
                          border: `1px solid ${STATUS_BORDER_COLOR[p.status] ?? STATUS_BORDER_COLOR.scheduled}`,
                          color: 'var(--color-text)',
                        }}
                      >
```

The inner content (colored dot `<span>` + label) does NOT change.

- [ ] **Step 4: Date as right-aligned tag in info row**

Find the info row inside the presentations map:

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

Replace with:

```tsx
                    <div className="flex justify-between items-start gap-3 text-xs">
                      <div
                        className="flex flex-wrap gap-x-4 gap-y-1"
                        style={{ color: 'var(--color-text-secondary)' }}
                      >
                        {p.location_name && <span>{p.location_name}</span>}
                        {p.city && <span>{p.city}</span>}
                        {p.audience && (
                          <span>{p.audience.toLocaleString('pt-BR')} pessoas</span>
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
```

- [ ] **Step 5: Verify build**

```bash
npm run build
```
Expected: passes clean.

- [ ] **Step 6: Self-check via grep**

```bash
grep -c "80vh" 'src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx'
```
Expected: 1.

```bash
grep -c "maxHeight: 420" 'src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx'
```
Expected: 1.

```bash
grep -c "STATUS_BG_COLOR\|STATUS_BORDER_COLOR" 'src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx'
```
Expected: 4 (2 map definitions + 2 lookups in pill style).

```bash
grep -c "justify-between items-start" 'src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx'
```
Expected: 1.

- [ ] **Step 7: Commit**

```bash
git add 'src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx'
git commit -m "$(cat <<'EOF'
feat(public): 80vh cover + 3x sponsor logo + colored status + date tag

- cover height: 90vh → 80vh
- sponsor logo: maxHeight 140→420, maxWidth 280→840, padding py-8→py-12
- status pills: 20% colored bg + 40% border per status (was plain white)
- date moves out of info text into right-aligned gray tag
EOF
)"
```

---

## Task 2: Smoke test + push

- [ ] **Step 1: Start dev server**

```bash
npm run dev
```

- [ ] **Step 2: Visit instance page**

`http://localhost:3000/acompanhamento/<slug>/projeto/<id>`

Verify:
- Cover ~80% of viewport (slightly less than the previous 90)
- Sponsor logo VERY large (~3x what it was)
- Status pills have soft colored backgrounds matching their dot color
- Each presentation card: city/audience text on the LEFT of the info row, date in a gray pill on the RIGHT

- [ ] **Step 3: Push**

```bash
git push origin main
```

---

## Out of Scope

- Layout for very narrow mobile (<360px) — `flex justify-between` may compress; iterate if it breaks
- Separate icon for date tag
- Hover/active states
