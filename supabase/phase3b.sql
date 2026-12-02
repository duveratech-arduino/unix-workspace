-- UNIX Workspace · Chỉ dangvohai2002@gmail.com được làm chủ (tạo workspace). Chạy trong Supabase > SQL Editor.

create or replace function is_super() returns boolean
language sql stable as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = 'dangvohai2002@gmail.com'
$$;

-- Người đăng ký mới: chỉ có profile. Chỉ email chủ mới tự có workspace.
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare w uuid;
begin
  insert into profiles (id, full_name, email) values (new.id, split_part(new.email, '@', 1), new.email) on conflict (id) do nothing;
  if lower(new.email) = 'dangvohai2002@gmail.com' then
    insert into workspaces (name, created_by) values ('Workspace của ' || split_part(new.email, '@', 1), new.id) returning id into w;
    insert into workspace_members (workspace_id, user_id, role) values (w, new.id, 'owner');
  end if;
  return new;
end $$;

-- Chỉ chủ mới tạo được workspace mới
create or replace function create_workspace(ws_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare w uuid;
begin
  if auth.uid() is null then raise exception 'Chưa đăng nhập'; end if;
  if not is_super() then raise exception 'Chỉ chủ mới được tạo workspace'; end if;
  insert into workspaces (name, created_by) values (ws_name, auth.uid()) returning id into w;
  insert into workspace_members (workspace_id, user_id, role) values (w, auth.uid(), 'owner');
  return w;
end $$;
