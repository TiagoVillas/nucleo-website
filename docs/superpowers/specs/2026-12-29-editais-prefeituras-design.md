# Editais de prefeituras no admin — desenho

**Data:** 29/12/2026 · **Estado:** aguardando aprovação do Tiago

## Para quê

O pai quer saber, sem procurar à mão, quais prefeituras de São Paulo estão com edital aberto em que a **Cia Truks** (teatro) ou o **Ciência na Caixa** (ciência e leitura nas escolas) podem entrar. O pedido veio no documento "Esforço Prefeituras 2027".

Sucesso: ele abre uma página do admin, vê duas listas curtas e confiáveis, clica no edital e decide. Fracasso, mesmo funcionando: lista cheia de ruído (reforma de teatro, painel de LED), ou lista que parece completa e não é.

## Decisões travadas

✅ **DECISÃO TRAVADA (25/12/2026): só a aba no admin, sem e-mail.**
**Por quê:** começar simples; e-mail entra depois que o pai validar se o filtro acerta.

✅ **DECISÃO TRAVADA (29/12/2026): quem atualiza a lista é a Vercel, todo dia.**
**Por quê:** roda sozinho e não põe a chave mestra do banco em lugar novo (o GitHub Actions exigiria isso). Uma vez por dia supera as "terças e sextas" do pedido.

✅ **DECISÃO TRAVADA (29/12/2026): a fonte da v1 é só o PNCP.**
**Por quê:** é a única fonte com consulta pública estruturada que cobre o estado inteiro. Medido em 25/12: 3.841 contratações abertas em SP, de 442 municípios.

## O que a v1 NÃO cobre (aparece escrito na tela)

- Municípios que não publicam no PNCP. Conferido: São Caetano do Sul e Ribeirão Pires não aparecem.
- BEC/SP, Diário Oficial, Secretaria da Cultura de SP, MinC e portais das prefeituras.
- Histórico de quem já contratou teatro nos últimos dois anos (fase 2).
- Coluna "Secretaria": o PNCP quase sempre diz só "Prefeitura Municipal". Mostramos o órgão.
- Leitura do PDF do edital. A classificação usa só o texto do objeto.

## Caminhos considerados

| Caminho | Troca | Escolha |
|---|---|---|
| Guardar só o que bate nas palavras-chave | Tabela pequena (dezenas de linhas); mudar a regra só vale na coleta seguinte | **Escolhido** |
| Guardar as 3.841 e filtrar na leitura | Permite mexer na regra na hora; guarda muito lixo e muda de tamanho todo dia | Não |
| Uma coleta grande por dia | Simples; levou 7 minutos e a função tem 5 | Não |
| Coleta em fatias com cursor | Cada chamada trabalha 4 minutos e anota onde parou | **Escolhido** |

## Como funciona

**Coleta.** A Vercel chama `GET /api/cron/editais` dezesseis vezes por dia (dezesseis agendamentos diários, em horas diferentes, no mesmo caminho). Cada chamada confere o segredo `CRON_SECRET`, lê onde a anterior parou, e segue pelo PNCP (`/contratacoes/proposta`, SP, uma modalidade por vez, 50 por página, `dataFinal` = hoje + 3 anos) com pausa entre páginas, limite de tempo por requisição e espera crescente no erro 429. Grava o cursor a cada página e para de começar páginas novas aos 150 segundos (ajuste de 29/12: com páginas de até 45 s e uma nova tentativa, 240 s estouraria os 300 s da função). Quando termina todas as modalidades, fecha a rodada.

Modalidades, na ordem (tiradas da amostra real, não de memória): credenciamento (12), dispensa (8), concurso (3), manifestação de interesse (10), pré-qualificação (11), concorrência (4 e 5), pregão (7 e 6). Ficam de fora leilão (1 e 13) e as internacionais (16 e 18), 28 de 3.841 na amostra. Conferido em 29/12: o filtro por modalidade funciona; com `dataFinal` curta a lista vem cortada (331 credenciamentos contra 658 com data distante); as páginas hoje levaram de 20 a 40 segundos, daí os dezesseis agendamentos.

**Classificação.** Função pura `classificarEdital(objeto)` devolve, para cada lista, `alta`, `media` ou nada. Três grupos de termos por lista: os que dão aderência alta, os que dão média e os que excluem. Texto comparado sem acento e sem caixa. As regras nascem dos termos do documento do pai e são testadas contra objetos reais guardados como amostra.

