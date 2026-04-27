# Cover Large + Title Below Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the project cover image fill 70vh (capped at 600px) and move the title (with category pill) out of the image overlay into a normal block below the image.

**Architecture:** Single-file change in `PublicInstanceView.tsx`. The image container grows; gradient + overlay title block are deleted; a new title block is inserted at the top of the content container.

**Tech Stack:** Next.js 16 + Tailwind. No test framework — verification = `npm run build` + manual visual check.

---

## File Map

| Path | Action | Purpose |
|------|--------|---------|
| `src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx` | MODIFY | Cover height + title relocation |

---

## Task 1: Update cover and relocate title

**Files:**
- Modify: `src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx`

All steps land in one commit (single visual redesign).

- [ ] **Step 1: Resize the cover container**

In `src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx`, find the cover wrapper (around lines 53-56):

```tsx
      <div
        className="relative w-full overflow-hidden"
        style={{ height: 300 }}
      >
```

Replace with:

```tsx
      <div
        className="relative w-full overflow-hidden"
        style={{ height: '70vh', maxHeight: 600 }}
      >
```

- [ ] **Step 2: Delete the dark gradient overlay**

Inside that same cover wrapper, find this block (around lines 72-78):

```tsx
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.2) 60%, transparent 100%)',
          }}
        />
```

Delete it entirely.

- [ ] **Step 3: Delete the in-image title overlay block**

Still inside the cover wrapper, find this block (around lines 79-97):

```tsx
        <div className="absolute bottom-0 left-0 right-0 p-6 md:p-10">
          {project?.category && (
            <span
              className="inline-block text-xs px-2 py-0.5 rounded-full mb-2 font-medium"
              style={{
                backgroundColor: 'var(--color-primary)',
                color: 'white',
              }}
            >
              {project.category.name}
            </span>
          )}
          <h1
            className="text-2xl md:text-3xl font-bold text-white"
            style={{ fontFamily: 'var(--font-poppins)' }}
          >
            {project?.title ?? 'Projeto'}
          </h1>
        </div>
```

Delete it entirely. Do NOT delete the `<Link href={\`/acompanhamento/${slug}\`}>` "← Voltar" block immediately after — that one stays.

- [ ] **Step 4: Insert the new title block at the top of the content container**

The content container is the `<div className="max-w-4xl mx-auto px-6 py-10 flex flex-col gap-10">` (around line 101 — line numbers will have shifted after Steps 2-3).

Insert this block as the FIRST child of that container, BEFORE the existing first child (the `<div className="grid grid-cols-2 gap-4">` progress section):

```tsx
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
```

Differences vs. the deleted overlay:
- No `text-white` — uses `color: 'var(--color-text)'`
- No `p-6 md:p-10` wrapping (inherits container padding)
- Pill margin `mb-3` instead of `mb-2`
- No absolute positioning

- [ ] **Step 5: Verify build**

```bash
npm run build
```
Expected: passes clean.

- [ ] **Step 6: Verify lint**

```bash
npm run lint
```
Expected: no NEW errors. (3 pre-existing errors in unrelated files are OK.)

- [ ] **Step 7: Self-check via grep**

```bash
grep -n "linear-gradient" src/app/acompanhamento/\[slug\]/projeto/\[id\]/PublicInstanceView.tsx
```
Expected: ZERO matches (gradient gone).

```bash
grep -n "text-white" src/app/acompanhamento/\[slug\]/projeto/\[id\]/PublicInstanceView.tsx
```
Expected: ZERO matches (the only `text-white` was in the deleted h1; the back-link uses `text-sm text-white` so it should still be there — if you see exactly the back-link match, that's correct).

Wait — the back-link DOES use `text-white`. So this grep should return exactly 1 match: the `← Voltar` link. If you get 2+, you didn't fully delete the overlay h1.

```bash
grep -n "70vh\|maxHeight: 600" src/app/acompanhamento/\[slug\]/projeto/\[id\]/PublicInstanceView.tsx
```
Expected: at least one match for each (1 line will likely have both).

- [ ] **Step 8: Commit**

```bash
git add src/app/acompanhamento/\[slug\]/projeto/\[id\]/PublicInstanceView.tsx
git commit -m "$(cat <<'EOF'
feat(public): cover image at 70vh + title moved below image

- cover container: 70vh tall, max 600px
- removed dark gradient and in-image title overlay
- new title block (category pill + h1) sits at top of content container
- back-link "← Voltar" stays on the image
EOF
)"
```

---

## Task 2: Smoke test + push

**Files:** none.

- [ ] **Step 1: Start dev server**

```bash
npm run dev
```

- [ ] **Step 2: Visit an instance page**

`http://localhost:3000/acompanhamento/<slug>/projeto/<instance-id>`

Check:
- Cover image fills roughly 70% of the viewport height (smaller than 600px on tall screens, equal on shorter ones)
- NO dark gradient over the image
- NO title text on top of the image
- "← Voltar" still in the top-left of the image
- BELOW the image: category pill (if the project has a category) + project title in dark text
- BELOW the title: 2 progress cards, sponsor logo (if any), presentations list — same as before

- [ ] **Step 3: Resize to mobile (~400px)**

The cover should still be ~70vh of the mobile viewport (capped at 600px). The title below should respect side padding (`px-6`). Back link still legible.

- [ ] **Step 4: Stop dev server**

Ctrl+C.

- [ ] **Step 5: Push to deploy**

```bash
git push origin main
```

Vercel deploys. Re-check on production.

---

## Out of Scope

- Cover-image redesign on other pages (`/projetos/[slug]`)
- Parallax / scroll animations
- Responsive title size beyond the existing `text-2xl md:text-3xl`
- Different cover height per device class (single 70vh + 600px cap covers everything)
