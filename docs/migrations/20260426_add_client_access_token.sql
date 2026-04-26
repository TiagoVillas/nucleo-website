-- Adiciona token de acesso público para cada cliente.
-- Cada cliente passa a ter um link de acompanhamento do tipo:
--   https://<dominio>/acompanhamento/<access_token>
-- O token substitui a necessidade de login para o cliente.

-- 1. Adicionar coluna (sem NOT NULL ainda, para conseguir backfillar)
alter table public.clients
  add column if not exists access_token text;

-- 2. Backfill de tokens para clientes existentes
-- Usamos dois UUIDs concatenados (sem hífens) para gerar um token de 64 caracteres.
update public.clients
set access_token = replace(gen_random_uuid()::text, '-', '') ||
                   replace(gen_random_uuid()::text, '-', '')
where access_token is null;

-- 3. Definir DEFAULT para que novos clientes recebam token automaticamente
alter table public.clients
  alter column access_token set default (
    replace(gen_random_uuid()::text, '-', '') ||
    replace(gen_random_uuid()::text, '-', '')
  );

-- 4. Tornar a coluna obrigatória e única
alter table public.clients
  alter column access_token set not null;

create unique index if not exists clients_access_token_key
  on public.clients (access_token);

-- 4. Índice para lookup rápido (já criado pelo unique acima, mas explícito)
-- create index if not exists clients_access_token_idx on public.clients (access_token);
