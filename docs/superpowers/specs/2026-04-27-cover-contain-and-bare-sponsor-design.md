# Capa 90vh com `object-contain` + logo patrocinador sem caixa

**Data:** 2026-04-27
**Escopo:** Iteração visual em `PublicInstanceView.tsx`. Resolve o problema de corte da capa e dá destaque ao logo do patrocinador.

## Contexto

A iteração anterior (capa 70vh + título abaixo) deixou a foto cortando demais por causa de `object-cover`. Decisão: trocar por `object-contain` (imagem inteira, sem corte) + dar mais altura (90vh) + tirar o logo do patrocinador da caixa branca atual e deixá-lo direto abaixo da imagem, maior.

## Mudanças em `PublicInstanceView.tsx`

### 1. Container da imagem

Hoje:

```tsx
<div
  className="relative w-full overflow-hidden"
  style={{ height: '70vh', maxHeight: 600 }}
>
```

Vira:

```tsx
<div
  className="relative w-full overflow-hidden"
  style={{ height: '90vh', backgroundColor: 'var(--color-bg-alt)' }}
>
```

Sem `maxHeight` — usuário pediu protagonismo. O `backgroundColor` faz o "espaço vazio" do `contain` se misturar com o fundo da página.

### 2. Imagem: `object-cover` → `object-contain`

Hoje:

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

Vira:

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

Resultado: imagem sempre inteira; espaço vazio nas laterais (foto portrait em container portrait grande) ou em cima/embaixo (foto landscape em container portrait) preenchido pela cor de fundo do container.

### 3. Logo do patrocinador — fora da caixa, fora do `max-w-4xl`, maior

**Hoje** (dentro do `<div className="max-w-4xl mx-auto px-6 py-10 flex flex-col gap-10">`):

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

**Vira** (FORA do `max-w-4xl`, posicionado **entre** o container da imagem e o `<div className="max-w-4xl ...">`):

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

Mudanças:
- Sai do container `max-w-4xl` e do bloco onde estava
- Sem `bg-white`, sem `rounded-xl`, sem `border`
- Centralizado horizontalmente (`flex items-center justify-center`)
- Padding vertical 32px (`py-8`) — separa visualmente da imagem e do título
- Logo: altura máxima **140px** (era 80), largura máxima 280px

### 4. Conteúdo abaixo

O `<div className="max-w-4xl mx-auto px-6 py-10 flex flex-col gap-10">` continua tendo como filhos:

1. Bloco de título (categoria pill + h1) — primeiro
2. ~~Bloco do sponsor logo~~ — REMOVIDO daqui (foi pra fora)
3. Seção de progresso (2 cards) — passa a ser o segundo filho
4. Seção "Apresentações" — terceiro

### 5. Sem outras mudanças

Status pills, métricas, navegação, link "← Voltar" sobre a imagem — tudo igual.

## Resultado visual

```
┌─────────────────────────────────────┐
│ ← Voltar                            │
│                                     │
│         [imagem 90vh,               │
│          object-contain,            │
│          fundo bg-alt]              │
│                                     │
└─────────────────────────────────────┘
              [LOGO]                     ← 140px de altura, sem caixa
                                         ← bloco com 32px de padding vertical
  [pill categoria]
  Nome do Projeto
  [2 cards de progresso]
  Apresentações
  ...
```

## Mobile

Em mobile (~400×800px), 90vh = 720px. Imagem em `object-contain` ocupa o espaço com a foto inteira. Logo abaixo continua centralizado, no máximo 280px (sempre cabe). Sem ajustes específicos por breakpoint.

## Fora de escopo

- Mudar a página `/projetos/[slug]` (também tem cover image)
- Logo borrado de fundo / efeitos visuais sofisticados
- Lazy loading do logo (já é gerenciado pelo `next/image`)
