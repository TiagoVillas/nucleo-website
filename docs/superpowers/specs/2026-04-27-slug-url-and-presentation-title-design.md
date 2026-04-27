# URL com slug do cliente + título da apresentação

**Data:** 2026-04-27
**Escopo:** 2 mudanças no fluxo público de acompanhamento

## Contexto e motivação

Hoje o link público de acompanhamento usa um UUID aleatório (`/acompanhamento/[token]`) — seguro mas impossível de decorar. E na tela de uma instância, a lista de apresentações usa `location_name` como título, fazendo com que estados (ex: "MG") apareçam como destaque em vez do título real da apresentação.

## Mudança 1 — URL com slug editável

### Comportamento esperado
- URL pública vira `/acompanhamento/[slug]` (ex: `/acompanhamento/petrobras`)
- Admin define manualmente o slug de cada cliente (texto livre, normalizado pra `[a-z0-9-]+`)
- Slug é único entre clientes
- Token aleatório atual deixa de existir

### Banco

Migração SQL (já executada pelo usuário em 2026-04-27):

```sql
ALTER TABLE clients ADD COLUMN slug TEXT;
UPDATE clients SET slug = lower(regexp_replace(name, '[^a-zA-Z0-9]+', '-', 'g'));
ALTER TABLE clients ALTER COLUMN slug SET NOT NULL;
ALTER TABLE clients ADD CONSTRAINT clients_slug_unique UNIQUE (slug);
ALTER TABLE clients ADD CONSTRAINT clients_slug_format CHECK (slug ~ '^[a-z0-9-]+$');
ALTER TABLE clients DROP COLUMN access_token;
```

Arquivo de referência: `docs/migrations/20260427_replace_access_token_with_slug.sql` (a criar para versionamento).

### Backend

**Tipo (`src/types/index.ts`):**
- `Client.access_token` → `Client.slug`

**Server actions:**
- `src/app/actions/client-tokens.ts` → renomear para `src/app/actions/client-slugs.ts`
- Substituir `regenerateClientAccessToken(clientId)` por `updateClientSlug(clientId, newSlug)`:
  - Normaliza input (`toLowerCase`, troca espaços/especiais por `-`)
  - Valida regex `^[a-z0-9-]+$` e tamanho mínimo (>=2)
  - Tenta UPDATE; se erro de unicidade → retorna `{ error: 'Slug já em uso' }`
  - Sucesso → retorna `{ slug: string }`
- `src/app/actions/public-access.ts`: mudar todas as queries de `.eq('access_token', token)` para `.eq('slug', slug)`. Renomear parâmetros `token` → `slug` nas funções exportadas e nos tipos relacionados (`PublicDashboardData`, `PublicInstanceData` se necessário).

### Rotas

- `src/app/acompanhamento/[token]/` → renomear pasta para `src/app/acompanhamento/[slug]/`
- Subrota: `src/app/acompanhamento/[slug]/projeto/[id]/`
- Atualizar `params.token` → `params.slug` em todos os `page.tsx`
- Atualizar hrefs internos:
  - `PublicDashboardView.tsx` linha 94: `/acompanhamento/${token}/projeto/...` → `${slug}`
  - `PublicInstanceView.tsx` linha 93: `/acompanhamento/${token}` → `${slug}`
- Renomear props `token` → `slug` nos componentes view

### UI Admin

`src/components/admin/AccessTokenSection.tsx` → renomear para `AccessSlugSection.tsx`:
- Input **editável** com slug atual (substitui o input readonly de token)
- Botão **"Salvar"** (substitui "Gerar novo")
- Preview da URL completa abaixo do input: `${origin}/acompanhamento/${slug}`
- Botão "Copiar link" mantido
- Erro inline se slug duplicado, inválido, ou muito curto
- Estado de loading no botão Salvar

Atualizar import em `src/app/admin/clients/[id]/page.tsx`.

## Mudança 2 — Título real da apresentação

### Arquivo
`src/app/acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx`

### Mudança

**Linha 197** (atual):
```tsx
{p.location_name ?? p.title ?? 'Apresentação'}
```

**Vira:**
```tsx
{p.title ?? 'Apresentação'}
```

`p.title` é sempre preenchido pelo admin (confirmado), mas mantém fallback `'Apresentação'` por defesa.

**Linhas 208-219** (info secundária): adicionar `location_name` à mesma linha de cidade/data/audiência:

```tsx
<div className="flex flex-wrap gap-x-4 gap-y-1 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
  {p.location_name && <span>{p.location_name}</span>}
  {p.city && <span>{p.city}</span>}
  {p.presentation_date && <span>{formatDate(p.presentation_date)}</span>}
  {p.audience && <span>{p.audience.toLocaleString('pt-BR')} pessoas</span>}
</div>
```

`p.address` segue na linha de baixo, sem mudança.

### Resultado visual

```
01  [TÍTULO DA APRESENTAÇÃO]                    [Status]
    MG · São Paulo · 25/04/2026 14:00 · 250 pessoas
    Rua Tal, 123
```

## Fora de escopo

- Validação de slugs reservados (admin, api, etc.) — adicionar se conflito surgir
- Redirect de URLs antigas com token — links antigos simplesmente quebram (cliente recebe novo)
- Histórico de slugs (slug mudado mantém URL antiga funcionando) — não pedido
