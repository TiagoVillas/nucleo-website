-- Patrocinadores da Lei Rouanet — base da ferramenta de prospecção do admin.
-- Rodar no Supabase → SQL Editor. Read-and-review antes de executar.
--
-- Cria 4 tabelas novas e NÃO toca em nenhuma tabela existente.
-- Seguro rodar de novo (create ... if not exists).
--
-- Segurança: RLS ligado e NENHUMA policy. Ou seja, nem anon nem usuário logado
-- leem ou escrevem por sessão; o acesso é só pelo service_role, usado nas
-- server actions depois de requireAdmin() (src/app/actions/rouanet.ts).
--
-- Desenho: docs/superpowers/specs/2026-12-21-patrocinadores-rouanet-admin-design.md

begin;

-- ── Empresas (1 linha por CNPJ da planilha de 2025) ─────────────────────────
create table if not exists public.rouanet_companies (
  cnpj                     text primary key check (cnpj ~ '^[0-9]{14}$'),
  cnpj_raiz                text not null,
  nome                     text not null,
  nome_busca               text not null,            -- maiúsculas, sem acento
  apoio_2025               numeric(16,2) not null,   -- "Apoio Real" da planilha (Salic)

  -- cadastro público (Receita, via OpenCNPJ)
  cnae                     text,                     -- 7 dígitos, com zero à esquerda
  cnae_descricao           text,
  cidade                   text,
  uf                       text,
  porte                    text,
  matriz_filial            text,
  situacao                 text,

  -- classificação gerencial: derivada do CNAE + ajuste manual separado
  macro_segmento           text,
  segmento                 text,
  macro_ajuste             text,
  segmento_ajuste          text,
  macro_efetivo            text generated always as (coalesce(macro_ajuste, macro_segmento)) stored,
  segmento_efetivo         text generated always as (coalesce(segmento_ajuste, segmento)) stored,
  revisar                  boolean not null default false,
  motivo_revisao           text,
  pessoa_fisica            boolean not null default false,  -- MEI / empresário individual
  sem_cadastro             boolean not null default false,

  -- uso do captador
  patrocinou_nucleo        boolean not null default false,
  andamento                text not null default 'nao_abordada'
    check (andamento in ('nao_abordada','em_conversa','proposta_enviada','fechou','recusou','nao_faz_sentido')),
  notas                    text,
  andamento_atualizado_em  timestamptz,
  andamento_atualizado_por uuid,

  -- agregados do histórico de aportes (preenchidos quando o histórico é carregado)
  historico_carregado_em   timestamptz,
  total_2022               numeric(16,2),
  total_2023               numeric(16,2),
  total_2024               numeric(16,2),
  total_2025               numeric(16,2),
  total_2026               numeric(16,2),
  variacao_2025            numeric,     -- (total_2025 - total_2024) / total_2024
  anos_ativos_4            smallint,    -- em quantos dos anos 2022–2025 aportou
  pct_dezembro             numeric,     -- fração do valor aportada em dezembro

  created_at               timestamptz not null default now()
);

create index if not exists rouanet_companies_raiz_idx      on public.rouanet_companies (cnpj_raiz);
create index if not exists rouanet_companies_apoio_idx     on public.rouanet_companies (apoio_2025 desc);
create index if not exists rouanet_companies_segmento_idx  on public.rouanet_companies (macro_efetivo, segmento_efetivo);
create index if not exists rouanet_companies_local_idx     on public.rouanet_companies (uf, cidade);
create index if not exists rouanet_companies_andamento_idx on public.rouanet_companies (andamento);
create index if not exists rouanet_companies_nome_idx      on public.rouanet_companies (nome_busca text_pattern_ops);

-- ── Aportes (API do Salic: /incentivadores/{cnpj}/doacoes) ──────────────────
create table if not exists public.rouanet_donations (
  id            bigint generated always as identity primary key,
  cnpj          text not null references public.rouanet_companies (cnpj) on delete cascade,
  pronac        text not null,
  valor         numeric(16,2) not null,
  data_recibo   date not null,
  nome_projeto  text
);

create index if not exists rouanet_donations_cnpj_idx   on public.rouanet_donations (cnpj, data_recibo desc);
create index if not exists rouanet_donations_pronac_idx on public.rouanet_donations (pronac);

-- ── Projetos (API do Salic: /projetos?PRONAC=) ──────────────────────────────
create table if not exists public.rouanet_projects (
  pronac             text primary key,
  nome               text,
  proponente         text,
  proponente_cnpj    text,
  uf                 text,
  municipio          text,
  segmento_cultural  text,
  enquadramento      text,
  valor_captado      numeric(16,2),
  carregado_em       timestamptz not null default now()
);

create index if not exists rouanet_projects_proponente_idx on public.rouanet_projects (proponente_cnpj);

-- ── Deduções declaradas à Receita (ECF), por raiz de CNPJ e ano ─────────────
-- Outra métrica: valor DECLARADO no imposto, não aporte. Nunca somar ao Salic.
create table if not exists public.rouanet_ecf (
  cnpj_raiz       text not null,
  ano             smallint not null,
  nome            text,
  cnae            text,
  forma_apuracao  text,
  pronac          numeric(16,2),
  desporto        numeric(16,2),
  fia             numeric(16,2),
  idoso           numeric(16,2),
  pronon          numeric(16,2),
  pronas          numeric(16,2),
  audiovisual     numeric(16,2),
  primary key (cnpj_raiz, ano)
);

-- ── RLS: ligado, sem policy (só service_role acessa) ────────────────────────
alter table public.rouanet_companies enable row level security;
alter table public.rouanet_donations enable row level security;
alter table public.rouanet_projects  enable row level security;
alter table public.rouanet_ecf       enable row level security;

commit;

-- Conferência: deve listar 4 linhas, todas com rls = true e policies = 0.
select c.relname as tabela,
       c.relrowsecurity as rls,
       (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname) as policies
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname like 'rouanet\_%' and c.relkind = 'r'
order by 1;
