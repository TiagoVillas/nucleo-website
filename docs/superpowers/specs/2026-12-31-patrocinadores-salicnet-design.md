# Patrocinadores da Lei Rouanet: relatórios do SalicNet no admin (desenho)

**Data:** 31/12/2026 · **Estado:** aguardando aprovação do Tiago

## Por que

O captador (pai do Tiago) mostrou como coleta os dados à mão no SalicNet
(`https://aplicacoes.cultura.gov.br/comparar/salicnet/`) e disse que ainda falta
informação no site. O que ele quer decidir com isso é **quem abordar**: quem
aumentou, quem caiu, quem entrou, e quem põe dinheiro em projeto parecido com os
do Núcleo.

Ele pediu três relatórios, só de pessoa jurídica, de 2025 e 2026, com 2024 como
referência:

| Sigla | Relatório no SalicNet | O que traz |
|---|---|---|
| 1A | Incentivador por ano, região, UF e tipo de pessoa → Detalhar | empresa, Pronac, projeto, UF do projeto, valor |
| 1B | Maiores incentivadores por ano e tipo de pessoa | ano, CNPJ, razão social, valor |
| 2A | Comparativos → Captação → Por área e segmento cultural → Detalhar | Pronac, projeto, incentivador, data, valor; área e segmento aparecem na tela e somem no Excel |

## O que o site já tem

| Pedido | Hoje | Falta |
|---|---|---|
| 1B | 2025, e 2026 parcial até 22/12 | 2024 e 2026 atualizado |
| 1A | Só dentro da ficha, uma empresa por vez, e só para as 1.752 com histórico | Todas as empresas, com filtro por UF do projeto |
| 2A | Segmento de cada projeto, dentro da ficha | Visão por área e segmento, e quem patrocina cada um |
| Quem aumentou, caiu ou entrou em 2026 | Quatro listas em Oportunidades | Números novos |
| Quem entrou em 2025 | Só entre as 1.752 com histórico | A planilha de 2024, para valer para todas |
| UF da empresa pelo CNPJ | Pronto | Cadastro das empresas novas |

## O que foi apurado (31/12/2026)

Cinco planilhas baixadas do SalicNet com OK do Tiago: 1B de 2024 e 2026, 2A
detalhada de 2024, 2025 e 2026. Ficam em `scripts/data/brutos/`, fora do git.

| | 2024 | 2025 | 2026 (31/12) |
|---|---|---|---|
| Empresas (1B) | 5.855 | 6.289 | 6.471 |
| Valor incentivado PJ (1B) | R$ 2.925,6 mi | R$ 3.311,3 mi | R$ 3.179,9 mi |
| Linhas do 2A (com pessoa física) | 35.601 | 39.786 | 42.179 |
| Soma do 2A (com pessoa física) | R$ 3.042,9 mi | R$ 3.445,6 mi | R$ 3.329,1 mi |
| Linhas do 2A de empresas da 1B | 20.287 | 22.442 | 22.450 |

A soma e o número de linhas do 2A são iguais aos do total anual da API do MinC
nos três anos.

**O site está defasado:** ele tem 5.129 empresas e R$ 2,44 bi em 2026.

**O que as listas vão mostrar:**

- Entraram em 2025 (não estavam em 2024): **2.281 empresas, R$ 321 mi**.
- Aportaram em 2026 e não em 2025: **2.208, R$ 242,9 mi**. Dessas, 354 tinham
  aportado em 2024: voltaram, não são novas.
- Aportaram em 2025 e nada em 2026: 2.026, R$ 332,9 mi em 2025.
- Nos dois anos: 4.263. Subiram 1.975, caíram 2.144.
- União dos três anos: 9.990 empresas, 2.040 ainda fora do banco.

### Qual número vale

O 2A soma mais que o 1B para parte das empresas (R$ 44,0 mi em 2024, R$ 51,9 mi
em 2025, R$ 55,5 mi em 2026). Nos três casos abertos (Prudential, TotalEnergies
e NTS, 2026), a API do MinC bate ao centavo com o 1B, e a diferença são linhas
que só o 2A traz. Outro relatório do SalicNet ("por tipo de apoio") dá para
2026 PJ R$ 3.179.961.118,57 de doação mais patrocínio, igual ao 1B.

✅ **Regra:** o valor oficial da empresa é o do **1B**. As linhas extras do 2A
não contam como doação nem patrocínio e ficam de fora. Elas parecem ser a parte
do depósito que não virou incentivo, porque várias completam um valor redondo
(Prudential: 5.990.501,75 + 2.009.498,25 = 8 milhões), mas o MinC não explica
isso em lugar que tenhamos achado. **É uma dedução, não um fato.**

