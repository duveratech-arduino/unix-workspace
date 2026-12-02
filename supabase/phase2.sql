-- UNIX Workspace · Giai đoạn 2 (Study, Calendar, Notes). Chạy trong Supabase > SQL Editor.
create table if not exists courses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  goal text,
  created_at timestamptz default now()
);
create table if not exists assignments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  course_id uuid references courses on delete cascade,
  title text not null,
  due_date date,
  done boolean not null default false,
  created_at timestamptz default now()
);
create table if not exists exams (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  course_id uuid references courses on delete cascade,
  title text not null,
  exam_date date not null,
  location text,
  created_at timestamptz default now()
);
create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  kind text not null default 'personal' check (kind in ('personal','class','meeting')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  created_at timestamptz default now()
);
create table if not exists notes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null default 'Ghi chú mới',
  body text not null default '',
  tag text,
  updated_at timestamptz default now()
);

alter table courses enable row level security;
alter table assignments enable row level security;
alter table exams enable row level security;
alter table events enable row level security;
alter table notes enable row level security;

drop policy if exists "own courses" on courses;
drop policy if exists "own assignments" on assignments;
drop policy if exists "own exams" on exams;
drop policy if exists "own events" on events;
drop policy if exists "own notes" on notes;
create policy "own courses" on courses for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "own assignments" on assignments for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "own exams" on exams for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "own events" on events for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "own notes" on notes for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
