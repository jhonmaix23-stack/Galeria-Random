-- ============================================================================
--  NUESTRA GALERÍA · MEJORAS (papelera, edición, índices y tiempo real)
-- ============================================================================
--  Pega este archivo en Supabase → SQL Editor → Run.
--  Es idempotente y se puede repetir. NOTA: schema.sql ya incluye todo esto;
--  usa este archivo solo si quieres actualizar una base creada con la versión
--  antigua sin volver a ejecutar el instalador completo.
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1) COLUMNAS NUEVAS
-- ---------------------------------------------------------------------------

alter table public.media add column if not exists deleted_at timestamptz;
alter table public.media add column if not exists updated_at timestamptz not null default now();
alter table public.media add column if not exists width integer;
alter table public.media add column if not exists height integer;
alter table public.media add column if not exists size_bytes bigint;
alter table public.media alter column updated_at set default now();

alter table public.albums add column if not exists description text;
alter table public.albums add column if not exists updated_at timestamptz not null default now();
alter table public.albums alter column updated_at set default now();

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'media_dims_ck' and conrelid = 'public.media'::regclass) then
    begin alter table public.media add constraint media_dims_ck check ((width is null or width > 0) and (height is null or height > 0)) not valid; exception when others then null; end;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'media_size_ck' and conrelid = 'public.media'::regclass) then
    begin alter table public.media add constraint media_size_ck check (size_bytes is null or size_bytes >= 0) not valid; exception when others then null; end;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'media_caption_ck' and conrelid = 'public.media'::regclass) then
    begin alter table public.media add constraint media_caption_ck check (caption is null or char_length(caption) <= 500) not valid; exception when others then null; end;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'albums_desc_ck' and conrelid = 'public.albums'::regclass) then
    begin alter table public.albums add constraint albums_desc_ck check (description is null or char_length(description) <= 200) not valid; exception when others then null; end;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'albums_name_ck' and conrelid = 'public.albums'::regclass) then
    begin alter table public.albums add constraint albums_name_ck check (char_length(btrim(name)) between 1 and 80) not valid; exception when others then null; end;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 2) PROTECCIÓN Y ACTUALIZACIÓN DE MEDIOS
-- ---------------------------------------------------------------------------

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

create or replace function public.media_before()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_name text;
begin
  if v_uid is not null then
    v_name := public.display_name_of(v_uid);
  end if;

  if tg_op = 'INSERT' then
    new.created_at := coalesce(new.created_at, now());
    new.updated_at := now();
    if v_uid is not null then
      new.user_id := v_uid;
      new.author_name := coalesce(v_name, 'alguien');
    else
      new.author_name := coalesce(nullif(btrim(new.author_name), ''), 'alguien');
    end if;
    if new.album_id is not null and v_uid is not null then
      if not exists (select 1 from public.albums a where a.id = new.album_id and a.user_id = v_uid) then
        raise exception 'El álbum seleccionado no existe o no te pertenece' using errcode = '42501';
      end if;
    end if;
    return new;
  end if;

  if v_uid is not null then
    new.id := old.id;
    new.user_id := old.user_id;
    new.path := old.path;
    new.kind := old.kind;
    new.created_at := old.created_at;
    new.author_name := coalesce(v_name, old.author_name);
    if new.album_id is distinct from old.album_id and new.album_id is not null then
      if not exists (select 1 from public.albums a where a.id = new.album_id and a.user_id = v_uid) then
        raise exception 'El álbum seleccionado no existe o no te pertenece' using errcode = '42501';
      end if;
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists media_author on public.media;
drop trigger if exists media_before_ins_upd on public.media;
create trigger media_before_ins_upd
  before insert or update on public.media
  for each row execute function public.media_before();

-- ---------------------------------------------------------------------------
-- 3) POLÍTICAS QUE FALTABAN (editar álbum, editar/borrar medios)
-- ---------------------------------------------------------------------------

alter table public.albums enable row level security;
alter table public.media  enable row level security;

drop policy if exists "albumes editar" on public.albums;
create policy "albumes editar" on public.albums for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "media ver" on public.media;
create policy "media ver" on public.media for select to authenticated
  using (deleted_at is null or user_id = (select auth.uid()));

drop policy if exists "media editar" on public.media;
create policy "media editar" on public.media for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant update on table public.albums to authenticated;
grant select, insert, update, delete on table public.media to authenticated;

-- ---------------------------------------------------------------------------
-- 4) LIMPIEZA AUTOMÁTICA DE LA PAPELERA (más de 7 días)
-- ---------------------------------------------------------------------------

create or replace function public.purge_my_trash(days integer default 7)
returns table (media_path text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then return; end if;
  return query
    with removed as (
      delete from public.media m
      where m.user_id = v_uid
        and m.deleted_at is not null
        and m.deleted_at < now() - make_interval(days => greatest(coalesce(days, 7), 1))
      returning m.path
    )
    select removed.path from removed;
end;
$$;

revoke all on function public.display_name_of(uuid) from public, anon, authenticated;
revoke all on function public.media_before() from public, anon, authenticated;
revoke all on function public.purge_my_trash(integer) from public, anon;
grant execute on function public.purge_my_trash(integer) to authenticated;

-- ---------------------------------------------------------------------------
-- 5) ÍNDICES
-- ---------------------------------------------------------------------------

create index if not exists media_created_idx        on public.media (created_at desc);
create index if not exists media_active_created_idx on public.media (created_at desc) where deleted_at is null;
create index if not exists media_album_idx          on public.media (album_id);
create index if not exists media_album_active_idx   on public.media (album_id, created_at desc) where deleted_at is null;
create index if not exists media_user_created_idx   on public.media (user_id, created_at desc);
create index if not exists media_trash_idx          on public.media (user_id, deleted_at) where deleted_at is not null;
create index if not exists comments_media_idx       on public.comments (media_id);
create index if not exists comments_media_created_idx on public.comments (media_id, created_at);

do $$
begin
  if to_regclass('public.reactions') is not null then
    execute 'create index if not exists reactions_media_idx on public.reactions (media_id)';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 6) BUCKET DE FOTOS (límite de 50 MB por archivo)
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit)
values ('fotos', 'fotos', false, 52428800)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit;

-- ---------------------------------------------------------------------------
-- 7) TIEMPO REAL
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array['media', 'comments', 'reactions', 'favorites', 'albums', 'profiles'] loop
    if to_regclass('public.' || t) is not null then
      begin
        execute format('alter table public.%I replica identity full', t);
      exception when others then null;
      end;
      begin
        execute format('alter publication supabase_realtime add table public.%I', t);
      exception when others then null;
      end;
    end if;
  end loop;
end $$;

notify pgrst, 'reload schema';

commit;
