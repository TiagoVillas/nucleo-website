# Status pill com bolinha + seção de progresso

**Data:** 2026-04-27
**Escopo:** Duas mudanças visuais em `PublicInstanceView.tsx`.

## Contexto

A página `/acompanhamento/[slug]/projeto/[id]` tem hoje:

1. Um grid de 3 cards de métricas no topo que **nunca aparece** porque depende de linhas em `project_metrics` que o admin não preenche.
2. Status badges nas apresentações com fundo colorido inteiro — visualmente pesado.

A solução também elimina a dependência da tabela `project_metrics` para essa view: tudo passa a ser computado direto das `presentations` que o admin já cadastra.

## Mudança 1 — Status pill com bolinha

Substituir o `<span>` de status atual (linhas 200-205 de `PublicInstanceView.tsx`) por uma pill com:

- Fundo branco
- Borda fina cinza claro (`#e5e7eb`)
- Bolinha colorida preenchida à esquerda (8px de diâmetro)
- Texto do status à direita

**Mapeamento de cor da bolinha:**

| Status | Label | Cor da bolinha |
|--------|-------|----------------|
| `completed` | Concluído | `#22c55e` (verde) |
| `scheduled` | Agendada | `#3b82f6` (azul) |
| `rescheduled` | Remarcada | `#eab308` (âmbar) |
| `cancelled` | Cancelada | `#ef4444` (vermelho) |

Os mapas atuais `STATUS_LABEL` (linhas 7-12) ficam. O mapa `STATUS_STYLE` (linhas 14-19) é substituído por um novo `STATUS_DOT_COLOR` que mapeia status → cor hex.

JSX da pill:

```tsx
<span
  className="inline-flex items-center gap-2 text-xs px-2.5 py-1 rounded-full font-medium shrink-0"
  style={{ backgroundColor: 'white', border: '1px solid #e5e7eb', color: 'var(--color-text)' }}
>
  <span
    className="rounded-full shrink-0"
    style={{ width: 8, height: 8, backgroundColor: STATUS_DOT_COLOR[p.status] ?? STATUS_DOT_COLOR.scheduled }}
  />
  {STATUS_LABEL[p.status] ?? p.status}
</span>
```

## Mudança 2 — Seção "Progresso" abaixo do logo

### Remover

O grid de 3 cards de métricas no topo (linhas 102-136). Está quebrado e nunca aparece.

### Adicionar

Logo APÓS o bloco do sponsor logo (linhas 138-152), inserir uma nova seção com 2 cards:

```tsx
<div className="grid grid-cols-2 gap-4">
  <div className="bg-white rounded-xl border p-6 text-center" style={{ borderColor: '#eeeeee' }}>
    <p className="font-bold mb-1" style={{ fontSize: '2rem', color: 'var(--color-text)', fontFamily: 'var(--font-poppins)' }}>
      {completedCount}
    </p>
    <p className="text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--color-text-secondary)' }}>
      Apresentações Concluídas
    </p>
  </div>
  <div className="bg-white rounded-xl border p-6 text-center" style={{ borderColor: '#eeeeee' }}>
    <p className="font-bold mb-1" style={{ fontSize: '2rem', color: 'var(--color-text)', fontFamily: 'var(--font-poppins)' }}>
      {peopleImpacted.toLocaleString('pt-BR')}
    </p>
    <p className="text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--color-text-secondary)' }}>
      Pessoas Impactadas
    </p>
  </div>
</div>
```

### Cálculo dos números

No topo da função `PublicInstanceView`, depois de extrair `presentations` de `data`:

```tsx
const completedPresentations = presentations.filter((p) => p.status === 'completed')
const completedCount = completedPresentations.length
const peopleImpacted = completedPresentations.reduce(
  (sum, p) => sum + (p.audience ?? 0),
  0
)
```

### Visibilidade

A seção sempre aparece, mesmo com `0/0`. Não há condicional `{... && (...)}` em volta — fica consistente com o card "Nenhuma apresentação registrada ainda" abaixo.

## Limpezas adicionais

- Remover `metrics` do destructure na linha 39 (`const { instance, metrics, presentations } = data` → `const { instance, presentations } = data`). O tipo `PublicInstanceData` continua expondo `metrics`, só esse consumidor não usa mais.
- A linha de import / tipos não muda.
- Não tocar em `getPublicInstance` em `public-access.ts` — a query continua puxando `metrics`, só não é mais consumido. Pode otimizar depois se virar dor.

## Mobile

`grid-cols-2` mantém 2 colunas no mobile também. Os cards têm `text-center` e padding generoso, então até em telas estreitas o número grande + label cabem confortavelmente. Não precisa de breakpoint específico.

## Fora de escopo

- Mudar a query do `getPublicInstance` para parar de buscar `metrics` (otimização desnecessária — overhead desprezível, e mantém a porta aberta caso queira voltar a usar)
- Adicionar mais métricas (cidades, agendadas, etc.) — usuário não pediu
- Animação ou hover effect nos novos cards
- Tema escuro / variantes de cor por status diferentes do mapeamento acima
