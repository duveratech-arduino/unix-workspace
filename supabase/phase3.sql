-- UNIX Workspace · Giai đoạn 3 (Team, vai trò, phân quyền). Chạy trong Supabase > SQL Editor.
-- Dữ liệu cũ được giữ nguyên: mỗi người dùng cũ tự có 1 workspace riêng chứa dự án và việc của họ.

create table if not exists workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null default auth.uid() references auth.users on delete cascade,
  created_at timestamptz default now()
);

alter table profiles add column if not exists email text;
update profiles p set email = u.email from auth.users u where u.id = p.id and p.email is null;

create table if not exists workspace_members (
  workspace_id uuid not null references workspaces on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','admin','member','viewer')),
  joined_at timestamptz default now(),
  primary key (workspace_id, user_id)
);

-- Tạo workspace riêng cho mỗi người dùng cũ
do $$
declare r record; w uuid;
begin
  for r in select p.id, p.full_name from profiles p
           where not exists (select 1 from workspace_members m where m.user_id = p.id) loop
    insert into workspaces (name, created_by) values ('Workspace của ' || coalesce(r.full_name, 'tôi'), r.id) returning id into w;
    insert into workspace_members (workspace_id, user_id, role) values (w, r.id, 'owner');
  end loop;
end $$;

alter table projects add column if not exists workspace_id uuid references workspaces on delete cascade;
alter table tasks add column if not exists workspace_id uuid references workspaces on delete cascade;
alter table tasks add column if not exists assignee_id uuid references profiles(id) on delete set null;

update projects p set workspace_id = (select m.workspace_id from workspace_members m where m.user_id = p.owner_id and m.role = 'owner' limit 1) where p.workspace_id is null;
update tasks t set workspace_id = (select m.workspace_id from workspace_members m where m.user_id = t.owner_id and m.role = 'owner' limit 1) where t.workspace_id is null;

-- Hàm kiểm tra quyền (security definer để tránh vòng lặp RLS)
create or replace function is_member(ws uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from workspace_members where workspace_id = ws and user_id = auth.uid())
$$;
create or replace function has_role(ws uuid, roles text[]) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from workspace_members where workspace_id = ws and user_id = auth.uid() and role = any(roles))
$$;
create or replace function shares_workspace(other uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from workspace_members a join workspace_members b on a.workspace_id = b.workspace_id
                 where a.user_id = auth.uid() and b.user_id = other)
$$;

alter table workspaces enable row level security;
alter table workspace_members enable row level security;
grant select, insert, update, delete on workspaces, workspace_members to authenticated;

drop policy if exists "ws select" on workspaces;
drop policy if exists "ws update" on workspaces;
drop policy if exists "ws delete" on workspaces;
create policy "ws select" on workspaces for select using (is_member(id));
create policy "ws update" on workspaces for update using (has_role(id, array['owner'])) with check (has_role(id, array['owner']));
create policy "ws delete" on workspaces for delete using (has_role(id, array['owner']));

drop policy if exists "wm select" on workspace_members;
drop policy if exists "wm insert" on workspace_members;
drop policy if exists "wm update" on workspace_members;
drop policy if exists "wm delete" on workspace_members;
create policy "wm select" on workspace_members for select using (is_member(workspace_id));
create policy "wm insert" on workspace_members for insert with check (has_role(workspace_id, array['owner','admin']) and role <> 'owner');
create policy "wm update" on workspace_members for update using (has_role(workspace_id, array['owner','admin']) and role <> 'owner') with check (has_role(workspace_id, array['owner','admin']) and role <> 'owner');
create policy "wm delete" on workspace_members for delete using ((has_role(workspace_id, array['owner','admin']) or user_id = auth.uid()) and role <> 'owner');

drop policy if exists "teammates" on profiles;
create policy "teammates" on profiles for select using (shares_workspace(id));

-- Dự án và việc: theo workspace thay vì theo từng người
drop policy if exists "own projects" on projects;
drop policy if exists "own tasks" on tasks;
drop policy if exists "projects select" on projects;
drop policy if exists "projects insert" on projects;
drop policy if exists "projects update" on projects;
drop policy if exists "projects delete" on projects;
drop policy if exists "tasks select" on tasks;
drop policy if exists "tasks insert" on tasks;
drop policy if exists "tasks update" on tasks;
drop policy if exists "tasks delete" on tasks;
create policy "projects select" on projects for select using (is_member(workspace_id));
create policy "projects insert" on projects for insert with check (has_role(workspace_id, array['owner','admin','member']));
create policy "projects update" on projects for update using (has_role(workspace_id, array['owner','admin','member'])) with check (has_role(workspace_id, array['owner','admin','member']));
create policy "projects delete" on projects for delete using (has_role(workspace_id, array['owner','admin']));
create policy "tasks select" on tasks for select using (is_member(workspace_id));
create policy "tasks insert" on tasks for insert with check (has_role(workspace_id, array['owner','admin','member']));
create policy "tasks update" on tasks for update using (has_role(workspace_id, array['owner','admin','member'])) with check (has_role(workspace_id, array['owner','admin','member']));
create policy "tasks delete" on tasks for delete using (has_role(workspace_id, array['owner','admin','member']));

-- Người dùng mới: tự có profile + workspace riêng
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare w uuid;
begin
  insert into profiles (id, full_name, email) values (new.id, split_part(new.email, '@', 1), new.email) on conflict (id) do nothing;
  insert into workspaces (name, created_by) values ('Workspace của ' || split_part(new.email, '@', 1), new.id) returning id into w;
  insert into workspace_members (workspace_id, user_id, role) values (w, new.id, 'owner');
  return new;
end $$;

create or replace function create_workspace(ws_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare w uuid;
begin
  if auth.uid() is null then raise exception 'Chưa đăng nhập'; end if;
  insert into workspaces (name, created_by) values (ws_name, auth.uid()) returning id into w;
  insert into workspace_members (workspace_id, user_id, role) values (w, auth.uid(), 'owner');
  return w;
end $$;

create or replace function add_member_by_email(ws uuid, member_email text, member_role text) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  if not has_role(ws, array['owner','admin']) then raise exception 'Bạn không có quyền thêm thành viên'; end if;
  if member_role not in ('admin','member','viewer') then raise exception 'Vai trò không hợp lệ'; end if;
  select id into uid from profiles where lower(email) = lower(trim(member_email));
  if uid is null then raise exception 'Chưa có tài khoản với email này. Hãy nhờ họ đăng ký trước.'; end if;
  insert into workspace_members (workspace_id, user_id, role) values (ws, uid, member_role)
  on conflict (workspace_id, user_id) do update set role = excluded.role where workspace_members.role <> 'owner';
end $$;
