# Capa grande + título abaixo da imagem

**Data:** 2026-04-27
**Escopo:** Mudança visual em `PublicInstanceView.tsx`. Capa cresce para `70vh` e o título sai do overlay, indo para um bloco próprio abaixo da imagem.

## Contexto

Hoje a capa do projeto tem altura fixa de `300px` com título sobreposto sobre um gradiente escuro. Visualmente discreta. O usuário quer dar protagonismo à imagem e deixar o título na hierarquia normal do conteúdo.

## Mudanças em `PublicInstanceView.tsx`

### 1. Container da imagem

Hoje (linhas 53-56):

```tsx
<div
  className="relative w-full overflow-hidden"
  style={{ height: 300 }}
>
```

Vira:

```tsx
<div
  className="relative w-full overflow-hidden"
  style={{ height: '70vh', maxHeight: 600 }}
>
```

`70vh` dá presença grande sem dominar; `maxHeight: 600` evita exagero em telas verticais muito altas (laptops 4K, monitor portrait).

### 2. Remover o gradiente escuro

Apagar o `<div className="absolute inset-0">` com o `linear-gradient` (linhas 72-78). Sem texto em cima, não há razão para escurecer a imagem.

### 3. Remover o overlay de título

Apagar o bloco `<div className="absolute bottom-0 left-0 right-0 p-6 md:p-10">` que contém a category pill e o `<h1>` (linhas 79-97). O conteúdo migra para o item 4 abaixo.

### 4. Manter o link "← Voltar"

O `<Link>` no canto superior esquerdo (linhas 98-102) FICA. Texto branco contra a imagem ainda funciona; e mesmo que a foto seja clara nessa região, o `backgroundColor: 'rgba(0,0,0,0.35)'` de fundo do botão garante legibilidade.

### 5. Adicionar bloco de título dentro do container de conteúdo

No início do `<div className="max-w-4xl mx-auto px-6 py-10 flex flex-col gap-10">` (linha 101), ANTES da seção de progresso (item que hoje é o primeiro filho), inserir:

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

Diferenças vs. o overlay anterior:
- Cor do título: `var(--color-text)` (escuro) em vez de branco
- Margin da pill: `mb-3` (substitui o `mb-2` antigo, ganha um pouco mais de respiro)
- Sem padding `p-6 md:p-10` — herda do container `px-6` e do `gap-10` do flex

### 6. Sem mudanças no resto

Sponsor logo, progress section, lista de apresentações continuam intactos. Status pills, métricas computadas, navegação — nada disso muda.

## Resultado visual

```
┌─────────────────────────────────────┐
│ ← Voltar                            │
│                                     │
│         [imagem 70vh,               │
│          max 600px]                 │
│                                     │
└─────────────────────────────────────┘
  [pill categoria]
  Nome do Projeto
  ━━━━━━━━━━━━━━━━━━━━
  [logo patrocinador]
  [2 cards de progresso]
  Apresentações
  [lista de apresentações]
```

## Mobile

`70vh` em mobile ~520-650px (varia conforme device). O teto de 600px segura. Padding lateral do `max-w-4xl mx-auto px-6` mantém respiração lateral igual ao resto da página. Sem ajustes específicos por breakpoint.

## Fora de escopo

- Animação de scroll / parallax na capa
- Mudança em outras páginas que usam cover image (`/projetos/[slug]`)
- Mudança no espaço/cor do header global
- Tamanho dinâmico do título baseado no comprimento (h1 já tem responsivo `text-2xl md:text-3xl`)
