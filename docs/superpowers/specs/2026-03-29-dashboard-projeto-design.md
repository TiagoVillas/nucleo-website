# Design: Dashboard — Cards e Página de Acompanhamento de Projeto

**Data:** 2026-03-29
**Escopo:** Redesign dos cards na listagem do dashboard + criação da página de acompanhamento `/dashboard/projeto/[id]`

---

## Contexto

O dashboard do cliente (`/dashboard`) lista as instâncias de projeto vinculadas ao cliente. Atualmente os cards são simples e a página de detalhe é um placeholder. O objetivo é criar uma experiência visual próxima ao site institucional no Webflow, com dados reais de métricas e apresentações.

---

## 1. Card do Dashboard (redesign)

**Arquivo:** `src/app/dashboard/page.tsx`

### Layout
Layout horizontal com duas colunas dentro de cada card:

- **Esquerda (35%):** imagem de capa (`project.cover_image`), object-fit cover, altura fixa 120px, cantos arredondados no lado esquerdo do card. Se não houver imagem: placeholder com cor sólida (`var(--color-primary-light)`) e inicial do nome do projeto centralizada.
- **Direita (65%):** empilhado verticalmente:
  1. Tag de categoria (`project.category.name`) — pequena, pill, cor primária
  2. Nome do projeto (`project.title`) — negrito
  3. Descrição truncada em 2 linhas (`project.description`) — texto secundário, font-size pequeno
  4. Base: duas pills de métricas (somente se `project_metrics` existir para a instância):
     - `X apresentações concluídas` — verde se `completed_count > 0`, cinza caso contrário
     - `X pessoas impactadas` — sempre cinza/neutro

### Comportamento
- Card inteiro clicável → `/dashboard/projeto/[instance.id]`
- Pills de métricas ocultas se não houver registro em `project_metrics`
- Categoria oculta se `project.category` for null

### Dados necessários
- `instance.project.title`
- `instance.project.description`
- `instance.project.cover_image`
- `instance.project.category.name`
- `project_metrics` para cada instância: `presentations_count`, `people_impacted`
- Contagem de apresentações com `status = 'completed'` por instância

### Estratégia de fetch
Carregar `project_metrics` e contagem de apresentações concluídas em paralelo junto com as instâncias no `useEffect` do dashboard. Uma query por tabela, resultado mapeado por `project_instance_id`.

---

## 2. Página de Acompanhamento (`/dashboard/projeto/[id]`)

**Arquivo:** `src/app/dashboard/projeto/[id]/page.tsx`

### Seções (de cima para baixo)

#### 2.1 Hero
- Imagem de capa full-width (`project.cover_image`), altura 300px
- Overlay gradiente escuro (bottom-to-top, opacidade ~60%)
- Por cima do overlay: categoria em tag pequena + título do projeto em branco
- Se não houver imagem: fundo sólido na cor primária escura

#### 2.2 Bloco de Métricas
- 3 cards horizontais (responsivo: empilha no mobile):
  - **Apresentações** → `project_metrics.presentations_count`
  - **Pessoas Impactadas** → `project_metrics.people_impacted`
  - **Cidades** → `project_metrics.cities_count`
- Números grandes (2rem+), label em texto secundário abaixo
- Fundo branco, borda sutil, padding generoso
- Se `project_metrics` não existir: seção oculta

#### 2.3 Régua do Patrocinador
- Exibida somente se `instance.sponsor_logo` existir
- Imagem centralizada num bloco branco com padding vertical, separado por linha fina acima e abaixo
- `object-fit: contain`, altura máxima 80px, largura 100%

#### 2.4 Lista de Apresentações
- Título "Apresentações" em destaque
- Cards empilhados, um por apresentação, ordenados por `presentation_date` ascendente
- Cada card contém:
  - Número sequencial (ex: `01`) + `location_name`
  - Tag de status com cor:
    - `completed` → verde (`#dcfce7` / `#166534`)
    - `scheduled` → azul (`#dbeafe` / `#1e40af`)
    - `rescheduled` → amarelo (`#fef9c3` / `#854d0e`)
    - `cancelled` → vermelho (`#fee2e2` / `#991b1b`)
  - Labels em texto menor: cidade · data e hora formatadas · público (`audience` pessoas)
  - Endereço (`address`) em texto ainda menor, cor secundária
- Se não houver apresentações: mensagem "Nenhuma apresentação registrada ainda."

#### 2.5 Navegação
- Botão "← Voltar" no topo da página, linkando para `/dashboard`

### Dados necessários
- `project_instances` com join em `projects` e `categories`
- `project_metrics` da instância
- `presentations` da instância, ordenadas por data

### Acesso e segurança
- Página protegida pelo middleware (rota `/dashboard/*`)
- Verificar client-side que a instância pertence ao cliente do usuário logado (via `getClientByUserId`). Se não pertencer, redirecionar para `/dashboard`.

---

## 3. Novos serviços necessários

Em `src/services/dashboard.ts`:

```typescript
// Busca métricas de múltiplas instâncias de uma vez
getMetricsByInstances(instanceIds: string[]): Promise<ProjectMetrics[]>

// Busca contagem de apresentações concluídas por instância
getCompletedCountByInstances(instanceIds: string[]): Promise<Record<string, number>>

// Busca métricas de uma instância específica
getInstanceMetrics(instanceId: string): Promise<ProjectMetrics | null>

// Busca todas as apresentações de uma instância
getInstancePresentations(instanceId: string): Promise<Presentation[]>
```

`getInstanceMetrics` e `getInstancePresentations` já existem — verificar assinatura e reutilizar.

---

## 4. Fora do escopo

- Galeria de imagens
- Link para fotos/vídeos
- Mapa de localização
- Múltiplos patrocinadores (campo único `sponsor_logo` já é suficiente)
