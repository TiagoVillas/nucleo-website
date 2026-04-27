# `is_realized` independente + admin com abas e filtros

**Data:** 2026-04-27
**Escopo:** Permitir que um projeto seja simultaneamente "disponível" e "realizado". Reorganiza o admin com abas e novos filtros.

## Contexto e motivação

Hoje o site usa só `projects.is_available` (boolean):
- `is_available = true` → aparece em `/disponiveis`
- `is_available = false` → aparece em `/projetos` (realizados)

Como é binário, não há como um projeto aparecer nas duas páginas — o que forçou o usuário a duplicar projetos no banco (já existem 81 entries, alguns duplicados pra essa razão).

Solução: adicionar `is_realized` como flag manual independente. Admin marca cada projeto com 0, 1 ou 2 flags ligadas.

## Mudança 1 — Banco

Migração SQL:

```sql
ALTER TABLE projects ADD COLUMN is_realized BOOLEAN NOT NULL DEFAULT false;
UPDATE projects SET is_realized = NOT is_available;
```

Resultado: todos os projetos existentes preservam o estado anterior. O usuário ajusta manualmente quais ficam com ambas ligadas e remove os duplicados depois.

Arquivo de migração para versionamento: `docs/migrations/20260427_add_is_realized.sql`.

## Mudança 2 — Tipos

`src/types/index.ts` — `Project`:

```ts
export type Project = {
  id: string
  title: string
  slug: string
  description: string | null
  category_id: string | null
  cover_image: string | null
  is_available: boolean
  is_realized: boolean   // ← NOVO
  temporada: string | null
  cidades: number | null
  publico: number | null
  created_at: string
  category?: Category
}
```

`src/services/admin.ts` — `ProjectFormData`:

```ts
export type ProjectFormData = {
  title: string
  slug: string
  description: string | null
  category_id: string | null
  cover_image: string | null
  temporada: string | null
  is_available: boolean
  is_realized: boolean   // ← NOVO
}
```

## Mudança 3 — Serviços públicos

`src/services/projects.ts` — `getCompletedProjects`:

```ts
export async function getCompletedProjects() {
  const { data, error } = await supabase
    .from('projects')
    .select('*, category:categories(*)')
    .eq('is_realized', true)   // ← era is_available = false
    .order('created_at', { ascending: false })

  if (error) throw error
  return data as Project[]
}
```

`getAvailableProjects` continua igual (`.eq('is_available', true)`).

## Mudança 4 — Admin: abas + filtros

`src/app/admin/projects/page.tsx` ganha:

### Abas
3 abas no topo (substitui a fileira de filtros atual `[Todos] [Disponíveis] [Realizados]`):

| Aba | Filtro |
|-----|--------|
| Disponíveis | `is_available === true` |
| Realizados | `is_realized === true` |
| Todos | sem filtro de status |

Default: **Disponíveis** (mais usado no dia a dia).

Estilo das abas: linha horizontal com tab ativa em destaque (border-bottom verde + fontWeight 600). Inativas em cinza.

### Filtros
Abaixo das abas, fileira com 3 filtros que **combinam** com a aba ativa:

1. **Busca** — input com 🔍, busca por título OU nome de categoria (igual hoje)
2. **Categoria** — `<select>` com todas as categorias de `getCategories()` + opção "Todas as categorias"
3. **Ordenação** — `<select>` com 4 opções:
   - "A-Z" (default)
   - "Z-A"
   - "Mais recentes"
   - "Mais antigos"

A categoria é carregada via `getCategories()` (já existe em `services/admin.ts`).

### Coluna Status

Renderiza 0, 1 ou 2 tags dependendo das flags:

```tsx
<td>
  <div className="flex flex-wrap gap-1">
    {project.is_available && (
      <span style={{ background: '#eef4e1', color: '#7aa832', padding: '2px 10px', borderRadius: 10, fontSize: 12 }}>
        Disponível
      </span>
    )}
    {project.is_realized && (
      <span style={{ background: '#dbeafe', color: '#1e40af', padding: '2px 10px', borderRadius: 10, fontSize: 12 }}>
        Realizado
      </span>
    )}
  </div>
</td>
```

(Se ambas false — caso raro mas possível — a célula fica vazia, sinalizando que o admin esqueceu de marcar.)

## Mudança 5 — Form de criar/editar projeto

`src/app/admin/projects/new/page.tsx` e `src/app/admin/projects/[id]/page.tsx`:

Hoje há 1 checkbox "Disponível". Vira 2 checkboxes independentes lado a lado:

```tsx
<div className="flex gap-6 flex-wrap">
  <label className="flex items-center gap-2">
    <input type="checkbox" checked={form.is_available} onChange={...} />
    Disponível
  </label>
  <label className="flex items-center gap-2">
    <input type="checkbox" checked={form.is_realized} onChange={...} />
    Realizado
  </label>
</div>
```

Initial state default: `{ is_available: true, is_realized: false }` (estado mais comum pra um projeto novo).

## Mudança 6 — Sem mudanças nas páginas públicas

`/projetos` (realizados) e `/disponiveis` continuam exatamente como estão. A definição da query mudou no `services/projects.ts` mas o componente que consome não muda nada.

## Fora de escopo

- Mesclar duplicados existentes no banco (usuário faz manualmente após migração)
- Validar consistência (ex: bloquear se ambas as flags estiverem false) — pode ser bug, pode ser intencional, deixar passar
- Filtro multi-select por categoria (uma só por vez está OK)
- Persistir aba/filtros na URL (querystring) — útil mas defer
- Bulk edit (marcar várias ao mesmo tempo) — defer
- "Realizado" derivado das `project_instances` — usuário escolheu controle manual
