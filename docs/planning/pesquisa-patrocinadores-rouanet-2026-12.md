# Pesquisa — inteligência de patrocinadores da Lei Rouanet (2026-12-21)

Investigação inicial para uma ferramenta interna de prospecção de patrocinadores
(página no `/admin`). **Nada foi construído ainda**; este doc guarda o que foi
apurado e de onde. Legenda: **[V]** verificado ao vivo em 21/12/2026 · **[L]** só
lido em fonte secundária · **[NV]** não verificado.

## 1. O pedido

- Planilha do pai: `2025 - patrocinadores da lei rouanet.xlsx` — 6.291 CNPJs (PJ),
  R$ 3,31 bi em 2025. Colunas: Ano, Tipo de Pessoa, CNPJ, Incentivador, Apoio Real.
  A aba "TOP 2500" tem 2.481 linhas (quem aportou ≥ ~R$ 97 mil), R$ 3,21 bi.
- `MODELO.pdf`: por empresa, quer **CNAE principal (código + descrição)** e duas
  colunas gerenciais, ex.: `INDÚSTRIA` e `EQUIPAMENTOS ELÉTRICOS`. Subsegmento
  (3º nível) foi marcado como dispensável.
- Objetivo: agrupar por segmento, cruzar 2025 × 2026, achar oportunidades e
  empresas novas, usar IA na análise.

Concentração 2025 [V, calculado da planilha]: top 10 = 26% · top 100 = 53% ·
top 500 = 78% · top 1000 = 88%. 507 empresas ≥ R$ 1 mi. 265 linhas são CNPJ de
filial (6.241 raízes únicas).

## 2. Fontes de dados

### 2.1 API SALIC (MinC) — histórico de aportes por empresa [V]
- Base: `https://api.salic.cultura.gov.br/api/v1/` · docs em `/docs` · sem
  autenticação · licença CC-BY (citar MinC/Salic).
- `GET /incentivadores/{CNPJ}/doacoes?limit=100&offset=N` → `PRONAC, valor,
  data_recibo, nome_projeto`. **Só funciona com o CNPJ puro** (os links com hash
  que a API devolve dão 404). `total` vem errado; paginar até `count < 100`.
- **"Apoio Real" da planilha = soma de `valor` por ano de `data_recibo`** —
  bateu 3 de 3 (Romagnole 318.500; Energética Águas da Pedra 1.004.000;
  Comercial Maia 97.278,14). Reconferido: Romagnole 2022–2026 =
  948.000 / 1.228.143 / 1.099.689,55 / 318.500 / 178.000 (2026 parcial).
- `GET /projetos?PRONAC=X` → proponente (nome + CNPJ), UF, município, segmento,
  enquadramento (art. 18/26), valores, `local_realizacao`, textos do projeto.
- `GET /incentivadores?PRONAC=X&tipo_pessoa=juridica` → patrocinadores de um projeto.
- `GET /projetos?ano_captacao=AAAA` → total do ano e lista de PRONACs.
  2024: R$ 3,04 bi · 2025: R$ 3,45 bi · 2026 até 21/12: R$ 2,35 bi (inclui PF).
- **Lenta**: 20–47 s por chamada fria. Carga dos 6.291 CNPJs ≈ 15–20 h num job
  retomável (4–6 chamadas em paralelo). Não serve para consulta em tempo real:
  tem de ser carregada para tabelas próprias.
- Não expõe: tipo de apoio (doação × patrocínio); área cultural só indireta.
- Um dos relatórios da pesquisa disse que `/doacoes` estava fora do ar: estava
  usando o id com hash. Com CNPJ puro funciona (reconferido).

### 2.2 Salic Comparar — provável origem da planilha [V abre no navegador]
- `https://aplicacoes.cultura.gov.br/comparar/salicnet/` (Cloudflare bloqueia
  script; abre normal no navegador). Relatórios "Maiores incentivadores por ano",
  "Incentivadores e seus proponentes" etc. Exportação **[NV]**.
