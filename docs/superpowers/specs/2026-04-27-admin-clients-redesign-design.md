# Redesign /admin/clients — cards + métricas

**Data:** 2026-04-27
**Escopo:** Substituir a tabela atual por cards. Adicionar métricas por cliente. Limpar código morto do modal.

## Contexto e motivação

Com a remoção do login de cliente (acesso agora é via slug público `/acompanhamento/[slug]`), a página `/admin/clients` ficou desalinhada do uso real. As prioridades novas, em ordem:

1. Copiar o link público de um cliente (ação mais frequente)
2. Ver projetos e impacto do cliente de relance (visão geral)
3. Editar dados do cliente
4. Adicionar novo cliente

A tabela atual não destaca o link, não mostra métricas, e o modal carrega uma seção morta ("Usuários com Acesso").

## Mudança 1 — Layout em cards

Substituir a `<table>` por um grid de cards.

### Anatomia de um card

```
┌────────────────────────────────────────────────────┐
│  Petrobras                              [✏️] [🗑️] │
│  Petrobras Energia SA · contato@petro.com          │
│                                                    │
│  ┌─ Link de acompanhamento ──────────────────────┐ │
│  │ nucleocultural.com.br/acompanhamento/petrob…  │ │
│  │                                  [Copiar link]│ │
│  └────────────────────────────────────────────────┘ │
│                                                    │
│  12 projetos      4.380 pessoas impactadas         │
└────────────────────────────────────────────────────┘
```

### Comportamento

- **Nome** em destaque (`fontSize: 17`, `fontWeight: 700`)
- **Linha secundária:** `company · email`. Se algum campo for `null`, omitir o separador correspondente. Se ambos vazios, omitir a linha.
- **Bloco do link:** fundo `#f8f9fa` igual ao `AccessSlugSection`. URL truncada com ellipsis. Botão "Copiar link" inline, com feedback "✓ Copiado" por 2s. Reusa a mesma lógica de copy do `AccessSlugSection` (criar uma função `copyLink(slug)` local na página, sem importar o componente).
- **Métricas:** dois pares "número grande + label pequeno", lado a lado. Sem ícones (manter sóbrio).
- **Ações no canto direito do header:** ícone lápis (✏️) abre o modal existente; ícone lixeira (🗑️) com confirmação dupla. Padrão visual igual ao `TrashIcon` que já existe na página.
- **Hover:** sombra leve (`box-shadow: 0 2px 8px rgba(0,0,0,0.08)`).

### Métricas — definição

- **"N projetos":** total de `project_instances` com `client_id = cliente.id` (todas as instâncias, qualquer status).
- **"N pessoas impactadas":** soma de `project_metrics.people_impacted` para todas as instâncias do cliente. `project_metrics` tem 1:1 com `project_instances`. Instâncias sem registro em `project_metrics` contam como 0.
- Formatação: `toLocaleString('pt-BR')` (ex: `4.380`).

### Onde calcular

Adicionar uma função em `src/services/admin.ts`:

```ts
export type ClientWithStats = Client & {
  instances_count: number
  people_impacted: number
}

export async function getClientsWithStats(): Promise<ClientWithStats[]>
```

Implementação: 1 query pra `clients`, 1 query agregada para `project_instances` agrupada por `client_id` com count + soma de `people_impacted` via join com `project_metrics`. Usar 2 round-trips (não embedded select) pra deixar a query simples; o N de clientes é pequeno (estimado <100), então custo é desprezível.

### Grid

```css
display: grid;
grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
gap: 16px;
```

→ 2 colunas em telas largas, 1 em mobile, sem `useIsMobile`.

### Empty state

Card único centralizado: "Nenhum cliente cadastrado ainda. Clique em + Novo Cliente para começar."

### Loading

Mensagem simples "Carregando..." (mesmo padrão das outras páginas admin).

## Mudança 2 — Header e form de criar (sem mudanças)

- Header: título "Clientes" + botão verde "+ Novo Cliente" (igual hoje).
- Form de criar inline no topo (igual hoje, com os 4 campos: Nome, Empresa, Email, Slug do link).

Não toca no comportamento existente — o foco é a lista.

## Mudança 3 — Limpar modal de edição

Hoje o modal tem 4 seções: **Dados → Slug → Usuários com Acesso → Excluir**.

A seção "Usuários com Acesso" virou código morto (sem login de cliente). Remover:

- Toda a JSX da seção `Usuários`
- States: `clientUsers`, `userEmails`, `linkEmail`, `linking`, `linkError`, `linkSuccess`, `unlinkingId`
- Handlers: `handleLink`, `handleUnlink`
- Imports: `linkClientUser`, `getClientUserEmails`, `unlinkClientUser`, `getClientUsers`
- A chamada paralela `getClientUsers(clientId)` no `Promise.all` do `useEffect` — remover, deixando só `getClientById(clientId)`

**Não tocar** em:
- `src/app/actions/client-users.ts` — server actions ficam
- Tabela `client_users` no Supabase — fica
- `getClientUsers` em `src/services/admin.ts` — fica

(Ver "Decisões pendentes" abaixo.)

Modal final: **Dados → Slug → Excluir**.

## Mudança 4 — Botão "abrir link em nova aba" no modal

Dentro do `AccessSlugSection.tsx`, no bloco de preview da URL (onde tem o botão "Copiar"), adicionar um segundo botão à direita: **"↗ Abrir"** que faz `window.open(link, '_blank', 'noopener,noreferrer')`.

Estilo igual ao botão "Copiar" (mesmo tamanho, mesmo padding). Some quando `slug.length < 2` (link inválido).

## Decisões pendentes

User vai ter reunião pra decidir o destino do fluxo de login de cliente. Até lá, **não mexer**:

- Tabela `client_users` (Supabase)
- `src/app/actions/client-users.ts` (linkClientUser, unlinkClientUser, getClientUserEmails)
- `getClientUsers` em `src/services/admin.ts`

A seção "Usuários com Acesso" é removida só do **frontend do modal**. Backend permanece intacto até a decisão.

Memo equivalente em: `~/.claude/projects/-Users-tvillas-Documents-MyPROJECTS-nucleo-website/memory/project_pending_user_login_decision.md`.

## Fora de escopo

- Busca/filtro de clientes (YAGNI até ter ~30+ clientes)
- Ordenação configurável (mantém ordem default de `getClients`)
- Skeleton loaders (texto "Carregando..." é suficiente)
- Métricas em real-time (carrega 1x ao montar, sem refresh automático)
- Edição inline no card (edição continua só no modal)
- Mudanças no form de criar (já está bom)
- Limpeza do backend de `client_users` (aguarda decisão)
