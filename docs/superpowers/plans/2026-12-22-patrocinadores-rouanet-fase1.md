# Patrocinadores Rouanet no admin — Fase 1 (base e lista) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Colocar as 6.291 empresas patrocinadoras de 2025 no banco e entregar a aba "Empresas" do `/admin/patrocinadores` com busca, filtros, ordenação, paginação e exportar CSV.

**Architecture:** Uma migration cria todas as tabelas da v1 de uma vez (o Tiago roda o SQL Editor uma única vez). Um script local classifica o cadastro já coletado e faz upsert em `rouanet_companies`. A página é um Client Component no estilo do admin atual, que chama server actions; as actions validam admin e delegam a um service server-only que usa `supabaseAdmin` com lista explícita de colunas.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Supabase (`@supabase/supabase-js`), `csv-parse` (já é dependência), `tsx` (já é devDependency; também roda os testes com `tsx --test`). Nenhuma dependência nova.

**Spec:** `docs/superpowers/specs/2026-12-21-patrocinadores-rouanet-admin-design.md`

Este plano cobre só a **fase 1** do spec (§8). Fases 2, 3 e 4 ganham plano próprio quando a anterior for mostrada ao Tiago.

## Global Constraints

- Toda server action começa com `await requireAdmin()` (`src/lib/require-admin.ts`).
- Tabelas novas: RLS ligado, **nenhuma** policy (nem `anon`, nem `authenticated`); acesso só por `supabaseAdmin`.
- Nunca `select('*')`: lista explícita de colunas em toda query.
- Não gravar sócios, e-mail nem telefone. Pessoas físicas (`pessoa_fisica = true`) e linhas sem cadastro ficam ocultas por padrão.
- CNAE é texto de 7 dígitos, com zero à esquerda. CNPJ é texto de 14 dígitos.
- Queries ao Supabase só em `src/services/`; tipos em `src/types/index.ts`; textos da interface em pt-BR.
- Visual: estilos inline e Client Components, como `src/app/admin/clients/page.tsx`; verde de destaque `#95c13d`.
- Migration é arquivo em `docs/migrations/`, rodado pelo Tiago no SQL Editor. Nada de merge na `main` sem OK dele.
- Ramo de trabalho: `feat/admin-patrocinadores-rouanet`, criado a partir de `docs/pesquisa-patrocinadores-rouanet`.

**Desvio do spec (registrar no spec ao executar a Task 2):** o andamento (`status`, anotações) vira colunas de `rouanet_companies` em vez da tabela `rouanet_prospects`. Motivo: filtrar e ordenar a lista por andamento sem join, e é sempre 1 para 1. A lista "usam outra lei" já era só leitura, então nada mais dependia da tabela separada.

## Review Focus

1. Busca com acento, caixa e caracteres curinga (`são`, `SAO`, `100%`, `a_b`): acha por nome sem acento e trata `%` e `_` como texto.
2. CNPJ digitado com pontuação (`78.958.717/0001-38`) ou parcial (`78958717`): acha a empresa.
3. Faixa de apoio digitada em formato brasileiro (`100.000,00`, `R$ 1.000`, vazio, lixo): converte certo; vazio ou inválido = sem limite.
4. Exportar CSV com filtro que devolve mais de 1.000 linhas (limite por requisição do Supabase): o arquivo traz todas.
5. Página fora do intervalo depois de mudar um filtro (estava na 40, o filtro deixa 2 páginas): volta para a página 1, sem tela vazia.

---

### Task 1: Classificador de segmento e utilitários de texto

**Files:**
- Create: `src/utils/cnae-segmentos.ts`, `src/utils/cnae-divisoes.ts` (dados), `src/utils/rouanet-format.ts`
- Test: `src/utils/cnae-segmentos.test.ts`, `src/utils/rouanet-format.test.ts`
- Modify: `package.json` (script `"test": "tsx --test src/utils/*.test.ts"`)

