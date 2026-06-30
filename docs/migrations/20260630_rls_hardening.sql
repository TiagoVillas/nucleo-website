-- RLS hardening — corrige achados #9 e #10 da auditoria 2026-06-30.
-- Rodar no Supabase → SQL Editor. Read-and-review antes de executar.
--
-- Contexto: o admin escreve via SESSÃO do usuário (não service_role), então o
-- RLS é a parede. O admin é coberto pelas políticas "admin full access" /
-- checagem de role='admin' em client_users — estas mudanças NÃO afetam o admin,
-- só removem o acesso indevido de usuários comuns (cadastro é aberto).

begin;

-- ── #9: projects — remover acesso de "qualquer logado" ──────────────────────
-- O admin continua coberto por "admin full access on projects".
drop policy if exists "Authenticated users can manage projects" on public.projects;

-- ── #10: storage project-images — restringir upload/update a admin ──────────
drop policy if exists "Authenticated users can upload" on storage.objects;
drop policy if exists "Authenticated users can update" on storage.objects;

create policy "Admins can upload to project-images"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'project-images'
  and exists (
    select 1 from public.client_users
    where client_users.user_id = auth.uid()
      and client_users.role = 'admin'
  )
);

create policy "Admins can update project-images"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'project-images'
  and exists (
    select 1 from public.client_users
    where client_users.user_id = auth.uid()
      and client_users.role = 'admin'
  )
);

-- ── #10 (hardening): limitar tamanho e tipos no bucket ──────────────────────
update storage.buckets
set file_size_limit = 5242880, -- 5 MB
    allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif']
where id = 'project-images';

commit;

-- ── Limpeza opcional (políticas duplicadas/legadas — não é segurança) ───────
-- Mantém uma política de leitura pública por tabela; remove as redundantes.
-- drop policy if exists "Enable read access for all users" on public.categories;
-- drop policy if exists "Enable read access for all users" on public.projects;
-- drop policy if exists "Give anon users access to JPG images in folder 1h7fd79_0" on storage.objects;