- VerSalic está desativado ("serviço em migração") [V].
- **Pendência:** perguntar ao pai como exportou a planilha, para repetir com
  2024 e 2026. Sem as listas desses anos não dá para ver quem **parou** (deu em
  2023/24, não em 2025) nem quem **entrou** em 2026 — a planilha de 2025 só
  semeia o histórico de quem aportou em 2025.
  Alternativa por API para 2026: PRONACs de `ano_captacao=2026` (5.215) →
  patrocinadores de cada um (~25–30 s por projeto, ≈ 40 h).

### 2.3 CNPJ / CNAE [V]
- **OpenCNPJ** `https://api.opencnpj.org/{cnpj}` — primária. CNAE como string de
  7 dígitos, descrição, secundários, município/UF, porte, capital exato,
  situação, e-mail/telefone do cadastro, QSA (CPF mascarado), flag
  `lgpd_anonimizado`. ~1 h para 6.300 a 1–2 req/s.
- Fallback: CNPJá pública `open.cnpja.com/office/{cnpj}` (5 req/s [L]).
- Evitar em lote: BrasilAPI (README proíbe crawling), minhareceita (sem e-mail,
  capital arredondado), CNPJ.ws/ReceitaWS (3/min → 35 h).
- Dump da Receita (7,9 GB) é desproporcional para 6.300 CNPJs.
- **Hierarquia IBGE**: `servicodados.ibge.gov.br/api/v2/cnae/subclasses/{id}`
  devolve seção → divisão → grupo → classe. Baixar `/divisoes` (87) uma vez.
  Coluna 1 = macro-segmento (a partir da seção), coluna 2 = divisão com nome
  encurtado. Romagnole: seção C / divisão 27 → `INDÚSTRIA` / `EQUIPAMENTOS ELÉTRICOS`.
- Armadilhas:
  - CNAE como inteiro perde o zero à esquerda (Petrobras `600001` vira divisão
    60 em vez de 06) — sempre completar para 7 dígitos.
  - Holdings (64.62, 64.63) e sedes (70.10) escondem o negócio real → marcar
    "reclassificar" e guardar o ajuste manual em coluna separada do CNAE oficial.
  - CNAE é do estabelecimento: filial ≠ matriz; agrupar pela raiz de 8 dígitos.
  - CNAE principal nem sempre é o negócio (Petrobras = "extração").

### 2.4 Receita Federal — renúncia declarada na ECF [V pelo subagente; não rebaixei]
- `https://arquivos.receitafederal.gov.br/index.php/s/MPPfFit7g7zdA8C`
  - `renuncia-irpj-csll-ecf.csv` (48 MB): CNPJ × ano (2015–2025) com CNAE, forma
    de tributação, forma de apuração (anual/trimestral) e valor deduzido por
    mecanismo: Pronac, Audiovisual, FIA, Idoso, Desporto, Pronon, Pronas, PAT.
  - `entidades-lucro-real.zip` (11 MB): universo do Lucro Real por ano (raiz).
- Serve para o que o Salic não tem: **outras leis de incentivo**, universo do
  Lucro Real, apuração trimestral × anual.
- **Não é a mesma métrica do Salic** (dedução declarada × aporte recebido): em
  2025, 4.982 empresas / R$ 2,98 bi contra 6.291 / R$ 3,31 bi da planilha.
  Nunca misturar as duas séries na mesma coluna. Cruzamento por raiz não medido.
- 2026 só deve sair por volta de set/2027.
- Contagens 2025: ~2.000 empresas usam outro incentivo e não Pronac; ~10.700 no
  Lucro Real só com PAT (nenhum incentivo social).

## 3. Contexto de captação (resumo)

- Só Lucro Real; teto de 4% do IR devido. Artes cênicas no art. 18 (100%).
- 44,5% da captação de 2025 caiu em dezembro [L]; 1.931 das 4.982 empresas com
  Pronac em 2025 apuram por trimestre [V subagente] — decidem ao longo do ano.
