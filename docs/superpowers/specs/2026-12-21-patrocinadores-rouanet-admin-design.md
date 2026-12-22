# Patrocinadores da Lei Rouanet no admin — desenho da v1 (protótipo funcional)

Data: 2026-12-21 · Status: **aguardando aprovação do Tiago**
Pesquisa de base: `docs/planning/pesquisa-patrocinadores-rouanet-2026-12.md`

## 1. Para que serve

O pai do Tiago capta patrocínio para os projetos do Núcleo junto a empresas que
usam a Lei Rouanet. Hoje ele tem uma planilha com as 6.291 empresas que
aportaram em 2025. A v1 põe essa base dentro do `/admin`, enriquecida com dados
públicos, para ele **decidir melhor quem abordar**: achar empresas por segmento
e região, ver quanto e quando cada uma costuma aportar, que tipo de projeto e
quais produtores ela patrocina, e não perder o fio das conversas.

É um protótipo **em produção**: ele usa, diz o que serve e o que não serve, e a
v2 (com 2026) sai desse retorno.

## 2. Objetivos, não-objetivos e o que seria fracasso

**Objetivos da v1**
- Pesquisar e filtrar as 6.291 empresas mais rápido e com mais informação que no Excel.
- Abrir a ficha de uma empresa e ver o histórico de aportes dela (anos, meses,
  projetos, produtores).
- Marcar o andamento de cada empresa (status + anotações).
- Ver o panorama em gráficos (para onde vai o dinheiro).
- Uso confortável no computador; legível no celular.

**Fora da v1** (ficam para a v2)
- Lista de 2026 e comparação 2025 × 2026 (quem entrou, quem parou). Depende de
  2026 fechar e de saber como o pai exportou a planilha.
- Cruzamento com as cidades da turnê e com projetos concorrentes.
- Envio de e-mail/WhatsApp pela ferramenta. CRM completo (tarefas, lembretes).

**Seria fracasso**
- Página lenta ou confusa a ponto de ele voltar para a planilha.
- Misturar na mesma coluna números de fontes diferentes (Salic × Receita).
- Qualquer dado dessas tabelas acessível sem login de admin.

## 3. Restrições

- Stack e convenções do repo: Next.js App Router, Supabase, queries em
  `src/services/`, tipos em `src/types/index.ts`, pt-BR. Admin atual usa estilos
  inline e Client Components; seguir o mesmo visual.
- Segurança (auditoria 2026-06): toda action nova começa com `requireAdmin()`;
  tabelas com RLS ligado e **sem** policy para `anon`; leitura por
  `supabaseAdmin` com **lista explícita de colunas** (nunca `select('*')`).
- Privacidade (decisão travada 2026-08, "quebrar o cruzamento"): não guardar
  sócios (QSA), e-mail nem telefone do cadastro. Linhas de MEI/empresário
  individual são pessoas físicas: ficam marcadas e ocultas por padrão.
- A API do Salic é lenta (20–47 s por chamada) e sem filtro de data: nada na
  página pode depender dela para abrir.
- Migrations são arquivos SQL em `docs/migrations/` que o Tiago roda no SQL
  Editor do Supabase. Deploy é merge na `main` (Vercel) — com OK do Tiago.
- O repo não tem framework de testes. Verificação: `npm run build`, `npm run
  lint` e conferência no navegador com dados reais.

## 4. Abordagens consideradas

1. **Planilha online** — tabela com busca e filtros. Barata, mas entrega pouco
   além do Excel.
2. **Lista + ficha da empresa** — tabela com filtros e, por empresa, histórico de
   aportes, andamento e (depois) IA.
3. **Painel de análises** — gráficos e rankings.

**Escolhida pelo Tiago: a 2, com alguns gráficos da 3.** O que muda o resultado
da captação é saber, antes de ligar, se a empresa patrocina projetos parecidos,
quanto costuma dar e quando; a tabela sozinha não mostra isso. Os gráficos
entram como uma aba de panorama em cima da mesma base.

## 5. O que o usuário vê

Novo item no menu lateral do admin: **Patrocinadores** → `/admin/patrocinadores`,
com três abas.

### 5.1 Aba "Empresas" (padrão)

```
[ buscar por nome ou CNPJ........ ]  Macro-segmento ▾  Segmento ▾  UF ▾  Cidade ▾
Apoio 2025: de [____] a [____]   Andamento ▾   ☐ só "já patrocinou o Núcleo"   [Exportar CSV]

6.257 empresas · R$ 3,31 bi                                   ordenar por: Apoio 2025 ▾
┌──────────────────────────┬───────────────┬──────────────────┬────────────┬────────────┬───────────┐
│ Empresa                  │ Apoio 2025    │ Segmento         │ Cidade/UF  │ Tendência  │ Andamento │
│ ROMAGNOLE PROD. ELÉTR.   │ R$ 318.500    │ INDÚSTRIA ·      │ Mandaguari │ ▼ -71%     │ Em conversa│
│ 78.958.717/0001-38       │               │ EQUIP. ELÉTRICOS │ PR         │ vs 2024    │           │
└──────────────────────────┴───────────────┴──────────────────┴────────────┴────────────┴───────────┘
                                                            ‹ 1 2 3 … ›  (50 por página)
```

