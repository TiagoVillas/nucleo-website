-- Editais de prefeituras (PNCP) para a página /admin/editais.
-- Rodar no Supabase → SQL Editor. Read-and-review antes de executar.
--
-- Só CRIA duas tabelas novas; não toca em nenhuma tabela existente. Seguro rodar
-- de novo. As duas nascem com RLS ligado e SEM policy: só o servidor (service
-- role) lê e escreve, como as tabelas `rouanet_*`.

create table if not exists public.pncp_editais (
  pncp_id        text primary key,              -- numeroControlePNCP
  orgao_cnpj     text not null,
  orgao_nome     text not null default '',
  municipio      text not null default '',
  esfera         text not null default '',      -- M municipal, E estadual, F federal, N outras
  modalidade     text not null default '',
  objeto         text not null,
  valor_estimado numeric(16,2),                 -- nulo = o PNCP não informou (mandou zero)
  abertura       timestamptz,
  encerramento   timestamptz not null,
  ano            integer not null,
  sequencial     integer not null,
  link_origem    text,
  truks          text check (truks in ('alta', 'media')),
  ciencia        text check (ciencia in ('alta', 'media')),
  estado         text not null default 'novo' check (estado in ('novo', 'interessa', 'descartado')),  -- marcação manual; a coleta nunca mexe
  visto_em       timestamptz not null default now(),   -- primeira vez que a coleta viu
  ultima_rodada  bigint,                               -- última rodada em que apareceu
  atualizado_em  timestamptz not null default now()
);

create index if not exists pncp_editais_encerramento_idx on public.pncp_editais (encerramento);
create index if not exists pncp_editais_truks_idx   on public.pncp_editais (encerramento) where truks is not null;
create index if not exists pncp_editais_ciencia_idx on public.pncp_editais (encerramento) where ciencia is not null;

-- Uma linha por rodada da coleta. O cursor (modalidade e página) diz onde o próximo turno continua.
create table if not exists public.pncp_coletas (
  id                bigint generated always as identity primary key,
  modalidade_idx    integer not null default 0,
  pagina            integer not null default 1,
  iniciada_em       timestamptz not null default now(),
  atualizada_em     timestamptz not null default now(),
  concluida_em      timestamptz,
  paginas           integer not null default 0,
  guardados         integer not null default 0,
  excluidos_truks   integer not null default 0,
  excluidos_ciencia integer not null default 0,
  ultimo_erro       text
);

alter table public.pncp_editais enable row level security;
alter table public.pncp_coletas enable row level security;

-- conferência: as duas com rls = true e policies = 0
select c.relname as tabela, c.relrowsecurity as rls,
       (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname) as policies
from pg_class c
where c.oid in ('public.pncp_editais'::regclass, 'public.pncp_coletas'::regclass)
order by 1;
