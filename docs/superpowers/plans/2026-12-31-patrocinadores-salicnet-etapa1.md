# Comparativo 2024 a 2026 (SalicNet, etapa 1) — plano

> **For agentic workers:** execução nativa, na própria sessão (superpowers:executing-plans). Passos com `- [ ]`.

**Goal:** o admin compara 2024, 2025 e 2026 para todas as empresas, pelas planilhas 1B do SalicNet.

**Architecture:** `rouanet_companies` ganha `apoio_2024` e a coluna gerada `variacao_2025_planilha`. Um script único por ano monta os CSVs a partir das planilhas de 31/12; a carga junta os três. As listas "em 2025" passam do histórico do Salic para as planilhas, com o mesmo critério em Oportunidades e em Empresas.

**Tech Stack:** Next.js, Supabase, scripts `tsx`, testes `node:test` (`npm test`).

**Spec:** `docs/superpowers/specs/2026-12-31-patrocinadores-salicnet-design.md`

## Global Constraints

- Migration e carga **não rodam** sem o OK do Tiago. Ordem de publicação: migration → carga → merge (o código lê colunas novas).
- Só CNPJ de 14 dígitos; CPF nunca entra no repo. Do cadastro, nunca sócios, e-mail ou telefone.
- `ROUANET_ANOS` continua `[2025, 2026]`: 2024 é referência, fora do seletor.
- Textos em português, código em inglês onde já é assim; queries só em `src/services/`.

## Review Focus

1. Empresa que aportou em 2024 e nada em 2025: não entra em "Encolheram em 2025", nem na lista nem no "Ver todas" (tarefa 3).
2. Recorte de 2025 vindo na URL junto com `ano=2026`: é ignorado (tarefa 3).
3. Recorte de 2025 com busca por nome: continua exigindo aporte em 2025 (tarefa 3).
4. Empresa que voltou em 2026 (aportou em 2024): nunca aparece como "nova" (tarefa 4).
5. Planilha do ano errado passada ao script: para com erro (tarefa 1).

## Tarefas

### 1. Dados de 2024 e 2026
**Files:** renomear `scripts/build-rouanet-2026.ts` → `scripts/build-rouanet-ano.ts`; `scripts/build-rouanet-matrizes.ts`; `scripts/data/rouanet-{2024,2026}-empresas.csv`; `scripts/data/rouanet-matrizes.csv`
- [x] Uso: `npx tsx scripts/build-rouanet-ano.ts <2024|2026> <csv>`. Lê `Ano`, `CNPJ / CPF`, `Incentivador`, `Apoio Real`; ano diferente do pedido é erro. Cadastro reaproveitado de 2025, da rodada anterior e do outro ano; o resto vem da OpenCNPJ.
- [x] Conferir: 2024 com 5.855 empresas e 2026 com 6.471, somas iguais às da planilha, nenhum nome com 11 dígitos seguidos.
- [x] Incluir 2024 nas matrizes, rodar e commitar.

### 2. Migration e carga (sem rodar no banco)
**Files:** `docs/migrations/20261231_rouanet_2024.sql`; `scripts/load-rouanet-companies.ts`
- [x] `apoio_2024 numeric(16,2) not null default 0`; `variacao_2025_planilha` gerada, nula quando `apoio_2024 = 0`; índice em `apoio_2024`.
- [x] A carga junta os três arquivos, zera e confere os três anos no fim.
- [x] `--dry-run` imprime os comparativos. Esperado: 9.990 linhas; 2.281 entraram em 2025; 2.208 novas em 2026, 354 delas voltaram; 1.847 saíram em 2025.

### 3. Critério e consultas
**Files:** `src/types/index.ts`, `src/utils/rouanet-{anos,url}.ts`, `src/services/rouanet-{queries,panorama,ficha}.ts` e os testes
**Produces:** `Recorte2025 = 'entraram' | 'cresceram' | 'encolheram'`; `RouanetFilters.recorte2025` (URL `em2025`); `aplicarRecorte2025(q, recorte)`; `situacaoEm2026(e): 'nova' | 'voltou' | null`; `colunaVariacao(2025) === 'variacao_2025_planilha'`
- [x] Testes: entraram = `gt(apoio_2025,0)`, `eq(apoio_2024,0)`; cresceram = `gt(apoio_2025,0)`, `gt(variacao_2025_planilha,0)`; encolheram = `gt(apoio_2025,0)`, `lt(variacao_2025_planilha,0)`; as três com `usaHistorico === false`; filtro ignorado em 2026; ida e volta pela URL.
- [x] Implementar e rodar `npm test`.
- [x] CSV e ficha com o valor de 2024.

### 4. Telas
**Files:** `OportunidadesTab.tsx`, `EmpresasTab.tsx`, `FichaEmpresa.tsx`, `src/app/admin/patrocinadores/page.tsx`
- [x] Oportunidades: colunas, textos e subtítulo das três listas pelas planilhas, com "Ver todas e exportar".
- [x] Empresas: coluna do ano anterior também em 2025, seletor "Em relação a 2024", variação pelas planilhas.
- [x] Selo "voltou em 2026" em Oportunidades, Empresas (celular e computador) e ficha.
- [x] `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`.

### 5. Revisão e PR
- [x] Revisor novo sobre o ramo inteiro; corrigir; PR em rascunho com a ordem de publicação.
