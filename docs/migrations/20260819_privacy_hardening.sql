-- ============================================================================
-- 2026-08-19 — Endurecimento de privacidade (item 4 do plano de mitigação)
--
-- CONTEXTO: tentativa de golpe bancário contra pessoa ligada ao Núcleo levou a
-- uma auditoria do que o site publica. Os dados servidos estão limpos (nenhum
-- CPF/telefone/e-mail de pessoa física), mas os buckets de Storage permitiam
-- LISTAGEM anônima — qualquer um podia enumerar todos os arquivos, inclusive
-- fotos de apresentações em escolas.
--
-- O QUE MUDA: some a capacidade de LISTAR/enumerar arquivos com a chave anon.
-- O QUE NÃO MUDA: a leitura pública por URL direta continua funcionando. Em
-- bucket com `public = true`, o endpoint /storage/v1/object/public/... não passa
-- por RLS — é por isso que o site continua exibindo as imagens normalmente.
--
-- Rodar no SQL Editor do Supabase.
-- ============================================================================

begin;

-- ── Remove as políticas de SELECT em storage.objects abertas a anon/public ──
-- Feito por varredura em vez de nome fixo: políticas de Storage costumam ter
-- nomes gerados ("Give anon users access to JPG images in folder 1h7fd79_0"),
-- e queremos pegar todas, inclusive as que forem criadas por engano no painel.
do $$
declare
  pol record;
begin
  for pol in
    select policyname
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and cmd = 'SELECT'
      and (roles && array['anon','public']::name[])
  loop
    raise notice 'removendo política de listagem anônima: %', pol.policyname;
    execute format('drop policy if exists %I on storage.objects', pol.policyname);
  end loop;
end $$;

-- ── Listagem continua disponível para o admin logado (painel /admin) ────────
drop policy if exists "Admins can list storage objects" on storage.objects;

create policy "Admins can list storage objects"
on storage.objects
for select
to authenticated
using (
  exists (
    select 1 from public.client_users
    where client_users.user_id = auth.uid()
      and client_users.role = 'admin'
  )
);

commit;

-- ── Verificação (rodar depois; deve sobrar só a política de admin) ──────────
-- select policyname, cmd, roles
-- from pg_policies
-- where schemaname = 'storage' and tablename = 'objects'
-- order by cmd, policyname;
