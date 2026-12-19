-- ============================================================================
--  NUESTRA GALERÍA · INSTALADOR COMPLETO PARA SUPABASE (PostgreSQL)
-- ============================================================================
--  Cómo usarlo:
--    1. Entra en https://supabase.com/dashboard → tu proyecto.
--    2. Menú lateral: SQL Editor → New query.
--    3. Pega TODO este archivo y pulsa «Run» (o Ctrl+Enter).
--
--  · Es idempotente: puedes ejecutarlo varias veces sin miedo.
--  · Sirve tanto para una instalación nueva como para actualizar una vieja.
--  · Incluye: tablas, columnas nuevas, validaciones, funciones, triggers,
--    índices, seguridad RLS, permisos, bucket de fotos y tiempo real.
-- ============================================================================

begin;

-- ============================================================================
-- 1) TABLAS
-- ============================================================================

create table if not exists public.profiles (
  id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  bio text,
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_bio_ck check (bio is null or char_length(bio) <= 160)
);

create table if not exists public.albums (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  user_id uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint albums_name_ck check (char_length(btrim(name)) between 1 and 80),
  constraint albums_desc_ck check (description is null or char_length(description) <= 200)
);

create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  album_id uuid references public.albums(id) on delete set null,
  user_id uuid not null default auth.uid(),
  author_name text,
  path text not null,
  kind text not null,
  caption text,
  width integer,
  height integer,
  size_bytes bigint,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint media_kind_ck check (kind in ('image', 'video')),
  constraint media_caption_ck check (caption is null or char_length(caption) <= 500),
  constraint media_dims_ck check ((width is null or width > 0) and (height is null or height > 0)),
  constraint media_size_ck check (size_bytes is null or size_bytes >= 0)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  media_id uuid not null references public.media(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  author_name text,
  body text not null,
  created_at timestamptz not null default now(),
  constraint comments_body_ck check (char_length(btrim(body)) between 1 and 500)
);

create table if not exists public.favorites (
  media_id uuid not null references public.media(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (media_id, user_id)
);

create table if not exists public.reactions (
  media_id uuid not null references public.media(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  emoji text not null,
  created_at timestamptz not null default now(),
  primary key (media_id, user_id, emoji),
  constraint reactions_emoji_ck check (char_length(emoji) between 1 and 16)
);

-- ============================================================================
-- 2) MIGRACIONES SUAVES (bases de datos creadas con versiones anteriores)
-- ============================================================================

alter table public.profiles add column if not exists bio text;
alter table public.profiles add column if not exists avatar_path text;
alter table public.profiles add column if not exists created_at timestamptz not null default now();
alter table public.profiles add column if not exists updated_at timestamptz not null default now();
alter table public.profiles alter column id set default auth.uid();
alter table public.profiles alter column created_at set default now();
alter table public.profiles alter column updated_at set default now();

alter table public.albums add column if not exists description text;
alter table public.albums add column if not exists user_id uuid default auth.uid();
alter table public.albums add column if not exists created_at timestamptz not null default now();
alter table public.albums add column if not exists updated_at timestamptz not null default now();
alter table public.albums alter column user_id set default auth.uid();
alter table public.albums alter column created_at set default now();
alter table public.albums alter column updated_at set default now();

alter table public.media add column if not exists author_name text;
alter table public.media add column if not exists caption text;
alter table public.media add column if not exists width integer;
alter table public.media add column if not exists height integer;
alter table public.media add column if not exists size_bytes bigint;
alter table public.media add column if not exists deleted_at timestamptz;
alter table public.media add column if not exists created_at timestamptz not null default now();
alter table public.media add column if not exists updated_at timestamptz not null default now();
alter table public.media alter column user_id set default auth.uid();
alter table public.media alter column created_at set default now();
alter table public.media alter column updated_at set default now();

alter table public.comments add column if not exists author_name text;
alter table public.comments add column if not exists created_at timestamptz not null default now();
alter table public.comments alter column user_id set default auth.uid();
alter table public.comments alter column created_at set default now();

alter table public.favorites alter column user_id set default auth.uid();
alter table public.favorites alter column created_at set default now();

alter table public.reactions alter column user_id set default auth.uid();
alter table public.reactions alter column created_at set default now();

-- Compatibilidad con versiones antiguas que usaban "grupos"
do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'albums' and column_name = 'group_id') then
    execute 'alter table public.albums alter column group_id drop not null';
  end if;
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'media' and column_name = 'group_id') then
    execute 'alter table public.media alter column group_id drop not null';
  end if;
