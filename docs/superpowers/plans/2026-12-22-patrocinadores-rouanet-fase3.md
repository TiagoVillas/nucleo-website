# Patrocinadores da Lei Rouanet — Fase 3 (panorama e oportunidades)

**Spec:** `docs/superpowers/specs/2026-12-21-patrocinadores-rouanet-admin-design.md` (§5.3, §5.4, §8.1)

Esta fase foi dividida em duas. Esta entrega é a **3a**; a 3b (dados da Receita Federal) fica para depois do OK do Tiago ao download do arquivo.

## 3a — entregue (22/12/2026)

- **Abas** em `/admin/patrocinadores`: Empresas (padrão), `?aba=panorama`, `?aba=oportunidades`.
- **Panorama**: barras por macro-segmento (clicar abre os segmentos dele), por estado e por tamanho do apoio; filtro de UF e macro-segmento; cada barra leva à aba Empresas já filtrada. Tudo sobre `apoio_2025` (planilha), que existe para as 6.253.
- **Oportunidades**: cinco listas, até 100 empresas cada, com link para a ficha.

| Lista | Critério (totais do MinC/Salic, só empresas com histórico carregado) | Ordem |
|---|---|---|
| Encolheram em 2025 | `variacao_2025 < 0` | maior total de 2024 |
| Cresceram em 2025 | `variacao_2025 > 0` | maior total de 2025 |
| Entraram em 2025 | aportou em 2025 e em nenhum ano de 2022 a 2024 | maior total de 2025 |
| Fiéis | aportou em 3 ou 4 dos anos de 2022 a 2025 | maior apoio de 2025 |
| Pagam fora de dezembro | ativa em 2+ anos e no máximo 25% do valor de 2022–2025 em dezembro | maior apoio de 2025 |

**Decisões tomadas na execução**
- A lista "Entraram em 2025" não estava no desenho; entrou porque sai dos mesmos dados.
- Os limites (3 de 4 anos, 25% em dezembro) são escolhas minhas; ajustar com o retorno do pai.
- O panorama é calculado no servidor a cada abertura (lê as 6.253 linhas em 7 requisições). Se ficar lento, trocar por uma função SQL.
- As listas dependem do histórico: valem só para as empresas já carregadas, e a tela diz quantas são.

**Conferido no navegador (localhost, dados reais):** panorama geral (6.253 empresas, R$ 3,31 bi; Financeiro 28,7%), recorte Indústria (1.697 empresas, segmentos), recorte PR, link de faixa abrindo a lista certa (PR, R$ 10–50 mil: 192 empresas), as cinco listas, 375 px sem rolagem lateral.

**Revisão independente (22/12/2026):** sem críticos; 3 importantes corrigidos — o "voltar" da ficha agora devolve para a aba e a lista de origem; a resposta só é mostrada para o pedido que a gerou (antes, trocar o filtro mostrava por um instante os dados antigos sob o título novo); falha de rede vira aviso com "Tentar de novo". Também: "Fiéis" e "Pagam fora de dezembro" passaram a ordenar pelo total de 2025, que é a coluna mostrada.

**Menores adiados**
- "Encolheram" inclui quem zerou em 2025 (−100%); pode ser diferença entre planilha e Salic, não queda real.
- Empresa com 2024 zerado, 2025 positivo e algum ano anterior ativo não entra em "Cresceram" nem em "Entraram".
- As listas usam `role="tab"` sem o padrão completo de teclado.
- UF ou macro-segmento inexistente na URL mostra "Todas" no seletor com o filtro aplicado.
- O panorama não confere se o número de linhas lidas bate com a contagem.
- Trocar de aba não leva o filtro de UF/macro junto.

**Não verificado:** os critérios das listas e o estado das telas não têm teste automatizado (só conferência no navegador); a falha de rede não foi provocada de verdade.

## 3b — lista "Usam outra lei" (22/12/2026)

Baixado com OK do Tiago: `renuncia-irpj-csll-ecf.csv` (48,7 MB, UTF-8, separador `|`, 183.400 linhas), da pasta pública `https://arquivos.receitafederal.gov.br/index.php/s/MPPfFit7g7zdA8C`. Fica fora do repositório.

**O que o arquivo tem:** uma linha por empresa e por declaração (ECF), de 2015 a 2025, com CNPJ, razão social, CNAE, forma de tributação e o valor deduzido em cada incentivo: Lei Rouanet (`pronac_deducao_ir`), audiovisual, fundos da criança e do adolescente, fundos do idoso, esporte, Pronon e Pronas/PCD, entre outros. **Não tem cidade nem UF.**

