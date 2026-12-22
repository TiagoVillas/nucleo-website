# Patrocinadores da Lei Rouanet — Fase 2 (ficha e histórico) — Plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (escolha do Tiago na fase 1) para implementar este plano tarefa a tarefa.

**Goal:** abrir a ficha de uma empresa e ver em que projetos ela investiu, quanto, quando e para quais produtores; marcar o andamento da abordagem.

**Architecture:** os aportes vêm da API pública do Salic e ficam guardados no Supabase. Um script local pré-carrega as 500 maiores; para as demais, o navegador do admin busca no Salic (20–47 s) e entrega a uma server action que valida e grava. A gravação é uma função SQL única que troca todos os aportes do CNPJ e recalcula os agregados, para recarregar sem duplicar.

**Tech Stack:** Next.js 16 (App Router), Supabase (service role + RPC), `node:test` via `npm test`.

**Spec:** `docs/superpowers/specs/2026-12-21-patrocinadores-rouanet-admin-design.md` (§5.2, §6.3, §6.5, §8.1)

## Global Constraints

- Toda server action começa com `requireAdmin()`; leitura por `supabaseAdmin` com lista explícita de colunas.
- Tabelas `rouanet_*`: RLS ligado, nenhuma policy. Função SQL nova: `revoke execute` de `public`, `anon` e `authenticated`.
- Privacidade: não guardar `ficha_tecnica`, `providencia` nem nenhum outro texto do projeto com nomes de pessoas. Do projeto ficam só os campos listados na Task 1.
- Aportes de 2019 em diante. "Apoio" por ano = soma de `valor` pelo ano de `data_recibo`.
- Nenhuma tela depende do Salic para abrir.
- Estilo do admin atual (inline, verde `#95c13d`, `useIsMobile`). Sem biblioteca nova.

## Review Focus

1. Salic fora do ar, lento ou devolvendo erro no meio da paginação: a ficha mostra o cadastro, avisa e oferece tentar de novo; nada é gravado pela metade.
2. Empresa sem nenhum aporte no Salic (ou só antes de 2019): fica marcada como carregada, com "nenhum aporte encontrado", e não busca de novo sozinha.
3. Recarregar o histórico (botão ou script duas vezes): totais idênticos, sem duplicar.
4. Doador muito grande (milhares de aportes): a busca acha o início de 2019 sem ler tudo, e a gravação não estoura o limite de corpo da server action.
5. Dados vindos do navegador para a action de gravar: CNPJ diferente do da ficha, valor negativo ou não numérico, data inválida, PRONAC absurdo → recusado por inteiro, com mensagem.

---

### Task 1: Migration 2 — colunas do projeto e função de troca

**Files:** Create `docs/migrations/20261222b_rouanet_fase2.sql`

- `alter table rouanet_projects add column if not exists`: `situacao text`, `resumo text`, `mecanismo text`, `valor_aprovado numeric(16,2)`, `data_inicio date`, `data_termino date`, `locais jsonb` (lista de `{municipio, uf}`).
- `rouanet_replace_donations(p_cnpj text, p_rows jsonb) returns integer` (`security invoker`, `language plpgsql`): apaga os aportes do CNPJ, insere `p_rows` (`pronac, valor, data_recibo, nome_projeto`), recalcula em `rouanet_companies` `total_2022..total_2026`, `variacao_2025` (`(t2025 - t2024) / t2024`, nulo se `t2024 = 0`), `anos_ativos_4` (anos de 2022 a 2025 com total > 0), `pct_dezembro` (parte do valor de 2022–2025 recebida em dezembro; nulo se zero), grava `historico_carregado_em = now()` e devolve o número de linhas. Erro se o CNPJ não existir.
- Select de conferência no fim: colunas novas presentes e `has_function_privilege('anon', …) = false`.

Rodar no SQL Editor do Supabase; Expected: 7 colunas novas, privilégio `false`.

### Task 2: Cliente do Salic

**Files:** Create `src/lib/salic.ts`, `src/lib/salic.test.ts`

