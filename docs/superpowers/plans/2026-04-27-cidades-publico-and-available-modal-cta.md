# Cidades + Pessoas + Available Modal CTA Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Expose `cidades` + `publico` inputs in admin project forms (so admin can fill manually), and adapt `ProjectModal` so `/disponiveis` hides metrics and shows a "Solicitar mais informações" mailto button instead.

**Architecture:** Two independent small features bundled into one plan since they share the same iteration. ~5 files modified.

**Tech Stack:** Next.js 16 + Supabase. Verification = `npm run build` + manual.

---

## File Map

| Path | Action | Purpose |
|------|--------|---------|
| `src/services/admin.ts` | MODIFY | Add `cidades`, `publico` to `ProjectFormData` |
| `src/app/admin/projects/new/page.tsx` | MODIFY | Add inputs + handle in submit |
| `src/app/admin/projects/[id]/page.tsx` | MODIFY | Add inputs + hydration + submit |
| `src/components/projetos/ProjectModal.tsx` | MODIFY | Add `variant` prop + conditional metrics + contact button |
| `src/components/projetos/AvailableProjectsGrid.tsx` | MODIFY | Pass `variant="available"` to modal |

---

## Task 1: Extend `ProjectFormData`

**Files:** `src/services/admin.ts`

- [ ] **Step 1: Add `cidades` and `publico` to the type**

Find:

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
  cidades: number | null
  publico: number | null
}
```

(`createProject` and `updateProject` use `.insert(data)` / `.update(data)` — fields propagate automatically.)

---

## Task 2: New project form

**Files:** `src/app/admin/projects/new/page.tsx`

- [ ] **Step 1: Add `cidades` and `publico` to initial state**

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
    is_realized: false,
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
    cidades: '',
    publico: '',
  })
```

- [ ] **Step 2: Update the `createProject` call**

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
        is_realized: form.is_realized,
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
        cidades: form.cidades === '' ? null : Number(form.cidades),
        publico: form.publico === '' ? null : Number(form.publico),
      })
```

- [ ] **Step 3: Insert the new inputs immediately AFTER the Categoria + Temporada grid**

The existing grid is:

```tsx
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div>
            <label style={labelStyle}>Categoria</label>
            <select ... />
          </div>
          <div>
            <label style={labelStyle}>Temporada</label>
            <input ... />
          </div>
        </div>
```

IMMEDIATELY AFTER the closing `</div>` of THAT grid (and BEFORE the Imagem de Capa block), insert this new grid:

```tsx
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div>
            <label style={labelStyle}>Cidades</label>
            <input
              type="number"
              min="0"
              style={inputStyle}
              value={form.cidades}
              onChange={(e) => setForm((p) => ({ ...p, cidades: e.target.value }))}
              placeholder="ex: 12"
            />
          </div>
          <div>
            <label style={labelStyle}>Pessoas Impactadas</label>
            <input
              type="number"
              min="0"
              style={inputStyle}
              value={form.publico}
              onChange={(e) => setForm((p) => ({ ...p, publico: e.target.value }))}
              placeholder="ex: 4500"
            />
          </div>
        </div>
```

---

## Task 3: Edit project form

**Files:** `src/app/admin/projects/[id]/page.tsx`

The existing state type is:

```ts
const [form, setForm] = useState<Omit<ProjectFormData, 'cover_image'> & { cover_image: string }>({
  title: '', slug: '', description: '', category_id: '', cover_image: '', temporada: '', is_available: true, is_realized: false,
})
```

Since we now also need to override `cidades` and `publico` to be `string` (UI representation) instead of `number | null`, both the type and the initial value need updating.

- [ ] **Step 1: Update `useState` type and initial value**

Replace the entire `useState` declaration with:

```ts
  const [form, setForm] = useState<
    Omit<ProjectFormData, 'cover_image' | 'cidades' | 'publico'> & {
      cover_image: string
      cidades: string
      publico: string
    }
  >({
    title: '', slug: '', description: '', category_id: '', cover_image: '',
    temporada: '', is_available: true, is_realized: false,
    cidades: '', publico: '',
  })
```

- [ ] **Step 2: Update form hydration from project**

Find:

```ts
        if (p) {
          setProject(p)
          setForm({ title: p.title, slug: p.slug, description: p.description ?? '', category_id: p.category_id ?? '', cover_image: p.cover_image ?? '', temporada: p.temporada ?? '', is_available: p.is_available, is_realized: p.is_realized })
        }
```

Replace with:

```ts
        if (p) {
          setProject(p)
          setForm({
            title: p.title,
            slug: p.slug,
            description: p.description ?? '',
            category_id: p.category_id ?? '',
            cover_image: p.cover_image ?? '',
            temporada: p.temporada ?? '',
            is_available: p.is_available,
            is_realized: p.is_realized,
            cidades: p.cidades?.toString() ?? '',
            publico: p.publico?.toString() ?? '',
          })
        }
```

- [ ] **Step 3: Update the `updateProject` call**

Find:

```ts
      await updateProject(projectId, { ...form, cover_image: cover_image || null, description: form.description || null, category_id: form.category_id || null, temporada: form.temporada || null })
```

Replace with:

```ts
      await updateProject(projectId, {
        title: form.title,
        slug: form.slug,
        description: form.description || null,
        category_id: form.category_id || null,
        cover_image: cover_image || null,
        temporada: form.temporada || null,
        is_available: form.is_available,
        is_realized: form.is_realized,
        cidades: form.cidades === '' ? null : Number(form.cidades),
        publico: form.publico === '' ? null : Number(form.publico),
      })