**O cruzamento fecha.** Das 4.970 empresas que declararam dedução pela Rouanet em 2025, 4.772 (96%) estão na nossa base, pela raiz do CNPJ. Das 6.239 raízes da base, 5.139 aparecem na ECF de 2025.

**A lista que interessa (2025):** 1.821 empresas deduziram por outra lei, não deduziram pela Rouanet e estão fora da nossa base. Somam R$ 86,9 mi.

| Lei | Empresas | R$ mi |
|---|---|---|
| Criança e adolescente | 1.375 | 28,1 |
| Esporte | 430 | 18,0 |
| Idoso | 1.007 | 15,8 |
| Audiovisual | 40 | 19,7 |
| Pronon | 66 | 4,9 |
| Pronas/PCD | 12 | 0,5 |

138 deduziram R$ 100 mil ou mais; 756, R$ 10 mil ou mais; a mediana é R$ 5,6 mil.

**Cuidados**
- O valor é o imposto que a empresa declarou ter deduzido, não o que o projeto recebeu. Nunca somar nem comparar com o Salic (spec §6.4).
- A comparação é por raiz de CNPJ: empresa de um grupo que já patrocina por outro CNPJ aparece como "nova" (ex.: Bradseg Participações).
- Sem cidade/UF no arquivo: para filtrar por estado é preciso completar pelo cadastro público do CNPJ, como na fase 1.

### O que foi construído

- **Tela:** sexta lista em Oportunidades (`?aba=oportunidades&lista=outra_lei`), com filtro por lei, UF e macro-segmento; mostra as 100 maiores do recorte, as leis usadas com o valor de cada uma e o total declarado. Não tem ficha (não são patrocinadoras da Rouanet) nem andamento.
- **Banco:** tabela `rouanet_outra_lei` (`docs/migrations/20261222c_rouanet_outra_lei.sql`, já rodada em produção), RLS ligado e sem policy.
- **Dados:** `scripts/data/rouanet-ecf-2025.csv` (1.821 empresas, R$ 86.874.393,87), montado por `scripts/build-rouanet-ecf.ts` e carregado por `scripts/load-rouanet-ecf.ts`. Cidade, UF e situação vêm do cadastro público do CNPJ (OpenCNPJ); nada de sócios, e-mail ou telefone.

**Como atualizar no ano que vem:** baixar o arquivo novo da Receita, trocar `ANO` nos dois scripts e em `ECF_ANO` (`src/services/rouanet-panorama.ts`), rodar `build` (com o caminho), `build --cadastro` e `load`.

**Decisões tomadas na execução**
- A tabela `rouanet_ecf`, criada vazia na fase 1 com outro desenho (raiz + ano, sem cidade/UF), ficou sem uso. Em vez de apagá-la, a lista ganhou tabela própria. Apagar a antiga é uma limpeza para depois, com OK.
- Só o ano de 2025 entra (o desenho previa 2022–2025): a pergunta é "quem usa outra lei hoje".
- Empresário individual e MEI ficam ocultos, como na lista de patrocinadores.
- O filtro por lei foi acrescentado; não estava no desenho.

**Resultado da carga:** 1.821 empresas, todas encontradas no cadastro; 3 são empresário individual e ficam ocultas (a tela mostra 1.818); 11 estão com CNPJ baixado e aparecem marcadas. Por estado: SP 585, SC 577, RS 148, PR 141, MG 119.

**Revisão independente (22/12/2026):** sem críticos; 4 importantes corrigidos — a carga agora lê a tabela inteira antes de apagar quem saiu e confere a contagem final; recusa rodar com empresa sem cadastro buscado (não dá para saber se é pessoa física); com uma lei no filtro, a ordem e a soma passam a ser do valor daquela lei; a leitura do arquivo da Receita falha se alguma linha tiver número de colunas diferente (conferido: as 183.401 têm 35 separadores).

**Menores adiados**
- "Não usou a Rouanet" vale só para 2025: quem usou em 2024 e parou aparece na lista.
- Entre declarações da mesma raiz, o cadastro mostrado é o da primeira que não é de SCP (24 CNPJs listados não são a matriz).
- Deduções feitas por uma SCP são somadas ao sócio ostensivo.
- UF e macro-segmento do filtro vêm da tabela de patrocinadores, não desta.
- Sem busca por nome nem exportação em CSV nesta lista.

**Não verificado:** a consulta e a carga não têm teste automatizado (só `agregarEcf`); conferidas no navegador com dados reais (total, PR = 141, audiovisual = 40 empresas / R$ 19,66 mi, Pronas = 12 / R$ 0,5 mi, 375 px).