Teste na amostra de 25/12 (rascunho das regras): Truks 7 altas e 8 médias, com 5 excluídos corretos (restauro de teatro, anfiteatro, carnaval); Ciência 4 altas e 5 médias. Erros a corrigir nos testes: "painéis de LED" e "projeto executivo do futuro teatro" passaram; "scanner planetário" entrou em ciência.

**Edital encerrado.** Não há marcação: a tela mostra só edital com prazo ainda aberto, pela data de encerramento. Edital que não apareceu na última rodada completa ganha o aviso "não visto na última coleta" e continua na lista até o prazo. Nada é apagado e a coleta nunca mexe na marcação manual.

**Por quê (29/12/2026):** marcar como encerrado o que "sumiu da rodada" daria falso positivo, porque a rodada se espalha por horas, a paginação desloca e uma página com erro some com editais.

## Dados

Duas tabelas novas, com RLS ligado e sem policy, como as `rouanet_*`. Migration em `docs/migrations/`, rodada só com OK.

`pncp_editais`: `pncp_id` (chave), `orgao_cnpj`, `orgao_nome`, `municipio`, `esfera`, `modalidade`, `objeto`, `valor_estimado` (nulo quando o PNCP manda 0), `abertura`, `encerramento`, `ano`, `sequencial`, `link_origem`, `truks`, `ciencia` (`alta` | `media` | nulo), `estado` (`novo` | `interessa` | `descartado`), `visto_em`, `ultima_rodada`.

`pncp_coletas`: uma linha por rodada, com cursor (modalidade e página), início, fim, páginas lidas, editais guardados, excluídos por lista (para enxergar termo de exclusão largo demais) e último erro.

Não guardamos `usuarioNome` (nome de servidor) nem nada de pessoa física.

## Tela

`/admin/editais`, item novo no menu. Duas abas: **Cia Truks** e **Ciência na Caixa**.

```
Editais de prefeituras            atualizado hoje, 04:10 · fonte: PNCP
[ Cia Truks 15 ] [ Ciência na Caixa 9 ]
[x] Só prefeituras   Aderência [todas]   Estado [novos e interessa]

Município   Oportunidade              Valor       Prazo    Modalidade      Aderência
Olímpia     Credenciamento de PJ...   R$ 418 mil  19/02    Credenciamento  alta   [interessa] [descartar]
Guarujá     Credenciamento de art...  não inform. 18/07    Credenciamento  alta
```

- Ordenado por prazo mais próximo; prazo em até 7 dias destacado.
- Município abre o edital no PNCP (`pncp.gov.br/app/editais/{cnpj}/{ano}/{sequencial}`, conferido que abre); quando existe, também o link do sistema de origem.
- "Interessa" e "Descartar" por edital; descartados somem da visão padrão.
- Rodapé fixo com o que a lista não cobre.
- Se a última rodada completa tem mais de dois dias, aviso em destaque: a lista pode estar velha.

## Segurança

- Leitura e marcação por server actions com `comoAdmin`; `supabaseAdmin` só no servidor; colunas nomeadas.
- A rota do cron fica fora de `/admin`, então o middleware não a protege: ela mesma recusa qualquer chamada sem `Authorization: Bearer $CRON_SECRET`, e recusa tudo quando o segredo não está definido.
- `estado` vindo do navegador é validado contra a lista fixa.

## Riscos

1. **PNCP bloquear os servidores da Vercel (429).** Só dá para saber em produção. A tela mostra a idade da lista; plano B é o GitHub Actions, que precisa de OK próprio por causa da chave.
2. **Deploy bloqueado com o repositório privado.** O cron só muda com deploy. Hoje o repositório está público.
3. **Cron do plano Hobby** roda "dentro da hora marcada", só em produção, sem nova tentativa quando falha, e o deploy falha se algum agendamento for mais frequente que diário (doc da Vercel, lida em 29/12). O cursor cobre a falha: a chamada seguinte continua.
4. **Regra de palavra-chave deixar passar edital bom.** Mitigação: aderência média é larga de propósito; o pai descarta.

## Passos manuais do Tiago

1. Criar `CRON_SECRET` na Vercel (um passo, com caminho exato, na hora).
2. OK para rodar a migration.
3. OK para o merge.

## Deixado para quem implementa

Nomes internos, pausa exata entre páginas, horários dos crons, layout fino no celular.
