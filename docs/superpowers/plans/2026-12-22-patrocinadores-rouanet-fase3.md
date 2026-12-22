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

## 3b — pendente

"Usam outra lei de incentivo e não a Rouanet" (fonte: Receita Federal, arquivo público de 48 MB). Primeiro passo: abrir o arquivo e conferir colunas e a taxa de cruzamento com a base; se não fechar, a parte sai da v1.
