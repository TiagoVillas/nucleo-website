# Editais de prefeituras — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** página `/admin/editais` com duas listas (Cia Truks, Ciência na Caixa) de editais abertos em SP, coletados do PNCP por cron diário da Vercel.

**Architecture:** funções puras (classificação, tradução do payload, passo da coleta) em `src/utils` e `src/services`, testadas sem rede nem banco; uma rota de cron que injeta `fetch` e Supabase nelas; server actions com `comoAdmin`; tela em Client Component no padrão do admin.

**Tech Stack:** Next.js 16 App Router, TypeScript, Supabase (`supabaseAdmin`), `tsx --test`, Vercel Cron.

**Spec:** `docs/superpowers/specs/2026-12-29-editais-prefeituras-design.md`

## Global Constraints

- Tabelas `pncp_*` com RLS ligado e sem policy; migration só roda com OK do Tiago.
- Nunca `select('*')`; nunca guardar `usuarioNome` nem dado de pessoa física.
- Toda server action começa por `requireAdmin()` (via `comoAdmin`).
- A rota do cron recusa (401) sem `Authorization: Bearer $CRON_SECRET` e quando `CRON_SECRET` é vazio ou indefinido.
- O upsert da coleta nunca envia `estado` nem `visto_em`.
- PNCP: `tamanhoPagina=50`, `uf=SP`, `dataFinal` = hoje + 3 anos (AAAAMMDD), pausa de 1,5 s entre páginas, timeout de 60 s por requisição, até 3 tentativas com espera 5/15/30 s em 429 ou 5xx.
- Orçamento de 240 s por chamada; `export const maxDuration = 300`.
- Valor 0 do PNCP vira `null` ("não informado" na tela).
- Cron do Hobby: cada expressão roda no máximo uma vez por dia (senão o deploy falha).
- UI em pt-BR, estilos inline, verde `#95c13d`, `useIsMobile`.

## Review Focus

- PNCP devolve 204 ou `data` vazio no meio de uma modalidade → trata como fim da modalidade, não como erro.
- Item do PNCP sem `objetoCompra`, sem `orgaoEntidade` ou sem `dataEncerramentoProposta` → ignorado sem quebrar a página.
- Duas chamadas do cron sobrepostas (Vercel pode duplicar) → o upsert é idempotente e o cursor não anda para trás.
- `estado` forjado pelo navegador → recusado; `pncp_id` inexistente → erro amigável.
- Objeto que bate em termo de alta e em termo de exclusão → fica fora, e conta em "excluídos".

---

### Task 1: Classificador

**Files:** Create `src/utils/editais-regras.ts`, `src/utils/editais-regras.test.ts`, `src/utils/editais-amostra.json` (cerca de 40 objetos reais da amostra de 25/12, só o texto do objeto e o rótulo esperado).

**Interfaces — Produces:**
```ts
export type Aderencia = 'alta' | 'media'
export type Lista = 'truks' | 'ciencia'
export type Classificacao = { truks: Aderencia | null; ciencia: Aderencia | null; excluido: Lista[] }
export function normalizar(texto: string): string   // sem acento, minúsculas, espaços colapsados
export function classificarEdital(objeto: string): Classificacao
```

- [ ] Teste: `normalizar('  APRESENTAÇÕES\n Teatrais ')` → `'apresentacoes teatrais'`.
- [ ] Teste por tabela sobre `editais-amostra.json`: cada objeto dá o rótulo esperado. Inclui os três erros conhecidos do rascunho, com o esperado correto: "painéis de LED … estilo cenográfico" → nada; "projetos executivos … do futuro Teatro" → nada; "Aquisição de scanner planetário" → nada. E os bons: Olímpia artes cênicas → truks alta; Atibaia apresentações artísticas → truks media; Leme laboratório móvel → ciencia alta; São José dos Campos livros para salas de leitura → ciencia media.
- [ ] Teste: objeto com termo de alta e de exclusão ("reforma do teatro municipal para espetáculos teatrais") → `truks: null`, `excluido: ['truks']`.
- [ ] Rodar `npm test` → FALHA (módulo não existe).
- [ ] Implementar com três expressões por lista (alta, média, fora), partindo de `tools/pncp_regras.py` do rascunho.
- [ ] `npm test` → passa. Commit.