- Filtros e ordenação rodam no banco, com paginação (são 6.291 linhas).
- "Tendência" só aparece para empresas com histórico já carregado; as demais
  mostram "—".
- Pessoas físicas (MEI/EI) ficam fora da lista por padrão; há um filtro para
  incluí-las.
- Segmento exibido = o ajuste manual, quando existir; senão o derivado do CNAE.
- Exportar CSV respeita os filtros (para ele continuar podendo usar o Excel).

### 5.2 Ficha da empresa — `/admin/patrocinadores/[cnpj]`

```
← Voltar
ROMAGNOLE PRODUTOS ELÉTRICOS S.A.            78.958.717/0001-38 · Mandaguari – PR
INDÚSTRIA → EQUIPAMENTOS ELÉTRICOS           [ajustar segmento]
CNAE 27.31-7-00 Fabricação de aparelhos e equipamentos para distribuição…
Porte: Demais · Matriz · Ativa               ☐ Já patrocinou o Núcleo

Andamento: [Em conversa ▾]   Anotações: [______________________________] [Salvar]

Aportes por ano (Salic)                      Quando costuma pagar
2022 ████████░░  R$ 948.000                  jan fev … set out nov DEZ
2023 ██████████  R$ 1.228.143                (meses com aporte, somando os anos)
2024 █████████░  R$ 1.099.690
2025 ███░░░░░░░  R$ 318.500
2026 █░░░░░░░░░  R$ 178.000 (parcial)

Projetos patrocinados (mais recentes primeiro)
2026-09  Circo Ambiental – 2ª Edição · VIK Produções (Goiânia/GO) · Circo · R$ 88.268
2025-12  A Magia do Natal · … · R$ 258.500
…
Produtores que mais recebem dela: A (R$ X, N projetos) · B · C
Outras leis de incentivo (Receita, declarado): Esporte R$ … · FIA R$ …   [se houver]

[Atualizar histórico]   Histórico carregado em 21/12/2026
```

- Se o histórico ainda não foi carregado, a ficha mostra o cadastro na hora e um
  aviso "Buscando histórico no MinC… (cerca de 30 segundos)"; ao terminar, guarda
  e exibe. Da segunda vez em diante abre instantâneo.
- "Ajustar segmento" grava o ajuste manual em colunas separadas do CNAE oficial.
- Andamento: `Não abordada` (padrão) · `Em conversa` · `Proposta enviada` ·
  `Fechou` · `Recusou` · `Não faz sentido`.

### 5.3 Aba "Panorama"

Gráficos de barras simples, em cima da base de 2025, que obedecem aos mesmos
filtros de UF e macro-segmento:
- Valor e nº de empresas por macro-segmento; ao clicar, abre os segmentos dele.
- Valor e nº de empresas por UF.
- Empresas por faixa de apoio (até 10 mil · 10–50 mil · 50–100 mil · 100–500 mil
  · 500 mil–1 mi · acima de 1 mi).
- Clicar numa barra leva para a aba Empresas já filtrada.

### 5.4 Aba "Oportunidades"

Listas prontas, cada uma abrindo a aba Empresas filtrada ou uma tabela própria:
- **Encolheram em 2025** e **cresceram em 2025** (entre as que têm histórico).
- **Fiéis**: aportaram em 3+ dos últimos 4 anos.
- **Pagam fora de dezembro** (bom para abordar ao longo do ano).
- **Usam outra lei de incentivo e não a Rouanet** (fonte Receita; ver 6.4). São
  empresas fora da lista de 6.291, mostradas em tabela própria com nome, CNAE,
  segmento e quanto deduziram em cada lei.

## 6. Dados

### 6.1 Tabelas novas (todas com RLS ligado, sem policy para `anon`)

- `rouanet_companies` — 1 linha por CNPJ da planilha: `cnpj` (PK, 14 dígitos,
  texto), `cnpj_raiz`, `nome`, `apoio_2025`, `cnae` (7 dígitos, texto),
  `cnae_descricao`, `macro_segmento`, `segmento`, `macro_ajuste`,
  `segmento_ajuste`, `cidade`, `uf`, `porte`, `matriz_filial`, `situacao`,
  `revisar` (bool), `motivo_revisao`, `pessoa_fisica` (bool),
  `patrocinou_nucleo` (bool), `historico_carregado_em`, e os agregados que a
  lista precisa para ordenar/filtrar sem join: `total_2022`…`total_2026`,
  `variacao_2025` (vs 2024), `anos_ativos_4` (0–4), `pct_dezembro`.