**Interfaces — Produces:**
```ts
export type SalicDoacao = { pronac: string; valor: number; data_recibo: string; nome_projeto: string | null }
export type SalicProjeto = { pronac: string; nome: string | null; proponente: string | null; proponente_cnpj: string | null;
  uf: string | null; municipio: string | null; segmento_cultural: string | null; enquadramento: string | null;
  mecanismo: string | null; situacao: string | null; resumo: string | null; valor_captado: number | null;
  valor_aprovado: number | null; data_inicio: string | null; data_termino: string | null;
  locais: { municipio: string; uf: string }[] }
type Buscar = (url: string) => Promise<unknown>            // injetável; padrão = fetch + json
export function lerDoacoes(json: unknown): { itens: SalicDoacao[]; count: number }
export function lerProjeto(json: unknown): SalicProjeto | null
export async function buscarDoacoes(cnpj: string, opts?: { buscar?: Buscar; desdeAno?: number; aoPaginar?: (lidas: number) => void }): Promise<SalicDoacao[]>
export async function buscarProjeto(pronac: string, opts?: { buscar?: Buscar }): Promise<SalicProjeto | null>
export const SALIC_DESDE_ANO = 2019
```

- [ ] Testes primeiro (com respostas reais reduzidas como fixture): `lerDoacoes` converte os campos e ignora linha sem PRONAC/valor/data; `lerProjeto` lê `enquadradmento`/`mecanisnmo` (grafia da API), `cgccpf` → `proponente_cnpj`, `segmento` → `segmento_cultural`, `local_realizacao` → `locais` sem repetição, e **não** devolve `ficha_tecnica`; `buscarDoacoes` com `buscar` falso: pagina até `count < 100` ignorando `total`; descarta o que é anterior a 2019; com 30 páginas, das quais as 20 primeiras são anteriores a 2019, faz menos de 20 chamadas (galope + busca binária em múltiplos de 100) e devolve exatamente os aportes de 2019 em diante; erro numa página rejeita tudo.
- [ ] Rodar: FAIL (módulo inexistente). Implementar. Rodar: PASS. Commit.

### Task 3: Validação e gravação

**Files:** Create `src/utils/rouanet-historico.ts` (+ `.test.ts`); Modify `src/services/rouanet-queries.ts`, `src/services/rouanet.ts`, `src/app/actions/rouanet.ts`, `src/types/index.ts`

**Interfaces — Produces:**
```ts
// utils
export function validarHistorico(cnpj: string, doacoes: unknown, projetos: unknown):
  { ok: true; doacoes: SalicDoacao[]; projetos: SalicProjeto[] } | { ok: false; erro: string }
export function resumoHistorico(doacoes: {valor:number; data_recibo:string; pronac:string}[]):
  { porAno: {ano:number; total:number}[]; porMes: number[] /*12*/ }
// actions (todas via comoAdmin)
getRouanetCompany(cnpj): Promise<RouanetFicha | {error}>
saveRouanetHistory(cnpj, doacoes, projetos): Promise<{ gravadas: number } | {error}>
getRouanetPronacsDesconhecidos(pronacs: string[]): Promise<string[] | {error}>
saveRouanetAndamento(cnpj, andamento, notas): Promise<{ok:true} | {error}>
saveRouanetSegmento(cnpj, macro | null, segmento | null): Promise<{ok:true} | {error}>
setRouanetPatrocinouNucleo(cnpj, valor: boolean): Promise<{ok:true} | {error}>
```
`RouanetFicha` = cadastro + andamento + agregados + `doacoes` (com dados do projeto juntados por PRONAC) + `unidadesDoGrupo` (mesma `cnpj_raiz`, exceto ela).

- [ ] Testes de `validarHistorico`: aceita lista vazia; recusa CNPJ fora de 14 dígitos, mais de 20.000 aportes, valor ≤ 0 ou não finito, data fora de `AAAA-MM-DD` ou anterior a 2019 ou no futuro distante, PRONAC que não seja 5–8 dígitos, texto maior que 600 (nome) / 4.000 (resumo), mais de 2.000 projetos; corta espaços. `resumoHistorico`: soma por ano e por mês. RED → GREEN.
- [ ] `saveRouanetHistory`: valida, faz upsert dos projetos, chama a RPC `rouanet_replace_donations`. `saveRouanetAndamento` grava também `andamento_atualizado_em/por` (e-mail do admin vindo de `requireAdmin`). `notas` até 5.000 caracteres.
- [ ] `npm test`, `npx tsc --noEmit`. Commit.

### Task 4: Script de pré-carga

**Files:** Create `scripts/load-rouanet-history.ts`

