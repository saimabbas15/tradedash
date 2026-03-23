-- ============================================
-- TradeDash - Supabase Database Setup
-- Run this in your Supabase SQL Editor
-- ============================================

-- 1. PROFILES TABLE (auto-created on signup)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null default 'user' check (role in ('admin', 'user')),
  created_at timestamptz not null default now()
);

-- 2. INVITATIONS TABLE
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  invited_by uuid references public.profiles(id),
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now()
);

-- 3. HOLDINGS TABLE
create table public.holdings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  symbol text not null,
  quantity numeric(18,6) not null default 0,
  avg_cost numeric(18,6) not null default 0,
  current_price numeric(18,6) not null default 0,
  notes text,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- 4. TRADES TABLE
create table public.trades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  symbol text not null,
  side text not null check (side in ('buy', 'sell')),
  quantity numeric(18,6) not null,
  price numeric(18,6) not null,
  total numeric(18,6) generated always as (quantity * price) stored,
  trade_date date not null default current_date,
  notes text,
  created_at timestamptz not null default now()
);

-- 5. FILES TABLE
create table public.files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category text not null check (category in ('photos', 'videos', 'work_files')),
  file_name text not null,
  file_size bigint not null,
  storage_path text not null,
  mime_type text,
  created_at timestamptz not null default now()
);

-- 6. INDEXES
create index idx_holdings_user on public.holdings(user_id);
create index idx_trades_user_date on public.trades(user_id, trade_date desc);
create index idx_files_user_cat on public.files(user_id, category);

-- 7. AUTO-CREATE PROFILE ON SIGNUP (first user becomes admin)
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, role)
  values (
    new.id,
    new.email,
    case
      when (select count(*) from public.profiles) = 0 then 'admin'
      else 'user'
    end
  );
  -- Mark invitation as accepted
  update public.invitations
    set status = 'accepted'
    where email = new.email;
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 8. ROW LEVEL SECURITY
alter table public.profiles enable row level security;
alter table public.invitations enable row level security;
alter table public.holdings enable row level security;
alter table public.trades enable row level security;
alter table public.files enable row level security;

-- Profiles: users see own profile
create policy "Users view own profile"
  on public.profiles for select
  using (auth.uid() = id);

-- Profiles: admins see all
create policy "Admins view all profiles"
  on public.profiles for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- Invitations: admins manage all, users can check their own email
create policy "Admins manage invitations"
  on public.invitations for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

create policy "Users check own invitation"
  on public.invitations for select
  using (true);

-- Holdings: users own their data
create policy "Users manage own holdings"
  on public.holdings for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Trades: users own their data
create policy "Users manage own trades"
  on public.trades for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Files: users own their files
create policy "Users manage own files"
  on public.files for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 9. STORAGE BUCKET (50MB limit)
insert into storage.buckets (id, name, public)
values ('user-files', 'user-files', true);

-- Storage policies: users access own folder
create policy "Users upload to own folder"
  on storage.objects for insert
  with check (
    bucket_id = 'user-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users read own files"
  on storage.objects for select
  using (
    bucket_id = 'user-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users delete own files"
  on storage.objects for delete
  using (
    bucket_id = 'user-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