end $$;

-- Perfiles enlazados con auth.users (se borran solos si se elimina la cuenta)
do $$
begin
  if not exists (
    select 1 from pg_constraint c
    where c.conrelid = 'public.profiles'::regclass
      and c.contype = 'f'
      and c.confrelid = 'auth.users'::regclass
  ) then
    begin
      alter table public.profiles
        add constraint profiles_id_fkey foreign key (id)
        references auth.users(id) on delete cascade not valid;
    exception when others then null;
    end;
  end if;
end $$;

-- Validaciones para bases de datos ya existentes (NOT VALID: no rompe datos viejos,
-- pero sí valida todo lo que se inserte o modifique a partir de ahora)
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_bio_ck' and conrelid = 'public.profiles'::regclass) then
    begin alter table public.profiles add constraint profiles_bio_ck check (bio is null or char_length(bio) <= 160) not valid; exception when others then null; end;
  end if;

  if not exists (select 1 from pg_constraint where conname = 'albums_name_ck' and conrelid = 'public.albums'::regclass) then
    begin alter table public.albums add constraint albums_name_ck check (char_length(btrim(name)) between 1 and 80) not valid; exception when others then null; end;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'albums_desc_ck' and conrelid = 'public.albums'::regclass) then
    begin alter table public.albums add constraint albums_desc_ck check (description is null or char_length(description) <= 200) not valid; exception when others then null; end;
  end if;

  if not exists (select 1 from pg_constraint where conname = 'media_kind_ck' and conrelid = 'public.media'::regclass) then
    begin alter table public.media add constraint media_kind_ck check (kind in ('image', 'video')) not valid; exception when others then null; end;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'media_caption_ck' and conrelid = 'public.media'::regclass) then
    begin alter table public.media add constraint media_caption_ck check (caption is null or char_length(caption) <= 500) not valid; exception when others then null; end;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'media_dims_ck' and conrelid = 'public.media'::regclass) then
    begin alter table public.media add constraint media_dims_ck check ((width is null or width > 0) and (height is null or height > 0)) not valid; exception when others then null; end;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'media_size_ck' and conrelid = 'public.media'::regclass) then
    begin alter table public.media add constraint media_size_ck check (size_bytes is null or size_bytes >= 0) not valid; exception when others then null; end;
  end if;

  if not exists (select 1 from pg_constraint where conname = 'comments_body_ck' and conrelid = 'public.comments'::regclass) then
    begin alter table public.comments add constraint comments_body_ck check (char_length(btrim(body)) between 1 and 500) not valid; exception when others then null; end;
  end if;

  if not exists (select 1 from pg_constraint where conname = 'reactions_emoji_ck' and conrelid = 'public.reactions'::regclass) then
    begin alter table public.reactions add constraint reactions_emoji_ck check (char_length(emoji) between 1 and 16) not valid; exception when others then null; end;
  end if;
end $$;

-- ============================================================================
-- 3) FUNCIONES Y DISPARADORES (triggers)
-- ============================================================================

-- Nombre visible del usuario que inició sesión (servidor, no se puede falsificar)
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

-- Comentarios: rellena user_id y author_name en el servidor
create or replace function public.set_author()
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
    new.user_id := v_uid;
    new.author_name := coalesce(public.display_name_of(v_uid), 'alguien');
  else
    new.author_name := coalesce(nullif(btrim(new.author_name), ''), 'alguien');
  end if;
  return new;
end;
$$;

-- Medios: autor, validación de álbum, campos protegidos y updated_at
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

  -- UPDATE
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

-- Álbumes: dueño, nombre limpio y updated_at
create or replace function public.albums_before()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null then new.user_id := auth.uid(); end if;
    new.created_at := coalesce(new.created_at, now());
  else
    if auth.uid() is not null then new.user_id := old.user_id; end if;
    new.created_at := old.created_at;
  end if;
  new.name := btrim(coalesce(new.name, ''));
  new.updated_at := now();
  return new;
end;
$$;