`npx tsx scripts/load-rouanet-history.ts [--limit 500] [--cnpj X] [--concorrencia 3] [--refazer]`. Pega as maiores por `apoio_2025` com `historico_carregado_em` nulo (retomável), busca aportes e projetos desconhecidos, grava pela mesma RPC, imprime uma linha por empresa (`ok n aportes · total_2025 Salic × planilha`) e um resumo de falhas no fim. Falha numa empresa não para as outras.

- [ ] Rodar com `--cnpj 78958717000138`. Expected: totais 2022–2026 = 948.000 / 1.228.143 / 1.099.689,55 / 318.500 / 178.000. Rodar de novo com `--refazer`: mesmos números.
- [ ] Rodar `--limit 500` em segundo plano. Commit.

### Task 5: Ficha

**Files:** Modify `src/app/admin/patrocinadores/[cnpj]/page.tsx`; Create `src/components/admin/patrocinadores/FichaEmpresa.tsx`, `HistoricoAportes.tsx`

Conteúdo conforme §5.2 do spec: cabeçalho de cadastro; segmento com "ajustar"; caixa "Já patrocinou o Núcleo"; andamento + anotações com Salvar; barras por ano (com aviso quando `total_2025` do Salic difere de `apoio_2025` em mais de R$ 1); meses em que costuma pagar; projetos patrocinados, mais recentes primeiro, com produtor, cidade/UF, segmento cultural, situação, valor e link para o projeto no portal do Salic; produtores que mais recebem dela; outras unidades do grupo; "Atualizar histórico" e a data da carga. Sem histórico: busca sozinha no Salic pelo navegador, mostra progresso, grava e exibe; erro → aviso e "Tentar de novo". "Voltar" devolve à lista com os filtros (via `document.referrer`/`router.back()` quando veio da lista).

- [ ] Conferir no navegador com dados reais: Romagnole (carregada), uma empresa pequena sem histórico (busca sob demanda), uma sem aportes, andamento salvo aparece na lista, 375 px.
- [ ] `npm test`, `npm run build`. Commit.

### Task 6: Revisão final e PR

Revisor independente com o Review Focus; uma passada de correções; PR draft; mostrar ao Tiago rodando.

---

## Resultado (22/12/2026)

Ficha implementada e conferida no navegador (localhost, dados reais): Romagnole (totais 2022–2026 batem com os validados), Vale (1.026 aportes, 844 projetos), busca sob demanda numa empresa pequena (~20 s), andamento salvo aparecendo na lista, "voltar" devolvendo os filtros, 375 px sem rolagem lateral. Migration 2 rodada em produção (duas vezes; a segunda com a trava). Pré-carga das 500 maiores em andamento ao abrir o PR.

**Decisões tomadas na execução**
- Projetos agrupados na ficha (um item por projeto, com total e período), em vez de uma linha por aporte.
- Sem link para o projeto no portal do MinC: não havia endereço confirmado.
- Resumo, situação e locais do projeto vêm sob demanda ("mais sobre o projeto"), para a ficha das gigantes não passar do limite de resposta.
- Pelo navegador só entram empresas com até 40 páginas de aportes; as maiores, pelo script.
- Um histórico vazio nunca substitui um histórico existente.
- ✅ DECISÃO TRAVADA (22/12/2026, Tiago): nome de produtor pessoa física aparece na ficha como no MinC; o CPF não é guardado. **Por quê:** é dado público do projeto e é justamente o que o captador precisa saber (quem produz o que a empresa patrocina); o que a regra de privacidade de 2026-08 proíbe é guardar sócios, e-mail, telefone e CPF.
- "Voltar" usa os filtros guardados na sessão do navegador.

**Menores, adiados**
- `situacao` e `valor_captado` do projeto não são atualizados depois da primeira carga.
- PRONAC que o MinC não conhece é consultado de novo a cada recarga.
- O formulário de ajuste de segmento não se atualiza depois de "Voltar ao do CNAE".
- `--limit` não numérico no script; empresa com mais de 20.000 aportes desde 2019 falha na carga.
- Os anos dos agregados (2022–2026) estão fixos no SQL.

**Não verificado**
- Gravação simultânea do mesmo CNPJ (a trava foi lida e aplicada, não exercitada).
- Salic fora do ar durante a busca pelo navegador (só o caminho feliz foi visto na tela).
- A recusa de histórico vazio sobre um existente não tem teste automatizado.