- `rouanet_donations` — aportes: `cnpj`, `pronac`, `valor`, `data_recibo`,
  `nome_projeto`; único por (`cnpj`, `pronac`, `data_recibo`, `valor`, ordem).
- `rouanet_projects` — 1 por PRONAC: `pronac` (PK), `nome`, `proponente`,
  `proponente_cnpj`, `uf`, `municipio`, `segmento_cultural`, `enquadramento`,
  `valor_captado`, `carregado_em`.
- Andamento (**mudou em 22/12/2026, na implementação**): em vez de uma tabela
  `rouanet_prospects`, são colunas de `rouanet_companies` (`andamento`, `notas`,
  `andamento_atualizado_em`, `andamento_atualizado_por`). Motivo: é sempre 1
  para 1, e a lista filtra e ordena por andamento sem join.
- `rouanet_ecf` — Receita: `cnpj_raiz`, `ano`, `nome`, `cnae`, `forma_apuracao`,
  `pronac`, `desporto`, `fia`, `idoso`, `pronon`, `pronas`, `audiovisual`;
  PK (`cnpj_raiz`, `ano`). Só os anos 2022–2025 e só linhas com algum incentivo.

### 6.2 Cadastro e segmentos (já pronto fora do banco)

Fonte: OpenCNPJ (CNAE, cidade, UF, porte, situação) + tabela de divisões do
IBGE. As 6.291 já foram buscadas e classificadas em 21/12/2026
(`docs/planning/patrocinadores-rouanet-2025-segmentos.xlsx`). O extrato que a
carga usa está versionado em `scripts/data/rouanet-2025-empresas.csv` (6.291
linhas: cnpj, nome da planilha, apoio_2025, razão social, cnae, descrição,
natureza jurídica, cidade, uf, porte, matriz/filial, situação, pessoa_fisica),
sem sócios, e-mail ou telefone. `pessoa_fisica` = natureza jurídica contém
"Individual", ou optante MEI, ou `lgpd_anonimizado` na fonte (35 linhas); as 3
linhas sem cadastro também ficam ocultas por padrão (`revisar = true`). A tabela
das 87 divisões → (macro-segmento, segmento) vira um arquivo versionado em
`src/utils/`. Regras: CNAE sempre com 7 dígitos; holdings (64.62/64.63), sedes
(70.10) e escritórios (82.11) entram com `revisar = true`.

### 6.3 Histórico de aportes (API do Salic)

- `GET https://api.salic.cultura.gov.br/api/v1/incentivadores/{CNPJ}/doacoes?limit=100&offset=N`
  (CNPJ puro; paginar até `count < 100`; ignorar `total`), e
  `GET /projetos?PRONAC=X` para cada projeto ainda desconhecido. Tempos medidos
  em 22/12/2026: `/doacoes` 20–47 s por página; `/projetos?PRONAC=X` 0,3–0,5 s
  (4 de 4 PRONACs nunca consultados). Ou seja, o custo é a chamada de aportes;
  os dados dos projetos chegam em segundos. Mesmo assim a ficha grava e mostra
  os aportes primeiro e completa produtor/cidade/segmento em seguida, aceitando
  projeto ainda sem detalhe.
- "Apoio Real" da planilha = soma de `valor` por ano de `data_recibo` (validado).
- Guardamos aportes de **2019 em diante**. A API devolve em ordem crescente de
  data e sem filtro; para doadores muito grandes (Petrobras tem milhares de
  aportes) achar o ponto de partida por busca binária no `offset`.
- **Carga inicial:** um script local (`scripts/`) carrega o histórico das **500
  maiores** de 2025 (78% do dinheiro; estimativa de 1 a 2 horas em segundo
  plano, retomável). O resto entra sob demanda.
- **Sob demanda:** ao abrir uma ficha sem histórico, o **navegador** chama a API
  do Salic direto (ela responde com CORS liberado) e manda o resultado para uma
  server action que valida e grava. Motivo: a chamada leva 20–47 s e estouraria
  o tempo de uma função da Vercel; no navegador não há esse limite.
  Plano B se o navegador for bloqueado: route handler com `maxDuration` maior.
- Depois de gravar aportes, a action recalcula os agregados da empresa em
  `rouanet_companies`.

### 6.4 Outras leis de incentivo (Receita Federal)

