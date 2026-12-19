-- ============================================================================
--  NUESTRA GALERÍA · MÓDULO SOCIAL (favoritos, reacciones y perfiles)
-- ============================================================================
--  Pega este archivo en Supabase → SQL Editor → Run.
--  Es idempotente y se puede repetir. NOTA: si ejecutas schema.sql (el
--  instalador completo), ya incluye todo esto; este archivo sirve para
--  actualizar una base antigua sin tocar el resto.
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1) TABLAS
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  bio text,
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_bio_ck check (bio is null or char_length(bio) <= 160)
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

-- Columnas que pueden faltar en instalaciones antiguas
alter table public.profiles add column if not exists bio text;
alter table public.profiles add column if not exists avatar_path text;
alter table public.profiles add column if not exists created_at timestamptz not null default now();
alter table public.profiles add column if not exists updated_at timestamptz not null default now();
alter table public.profiles alter column id set default auth.uid();
alter table public.favorites alter column user_id set default auth.uid();
alter table public.favorites alter column created_at set default now();
alter table public.reactions alter column user_id set default auth.uid();
alter table public.reactions alter column created_at set default now();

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

  if not exists (select 1 from pg_constraint where conname = 'profiles_bio_ck' and conrelid = 'public.profiles'::regclass) then
    begin alter table public.profiles add constraint profiles_bio_ck check (bio is null or char_length(bio) <= 160) not valid; exception when others then null; end;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'reactions_emoji_ck' and conrelid = 'public.reactions'::regclass) then
    begin alter table public.reactions add constraint reactions_emoji_ck check (char_length(emoji) between 1 and 16) not valid; exception when others then null; end;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 2) TRIGGER DE PERFILES (updated_at automático y protección del id)
-- ---------------------------------------------------------------------------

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

drop trigger if exists profiles_before_ins_upd on public.profiles;
create trigger profiles_before_ins_upd
  before insert or update on public.profiles
  for each row execute function public.profiles_before();

-- ---------------------------------------------------------------------------
-- 3) ÍNDICES
-- ---------------------------------------------------------------------------

create index if not exists reactions_media_idx on public.reactions (media_id);
create index if not exists favorites_user_idx  on public.favorites (user_id, created_at desc);
create index if not exists favorites_media_idx on public.favorites (media_id);

-- ---------------------------------------------------------------------------
-- 4) SEGURIDAD RLS
-- ---------------------------------------------------------------------------

alter table public.profiles  enable row level security;
alter table public.favorites enable row level security;
alter table public.reactions enable row level security;

do $$
declare
  p record;
begin
  for p in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public'
      and tablename in ('profiles', 'favorites', 'reactions')
  loop
    execute format('drop policy if exists %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

create policy "perfiles ver"    on public.profiles for select to authenticated using (true);
create policy "perfiles crear"  on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "perfiles editar" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "favoritos ver"    on public.favorites for select to authenticated using (user_id = (select auth.uid()));
create policy "favoritos crear"  on public.favorites for insert to authenticated with check (user_id = (select auth.uid()));
create policy "favoritos borrar" on public.favorites for delete to authenticated using (user_id = (select auth.uid()));

create policy "reacciones ver"    on public.reactions for select to authenticated using (true);
create policy "reacciones crear"  on public.reactions for insert to authenticated with check (user_id = (select auth.uid()));
create policy "reacciones borrar" on public.reactions for delete to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- 5) PERMISOS
-- ---------------------------------------------------------------------------

grant usage on schema public to authenticated;
revoke all on table public.profiles, public.favorites, public.reactions from public, anon;

grant select, insert, update on table public.profiles  to authenticated;
grant select, insert, delete on table public.favorites to authenticated;
grant select, insert, delete on table public.reactions to authenticated;

revoke all on function public.profiles_before() from public, anon, authenticated;

notify pgrst, 'reload schema';

commit;