```

(Spread `...form` was OK before, but now `form.cidades`/`form.publico` are strings — the explicit object is cleaner and matches `ProjectFormData`.)

- [ ] **Step 4: Insert the new inputs immediately AFTER the Categoria + Temporada grid**

The existing grid in this file uses `gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))'`:

```tsx
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
          <div>
            <label style={labelStyle}>Categoria</label>
            <select ... />
          </div>
          <div>
            <label style={labelStyle}>Temporada</label>
            <input ... />
          </div>
        </div>
```

IMMEDIATELY AFTER the closing `</div>` of THAT grid (and BEFORE the Imagem de Capa block), insert:

```tsx
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
          <div>
            <label style={labelStyle}>Cidades</label>
            <input
              type="number"
              min="0"
              style={inputStyle}
              value={form.cidades}
              onChange={(e) => setForm((p) => ({ ...p, cidades: e.target.value }))}
              placeholder="ex: 12"
            />
          </div>
          <div>
            <label style={labelStyle}>Pessoas Impactadas</label>
            <input
              type="number"
              min="0"
              style={inputStyle}
              value={form.publico}
              onChange={(e) => setForm((p) => ({ ...p, publico: e.target.value }))}
              placeholder="ex: 4500"
            />
          </div>
        </div>
```

---

## Task 4: ProjectModal — variant prop + contact button

**Files:** `src/components/projetos/ProjectModal.tsx`

- [ ] **Step 1: Update component signature**

Find:

```tsx
export default function ProjectModal({
  project,
  onClose,
}: {
  project: Project;
  onClose: () => void;
}) {
```

Replace with:

```tsx
type Variant = 'realized' | 'available'

export default function ProjectModal({
  project,
  variant = 'realized',
  onClose,
}: {
  project: Project;
  variant?: Variant;
  onClose: () => void;
}) {
```

- [ ] **Step 2: Make metrics block conditional on `variant === 'realized'`**

Find:

```tsx
          {/* Métricas */}
          {(project.cidades || project.publico) && (
            <div
              className="flex gap-8 pt-5 border-t"
              style={{ borderColor: "#e5e7eb" }}
            >
```

Replace with:

```tsx
          {/* Métricas */}
          {variant === 'realized' && (project.cidades || project.publico) && (
            <div
              className="flex gap-8 pt-5 border-t"
              style={{ borderColor: "#e5e7eb" }}
            >
```

- [ ] **Step 3: Add the contact button when `variant === 'available'`**

Find the closing `</div>` of the conditional metrics block (the closing of the JSX expression `{... && (<div>...</div>)}`). After that closing `)}`, BEFORE the closing `</div>` of `<div className="p-6 md:p-8">`, insert:

```tsx
          {variant === 'available' && (
            <a
              href={`mailto:contato@nucleocultural.com?subject=${encodeURIComponent(`Interesse no projeto: ${project.title}`)}`}
              className="inline-flex items-center justify-center w-full mt-2 px-6 py-3 rounded-full text-sm font-semibold transition-colors"
              style={{
                backgroundColor: 'var(--color-primary)',
                color: '#ffffff',
              }}
            >
              Solicitar mais informações
            </a>
          )}
```

---

## Task 5: AvailableProjectsGrid passes `variant="available"` to modal

**Files:** `src/components/projetos/AvailableProjectsGrid.tsx`

- [ ] **Step 1: Update the modal usage**

Find:

```tsx
      {selectedProject && (
        <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />
      )}
```

Replace with:

```tsx
      {selectedProject && (
        <ProjectModal
          project={selectedProject}
          variant="available"
          onClose={() => setSelectedProject(null)}
        />
      )}
```

`ProjectsGrid.tsx` (em `/projetos`) NÃO muda — usa o default `'realized'`.

---

## Task 6: Build, verify, commit, push

- [ ] **Step 1: Build**

```bash
npm run build
```
Expected: passes clean.

- [ ] **Step 2: Lint**

```bash
npm run lint
```
Expected: no NEW errors.

- [ ] **Step 3: Self-check via grep**

```bash
grep -c "cidades:" src/services/admin.ts src/app/admin/projects/new/page.tsx 'src/app/admin/projects/[id]/page.tsx'
```
Expected: at least 1 in each.

```bash
grep -c "variant" src/components/projetos/ProjectModal.tsx src/components/projetos/AvailableProjectsGrid.tsx
```
Expected: at least 2 in modal, at least 1 in grid.

```bash
grep -c "mailto:contato@nucleocultural.com" src/components/projetos/ProjectModal.tsx
```
Expected: 1.

- [ ] **Step 4: Commit (single)**

```bash
git add -A
git commit -m "$(cat <<'EOF'
feat: cidades+publico inputs in admin form, contact CTA in available modal

- ProjectFormData gains cidades and publico (number | null)
- both project forms (new/edit) get number inputs for these fields
- ProjectModal gains variant prop ('realized' default | 'available')
- /disponiveis modal hides metrics and shows mailto contact button
EOF
)"
```

- [ ] **Step 5: Push**

```bash
git push origin main
```

---

## Out of Scope

- Auto-compute cidades/publico from instances (user chose manual)
- Web form for contact (mailto is sufficient)
- Email body pre-fill beyond the subject
- Reuse the contact button anywhere else