**Interfaces:**
- Produces:
  - `CNAE_DIVISOES: Record<string, { secao: string; macro: string; segmento: string }>` em `cnae-divisoes.ts`, gerado a partir de `scripts/data/cnae-divisoes.csv` (87 linhas, valores já em maiúsculas).
  - `classificarCnae(cnae: string | number | null): { cnae: string; macro: string; segmento: string; revisar: boolean; motivo: string | null } | null`
  - `formatarCnae(cnae: string): string` → `"27.31-7-00"`
  - `formatarCnpj(cnpj: string): string` → `"78.958.717/0001-38"`
  - `normalizarBusca(texto: string): string` → maiúsculas, sem acento, espaços colapsados
  - `interpretarBusca(q: string): { tipo: 'cnpj'; digitos: string } | { tipo: 'nome'; termo: string } | null`
  - `escaparLike(texto: string): string` → escapa `\`, `%`, `_`
  - `parseValorBR(texto: string): number | null`
  - `formatarReais(valor: number): string` → `"R$ 318.500"` (sem centavos)

- [ ] **Step 1: Write the failing tests**

```ts
// cnae-segmentos.test.ts
import test from 'node:test'
import assert from 'node:assert/strict'
import { classificarCnae, formatarCnae } from './cnae-segmentos'

test('Romagnole: indústria / equipamentos elétricos', () => {
  assert.deepEqual(classificarCnae('2731700'), { cnae: '2731700', macro: 'INDÚSTRIA', segmento: 'EQUIPAMENTOS ELÉTRICOS', revisar: false, motivo: null })
})
test('CNAE numérico sem zero à esquerda vira divisão 06, não 60', () => {
  const r = classificarCnae(600001)
  assert.equal(r?.cnae, '0600001'); assert.equal(r?.macro, 'ENERGIA'); assert.equal(r?.segmento, 'ÓLEO E GÁS')
})
test('holding, sede e escritório pedem revisão', () => {
  assert.equal(classificarCnae('6462000')?.revisar, true)
  assert.equal(classificarCnae('6463800')?.revisar, true)
  assert.equal(classificarCnae('7010700')?.revisar, true)
  assert.equal(classificarCnae('8211300')?.revisar, true)
  assert.match(classificarCnae('6462000')!.motivo!, /Holding/)
})
test('vazio, nulo ou divisão inexistente devolve null', () => {
  assert.equal(classificarCnae(''), null); assert.equal(classificarCnae(null), null); assert.equal(classificarCnae('0400000'), null)
})
test('formata CNAE', () => assert.equal(formatarCnae('2731700'), '27.31-7-00'))
```

```ts
// rouanet-format.test.ts
import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizarBusca, interpretarBusca, escaparLike, parseValorBR, formatarCnpj, formatarReais } from './rouanet-format'