### Task 2: Tradução do payload do PNCP

**Files:** Create `src/utils/pncp.ts`, `src/utils/pncp.test.ts`. Modify `src/types/index.ts`.

**Interfaces — Produces:**
```ts
export const PNCP_MODALIDADES = [12, 8, 3, 10, 11, 4, 5, 7, 6] as const
export type EditalColetado = {
  pncp_id: string; orgao_cnpj: string; orgao_nome: string; municipio: string; esfera: string
  modalidade: string; objeto: string; valor_estimado: number | null
  abertura: string | null; encerramento: string; ano: number; sequencial: number; link_origem: string | null
}
export function paraEdital(item: unknown): EditalColetado | null
export function linkPncp(e: { orgao_cnpj: string; ano: number; sequencial: number }): string
export function urlPropostas(modalidade: number, pagina: number, hoje: Date): string
```

- [ ] Testes: item real completo → todos os campos; `valorTotalEstimado: 0` → `null`; sem objeto/órgão/encerramento → `null`; o resultado não tem a chave `usuarioNome`; `link_origem` só quando começa com `https://`; `linkPncp` → `https://pncp.gov.br/app/editais/62655246000159/2024/34`; `urlPropostas(12, 2, new Date('2026-12-29'))` contém `dataFinal=20291229`, `uf=SP`, `codigoModalidadeContratacao=12`, `pagina=2`, `tamanhoPagina=50`.
- [ ] Falha → implementar → passa. Commit.

### Task 3: Passo da coleta

**Files:** Create `src/services/editais-coleta.ts`, `src/services/editais-coleta.test.ts`.

**Interfaces — Consumes:** `classificarEdital`, `paraEdital`, `PNCP_MODALIDADES`.
**Produces:**
```ts
export type Cursor = { rodada: number; modalidadeIdx: number; pagina: number }
export type Pagina = { itens: unknown[]; totalPaginas: number }          // 204 → { itens: [], totalPaginas: 0 }
export type Deps = {
  buscarPagina(modalidade: number, pagina: number): Promise<Pagina>       // lança em erro definitivo
  lerCursor(): Promise<Cursor | null>                                     // rodada aberta, se houver
  abrirRodada(): Promise<Cursor>
  guardar(rodada: number, linhas: Array<EditalColetado & { truks: Aderencia | null; ciencia: Aderencia | null }>): Promise<void>
  avancar(c: Cursor, soma: { paginas: number; guardados: number; excluidosTruks: number; excluidosCiencia: number }): Promise<void>
  fecharRodada(rodada: number): Promise<void>
  registrarErro(rodada: number, mensagem: string): Promise<void>
  agora(): number
  pausa(ms: number): Promise<void>
}
export type Resultado = { rodada: number; paginas: number; guardados: number; concluida: boolean; erro: string | null }
export async function coletarFatia(deps: Deps, orcamentoMs: number): Promise<Resultado>
```

- [ ] Testes com dependências falsas: sem rodada aberta → abre e começa em (0, 1); só guarda item com alguma aderência; página vazia → passa à modalidade seguinte; última página da última modalidade → `fecharRodada` e `concluida: true`; orçamento esgotado → para, cursor gravado na página seguinte à última lida; `buscarPagina` lança → `registrarErro`, cursor não avança, `erro` preenchido; `avancar` é chamado depois de cada página; excluídos somados.
- [ ] Falha → implementar → passa. Commit.

### Task 4: Migration, rota do cron e agendamento

**Files:** Create `docs/migrations/20261229_pncp_editais.sql`, `src/lib/pncp-fetch.ts` (busca com timeout e novas tentativas), `src/lib/pncp-fetch.test.ts`, `src/services/editais-coleta-db.ts` (as `Deps` reais sobre `supabaseAdmin`, `server-only`), `src/app/api/cron/editais/route.ts`, `src/app/api/cron/editais/autorizado.ts` + teste, `vercel.json`. Modify `.env.example`, `CLAUDE.md` (rotas e variáveis).