**Por quê:** misturar os dois números faria a mesma empresa aparecer com valores
diferentes em telas diferentes.

## Objetivos

1. Comparar 2024, 2025 e 2026 para todas as empresas.
2. Ver a captação por área e segmento cultural e abrir quem patrocina cada um.
3. Filtrar por UF do projeto e por UF da empresa.
4. Baixar o detalhado em CSV **com área e segmento**, o que o Excel do SalicNet perde.
5. Recarregar em janeiro sem refazer nada à mão além de baixar as planilhas.

## Fora do escopo

- Os outros relatórios do SalicNet (são mais de 70) e anos antes de 2024.
- Pessoa física: as linhas são descartadas na montagem e nunca vão para o banco.
- Atualização automática: o SalicNet só exporta pelo navegador. Fica para depois,
  se a recarga manual incomodar.
- IA na ficha (fase 4 antiga).

## O que daria errado mesmo funcionando

- **Um aporte faltando vira um falso "caiu".** Por isso a carga para se a soma
  não fechar (ver "Conferência").
- **Tratar 2026 como fechado.** O SalicNet ainda recebe aportes de dezembro em
  janeiro. O aviso de ano parcial continua, com a data nova.
- **Chamar de "nova" quem só ficou um ano fora.** São 354 em 2026.
- **Publicar nome de pessoa física.** O repo pode estar público.

## Caminhos considerados

1. **Planilhas + API** (escolhido pelo Tiago em 31/12/2026). Valores do SalicNet;
   a API só completa segmento, área e UF do projeto. Cerca de 4 h de carga,
   retomável, no computador dele.
2. Só o comparativo: 1B de 2024 e 2026. Mais rápido, mas sem área cultural.
3. O captador exporta os arquivos e nos manda. Mesmo resultado do 1, com
   trabalho para ele.
4. Só pela API: descartado. Exigiria a ficha completa dos 13.757 projetos (umas 13 h).

## Desenho

### Dados

Tabela nova `rouanet_aportes`, uma linha por aporte de empresa (cerca de 64 mil):
`cnpj` (FK para `rouanet_companies`), `ano`, `pronac`, `valor`, `data_recibo`.
RLS ligado e nenhuma policy, como as outras `rouanet_*`.

Não reaproveita `rouanet_donations`: lá mora o histórico de 2019 em diante das
empresas já abertas, e a função que grava troca o histórico inteiro da empresa.
Usar a mesma tabela apagaria 2019–2023 e quebraria "Fiéis" e "Pagam fora de
dezembro".

`rouanet_companies` ganha `apoio_2024` e `variacao_2025_planilha` (2025 contra
2024, pelas planilhas). As 2.040 empresas novas entram com o cadastro público do
CNPJ (nunca sócios, e-mail ou telefone).

`rouanet_projects` ganha `area_cultural`.

**Ligar o 2A ao CNPJ.** O 2A só traz o nome. Na mesma planilha 1B do ano, o nome
leva ao CNPJ: dos nomes de 2024 e 2026 nenhum fica sem par, e em 2025 ficam 2
(R$ 0,01 mi). Os aportes vêm da API por CNPJ (`/incentivadores/{cnpj}/doacoes`)
em dois casos: nome usado por mais de um CNPJ (76 a 112 empresas por ano) e
empresa cuja soma no 2A difere do 1B (220 a 397 por ano). É assim que as linhas
extras saem.

**Segmento, área e UF do projeto.** Dos 13.757 projetos dos três anos, 9.207 já
têm segmento e UF no banco. Os 4.550 restantes vêm de `/projetos?PRONAC=`, rápido
(cerca de 1 h). A área não vem no
Excel nem nessa busca. Ela sai de uma tabela segmento → área
(`scripts/data/segmentos-area.csv`), copiada da tela de resumo do 2A, que mostra
os segmentos dentro de cada área. Segmento que aparece em mais de uma área (o
principal é "Empreend Ações Educ-Cult/Capacitação/Treinamento", 1.641 projetos já
no banco) pede o campo `area` de `/projetos/{PRONAC}`, conferido em 31/12/2026 e
mais lento (umas 2 a 3 h). Enquanto não carregam,
aparecem como "Área a confirmar".

### Conferência