test('normaliza acento e caixa', () => assert.equal(normalizarBusca('  São  Paulo '), 'SAO PAULO'))
test('busca por CNPJ com pontuação ou parcial', () => {
  assert.deepEqual(interpretarBusca('78.958.717/0001-38'), { tipo: 'cnpj', digitos: '78958717000138' })
  assert.deepEqual(interpretarBusca('78958717'), { tipo: 'cnpj', digitos: '78958717' })
})
test('busca por nome; nome com número continua sendo nome', () => {
  assert.deepEqual(interpretarBusca('são'), { tipo: 'nome', termo: 'SAO' })
  assert.deepEqual(interpretarBusca('3M do Brasil'), { tipo: 'nome', termo: '3M DO BRASIL' })
})
test('busca vazia', () => { assert.equal(interpretarBusca(''), null); assert.equal(interpretarBusca('   '), null) })
test('escapa curingas', () => assert.equal(escaparLike('100%_a\\'), '100\\%\\_a\\\\'))
test('valor em formato brasileiro', () => {
  assert.equal(parseValorBR('100.000,00'), 100000); assert.equal(parseValorBR('R$ 1.000'), 1000)
  assert.equal(parseValorBR('1500,5'), 1500.5); assert.equal(parseValorBR('250000'), 250000)
  assert.equal(parseValorBR(''), null); assert.equal(parseValorBR('abc'), null); assert.equal(parseValorBR('-5'), null)
})
test('formatos de exibição', () => {
  assert.equal(formatarCnpj('78958717000138'), '78.958.717/0001-38')
  assert.equal(formatarReais(318500), 'R$ 318.500')
})
```

- [ ] **Step 2: Run to verify they fail** — `npm test` → falha por módulo inexistente.
- [ ] **Step 3: Implement.** `interpretarBusca`: é CNPJ quando, removendo `.`, `/`, `-` e espaços, sobram **só dígitos** e são 3 ou mais; senão é nome. Motivos de revisão, texto exato: `6462`/`6463` → `Holding: o CNAE não mostra o negócio do grupo`; `7010` → `Sede de empresa: o CNAE não mostra o negócio do grupo`; `8211` → `Escritório administrativo: pode esconder o negócio real`.
- [ ] **Step 4: Run to verify they pass** — `npm test` → todos passam.
- [ ] **Step 5: Commit** — `feat(patrocinadores): classificador de segmento por CNAE e utilitários`

---

### Task 2: Migration e tipos

**Files:**
- Create: `docs/migrations/20261222_rouanet_patrocinadores.sql`
- Modify: `src/types/index.ts`, spec (nota do desvio de `rouanet_prospects`)

**Interfaces:**
- Produces (tabelas, todas em `public`, com `enable row level security` e sem policy):
  - `rouanet_companies`: `cnpj text primary key check (cnpj ~ '^[0-9]{14}$')`, `cnpj_raiz text not null`, `nome text not null`, `nome_busca text not null`, `apoio_2025 numeric(16,2) not null`, `cnae text`, `cnae_descricao text`, `macro_segmento text`, `segmento text`, `macro_ajuste text`, `segmento_ajuste text`, `macro_efetivo text generated always as (coalesce(macro_ajuste, macro_segmento)) stored`, `segmento_efetivo text generated always as (coalesce(segmento_ajuste, segmento)) stored`, `cidade text`, `uf text`, `porte text`, `matriz_filial text`, `situacao text`, `revisar boolean not null default false`, `motivo_revisao text`, `pessoa_fisica boolean not null default false`, `sem_cadastro boolean not null default false`, `patrocinou_nucleo boolean not null default false`, `andamento text not null default 'nao_abordada' check (andamento in ('nao_abordada','em_conversa','proposta_enviada','fechou','recusou','nao_faz_sentido'))`, `notas text`, `andamento_atualizado_em timestamptz`, `andamento_atualizado_por uuid`, `historico_carregado_em timestamptz`, `total_2022`…`total_2026 numeric(16,2)`, `variacao_2025 numeric`, `anos_ativos_4 smallint`, `pct_dezembro numeric`, `created_at timestamptz not null default now()`.
  - Índices: `cnpj_raiz`, `apoio_2025 desc`, `(macro_efetivo, segmento_efetivo)`, `(uf, cidade)`, `andamento`, e `nome_busca` com `text_pattern_ops`.
  - `rouanet_donations` (`id bigint generated always as identity primary key`, `cnpj text not null references rouanet_companies on delete cascade`, `pronac text not null`, `valor numeric(16,2) not null`, `data_recibo date not null`, `nome_projeto text`; índices em `cnpj` e `pronac`), `rouanet_projects` e `rouanet_ecf` com as colunas do spec §6.1. Ficam vazias nesta fase.
  - Função `rouanet_resumo(filtros…)`: **não** nesta fase.
- Produces (tipos em `src/types/index.ts`):
  - `RouanetAndamento = 'nao_abordada' | 'em_conversa' | 'proposta_enviada' | 'fechou' | 'recusou' | 'nao_faz_sentido'`
  - `ROUANET_ANDAMENTO_LABEL: Record<RouanetAndamento, string>` = Não abordada · Em conversa · Proposta enviada · Fechou · Recusou · Não faz sentido
  - `RouanetCompanyRow = { cnpj; nome; apoio_2025: number; macro_efetivo: string | null; segmento_efetivo: string | null; cidade: string | null; uf: string | null; variacao_2025: number | null; andamento: RouanetAndamento; revisar: boolean; patrocinou_nucleo: boolean }`
  - `RouanetSort = 'apoio_desc' | 'apoio_asc' | 'nome' | 'variacao_desc' | 'variacao_asc'`
  - `RouanetFilters = { q?: string; macro?: string; segmento?: string; uf?: string; cidade?: string; apoioMin?: number | null; apoioMax?: number | null; andamento?: RouanetAndamento; soNucleo?: boolean; incluirPF?: boolean; sort?: RouanetSort; page?: number }`
  - `RouanetListResult = { rows: RouanetCompanyRow[]; total: number; somaApoio: number; page: number; pageSize: number }`
  - `RouanetFilterOptions = { macros: { macro: string; segmentos: string[] }[]; ufs: { uf: string; cidades: string[] }[] }`

- [ ] **Step 1:** Escrever o SQL dentro de `begin; … commit;`, com cabeçalho no padrão de `20260630_rls_hardening.sql` (o que faz, "rodar no SQL Editor", e que é seguro rodar de novo: usar `create table if not exists` / `create index if not exists`). Terminar com um `select` de conferência que lista as 4 tabelas e `relrowsecurity = true`.
- [ ] **Step 2:** Adicionar os tipos.
- [ ] **Step 3:** `npx tsc --noEmit` → sem erros.
- [ ] **Step 4:** Atualizar o spec (§6.1 e §9) com o desvio. Commit — `feat(patrocinadores): migration e tipos da base Rouanet`
- [ ] **Step 5 (Tiago):** entregar a ele **uma** tarefa: abrir Supabase → projeto do Núcleo → SQL Editor → New query → colar o arquivo → Run → conferir que o resultado mostra 4 linhas com `true`. Esperar a confirmação antes da Task 3, passo 3.

---

### Task 3: Carga do cadastro

**Files:**
- Create: `scripts/load-rouanet-companies.ts`

**Interfaces:**
- Consumes: `classificarCnae`, `normalizarBusca` (Task 1); tabela `rouanet_companies` (Task 2); `scripts/data/rouanet-2025-empresas.csv`, `scripts/data/rouanet-ajustes-segmento.csv`, `scripts/data/municipios-ibge.csv`.
- Produces: 6.291 linhas em `rouanet_companies`. Uso: `npx tsx scripts/load-rouanet-companies.ts [--dry-run]`.

Regras de montagem de cada linha:
- `nome` = `razao_social` quando houver, senão `nome_planilha`. `nome_busca` = `normalizarBusca(nome)`.
- `cidade`: procurar em `municipios-ibge.csv` pela chave (nome sem acento, só letras A–Z) + UF e usar o nome com acento; sem correspondência, usar o valor da fonte em "Title Case".
- `sem_cadastro = true` quando `razao_social` vem vazia (3 linhas); nesses casos `revisar = true`, motivo `Cadastro não encontrado na fonte`.
- `revisar`/`motivo_revisao`: juntar com `; ` os motivos de: ajuste manual (motivo do CSV de ajustes), classificador (Task 1), `Empresário individual ou MEI (pessoa física)` quando `pessoa_fisica = 1`, `Situação cadastral: <valor>` quando `situacao` não é `Ativa`.
- `macro_ajuste`/`segmento_ajuste` só para os 10 CNPJs do CSV de ajustes.
- Upsert por `cnpj` em lotes de 500, enviando **só** as colunas de cadastro, para nunca sobrescrever andamento, notas, `patrocinou_nucleo` nem agregados de histórico numa recarga.
- Ler o CSV com `csv-parse/sync` (há campos com quebra de linha entre aspas).

- [ ] **Step 1:** Implementar com `--dry-run`, que não grava e imprime: total de linhas, soma de `apoio_2025`, contagem por `macro_segmento`, nº de `revisar`, `pessoa_fisica`, `sem_cadastro`.
- [ ] **Step 2:** `npx tsx scripts/load-rouanet-companies.ts --dry-run` → esperado: `6291` linhas, soma `3311350750.31`, `pessoa_fisica = 35`, `sem_cadastro = 3`, FINANCEIRO `561`, INDÚSTRIA `1694`, COMÉRCIO `1944`.
- [ ] **Step 3 (depois da migration rodada):** rodar sem `--dry-run`; o script termina consultando o banco e imprimindo `count` e `sum(apoio_2025)` → `6291` e `3311350750.31`. Rodar uma segunda vez e conferir que os números não mudam (idempotente).
- [ ] **Step 4:** Commit — `feat(patrocinadores): script de carga do cadastro`

---

### Task 4: Service e server actions da lista

**Files:**
- Create: `src/services/rouanet.ts` (com `import 'server-only'`), `src/app/actions/rouanet.ts` (`'use server'`)

**Interfaces:**
- Consumes: tipos da Task 2; `interpretarBusca`, `escaparLike` (Task 1); `supabaseAdmin`; `requireAdmin`.
- Produces (actions, todas com `requireAdmin()` na primeira linha; em erro de autorização devolvem `{ error: string }`):
  - `listRouanetCompanies(filters: RouanetFilters): Promise<RouanetListResult | { error: string }>`
  - `getRouanetFilterOptions(): Promise<RouanetFilterOptions | { error: string }>`
  - `exportRouanetCompaniesCsv(filters: RouanetFilters): Promise<{ filename: string; csv: string } | { error: string }>`

Regras:
- `pageSize = 50`. `page` menor que 1 ou não inteiro vira 1. Se `page` passa do fim, devolver `rows: []` com o `total` certo (a página trata, ver Task 5).
- Padrão: `pessoa_fisica = false` e `sem_cadastro = false`, a não ser com `incluirPF: true`.
- Busca: tipo `cnpj` → `cnpj like '%<digitos>%'` (só dígitos, não precisa de escape). Tipo `nome` → `nome_busca ilike '%<escaparLike(termo)>%'`.
- `macro`/`segmento` filtram em `macro_efetivo`/`segmento_efetivo`.
- Ordenação padrão `apoio_desc`; `variacao_*` com nulos por último; desempate sempre por `cnpj`.
- `total` via `count: 'exact'`. `somaApoio`: somar `apoio_2025` do conjunto filtrado buscando só essa coluna em páginas de 1.000 (no máximo 7 requisições).
- `getRouanetFilterOptions`: distintos de `macro_efetivo`/`segmento_efetivo` e `uf`/`cidade` entre as linhas visíveis por padrão, ordenados; buscar em páginas de 1.000.
- Export: mesmas regras de filtro e ordenação, **todas** as linhas (paginar de 1.000 em 1.000). Colunas: `CNPJ;Empresa;Apoio 2025;CNAE;Descrição do CNAE;Macro-segmento;Segmento;Cidade;UF;Porte;Andamento;Revisar;Motivo da revisão`. Separador `;`, BOM UTF-8 no início, valores entre aspas com aspas duplicadas, número com vírgula decimal (abre direto no Excel em português). `filename` = `patrocinadores-rouanet-2025.csv`.

- [ ] **Step 1:** Implementar service e actions.
- [ ] **Step 2:** `npx tsc --noEmit` e `npm run lint` → limpos.
- [ ] **Step 3:** Script descartável de conferência (não commitado) chamando as funções do **service** direto com `tsx`, com as variáveis de `.env.local`. Esperado: sem filtro → `total = 6253` (6.291 − 35 − 3) ; `incluirPF` → `6291` e `somaApoio = 3311350750.31`; `q: '78.958.717/0001-38'` → 1 linha, Romagnole, `INDÚSTRIA` / `EQUIPAMENTOS ELÉTRICOS`; `q: 'sao'` e `q: 'SÃO'` → mesmo `total`, maior que zero; `q: '100%'` → 0 linhas, sem erro; `macro: 'FINANCEIRO'` → 561 menos as PFs do macro; `page: 9999` → `rows: []` e `total` certo; export sem filtro → 6.253 linhas de dados.
- [ ] **Step 4:** Commit — `feat(patrocinadores): service e actions da lista`

(Se o `import 'server-only'` impedir o passo 3 fora do Next, separar as funções de query em `src/services/rouanet-queries.ts`, que recebem o client por parâmetro, e deixar `rouanet.ts` só injetando `supabaseAdmin`.)

---

### Task 5: Página `/admin/patrocinadores` e item no menu

**Files:**
- Create: `src/app/admin/patrocinadores/page.tsx`, `src/components/admin/patrocinadores/EmpresasTab.tsx`
- Modify: `src/components/admin/AdminSidebar.tsx` (novo `NavItem` "Patrocinadores", ícone 🎯, depois de "Instâncias")

**Interfaces:**
- Consumes: as três actions da Task 4; `formatarCnpj`, `formatarReais`, `parseValorBR` (Task 1); `ROUANET_ANDAMENTO_LABEL`; `useIsMobile`.

Comportamento:
- `page.tsx`: título "Patrocinadores da Lei Rouanet", subtítulo "Base de 2025 · fonte: MinC/Salic e Receita Federal", e barra de abas com **Empresas** ativa; **Panorama** e **Oportunidades** aparecem desabilitadas com "em breve".
- Filtros conforme spec §5.1: busca (aplica 400 ms depois de parar de digitar), Macro-segmento, Segmento (só os do macro escolhido; trocar o macro limpa o segmento), UF, Cidade (só as da UF; trocar a UF limpa a cidade), Apoio de/até (texto, convertido com `parseValorBR` ao sair do campo), Andamento, caixa "só quem já patrocinou o Núcleo", caixa "incluir pessoas físicas", botão "Limpar filtros", botão "Exportar CSV".
- **Qualquer mudança de filtro ou ordenação volta para a página 1.** Se a resposta vier com `rows` vazio e `total > 0`, pedir a página 1 de novo.
- Linha de resumo: `"<total> empresas · <soma>"`, soma abreviada (`R$ 3,31 bi`, `R$ 12,4 mi`, `R$ 850 mil`).
- Tabela no desktop com as colunas do spec; "Tendência" mostra `—` quando `variacao_2025` é nulo; selo amarelo "revisar" ao lado do segmento quando `revisar`; selo verde "Núcleo" quando `patrocinou_nucleo`. No mobile (`useIsMobile`), cartões empilhados com os mesmos dados.
- O nome da empresa é link para `/admin/patrocinadores/<cnpj>` (a ficha é da fase 2; criar `src/app/admin/patrocinadores/[cnpj]/page.tsx` mínima dizendo "Ficha da empresa: em construção" com link de voltar, para o link não dar 404).
- Estados: carregando (mantém a tabela anterior esmaecida), vazio ("Nenhuma empresa com esses filtros." + Limpar filtros), erro (mensagem + Tentar de novo).
- Exportar: chama a action, cria um `Blob` `text/csv;charset=utf-8` e dispara o download; botão desabilitado enquanto gera.
- Filtros e página ficam na URL (`?q=&macro=&uf=&page=`) com `useSearchParams` + `router.replace`, para o voltar da ficha manter a lista onde estava. Envolver em `<Suspense>` como o Next exige.

- [ ] **Step 1:** Implementar página, aba e item de menu.
- [ ] **Step 2:** `npx tsc --noEmit`, `npm run lint`, `npm run build` → limpos.
- [ ] **Step 3:** Commit — `feat(patrocinadores): aba Empresas no admin`

---

### Task 6: Conferência no navegador e entrega da fase

**Files:** nenhum novo.

- [ ] **Step 1:** Subir o dev server pela configuração `.claude/launch.json` (criar se não existir: `npm run dev`, porta 3000). O login de admin é do Tiago: pedir que ele entre no painel do navegador embutido; não digitar senha.
- [ ] **Step 2:** Conferir com dados reais, um por um, os cinco itens do Review Focus mais: resumo inicial `6.253 empresas`; filtro FINANCEIRO + SP; ordenar por nome; exportar com filtro e abrir o CSV (acentos e `;` certos); largura de celular (375 px); acesso a `/admin/patrocinadores` sem login redireciona para `/login`.
- [ ] **Step 3:** Corrigir o que aparecer; rodar de novo `npm test`, `npm run lint`, `npm run build`.
- [ ] **Step 4:** Push do ramo e PR **draft** `feat(admin): patrocinadores da Lei Rouanet — fase 1`, com o que testar e a nota de que a migration já foi rodada. Mostrar ao Tiago a tela rodando e esperar o OK dele para o merge.

---

## Resultado (22/12/2026)

Fase 1 executada. Conferido com dados reais: banco com 6.289 empresas (soma R$ 3.311.344.550,31), lista padrão com 6.253, busca/filtros/paginação/mobile no navegador, acesso anônimo bloqueado. Não testado: o clique em "Exportar CSV" no navegador (só a geração do arquivo).

**Decisões tomadas na execução**
- 2 linhas da planilha traziam CPF no lugar do CNPJ (pessoas físicas): saíram do arquivo de entrada e não vão ao banco.
- Andamento virou coluna de `rouanet_companies` (sem tabela `rouanet_prospects`).
- Queries em `src/services/rouanet-queries.ts` recebem o client por parâmetro; `rouanet.ts` injeta `supabaseAdmin`.
- Filtros na URL gravados com `history.replaceState` (síncrono), não `router.replace`.
- `http://localhost:3000/**` adicionado aos Redirect URLs do Supabase (login Google no dev).