-- Perfiles: id propio, created_at y updated_at
create or replace function public.profiles_before()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null then new.id := auth.uid(); end if;
    new.created_at := coalesce(new.created_at, now());
  else
    new.id := old.id;
    new.created_at := old.created_at;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

-- Lista de nombres visibles (para mostrar autores sin exponer auth.users)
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

-- Actualiza el nombre visible en todo lo que ya subió/comentó el usuario actual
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

-- Sincroniza automáticamente el nombre cuando cambia en auth.users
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

-- Borra de la papelera lo que lleve más de N días (devuelve las rutas a borrar del bucket)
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

-- --- Triggers -----------------------------------------------------------------

drop trigger if exists media_author on public.media; -- trigger antiguo
drop trigger if exists media_before_ins_upd on public.media;
create trigger media_before_ins_upd
  before insert or update on public.media
  for each row execute function public.media_before();

drop trigger if exists albums_before_ins_upd on public.albums;
create trigger albums_before_ins_upd
  before insert or update on public.albums
  for each row execute function public.albums_before();

drop trigger if exists profiles_before_ins_upd on public.profiles;
create trigger profiles_before_ins_upd
  before insert or update on public.profiles
  for each row execute function public.profiles_before();

drop trigger if exists comments_author on public.comments;
create trigger comments_author
  before insert on public.comments
  for each row execute function public.set_author();

-- Trigger sobre auth.users (si Supabase no deja crearlo, se ignora sin romper nada)
do $$
begin
  drop trigger if exists on_auth_user_name_sync on auth.users;
  create trigger on_auth_user_name_sync
    after update of raw_user_meta_data, email on auth.users
    for each row execute function public.sync_author_name();
exception when others then null;
end $$;

-- Rellena nombres que falten en registros antiguos
update public.media m
set author_name = coalesce(public.display_name_of(m.user_id), 'alguien')
where m.author_name is null or btrim(m.author_name) = '';

update public.comments c
set author_name = coalesce(public.display_name_of(c.user_id), 'alguien')
where c.author_name is null or btrim(c.author_name) = '';

-- ============================================================================
-- 4) ÍNDICES (rendimiento)
-- ============================================================================

create index if not exists media_created_idx          on public.media (created_at desc);
create index if not exists media_active_created_idx   on public.media (created_at desc) where deleted_at is null;
create index if not exists media_album_idx            on public.media (album_id);
create index if not exists media_album_active_idx     on public.media (album_id, created_at desc) where deleted_at is null;
create index if not exists media_user_created_idx     on public.media (user_id, created_at desc);
create index if not exists media_trash_idx            on public.media (user_id, deleted_at) where deleted_at is not null;
create index if not exists comments_media_idx         on public.comments (media_id);
create index if not exists comments_media_created_idx on public.comments (media_id, created_at);
create index if not exists comments_user_idx          on public.comments (user_id);
create index if not exists reactions_media_idx        on public.reactions (media_id);
create index if not exists favorites_user_idx         on public.favorites (user_id, created_at desc);
create index if not exists albums_user_idx            on public.albums (user_id);
create index if not exists albums_created_idx         on public.albums (created_at desc);

-- ============================================================================
-- 5) SEGURIDAD A NIVEL DE FILA (RLS)
-- ============================================================================

alter table public.profiles  enable row level security;
alter table public.albums    enable row level security;
alter table public.media     enable row level security;
alter table public.comments  enable row level security;
alter table public.favorites enable row level security;
alter table public.reactions enable row level security;

-- Quita cualquier política anterior (incluidas las de versiones viejas)
do $$
declare
  p record;
