# Campos Cidades + Pessoas Impactadas no form de projeto

**Data:** 2026-04-27
**Escopo:** Pequena adição em 3 arquivos. Expor os campos `cidades` e `publico` (já existentes no banco) nos forms admin de criar/editar projeto, pra usuário preencher manualmente.

## Contexto

A página `/projetos` (público) lê `project.cidades` e `project.publico` pra renderizar os números do card. Os 81 projetos antigos têm esses campos preenchidos; o projeto novo que o usuário acabou de adicionar não — porque o form admin nunca expôs os inputs. Solução: adicionar os 2 inputs no form, mantendo controle 100% manual.

## Mudanças

### 1. `src/services/admin.ts` — `ProjectFormData`

Adicionar:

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
  cidades: number | null    // ← NOVO
  publico: number | null    // ← NOVO
}
```

`createProject` e `updateProject` fazem `.insert(data)` / `.update(data)` direto, então os campos passam automaticamente.

### 2. `src/app/admin/projects/new/page.tsx`

**Initial state** (find the `useState` form):

Hoje o form tem apenas: title, slug, description, category_id, cover_image, temporada, is_available, is_realized.

Adicionar `cidades: '' as string | number` e `publico: '' as string | number` (string vazia pra input vazio, número quando digitado).

Para simplificar, modelar como string e converter na hora do submit:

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

**Submit** — converter strings vazias pra `null`, números pra `Number(...)`:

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

**JSX** — inserir uma nova fileira de inputs (Cidades + Pessoas Impactadas) IMEDIATAMENTE APÓS a fileira existente de Categoria + Temporada:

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

### 3. `src/app/admin/projects/[id]/page.tsx`

**Form state init** — adicionar `cidades: ''` e `publico: ''` (mesma estratégia: string no UI, conversão no submit).

**Hidratação a partir do projeto carregado** — quando `setForm({...})` recebe o projeto, converter `null`/número pra string:

```ts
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
```

**Submit** — converter na hora do `updateProject`:

```ts
      await updateProject(projectId, {
        ...form,
        cover_image: cover_image || null,
        description: form.description || null,
        category_id: form.category_id || null,
        temporada: form.temporada || null,
        cidades: form.cidades === '' ? null : Number(form.cidades),
        publico: form.publico === '' ? null : Number(form.publico),
      })
```

**JSX** — inserir os mesmos inputs de Cidades + Pessoas Impactadas IMEDIATAMENTE APÓS a fileira de Categoria + Temporada (que tem `gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))'`).

Mantém o mesmo grid:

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

### Observação sobre tipos no edit page

O state atual usa `Omit<ProjectFormData, 'cover_image'> & { cover_image: string }`. Como `ProjectFormData` agora inclui `cidades: number | null` e `publico: number | null`, o tipo do state precisa também sobrescrever esses como string:

```ts
  const [form, setForm] = useState<
    Omit<ProjectFormData, 'cover_image' | 'cidades' | 'publico'> & {
      cover_image: string
      cidades: string
      publico: string
    }
  >({
    title: '', slug: '', description: '', category_id: '', cover_image: '',
    temporada: '', is_available: true, is_realized: false, cidades: '', publico: '',
  })
```

Spread `...form` no `updateProject` precisa ser substituído por explícito (já mostrado acima) já que os tipos divergem.

## Sem outras mudanças

Página pública `/projetos` não muda — já consome `project.cidades` e `project.publico`. Apenas vai começar a ver dados quando admin preencher.

## Fora de escopo

- Auto-computar a partir de `project_instances` (usuário escolheu manual)
- Validação de range (max value)
- Calcular `cidades` baseado em `presentations.city` distintas — defer