**Para a fase 2 (vindo da revisão final)**
- `rouanet_donations` não tem chave única: a carga do histórico deve **substituir** os aportes do CNPJ (apagar e inserir na mesma operação), para recarregar sem duplicar.
- O ajuste manual de segmento já é preservado pelo script de carga; `revisar`/`motivo_revisao` continuam sendo recalculados por ele.

**Menores, adiados**
- CSV: neutralizar célula que comece com `=`, `+`, `-` ou `@` (nenhum nome atual começa assim).
- A caixa "Incluir pessoas físicas (MEI)" também revela a 1 empresa sem cadastro; o rótulo não diz isso.
- Busca só com dígitos (ex.: `2001`) é tratada como CNPJ, não como nome.
- A soma do apoio refaz até 7 requisições por consulta; um `sum()` em função SQL seria mais barato.
- `exportar` sem tratamento de exceção; exportar em menos de 400 ms depois de digitar usa a busca anterior.
- O "Voltar" da ficha não devolve os filtros.
- Falha ao carregar as opções de filtro é silenciosa.
- Índice `rouanet_companies_nome_idx` não é usado pela busca com `%termo%`.
- Ordenações por "variação" e a coluna Tendência ficam sem efeito até a fase 2.

**Achado fora do escopo:** em `npm run dev` o `middleware.ts` não roda (`/admin` abre sem login no local); em produção roda (307 → `/login`). Os dados seguem protegidos por `requireAdmin()`. Investigar à parte.
