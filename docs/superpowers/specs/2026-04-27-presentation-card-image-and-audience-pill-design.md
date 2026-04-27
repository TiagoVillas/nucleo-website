# Imagem na esquerda + audiência como pill nos cards de apresentação

**Data:** 2026-04-27
**Escopo:** Pequena adição em `PublicInstanceView.tsx`. Cards de apresentações concluídas mostram thumbnail à esquerda; texto "X pessoas" vira pill cinza dentro da info row.

## Contexto

Hoje os cards de apresentação na página `/acompanhamento/[slug]/projeto/[id]` são uma coluna simples (header + info row + address). Para apresentações concluídas que têm imagem cadastrada, o usuário quer mostrar a foto. Adicionalmente, "X pessoas" hoje é texto puro misturado com `location_name`/`city` — vira pill cinza pra ganhar destaque visual consistente com a tag de data.

## Mudanças em `PublicInstanceView.tsx`

### 1. Thumbnail à esquerda (apenas em concluídas com imagem)

Cada card hoje começa assim:

```tsx
<div
  key={p.id}
  className="bg-white rounded-xl border p-5"
  style={{ borderColor: '#eeeeee' }}
>
  <div className="flex items-start justify-between gap-4 mb-2">
    ...
  </div>
  ...
</div>
```

Vira:

```tsx
{(() => {
  const showImage = p.status === 'completed' && p.image
  return (
    <div
      key={p.id}
      className="bg-white rounded-xl border p-5 flex gap-4"
      style={{ borderColor: '#eeeeee' }}
    >
      {showImage && (
        <div
          className="relative shrink-0 overflow-hidden rounded-lg"
          style={{ width: 96, height: 96 }}
        >
          <Image
            src={p.image!}
            alt={p.title ?? 'Apresentação'}
            fill
            className="object-cover"
            sizes="96px"
          />
        </div>
      )}
      <div className="flex-1 min-w-0 flex flex-col gap-2">
        <div className="flex items-start justify-between gap-4">
          ...header (number + title + status pill, igual)...
        </div>
        ...info row + address...
      </div>
    </div>
  )
})()}
```

Notas:
- IIFE pra computar `showImage` antes — alternativa: extrair pra um `<PresentationCard p={p} idx={idx} />` componente. Optar pelo inline mais curto.
- `Image` import já existe no topo do arquivo (`next/image`).
- Quando `showImage` é falso, NADA da imagem renderiza e o `flex gap-4` continua, mas o conteúdo só ocupa o espaço normal — visualmente igual ao card anterior.
- O `mb-2` que estava no header row agora vai pra `gap-2` no flex column do conteúdo (mais consistente).

### 2. Audiência vira pill cinza dentro da info row

Hoje:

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
    <span className="px-2.5 py-1 rounded-full ...">
      {formatDate(p.presentation_date)}
    </span>
  )}
</div>
```

Vira:

```tsx
<div className="flex justify-between items-start gap-3 text-xs">
  <div
    className="flex flex-wrap items-center gap-x-3 gap-y-1"
    style={{ color: 'var(--color-text-secondary)' }}
  >
    {p.location_name && <span>{p.location_name}</span>}
    {p.city && <span>{p.city}</span>}
    {p.audience && (
      <span
        className="px-2.5 py-1 rounded-full font-medium"
        style={{
          backgroundColor: '#f3f4f6',
          color: 'var(--color-text-secondary)',
        }}
      >
        {p.audience.toLocaleString('pt-BR')} pessoas
      </span>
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
- Estilo do span de audiência: ganha `bg #f3f4f6` + `rounded-full` + padding (mesmo do pill de data)
- Container do esquerdo ganha `items-center` pra alinhar texto cinza com o pill verticalmente
- Ajusta `gap-x-4` → `gap-x-3` pra fechar um pouco (pills ficam ligeiramente mais grossos que texto inline)

## Resultado visual

**Apresentação concluída com imagem:**
```
┌──────────────────────────────────────────────────────────┐
│ ┌──────┐ 01 Título                       [● Concluída]   │
│ │ 96px │ MG · São Paulo · [250 pessoas pill]   [Data]    │
│ │ foto │ Rua Tal, 123                                    │
│ └──────┘                                                 │
└──────────────────────────────────────────────────────────┘
```

**Apresentação sem imagem ou não concluída:**
```
┌──────────────────────────────────────────────────────────┐
│ 01 Título                                  [● Status]    │
│ MG · São Paulo · [250 pessoas pill]              [Data]  │
│ Rua Tal, 123                                              │
└──────────────────────────────────────────────────────────┘
```

## Mobile

Thumbnail 96×96 cabe bem em telas estreitas. `flex` do card respeita o tamanho mínimo do conteúdo. Sem ajustes específicos.

## Fora de escopo

- Lightbox / modal ao clicar na imagem (defer)
- Aspecto landscape pra imagens grandes
- Mostrar imagem em apresentações não-concluídas
- Múltiplas imagens por apresentação
