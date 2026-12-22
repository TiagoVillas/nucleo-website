-- Patrocinadores da Lei Rouanet — fase 3b: empresas que usam OUTRAS leis de
-- incentivo e não a Rouanet (lista "Usam outra lei" da aba Oportunidades).
-- Rodar no Supabase → SQL Editor. Read-and-review antes de executar.
--
-- Cria 1 tabela nova e NÃO toca em nenhuma tabela existente. Seguro rodar de novo.
-- A tabela `rouanet_ecf`, criada vazia na fase 1 com outro desenho (raiz + ano,
-- sem cidade/UF), fica como está e sem uso; esta a substitui.
--
-- Fonte: Receita Federal, renúncia declarada na ECF (arquivo público). Os valores
-- são o imposto que a empresa declarou ter deduzido em cada lei; não são aportes
-- e nunca se somam aos números do MinC/Salic.
--
-- Segurança: RLS ligado e NENHUMA policy, como as demais tabelas rouanet_*.
-- Privacidade: só dados de empresa (sem sócios, e-mail, telefone ou CPF).

begin;

create table if not exists public.rouanet_outra_lei (
  cnpj            text primary key check (cnpj ~ '^[0-9]{14}$'),
  cnpj_raiz       text not null,
  ano             smallint not null,
  nome            text not null,
  nome_busca      text not null,
  cnae            text,
  macro_segmento  text,
  segmento        text,
  cidade          text,
  uf              text,
  situacao        text,
  pessoa_fisica   boolean not null default false,   -- empresário individual / MEI: oculto na tela
  crianca         numeric(16,2) not null default 0, -- fundos dos direitos da criança e do adolescente
  idoso           numeric(16,2) not null default 0, -- fundos do idoso
  esporte         numeric(16,2) not null default 0, -- lei de incentivo ao esporte
  audiovisual     numeric(16,2) not null default 0, -- lei do audiovisual
  pronon          numeric(16,2) not null default 0, -- oncologia
  pronas          numeric(16,2) not null default 0, -- saúde da pessoa com deficiência
  total           numeric(16,2) generated always as (crianca + idoso + esporte + audiovisual + pronon + pronas) stored
);

create index if not exists rouanet_outra_lei_total_idx on public.rouanet_outra_lei (total desc);
create index if not exists rouanet_outra_lei_uf_idx on public.rouanet_outra_lei (uf);
create index if not exists rouanet_outra_lei_macro_idx on public.rouanet_outra_lei (macro_segmento);

alter table public.rouanet_outra_lei enable row level security;
revoke all on public.rouanet_outra_lei from anon, authenticated;

commit;

-- Conferência (esperado: 1 linha, rls = true, policies = 0)
select c.relrowsecurity as rls,
       (select count(*) from pg_policies p where p.tablename = 'rouanet_outra_lei') as policies
from pg_class c where c.oid = 'public.rouanet_outra_lei'::regclass;