Arquivo público `renuncia-irpj-csll-ecf.csv` (48 MB), em
`https://arquivos.receitafederal.gov.br/index.php/s/MPPfFit7g7zdA8C`. Baixado
uma vez por script local e filtrado para `rouanet_ecf`. Cruzamento com a base
pelo `cnpj_raiz`. Na interface, todo número dessa fonte leva o rótulo
"declarado à Receita" e nunca é somado ou comparado com o valor do Salic.
**Risco:** o formato do arquivo foi lido por um agente de pesquisa, não por mim;
o primeiro passo dessa parte é abrir o arquivo e conferir colunas e a taxa de
cruzamento. Se não fechar, essa parte sai da v1 sem afetar o resto.

### 6.5 "Já patrocinou o Núcleo"

A tabela `sponsors` do site só tem nome e logo (sem CNPJ). O script de carga
sugere correspondências por nome e imprime a lista para o Tiago/pai confirmar;
só as confirmadas são gravadas. Depois disso é uma caixa de seleção na ficha.

## 7. Código

- Rotas: `src/app/admin/patrocinadores/page.tsx` (abas) e
  `src/app/admin/patrocinadores/[cnpj]/page.tsx`. Item novo em `AdminSidebar`.
- `src/services/rouanet.ts` (server-only, usa `supabaseAdmin`) com as queries;
  `src/app/actions/rouanet.ts` com as server actions (todas com
  `requireAdmin()`): listar com filtros/paginação, ficha, salvar andamento,
  ajustar segmento, marcar "patrocinou o Núcleo", gravar histórico, dados do
  panorama, listas de oportunidades, exportar CSV.
- `src/lib/salic.ts`: cliente da API do Salic usado no navegador e no script.
- `src/utils/cnae-segmentos.ts`: tabela das 87 divisões e a função de classificar.
- Tipos em `src/types/index.ts`.
- Scripts em `scripts/`: carga do cadastro, carga do histórico das top 500,
  carga da ECF. Leem `.env.local` (service role), como os scripts atuais.
- Migration: `docs/migrations/20261221_rouanet_patrocinadores.sql`.
- Gráficos: barras em CSS/SVG, sem biblioteca nova.

## 8. Fases de entrega

Cada fase termina utilizável e é mostrada ao Tiago antes da seguinte.

1. **Base e lista** — migration, carga do cadastro, aba Empresas com filtros,
   paginação e exportar CSV.
2. **Ficha e histórico** — carga das top 500, ficha completa, busca sob demanda,
   andamento e anotações, ajuste de segmento.
3. **Panorama e oportunidades** — gráficos, listas prontas, dados da Receita.
4. **IA na ficha** (depois da 3, precisa de decisão do Tiago) — botão "Resumo e
   abordagem": gera, a partir do histórico já guardado, um resumo do perfil da
   empresa e um rascunho de primeira mensagem. Exige `ANTHROPIC_API_KEY` na
   Vercel e tem custo por uso; sem a chave o botão não aparece.

## 8.1 Regras que fecham ambiguidades (decisões minhas)

- **Uma linha por CNPJ**, como na planilha do pai e no Salic (265 são filiais).
  A ficha mostra "outras unidades do mesmo grupo" pelo `cnpj_raiz`, com link.
  Andamento e histórico são por CNPJ. Dados da Receita entram pela raiz e
  aparecem iguais em todas as unidades do grupo.
- **Na lista manda `apoio_2025` (planilha)**: é o único número que existe para
  as 6.291; ordena, filtra e alimenta o panorama. "Tendência" e as listas de
  oportunidades usam só os totais do Salic (`total_2024`, `total_2025`) e só
  existem para empresas com histórico. Se `total_2025` divergir de `apoio_2025`
  em mais de R$ 1, a ficha mostra os dois com um aviso; não corrige sozinha.
- **"Usam outra lei e não a Rouanet"** = raiz que, em 2025 na Receita, declarou
  dedução em Esporte, FIA, Idoso, Pronon, Pronas ou Audiovisual, declarou zero em
  Pronac, e não está entre as raízes das 6.291. Na v1 essa lista é **só
  leitura** (sem andamento nem anotações) e tem exportar CSV.

## 9. Decisões minhas (o Tiago não opinou; corrigir se discordar)

- Histórico sob demanda pelo navegador + pré-carga só das 500 maiores, em vez da
  carga completa de 15–20 h.
- Guardar aportes só de 2019 em diante.
- Seis status de andamento listados em 5.2.
- Pessoas físicas ocultas por padrão; nada de sócios, e-mail ou telefone.
- Gráficos sem biblioteca; 50 linhas por página.
- IA como fase 4, separada, por depender de chave e custo.
- Nomes de tabela com prefixo `rouanet_`, colunas em português.

## 10. Deixado para quem implementar

Layout fino das telas (dentro do estilo do admin atual), índices do banco,
formato exato da paginação, tratamento de erro e de repetição nas chamadas ao
Salic, e a forma de recalcular os agregados (SQL ou código).
