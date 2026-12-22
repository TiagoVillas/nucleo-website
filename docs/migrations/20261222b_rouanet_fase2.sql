-- Patrocinadores da Lei Rouanet — fase 2 (ficha e histórico)
-- Rodar no SQL Editor do Supabase. Pode rodar de novo.

begin;

alter table public.rouanet_projects
  add column if not exists situacao       text,
  add column if not exists resumo         text,
  add column if not exists mecanismo      text,
  add column if not exists valor_aprovado numeric(16,2),
  add column if not exists data_inicio    date,
  add column if not exists data_termino   date,
  add column if not exists locais         jsonb;

-- Troca TODOS os aportes de um CNPJ de uma vez e recalcula os agregados da
-- empresa. Trocar (e não somar) é o que permite recarregar sem duplicar: a
-- tabela não tem chave única porque existem aportes legítimos idênticos.
create or replace function public.rouanet_replace_donations(p_cnpj text, p_rows jsonb)
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare
  n integer;
  t numeric[];
  dez numeric;
  tot numeric;
begin
  -- Trava a linha da empresa até o fim da transação: duas trocas simultâneas
  -- do mesmo CNPJ (script + ficha aberta, ou duas abas) passam a ser feitas
  -- uma depois da outra, em vez de deixarem os dois conjuntos gravados.
  perform 1 from rouanet_companies where cnpj = p_cnpj for update;
  if not found then
    raise exception 'CNPJ % não está em rouanet_companies', p_cnpj;
  end if;

  delete from rouanet_donations where cnpj = p_cnpj;

  insert into rouanet_donations (cnpj, pronac, valor, data_recibo, nome_projeto)
  select p_cnpj, r.pronac, r.valor, r.data_recibo, r.nome_projeto
  from jsonb_to_recordset(coalesce(p_rows, '[]'::jsonb))
       as r(pronac text, valor numeric, data_recibo date, nome_projeto text);
  get diagnostics n = row_count;

  select array_agg(coalesce(s.total, 0) order by a.ano)
    into t
  from generate_series(2022, 2026) as a(ano)
  left join (
    select extract(year from data_recibo)::int as ano, sum(valor) as total
    from rouanet_donations where cnpj = p_cnpj group by 1
  ) s on s.ano = a.ano;

  select coalesce(sum(valor) filter (where extract(month from data_recibo) = 12), 0), coalesce(sum(valor), 0)
    into dez, tot
  from rouanet_donations
  where cnpj = p_cnpj and data_recibo >= date '2022-01-01' and data_recibo < date '2026-01-01';

  update rouanet_companies set
    total_2022 = t[1], total_2023 = t[2], total_2024 = t[3], total_2025 = t[4], total_2026 = t[5],
    variacao_2025 = case when t[3] > 0 then round((t[4] - t[3]) / t[3], 4) else null end,
    anos_ativos_4 = (t[1] > 0)::int + (t[2] > 0)::int + (t[3] > 0)::int + (t[4] > 0)::int,
    pct_dezembro = case when tot > 0 then round(dez / tot, 4) else null end,
    historico_carregado_em = now()
  where cnpj = p_cnpj;

  return n;
end;
$$;

revoke all on function public.rouanet_replace_donations(text, jsonb) from public, anon, authenticated;
grant execute on function public.rouanet_replace_donations(text, jsonb) to service_role;

commit;

-- Conferência: 7 colunas novas e nenhuma permissão para anon/authenticated.
select
  (select count(*) from information_schema.columns
    where table_schema = 'public' and table_name = 'rouanet_projects'
      and column_name in ('situacao','resumo','mecanismo','valor_aprovado','data_inicio','data_termino','locais')) as colunas_novas,
  has_function_privilege('anon', 'public.rouanet_replace_donations(text, jsonb)', 'execute') as anon_executa,
  has_function_privilege('authenticated', 'public.rouanet_replace_donations(text, jsonb)', 'execute') as authenticated_executa;