begin
  for p in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public'
      and tablename in ('profiles', 'albums', 'media', 'comments', 'favorites', 'reactions')
  loop
    execute format('drop policy if exists %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- Perfiles: todos los usuarios con sesión los ven; cada quien edita el suyo
create policy "perfiles ver"    on public.profiles for select to authenticated using (true);
create policy "perfiles crear"  on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "perfiles editar" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Álbumes: todos los ven; solo el dueño los edita o borra
create policy "albumes ver"    on public.albums for select to authenticated using (true);
create policy "albumes crear"  on public.albums for insert to authenticated with check (user_id = (select auth.uid()));
create policy "albumes editar" on public.albums for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "albumes borrar" on public.albums for delete to authenticated using (user_id = (select auth.uid()));

-- Medios: todos ven lo activo; la papelera solo la ve su dueño
create policy "media ver"    on public.media for select to authenticated
  using (deleted_at is null or user_id = (select auth.uid()));
create policy "media subir"  on public.media for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "media editar" on public.media for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "media borrar" on public.media for delete to authenticated
  using (user_id = (select auth.uid()));

-- Comentarios: todos los ven; se crean en medios activos; los borra su autor o el dueño del medio
create policy "comentarios ver"   on public.comments for select to authenticated using (true);
create policy "comentarios crear" on public.comments for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.media m
      where m.id = comments.media_id and m.deleted_at is null
    )
  );
create policy "comentarios borrar" on public.comments for delete to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.media m
      where m.id = comments.media_id and m.user_id = (select auth.uid())
    )
  );

-- Favoritos: privados de cada usuario
create policy "favoritos ver"    on public.favorites for select to authenticated using (user_id = (select auth.uid()));
create policy "favoritos crear"  on public.favorites for insert to authenticated with check (user_id = (select auth.uid()));
create policy "favoritos borrar" on public.favorites for delete to authenticated using (user_id = (select auth.uid()));

-- Reacciones: todos las ven; cada quien gestiona las suyas
create policy "reacciones ver"    on public.reactions for select to authenticated using (true);
create policy "reacciones crear"  on public.reactions for insert to authenticated with check (user_id = (select auth.uid()));
create policy "reacciones borrar" on public.reactions for delete to authenticated using (user_id = (select auth.uid()));

-- ============================================================================
-- 6) PERMISOS POR TABLA Y FUNCIÓN
-- ============================================================================

grant usage on schema public to authenticated;

revoke all on table public.profiles, public.albums, public.media, public.comments, public.favorites, public.reactions from public, anon;

grant select, insert, update          on table public.profiles  to authenticated;
grant select, insert, update, delete  on table public.albums    to authenticated;
grant select, insert, update, delete  on table public.media     to authenticated;
grant select, insert, delete          on table public.comments  to authenticated;
grant select, insert, delete          on table public.favorites to authenticated;
grant select, insert, delete          on table public.reactions to authenticated;

revoke all on function public.display_name_of(uuid)     from public, anon, authenticated;
revoke all on function public.set_author()              from public, anon, authenticated;
revoke all on function public.media_before()            from public, anon, authenticated;
revoke all on function public.albums_before()           from public, anon, authenticated;
revoke all on function public.profiles_before()         from public, anon, authenticated;
revoke all on function public.sync_author_name()        from public, anon, authenticated;

revoke all on function public.user_names()              from public, anon;
grant execute on function public.user_names()           to authenticated;

revoke all on function public.refresh_my_name()         from public, anon;
grant execute on function public.refresh_my_name()      to authenticated;

revoke all on function public.purge_my_trash(integer)   from public, anon;
grant execute on function public.purge_my_trash(integer) to authenticated;

-- ============================================================================
-- 7) ALMACENAMIENTO (bucket «fotos»)
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit)
values ('fotos', 'fotos', false, 52428800)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit;

drop policy if exists "fotos ver"    on storage.objects;
drop policy if exists "fotos subir"  on storage.objects;
drop policy if exists "fotos editar" on storage.objects;
drop policy if exists "fotos borrar" on storage.objects;

create policy "fotos ver" on storage.objects for select to authenticated
  using (bucket_id = 'fotos');

create policy "fotos subir" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'fotos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "fotos editar" on storage.objects for update to authenticated
  using (
    bucket_id = 'fotos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'fotos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "fotos borrar" on storage.objects for delete to authenticated
  using (
    bucket_id = 'fotos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- ============================================================================
-- 8) TIEMPO REAL (Supabase Realtime)
-- ============================================================================

do $$
declare
  t text;
begin
  foreach t in array array['media', 'comments', 'reactions', 'favorites', 'albums', 'profiles'] loop
    begin
      execute format('alter table public.%I replica identity full', t);
    exception when others then null;
    end;
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when others then null;
    end;
  end loop;
end $$;

-- Recarga la caché de la API al terminar
notify pgrst, 'reload schema';

commit;
