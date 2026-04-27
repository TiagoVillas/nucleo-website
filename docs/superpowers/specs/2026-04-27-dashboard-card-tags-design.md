# Tags de apresentações + pessoas impactadas no card da dashboard

**Data:** 2026-04-27
**Escopo:** Pequena mudança em `PublicDashboardView.tsx` + `public-access.ts`. Faz as duas tags do card sempre aparecerem com dados reais (computados das presentations), em vez de dependerem de `project_metrics`.

## Contexto

O `PublicDashboardView` já tem código pra renderizar duas pills por card ("X/Y apresentações concluídas" + "Z pessoas impactadas"), mas o bloco está envolto em `{metrics && (...)}`. Como `metrics` (vindo de `project_metrics`) raramente está populado, as tags **nunca aparecem**. Mesma raiz do problema que resolvemos na página de instância.

Solução: estender `getPublicDashboard` pra retornar `peopleImpactedByInstance` calculado da soma de `audience` das apresentações concluídas, e simplificar a renderização do card pra usar esses dados em vez de `metrics`.

## Mudança 1 — `src/app/actions/public-access.ts`

### Tipo

Adicionar `peopleImpactedByInstance` ao `PublicDashboardData`:

```ts
export type PublicDashboardData = {
  client: Client
  instances: ProjectInstance[]
  metricsByInstance: Record<string, ProjectMetrics>
  completedByInstance: Record<string, number>
  peopleImpactedByInstance: Record<string, number>
}
```

`metricsByInstance` continua sendo retornado (não há razão pra remover; outros consumidores podem usar futuramente).

### Query

A segunda parte do `Promise.all` em `getPublicDashboard` hoje:

```ts
supabaseAdmin
  .from('presentations')
  .select('project_instance_id')
  .in('project_instance_id', ids)
  .eq('status', 'completed'),
```

Vira:

```ts
supabaseAdmin
  .from('presentations')
  .select('project_instance_id, audience')
  .in('project_instance_id', ids)
  .eq('status', 'completed'),
```

### Acumulação

O loop atual `for (const row of presRes.data ?? [])` apenas incrementa `completedByInstance`. Adicionar somatório de `audience`:

```ts
const peopleImpactedByInstance: Record<string, number> = {}

for (const row of presRes.data ?? []) {
  completedByInstance[row.project_instance_id] =
    (completedByInstance[row.project_instance_id] ?? 0) + 1
  peopleImpactedByInstance[row.project_instance_id] =
    (peopleImpactedByInstance[row.project_instance_id] ?? 0) + (row.audience ?? 0)
}
```

E adicionar `peopleImpactedByInstance` ao objeto de retorno.

## Mudança 2 — `src/app/acompanhamento/[slug]/PublicDashboardView.tsx`

### Destructure

Hoje:

```ts
const { client, instances, metricsByInstance, completedByInstance } = data
```

Vira:

```ts
const { client, instances, completedByInstance, peopleImpactedByInstance } = data
```

(Drop `metricsByInstance` — não usado mais aqui.)

### No corpo do `instances.map`

Hoje:

```tsx
{instances.map((instance) => {
  const metrics = metricsByInstance[instance.id]
  const completed = completedByInstance[instance.id] ?? 0
  const project = instance.project
  ...
```

Vira:

```tsx
{instances.map((instance) => {
  const completed = completedByInstance[instance.id] ?? 0
  const peopleImpacted = peopleImpactedByInstance[instance.id] ?? 0
  const project = instance.project
  ...
```

### Bloco das tags

Hoje (linhas 154-176):

```tsx
{metrics && (
  <div className="flex flex-wrap gap-2 mt-3">
    <span
      className="text-xs px-2 py-0.5 rounded-full font-medium"
      style={{
        backgroundColor: completed > 0 ? '#dcfce7' : '#f3f4f6',
        color: completed > 0 ? '#166534' : '#6b7280',
      }}
    >
      {completed}/{metrics.presentations_count} apresentações concluídas
    </span>
    <span
      className="text-xs px-2 py-0.5 rounded-full font-medium"
      style={{
        backgroundColor: '#f3f4f6',
        color: '#6b7280',
      }}
    >
      {metrics.people_impacted.toLocaleString('pt-BR')} pessoas impactadas
    </span>
  </div>
)}
```

Vira:

```tsx
<div className="flex flex-wrap gap-2 mt-3">
  <span
    className="text-xs px-2 py-0.5 rounded-full font-medium"
    style={{
      backgroundColor: completed > 0 ? '#dcfce7' : '#f3f4f6',
      color: completed > 0 ? '#166534' : '#6b7280',
    }}
  >
    {completed} {completed === 1 ? 'apresentação concluída' : 'apresentações concluídas'}
  </span>
  <span
    className="text-xs px-2 py-0.5 rounded-full font-medium"
    style={{
      backgroundColor: '#f3f4f6',
      color: '#6b7280',
    }}
  >
    {peopleImpacted.toLocaleString('pt-BR')} pessoas impactadas
  </span>
</div>
```

Mudanças:
- Sem `{metrics && (...)}` — sempre renderiza
- Tag de apresentações: só o número (sem `/Y`), com plural correto
- Tag de pessoas: usa `peopleImpacted` (computado) em vez de `metrics.people_impacted`
- Cor "verde claro" da tag de apresentações continua aplicada quando `completed > 0`

## Visibilidade no card

Sempre aparece, mesmo com 0/0 — consistente com a página de instância.

## Sem outras mudanças

Imagem do card, título, categoria, descrição, link href — tudo igual.

## Fora de escopo

- Remover `metricsByInstance` do `PublicDashboardData` (deixar lá, sem uso aqui — porta aberta)
- Mostrar meta planejada (`presentations_count`) — usuário pediu pra simplificar
- Mudança visual nos pills (cores, tamanhos)
- Otimizar a query (já é uma única query por todos os instance ids)
