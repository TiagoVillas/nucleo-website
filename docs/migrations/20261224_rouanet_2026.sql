-- Patrocinadores da Lei Rouanet: valor de 2026 ao lado do de 2025.
-- Rodar no Supabase → SQL Editor. Read-and-review antes de executar.
--
-- Só acrescenta colunas em `rouanet_companies`; não altera nem apaga nenhum dado
-- existente. Seguro rodar de novo. `apoio_2026` nasce zerado e é preenchido por
-- `npx tsx scripts/load-rouanet-companies.ts`. A tabela já tem RLS ligado e sem
-- policy: as colunas novas herdam a proteção.

alter table public.rouanet_companies
  add column if not exists apoio_2026    numeric(16,2) not null default 0,  -- "Apoio Real 2026" da planilha (Salic); zero = não aportou
  add column if not exists grupo_em_2025 boolean not null default false;    -- nova em 2026, mas outro CNPJ da mesma raiz aportou em 2025

-- 2026 contra 2025, pelas planilhas. Nula para quem não aportou em 2025.
alter table public.rouanet_companies
  add column if not exists variacao_2026 numeric
  generated always as (case when apoio_2025 > 0 then round((apoio_2026 - apoio_2025) / apoio_2025, 4) else null end) stored;

create index if not exists rouanet_companies_apoio_2026_idx on public.rouanet_companies (apoio_2026 desc);

-- conferência: deve listar as três colunas, e o RLS continua ligado e sem policy
select column_name, data_type, is_generated
from information_schema.columns
where table_schema = 'public' and table_name = 'rouanet_companies'
  and column_name in ('apoio_2026', 'grupo_em_2025', 'variacao_2026')
order by column_name;

select c.relrowsecurity as rls, (select count(*) from pg_policies p where p.tablename = 'rouanet_companies') as policies
from pg_class c where c.oid = 'public.rouanet_companies'::regclass;
