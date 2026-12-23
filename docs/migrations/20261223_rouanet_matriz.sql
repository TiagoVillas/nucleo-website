-- Patrocinadores da Lei Rouanet: cidade e UF da matriz, para os CNPJs de filial.
-- Rodar no Supabase → SQL Editor. Read-and-review antes de executar.
--
-- Só acrescenta duas colunas vazias em `rouanet_companies`; não altera nem apaga
-- nenhum dado. Seguro rodar de novo. As colunas são preenchidas depois por
-- `npx tsx scripts/load-rouanet-companies.ts` e ficam nulas para quem é matriz.
-- A tabela já tem RLS ligado e sem policy: as colunas novas herdam a proteção.

alter table public.rouanet_companies
  add column if not exists matriz_cidade text,
  add column if not exists matriz_uf     text;

-- conferência: deve listar as duas colunas
select column_name, data_type
from information_schema.columns
where table_schema = 'public' and table_name = 'rouanet_companies' and column_name like 'matriz%'
order by column_name;
