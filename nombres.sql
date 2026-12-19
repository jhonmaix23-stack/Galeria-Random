-- ============================================================================
--  NUESTRA GALERÍA · MÓDULO DE NOMBRES
-- ============================================================================
--  Pega este archivo en Supabase → SQL Editor → Run.
--  Es idempotente y se puede repetir. NOTA: schema.sql ya incluye todo esto.
--
--  Qué hace:
--   · user_names(): devuelve id + nombre visible de cada usuario (sin exponer
--     el correo ni la tabla auth.users al navegador).
--   · refresh_my_name(): actualiza el nombre en tus fotos y comentarios.
--   · Sincroniza automáticamente el nombre si cambia en auth.users.
-- ============================================================================

begin;

create or replace function public.display_name_of(p_uid uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    nullif(btrim(u.raw_user_meta_data->>'name'), ''),
    nullif(split_part(u.email, '@', 1), ''),
    'alguien'
  )
  from auth.users u
  where u.id = p_uid
$$;

create or replace function public.user_names()
returns table (id uuid, name text)
language sql
stable
security definer
set search_path = public
as $$
  select u.id,
         coalesce(
           nullif(btrim(u.raw_user_meta_data->>'name'), ''),
           nullif(split_part(u.email, '@', 1), ''),
           'alguien'
         ) as name
  from auth.users u
$$;

create or replace function public.refresh_my_name()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_name text;
begin
  if v_uid is null then return; end if;
  v_name := public.display_name_of(v_uid);
  if v_name is null then return; end if;
  update public.comments set author_name = v_name
    where user_id = v_uid and author_name is distinct from v_name;
  update public.media set author_name = v_name
    where user_id = v_uid and author_name is distinct from v_name;
end;
$$;

create or replace function public.sync_author_name()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  v_name := coalesce(
    nullif(btrim(new.raw_user_meta_data->>'name'), ''),
    nullif(split_part(new.email, '@', 1), ''),
    'alguien'
  );
  update public.comments set author_name = v_name
    where user_id = new.id and author_name is distinct from v_name;
  update public.media set author_name = v_name
    where user_id = new.id and author_name is distinct from v_name;
  return new;
end;
$$;

do $$
begin
  drop trigger if exists on_auth_user_name_sync on auth.users;
  create trigger on_auth_user_name_sync
    after update of raw_user_meta_data, email on auth.users
    for each row execute function public.sync_author_name();
exception when others then null;
end $$;

-- Rellena nombres vacíos en registros existentes
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'media' and column_name = 'author_name') then
    update public.media m
      set author_name = coalesce(public.display_name_of(m.user_id), 'alguien')
      where m.author_name is null or btrim(m.author_name) = '';
  end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'comments' and column_name = 'author_name') then
    update public.comments c
      set author_name = coalesce(public.display_name_of(c.user_id), 'alguien')
      where c.author_name is null or btrim(c.author_name) = '';
  end if;
end $$;

revoke all on function public.display_name_of(uuid) from public, anon, authenticated;
revoke all on function public.sync_author_name() from public, anon, authenticated;

revoke all on function public.user_names() from public, anon;
grant execute on function public.user_names() to authenticated;

revoke all on function public.refresh_my_name() from public, anon;
grant execute on function public.refresh_my_name() to authenticated;

notify pgrst, 'reload schema';

commit;