**Para tudo, sem gravar,** se a soma ou o número de linhas do 2A do ano não bater
com o total anual da API **guardado no mesmo dia da planilha**
(`scripts/data/brutos/api-captacao-<ano>.json`). Comparar com a API do dia da
carga não serviria: o MinC continua registrando aportes.

**Carrega e avisa** quando é só uma empresa que não bate com o 1B (diferença
acima de R$ 1). Entram os aportes da API, o valor do 1B continua valendo para a
empresa, e a diferença aparece na tela como "sem projeto identificado". A carga
imprime a lista e o total. Se esse total passar de 0,5% do valor do ano, para.

A 1B de 2025 é a que já está no repo, um pouco mais velha que o 2A de 2025
(R$ 0,5 mi de diferença). Pode gerar avisos até a recarga de janeiro.

### Telas

**Aba nova: "Por área cultural"** (cobre 2A e 1A)

```
Empresas | Panorama | Oportunidades | Por área cultural

UF do projeto [Todas v]  UF da empresa [Todas v]  Macro-segmento [Todos v]

Área / segmento              2024        2025        2026 (parcial)   26 x 25   Empresas
v Artes Cênicas              R$ …        R$ …        R$ …             …%        …
    Teatro                   R$ …        R$ …        R$ …             …%        …
    Circo                    R$ …        R$ …        R$ …             …%        …
> Música                     R$ …        R$ …        R$ …             …%        …

Quem patrocina: Teatro                                   [Baixar CSV]
Empresa            UF   2024     2025     2026     Projetos   Andamento
…                  SP   R$ …     R$ …     R$ …     …          Não abordada
```

- A lista de empresas aparece sempre. Sem escolher área, mostra todas as que
  atendem aos filtros (é o 1A: por exemplo, todas que apoiaram projeto em SP).
- Clicar na área abre os segmentos e filtra a lista; clicar no segmento filtra
  mais. Das que mais aportaram para as que menos, 50 por página, com link para a
  ficha.
- O CSV traz uma linha por aporte: empresa, CNPJ, UF da empresa, Pronac, projeto,
  área, segmento, UF do projeto, data e valor. Respeita os filtros da tela e o
  ano escolhido. Pode chegar a 64 mil linhas, então é gerado aos pedaços por uma
  rota de download, não pela server action que devolve o texto inteiro.

**Oportunidades**

- "Entraram em 2025", "Cresceram em 2025" e "Encolheram em 2025" passam a usar a
  planilha de 2024 e valem para todas as empresas, não só para as 1.752 com
  histórico. "Entraram em 2025" passa a ser "não aportou em 2024", que é a
  referência pedida; antes era "não aportou de 2022 a 2024".
- As três ganham "Ver todas e exportar", como "Novas em 2026" já tem, porque a
  tela mostra só as 100 primeiras e só "Entraram em 2025" tem 2.281.
- "Novas em 2026" marca com selo quem voltou (aportou em 2024).
- "Fiéis" e "Pagam fora de dezembro" não mudam.

**Empresas, ficha e CSV:** ganham o valor de 2024. Com 2025 escolhido, a variação
da aba Empresas passa a ser a das planilhas (2025 contra 2024), igual à de
Oportunidades; hoje ela só existe para as 1.752 com histórico. O seletor de ano continua com
2025 e 2026, porque 2024 é referência, não base de trabalho.

**Celular:** as tabelas viram cartões, como nas outras abas.

## Como atualizar em janeiro

Por volta de 10/01/2027: baixar de novo 1B e 2A de 2025 e 2026 (o MinC mexe um
pouco no ano anterior: 2025 já variou R$ 0,5 mi), pôr em `scripts/data/brutos/`,
rodar a montagem e a carga, e trocar `ROUANET_PARCIAL`. Só os projetos novos vão
à API, então a carga de segmentos feita agora não se perde.

## Decisões minhas, para o Tiago conferir

- Aba separada, em vez de mais filtros na aba Empresas, que já tem muitos.
- 2024 não entra no seletor de ano.
- "Entraram em 2025" muda de critério (ver acima).
- A variação de 2025 na aba Empresas muda de fonte (ver acima).
- Planilhas brutas fora do git. No git fica só o que é de empresa.

## Etapas

1. Banco e comparativo: migration, 2024, 2026 novo, Oportunidades. Já é útil sozinha.
2. Aportes e segmentos: montagem, conferência e carga pela API.
3. Aba "Por área cultural" e CSV.

Um PR por etapa, cada uma com OK do Tiago antes da próxima. A migration é rodada
no SQL Editor do Supabase, com o login dele.