- IN MinC 29/2026 em vigor (anexos não lidos): captador 10% do projeto, teto
  R$ 150 mil; teto por projeto R$ 1,5 mi (até R$ 6 mi com itinerância em 2+ regiões).
- LC 224/2025: Receita aplica corte de 10% (4% → 3,6%); MinC contesta; em disputa [L].
- Grandes (Petrobras, Vale) selecionam por edital com calendário; médias
  regionais decidem direto e patrocinam perto de casa.

## 4. Concorrentes

- **Prosas — Programa de Dados**: painel + exportação de 16 mil empresas por
  mecanismo, **R$ 10 mil/ano** [V site]. Painel gratuito: `leirouanet.prosas.com.br`.
- CaptaZen (dossiês), Incentiv.me (marketplace), Simbi (lado da empresa).
- Diferencial de uma ferramenta própria: cruzar com as cidades da turnê, com os
  patrocinadores que o Núcleo já teve (`sponsors` / `project_instances`) e com
  projetos concorrentes; critérios do próprio captador; IA para dossiê/abordagem.
  Se a necessidade for só navegar a base, assinar a Prosas custa menos que construir.

## 5. Análises viáveis (por valor)

| # | Análise | Fonte | Esforço |
|---|---|---|---|
| 1 | Planilha enriquecida: CNAE + 2 colunas de segmento (o MODELO) | OpenCNPJ + IBGE | baixo |
| 2 | Histórico por empresa: anos, valores, mês do aporte, projetos, proponentes | SALIC doações + projetos | médio (crawl 15–20 h) |
| 3 | Cresceu / encolheu / fiel, 2022–2026, das 6.291 | idem | vem com a 2 |
| 4 | Quem parou e quem entrou em 2026 | listas 2024 e 2026 (Salic Comparar) | depende do pai |
| 5 | Empresa "cativa" de um produtor × diversificada | SALIC | vem com a 2 |
| 6 | Quem patrocina projetos parecidos (segmento/UF) e concorrentes | SALIC projetos | médio |
| 7 | Leads quentes: usa outra lei, não usa Rouanet | ECF | baixo |
| 8 | Lucro Real do mesmo segmento, sem incentivo nenhum | ECF + Lucro Real | médio |
| 9 | Sede/filial × cidades da turnê | CNPJ | médio |
| 10 | Dossiê e rascunho de abordagem por IA | tudo acima | baixo depois da base |

Não viável: IR devido exato (sigiloso; só estimativa), listas de ICMS estadual
(não públicas), 2026 pela Receita.

## 6. Privacidade

Vale a decisão travada de 2026-08 ("manter canais, quebrar cruzamento"): dado
de PJ é público, mas **não guardar QSA (nomes de sócios)**; linhas de MEI/EI são
pessoas físicas (nome na razão social) — marcar e não expor contato; respeitar
`lgpd_anonimizado`; tudo atrás do login de admin, com allowlist de colunas.

## 7. Fontes

- API SALIC: https://api.salic.cultura.gov.br/docs
- Salic Comparar: https://aplicacoes.cultura.gov.br/comparar/salicnet/
- OpenCNPJ: https://opencnpj.org/ · CNPJá: https://cnpja.com/api/open
- IBGE CNAE: https://servicodados.ibge.gov.br/api/v2/cnae/divisoes
- Receita/ECF: https://arquivos.receitafederal.gov.br/index.php/s/MPPfFit7g7zdA8C
- IN MinC 29/2026: https://www.gov.br/cultura/pt-br/acesso-a-informacao/legislacao-e-normativas/instrucao-normativa-minc-no-29-de-29-de-janeiro-de-2026
- LC 224 (ABCR): https://captadores.org.br/abcr/lei-complementar-224-2025-reduz-incentivos-fiscais-e-acende-alerta-para-captadores-de-recursos/
- Prosas: https://produtos.prosas.com.br/programa-de-dados
