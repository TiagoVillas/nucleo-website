-- Patrocinadores da Lei Rouanet: valor de 2024, para comparar com 2025 e 2026.
-- Rodar no Supabase → SQL Editor. Read-and-review antes de executar.
--
-- Só acrescenta colunas em `rouanet_companies`; não altera nem apaga nenhum dado
-- existente. Seguro rodar de novo. `apoio_2024` nasce zerado e é preenchido por
-- `npx tsx scripts/load-rouanet-companies.ts`. A tabela já tem RLS ligado e sem
-- policy: as colunas novas herdam a proteção.
--
-- Rodar ANTES de publicar o código que lê estas colunas.

alter table public.rouanet_companies
  add column if not exists apoio_2024    numeric(16,2) not null default 0,  -- "Apoio Real" de 2024 da planilha (Salic); zero = não aportou
  add column if not exists grupo_em_2024 boolean not null default false;    -- entrou em 2025, mas outro CNPJ da mesma raiz aportou em 2024

-- 2025 contra 2024, pelas planilhas. Nula para quem não aportou em 2024.
-- `variacao_2025` continua existindo: é a do histórico do Salic, só para quem o tem carregado.
alter table public.rouanet_companies
  add column if not exists variacao_2025_planilha numeric
  generated always as (case when apoio_2024 > 0 then round((apoio_2025 - apoio_2024) / apoio_2024, 4) else null end) stored;

create index if not exists rouanet_companies_apoio_2024_idx on public.rouanet_companies (apoio_2024 desc);

-- conferência: deve listar as três colunas, e o RLS continua ligado e sem policy
select column_name, data_type, is_generated
from information_schema.columns
where table_schema = 'public' and table_name = 'rouanet_companies'
  and column_name in ('apoio_2024', 'grupo_em_2024', 'variacao_2025_planilha')
order by column_name;

select c.relrowsecurity as rls, (select count(*) from pg_policies p where p.tablename = 'rouanet_companies') as policies
from pg_class c where c.oid = 'public.rouanet_companies'::regclass;