**Interfaces — Produces:**
```ts
export function autorizado(header: string | null, segredo: string | undefined): boolean
export async function buscarPaginaPncp(url: string, f?: typeof fetch, pausa?: (ms: number) => Promise<void>): Promise<Pagina>
```
Tabelas: as do spec. `pncp_editais.estado` com `check (estado in ('novo','interessa','descartado'))` e default `'novo'`; `visto_em` default `now()`; índices em `encerramento`, `truks`, `ciencia`. `pncp_coletas`: `id` identity, `modalidade_idx`, `pagina`, `iniciada_em`, `atualizada_em`, `concluida_em`, `paginas`, `guardados`, `excluidos_truks`, `excluidos_ciencia`, `ultimo_erro`. A migration termina com a conferência de RLS ligado e zero policies.

`vercel.json`: dez entradas `{ "path": "/api/cron/editais", "schedule": "0 H * * *" }` com H de 3 a 12 (UTC).

- [ ] Testes: `autorizado('Bearer x', 'x')` true; `autorizado('Bearer undefined', undefined)`, `autorizado('Bearer ', '')`, `autorizado(null, 'x')` false. `buscarPaginaPncp`: 200 → itens e `totalPaginas`; 204 → vazio; 429 duas vezes e depois 200 → sucesso com duas pausas; 429 três vezes → lança.
- [ ] Falha → implementar → passa. `npx tsc --noEmit` e `npm run build` limpos. Commit.
- [ ] **PARADA (Tiago):** OK para rodar a migration; criar `CRON_SECRET` na Vercel.
- [ ] **PARADA (evidência, antes da tela):** push do ramo, deploy de preview, e uma chamada manual à rota no preview para saber se o PNCP responde aos servidores da Vercel. Se bloquear, o desenho volta para discussão (plano B do spec) e a Task 5 não começa.

### Task 5: Leitura, marcação e tela

**Files:** Create `src/services/editais.ts`, `src/services/editais-queries.ts` + teste, `src/app/actions/editais.ts`, `src/app/admin/editais/page.tsx`, `src/components/admin/editais/EditaisPagina.tsx`. Modify `src/components/admin/AdminSidebar.tsx`, `src/types/index.ts`.

**Interfaces — Produces:**
```ts
export type EditalEstado = 'novo' | 'interessa' | 'descartado'
export type EditaisFiltros = { lista: Lista; soPrefeituras: boolean; aderencia: Aderencia | 'todas'; estado: 'ativos' | 'interessa' | 'descartados' }
export function sanearFiltrosEditais(bruto: unknown): EditaisFiltros     // padrão: truks, true, todas, ativos
export function estadoValido(v: unknown): EditalEstado | null
export async function listarEditais(f: EditaisFiltros): Promise<{ linhas: EditalLinha[]; contagem: { truks: number; ciencia: number }; ultimaRodada: string | null }>
export async function marcarEdital(pncpId: string, estado: EditalEstado): Promise<void>
```
`EditalLinha` = colunas do edital + `link_pncp` + `naoVistoNaUltima: boolean`. Só prazo aberto (`encerramento >= agora`), ordenado por `encerramento`.

- [ ] Testes: `sanearFiltrosEditais` com lixo → padrão; `estadoValido('apagar')` → null; query falsa que grava chamadas confirma o filtro de prazo, a coluna da lista e o filtro de esfera municipal.
- [ ] Falha → implementar → passa.
- [ ] Tela conforme o esboço do spec: abas com contagem, filtros, prazo em até 7 dias destacado, "não informado" no valor, botões Interessa/Descartar, rodapé do que não é coberto, aviso quando a última rodada completa tem mais de 2 dias, estado vazio ("Nenhum edital aberto bate com as palavras-chave hoje").
- [ ] Evidência: tela no localhost com dados reais (rodar a coleta local uma vez), desktop e largura de celular, console sem erros. Commit.

### Task 6: Fechamento

- [ ] `npm test`, `npx tsc --noEmit`, `npx eslint`, `npm run build`.
- [ ] Revisão independente do ramo inteiro; corrigir críticos e importantes com teste antes.
- [ ] PR draft `feat(admin): editais de prefeituras (PNCP)`, memória atualizada. Merge só com OK do Tiago.
