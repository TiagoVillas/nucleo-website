# Acompanhamento público — design

## Contexto

Hoje a empresa tem dois fluxos de "acompanhamento":

- `/acompanhamento/[slug]` — dashboard por cliente, com `noindex`. Cada cliente recebe o link com seu slug e vê só os projetos da própria organização.
- `/projetos` — catálogo institucional dos projetos realizados. Não tem dados de acompanhamento (apresentações, pessoas impactadas, cidades).

Falta uma página **pública e indexável** que mostre o trabalho de acompanhamento agregado — todas as instâncias em andamento e concluídas, com métricas reais. Esse é o objetivo deste spec.

## Objetivo

Criar duas rotas públicas novas reutilizando o máximo possível do que já existe:

1. **`/acompanhamento`** — índice agregado com hero de totais + lista de instâncias.
2. **`/acompanhamento/instancia/[id]`** — detalhe público de uma instância (apresentações, fotos, métricas).

E expor "Acompanhamento" na navegação principal (desktop + mobile).

## Não-objetivos

- Filtros (categoria, ano, cidade, cliente). Adicionar só se a lista crescer demais.
- Paginação. A base atual cabe numa página só.
- Mudar `/projetos` ("Projetos Realizados"). Continua sendo o catálogo institucional.
- Mudar `/acompanhamento/[slug]` ou `/acompanhamento/[slug]/projeto/[id]`. Continuam funcionando exatamente como hoje, com `noindex`.

## Arquitetura de rotas

```
src/app/acompanhamento/
  page.tsx                         ← NOVO — índice público agregado
  instancia/
    [id]/
      page.tsx                     ← NOVO — detalhe público por instância
  [slug]/                          ← existente, sem mudanças
    page.tsx
    PublicDashboardView.tsx
    projeto/
      [id]/
        page.tsx
        PublicInstanceView.tsx
```

**Por que `instancia/[id]` e não `projeto/[id]`?** Em Next.js, segmento estático tem prioridade sobre `[slug]` — então `/acompanhamento/projeto/x` resolveria para a rota nova e nunca para um cliente com slug=`projeto`. Tecnicamente funcionaria, mas `instancia` é mais descritivo (cada instância é projeto+cliente, não só projeto) e elimina qualquer chance de futuro slug de cliente colidir.

**Middleware**: o `matcher` atual é `['/admin', '/admin/:path*']`. As novas rotas ficam livres por padrão, sem mudança.

## Server actions (queries)

Adicionar duas funções em `src/app/actions/public-access.ts` (já existe e tem `supabaseAdmin` configurado).

### `getPublicTrackingOverview()`

```ts
export type PublicTrackingOverview = {
  totals: {
    presentations: number      // count de presentations status='completed'
    peopleImpacted: number     // sum(audience) em presentations status='completed'
    cities: number             // count distinct(city) em presentations status='completed'
    activeProjects: number     // count distinct(project_id) em instances filtradas
  }
  instances: ProjectInstance[] // status IN ('running','completed'), ordenadas por created_at desc
  completedByInstance: Record<string, number>
  peopleImpactedByInstance: Record<string, number>
}
```

Implementação:

1. `select * from project_instances where status in ('running','completed')` com join em `project:projects(*, category:categories(*))` e `client:clients(*)`.
2. Query única em `presentations` filtrando pelos `instance_id` retornados e `status='completed'`, agregando: count, sum(audience), set de cidades.
3. `activeProjects` = `new Set(instances.map(i => i.project_id)).size`.

Tudo em paralelo com `Promise.all` quando possível.

### `getPublicInstanceById(id: string)`

```ts
export async function getPublicInstanceById(
  id: string
): Promise<PublicInstanceData | null>
```

Igual à `getPublicInstance` existente, mas sem o filtro por slug. Retorna `null` se a instância não tiver status `running` ou `completed` (evita expor instâncias `planned` que ainda não devem aparecer publicamente).

## Componentes

### Reuso (refatoração leve)

O card de instância visual do `PublicDashboardView.tsx` (linhas ~85–177) é exatamente o que queremos no índice novo. Extrair para um componente compartilhado:

```
src/components/acompanhamento/
  InstanceCard.tsx           ← extraído do PublicDashboardView atual
  InstanceList.tsx           ← wrapper que recebe instances + métricas e renderiza cards
  TotalsHero.tsx             ← hero novo com as 4 métricas agregadas
```

`InstanceCard` recebe:
- `instance: ProjectInstance` (com `project` e `client` populados)
- `completed: number`, `peopleImpacted: number`
- `href: string` — o link a abrir (índice público passa `/acompanhamento/instancia/${id}`, dashboard por cliente continua passando `/acompanhamento/${slug}/projeto/${instance.id}`)

`PublicDashboardView` é refatorado pra usar `InstanceList` + `InstanceCard` com `href` montado a partir do slug — mantendo o comportamento atual.

`PublicInstanceView` (já existe em `acompanhamento/[slug]/projeto/[id]/PublicInstanceView.tsx`) também deve ser reutilizado pela nova rota. Mover para `src/components/acompanhamento/PublicInstanceView.tsx` e ajustar para aceitar o caminho de "voltar" como prop (no caso público, volta pra `/acompanhamento`; no caso por slug, volta pra `/acompanhamento/${slug}`).

