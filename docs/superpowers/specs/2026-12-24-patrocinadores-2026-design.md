# Patrocinadores da Lei Rouanet — entrada de 2026 (desenho)

**Data:** 24/12/2026 · **Estado:** aguardando aprovação do Tiago

## Por que

O captador mandou a planilha de 2026 (parcial, até 22/12/2026; a final sai por
volta de 10/01/2027) e quer comparar com 2025: quem cresceu, quem diminuiu e,
principalmente, quem é novo na Rouanet, porque ir atrás de quem é novo é uma das
estratégias dele.

## O que a planilha traz

Mesma origem da de 2025: exportação "Maiores Incentivadores por Ano" do Salic.

| | Empresas | Valor |
|---|---|---|
| 2025 (base atual) | 6.289 | R$ 3,31 bi |
| 2026 até 22/12 | 5.129 | R$ 2,44 bi |
| Nos dois anos | 3.467 | |
| Só em 2026 (novas) | 1.662 | R$ 142 mi |
| Só em 2025 (ainda não aportaram em 2026) | 2.822 | R$ 622 mi em 2025 |

Das 3.467 que estão nos dois anos, 1.327 já passaram o valor de 2025 e 2.019
estão abaixo. Das novas, 299 aportaram R$ 100 mil ou mais e 21 passaram de
R$ 1 milhão. Duas linhas da planilha têm CPF e ficam de fora.

## Objetivos

- Ver 2026 ao lado de 2025 na lista, na ficha, no panorama e no CSV.
- Três listas novas em Oportunidades, que valem para todas as empresas (não
  dependem do histórico do Salic já carregado):
  - **Novas em 2026:** aportaram em 2026 e não em 2025.
  - **Ainda não aportaram em 2026:** aportaram em 2025 e nada em 2026.
  - **Abaixo de 2025 / Acima de 2025:** comparação do valor dos dois anos.
- Recarregar em janeiro com a planilha final sem refazer nada à mão.

## Fora do escopo

- Trocar as cinco listas atuais (elas comparam 2025 com 2024 pelo Salic e ficam).
- Buscar a planilha sozinho no Salic: continua vindo do captador.
- Monitoramento de editais de prefeituras: é outra frente, com desenho próprio.

## O que daria errado mesmo funcionando

- Tratar 2026 parcial como ano fechado. Dezembro concentra os aportes; quem
  aparece "abaixo de 2025" hoje pode fechar o ano acima. Toda tela e todo CSV
  que mostrar 2026 diz "parcial até 22/12/2026".
- Misturar os anos no panorama: os totais de 2025 não podem mudar porque
  entraram empresas que só existem em 2026.

## Caminhos considerados

1. **Coluna `apoio_2026` na tabela atual, empresas novas na mesma tabela**
   (escolhido). Uma empresa, uma linha, uma ficha, um andamento. O que já existe
   continua funcionando; quem não aportou num ano fica com zero naquele ano.
2. Tabela separada por ano (`empresa`, `ano`, `valor`). É o desenho mais limpo
   para muitos anos, mas obriga a reescrever lista, filtros, panorama e CSV
   agora, para um ganho que só aparece com três anos ou mais.
3. Trocar a base de 2025 pela de 2026. Perde a comparação, que é o pedido.

Se entrar 2027, o caminho 2 passa a compensar; fica anotado.

## Desenho

**Banco.** `rouanet_companies` ganha `apoio_2026 numeric(16,2) not null default 0`
e `variacao_2026` (gerada: `(apoio_2026 - apoio_2025) / apoio_2025`, nula quando
2025 é zero). As 1.662 empresas novas entram com `apoio_2025 = 0`. Mesma
proteção de hoje: RLS ligado, sem policy.

**Dados.** `scripts/build-rouanet-2026.ts` lê a planilha, copia o cadastro de
quem já está em 2025 e busca no cadastro público só o das novas (CNAE, cidade,
UF, porte, situação; nunca sócios, e-mail ou telefone). A carga passa a ler os
dois arquivos e zera `apoio_2026` de quem saiu de uma versão para a outra.

**Telas.**

- Seletor de ano (2025 · 2026 parcial) em Empresas e Panorama. Em 2025 tudo
  fica como está hoje. Em 2026 a lista mostra o valor dos dois anos e a
  variação entre eles, e o panorama soma só 2026.
- Filtros e ordenação por valor seguem o ano escolhido; só entram empresas com
  valor maior que zero naquele ano.
- Ficha: linha "2026 (parcial até 22/12): R$ X" ao lado do valor de 2025, e
  selo "nova em 2026" quando for o caso.
- Oportunidades: as três listas novas, com o aviso de ano parcial. Em "Novas em
  2026", as 38 que são outro CNPJ de um grupo que já aportava em 2025 aparecem
  marcadas, porque não são novas de verdade.
- CSV: colunas "Apoio 2025", "Apoio 2026 (parcial)" e "Variação".
- Subtítulo da página: "Base de 2025 e 2026 (parcial até 22/12/2026)".

**Data do corte.** Fica numa constante no código, trocada a cada recarga.

## Decisões minhas, para o Tiago conferir

- "Nova" é quem não está na planilha de 2025. Pode ter aportado em 2024 ou
  antes; a ficha mostra isso quando o histórico do Salic carrega.
- A lista "Ainda não aportaram em 2026" muda de nome para "Saíram em 2026"
  quando a planilha final entrar.
- A cidade da matriz (PR 10) vale também para as filiais novas.

## Como atualizar em janeiro

Converter a planilha final, rodar `build-rouanet-2026.ts`, rodar a carga, trocar
a data do corte e o nome da lista. Sem migration nova.

## Estado em 24/12/2026

Implementado no PR 11. Migrations rodadas em produção; banco com 7.951 empresas
(soma de 2025 e de 2026 conferidas com os arquivos). Revisão independente sem
achados críticos; seis importantes corrigidos:

- A carga zera quem está no banco e saiu dos dois arquivos (antes, uma empresa
  só de 2026 que saísse da planilha final ficaria com o valor antigo).
- Busca por nome ou CNPJ, andamento e "patrocinou o Núcleo" acham a empresa em
  qualquer ano; quem não aportou no ano escolhido aparece "sem aporte".
- Ao trocar de ano, a lista não mostra dados do ano anterior sob o rótulo novo.
- "Usam outra lei" deixou de listar 126 empresas que aportaram pela Rouanet em
  2026 (ficaram 1.695).
- `load-rouanet-history.ts --ano 2026` alcança as empresas novas.
- "Outras unidades do grupo", na ficha, mostra os dois anos.

Também: CPF que vinha dentro do nome em 7 linhas das planilhas foi retirado dos
arquivos e a montagem passou a retirar sempre (`semCpf`).

**Menores adiados**

- Trocar de aba (Empresas → Panorama) não leva o ano escolhido.
- O aviso da ficha sobre divergência com o MinC só compara 2025.
- Empresa só de 2026 com histórico carregado pode entrar em "Encolheram em
  2025" com -100% (aportou em 2024 e não em 2025).
- Opções de cidade e segmento vêm de todos os anos; algumas não têm empresa no
  ano escolhido.
- `?novas=1` sem `ano=2026` na URL é ignorado, mas mostra "Limpar filtros".
- A faixa de valor continua aplicada ao trocar de ano.
- Ordenação "mais cresceu vs 2025" compara ano parcial com ano cheio; o aviso
  de ano em aberto fica no topo da tela, não ao lado da coluna.

**Não verificado:** telas com dados no navegador (depende do login local);
clique em Exportar CSV; comportamento do "voltar" da ficha com o ano na URL.
