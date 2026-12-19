-- ============================================================================
--  NUESTRA GALERÍA · MÓDULO DE PERFIL (bio + foto de perfil)
-- ============================================================================
--  Pega este archivo en Supabase → SQL Editor → Run.
--  Es idempotente y se puede repetir. NOTA: schema.sql ya incluye todo esto.
-- ============================================================================

begin;

create table if not exists public.profiles (
  id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  bio text,
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_bio_ck check (bio is null or char_length(bio) <= 160)
);

alter table public.profiles add column if not exists bio text;
alter table public.profiles add column if not exists avatar_path text;
alter table public.profiles add column if not exists created_at timestamptz not null default now();
alter table public.profiles add column if not exists updated_at timestamptz not null default now();
alter table public.profiles alter column id set default auth.uid();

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
end $$;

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

alter table public.profiles enable row level security;

do $$
declare
  p record;
begin
  for p in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
  loop
    execute format('drop policy if exists %I on public.profiles', p.policyname);
  end loop;
end $$;

create policy "perfiles ver"    on public.profiles for select to authenticated using (true);
create policy "perfiles crear"  on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "perfiles editar" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

grant usage on schema public to authenticated;
revoke all on table public.profiles from public, anon;
grant select, insert, update on table public.profiles to authenticated;
revoke all on function public.profiles_before() from public, anon, authenticated;

notify pgrst, 'reload schema';

commit;