### Novos

**`/acompanhamento/page.tsx`** (Server Component)
- Chama `getPublicTrackingOverview()`.
- Renderiza:
  - Hero (TotalsHero) — 4 cards de métrica
  - `<h2>Projetos em acompanhamento</h2>`
  - `InstanceList` com as instâncias filtradas, href apontando pra `/acompanhamento/instancia/[id]`
- `export const metadata` com title, description, OG, e **`robots: { index: true, follow: true }`** (público e indexável).

**`/acompanhamento/instancia/[id]/page.tsx`** (Server Component)
- Chama `getPublicInstanceById(id)`.
- `notFound()` se retornar null.
- Renderiza `<PublicInstanceView data={...} backHref="/acompanhamento" />`.
- Metadata indexável.

**`TotalsHero.tsx`** — banner no topo de `/acompanhamento`. Quatro stats centrais em grid responsivo:
- "Apresentações realizadas" — número grande + label
- "Pessoas impactadas" — formatado pt-BR (`.toLocaleString('pt-BR')`)
- "Cidades alcançadas"
- "Projetos ativos"

Visual coerente com o hero de `/projetos` (gradient `primary-light → bg`, max-w-5xl, padding generoso). Não criar variantes "pequeno/grande" — só uma versão.

## Navegação

Adicionar item entre "Projetos Realizados" e "Projetos Disponíveis":

**`Header.tsx`** (desktop) — `<Link href="/acompanhamento">Acompanhamento</Link>` com mesmo estilo dos outros itens.

**`MobileMenu.tsx`** — mesmo Link, mesmo estilo dos outros do menu lateral.

## SEO

- `/acompanhamento` e `/acompanhamento/instancia/[id]`: `robots: { index: true, follow: true }`. Title/description focados em "impacto", "acompanhamento de projetos sociais", etc.
- **`sitemap.ts`** — adicionar:
  - Static: `${SITE_URL}/acompanhamento` (priority 0.9, changeFrequency: 'weekly').
  - Dinâmico: cada instância `running`/`completed` vira `${SITE_URL}/acompanhamento/instancia/${id}` (priority 0.6, monthly). Query nova em `project_instances` análoga à dos projetos.
- As rotas existentes com slug (`/acompanhamento/[slug]/*`) continuam **fora** do sitemap e `noindex`.

## Privacidade

Confirmado: clientes e patrocinadores aparecem publicamente nos cards (nome do cliente + logo + nome do patrocinador). Nenhuma proteção adicional necessária no banco — RLS / service_role role já cobrem leitura.

Se algum cliente futuramente precisar ficar oculto, fica como follow-up: adicionar um campo `is_public` em `clients` ou `project_instances` e filtrar. Fora do escopo deste spec.

## Fluxo de dados resumido

```
/acompanhamento
  → getPublicTrackingOverview()
  → supabaseAdmin: project_instances (filtrado) + presentations (agregado)
  → TotalsHero + InstanceList(InstanceCard)
  → cliques em card → /acompanhamento/instancia/[id]

/acompanhamento/instancia/[id]
  → getPublicInstanceById(id)
  → supabaseAdmin: instance + metrics + presentations
  → PublicInstanceView (compartilhada com a versão por slug)
  → link "voltar" → /acompanhamento
```

## Testes / verificação manual

1. `/acompanhamento` renderiza, totais batem com a soma manual do banco.
2. Instâncias `planned` não aparecem nem no índice nem no detalhe (`getPublicInstanceById` retorna null pra elas).
3. Click num card vai pra `/acompanhamento/instancia/[id]` e renderiza o detalhe.
4. `/acompanhamento/[slug]` (rota antiga) continua funcionando, mostrando só os projetos do cliente daquele slug, com `noindex`.
5. Link "Acompanhamento" aparece no header desktop e no MobileMenu.
6. `view-source:/acompanhamento` mostra `<meta name="robots" content="index,follow">`.
7. `/sitemap.xml` inclui `/acompanhamento` e as URLs `/acompanhamento/instancia/[id]` das instâncias visíveis.

## Estimativa de mudanças

- **Novos arquivos**: 6
  - `src/app/acompanhamento/page.tsx`
  - `src/app/acompanhamento/instancia/[id]/page.tsx`
  - `src/components/acompanhamento/InstanceCard.tsx`
  - `src/components/acompanhamento/InstanceList.tsx`
  - `src/components/acompanhamento/TotalsHero.tsx`
  - `src/components/acompanhamento/PublicInstanceView.tsx` (movido da rota com slug)
- **Editados**: 5
  - `src/app/actions/public-access.ts` (+2 funções)
  - `src/app/acompanhamento/[slug]/PublicDashboardView.tsx` (passa a usar `InstanceCard`/`InstanceList`)
  - `src/app/acompanhamento/[slug]/projeto/[id]/page.tsx` (passa a usar `PublicInstanceView` movido + `backHref`)
  - `src/components/layout/Header.tsx` (+1 link)
  - `src/components/layout/MobileMenu.tsx` (+1 link)
  - `src/app/sitemap.ts` (+rota estática + bloco dinâmico de instâncias)
