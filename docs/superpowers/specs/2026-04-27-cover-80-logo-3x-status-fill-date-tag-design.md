# Capa 80vh + logo 3x + status preenchido + data como tag

**Data:** 2026-04-27
**Escopo:** Iteração visual em `PublicInstanceView.tsx`. Quatro ajustes pequenos, mesmo arquivo.

## Mudanças

### 1. Capa: `90vh` → `80vh`

Hoje:

```tsx
<div
  className="relative w-full overflow-hidden"
  style={{ height: '90vh', backgroundColor: 'var(--color-bg-alt)' }}
>
```

Vira:

```tsx
<div
  className="relative w-full overflow-hidden"
  style={{ height: '80vh', backgroundColor: 'var(--color-bg-alt)' }}
>
```

### 2. Logo do patrocinador 3x maior

Hoje:

```tsx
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
```

Vira:

```tsx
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
```

Mudanças:
- Padding vertical: `py-8` → `py-12` (mais respiro pro logo grande)
- `width` / `height` props (do `next/image`): aumentadas pra 1200/420 mantendo proporção 3:1 — `next/image` precisa de tamanho explícito, e o `maxHeight`/`maxWidth` no style controlam o display final
- `maxHeight` style: 140 → **420**
- `maxWidth` style: 280 → **840**

### 3. Status pills com 20% de preenchimento

O `STATUS_DOT_COLOR` map (linhas 14-19) ganha um irmão para os tons de fundo e borda. Adicionar abaixo dele:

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

A pill JSX atual:

```tsx
<span
  className="inline-flex items-center gap-2 text-xs px-2.5 py-1 rounded-full font-medium shrink-0"
  style={{ backgroundColor: 'white', border: '1px solid #e5e7eb', color: 'var(--color-text)' }}
>
```

Vira:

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

A bolinha colorida e o label dentro do span continuam idênticos.

### 4. Data como tag, à direita da info row

A info row atual (logo abaixo do título da apresentação):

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

Vira:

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

Mudanças:
- Wrapper externo vira `flex justify-between items-start` (texto à esquerda, tag à direita)
- Data sai do meio da text inline, vira `<span>` com fundo cinza-claro, alinhada à direita
- Sem ícone — só o texto da data
- Se `presentation_date` for null, a tag não renderiza (mesmo padrão da info anterior)

## Sem outras mudanças

Demais elementos (título, número da apresentação, address, layout do card, status colors) ficam iguais.

## Mobile

`flex justify-between items-start` quebra natural: se a info text é longa, a tag de data quebra para a linha de baixo (pelo `items-start` + comportamento natural do flex). Sem media query.

## Fora de escopo

- Mudanças nas pills de status em outras páginas
- Ícone na tag de data
- Animação ou hover effect
