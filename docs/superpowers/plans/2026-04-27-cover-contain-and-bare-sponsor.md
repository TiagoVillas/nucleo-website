# Cover Contain + Bare Sponsor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cover image grows to 90vh with `object-contain` (no cropping); sponsor logo moves out of its white card and sits centered between the image and the content container, larger.

**Architecture:** Single-file change. Three coordinated edits in `PublicInstanceView.tsx`.

**Tech Stack:** Next.js 16 + Tailwind. No test framework — verification = `npm run build` + manual visual check.

---

## File Map

| Path | Action | Purpose |
|------|--------|---------|
| `src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx` | MODIFY | 3 edits: cover height/bg, image fit mode, sponsor block relocate+restyle |

---

## Task 1: Apply the three edits

**Files:**
- Modify: `src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx`

All three edits land in one commit (single visual iteration).

- [ ] **Step 1: Resize the cover container and add background**

Find the cover wrapper (currently around lines 53-56):

```tsx
      <div
        className="relative w-full overflow-hidden"
        style={{ height: '70vh', maxHeight: 600 }}
      >
```

Replace with:

```tsx
      <div
        className="relative w-full overflow-hidden"
        style={{ height: '90vh', backgroundColor: 'var(--color-bg-alt)' }}
      >
```

(`maxHeight` removed; `backgroundColor` added so the empty space from `object-contain` blends with the page bg.)

- [ ] **Step 2: Switch image fit from cover to contain**

Find the `<Image>` inside the cover wrapper:

```tsx
          <Image
            src={project.cover_image}
            alt={project?.title ?? ''}
            fill
            className="object-cover"
            sizes="100vw"
            priority
          />
```

Replace `object-cover` with `object-contain`:

```tsx
          <Image
            src={project.cover_image}
            alt={project?.title ?? ''}
            fill
            className="object-contain"
            sizes="100vw"
            priority
          />
```

- [ ] **Step 3: Move and restyle the sponsor logo block**

The current sponsor block sits INSIDE `<div className="max-w-4xl mx-auto px-6 py-10 flex flex-col gap-10">`. It looks like:

```tsx
        {instance.sponsor_logo && (
          <div
            className="bg-white rounded-xl border py-6 px-10 flex items-center justify-center"
            style={{ borderColor: '#eeeeee' }}
          >
            <Image
              src={instance.sponsor_logo}
              alt={instance.sponsor_name ?? 'Patrocinador'}
              width={600}
              height={80}
              className="object-contain w-full"
              style={{ maxHeight: 80 }}
            />
          </div>
        )}
```

**3a. DELETE** that entire `{instance.sponsor_logo && (...)}` block from inside the `max-w-4xl` container.

**3b. INSERT** a new (restyled, bigger, no border) sponsor block IMMEDIATELY AFTER the closing `</div>` of the cover wrapper (so it sits BETWEEN the image container and the `<div className="max-w-4xl mx-auto px-6 py-10 flex flex-col gap-10">`):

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
grep -n "object-cover\|maxHeight: 600\|maxHeight: 80\|bg-white rounded-xl border py-6 px-10" 'src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx'
```
Expected: ZERO matches (all four legacy patterns gone).

```bash
grep -n "90vh\|object-contain\|maxHeight: 140" 'src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx'
```
Expected: at least one match for each.

```bash
grep -c "instance.sponsor_logo" 'src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx'
```
Expected: exactly **1** match (the moved block, not duplicated).

- [ ] **Step 7: Commit**

```bash
git add 'src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx'
git commit -m "$(cat <<'EOF'
feat(public): cover 90vh contain + sponsor logo bare and bigger

- cover: 90vh tall, object-contain (no cropping), bg matches page
- sponsor logo: out of white card, centered between image and content
- logo height up to 140px (was 80), width capped at 280px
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

`http://localhost:3000/acompanhamento/<slug>/projeto/<instance-id>` (use one with a sponsor logo).

Check:
- Cover image fills 90% of viewport height; **the entire image is visible** (no cropping)
- If the image is wider than the container, there's empty space top/bottom matching the page background — feels seamless
- BELOW the image: sponsor logo, centered, much larger than before, **no white card around it**
- BELOW the logo: title block (category + h1)
- BELOW the title: progress cards, presentations list — all unchanged

- [ ] **Step 3: Test with NO sponsor logo**

Open an instance whose `instance.sponsor_logo` is null. Expected: image → straight into title block, no empty sponsor block.

- [ ] **Step 4: Mobile check (~400px)**

Image still 90vh of mobile viewport, contain works (might leave horizontal space). Logo cap at 280px stays comfortable.

- [ ] **Step 5: Stop dev server**

Ctrl+C.

- [ ] **Step 6: Push to deploy**

```bash
git push origin main
```

Vercel deploys. Re-check on production.

---

## Out of Scope

- Adapting `/projetos/[slug]` cover (different page)
- Blurred-bg fallback for empty space (kept simple per spec)
- Logo animations / hover effects
- Per-aspect-ratio rules for cover
