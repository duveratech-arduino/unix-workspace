-- UNIX Workspace · Trạng thái online/offline. Chạy trong Supabase > SQL Editor.
create table if not exists presence (
  user_id uuid primary key references profiles(id) on delete cascade,
  last_seen timestamptz not null default now()
);
alter table presence enable row level security;
grant select on presence to authenticated;  -- ghi dữ liệu chỉ qua hàm touch_presence()

-- Mỗi người thấy trạng thái của chính mình. Chủ/Quản trị thấy trạng thái thành viên trong workspace của mình.
create or replace function can_see_presence(target uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select target = auth.uid() or exists (
    select 1 from workspace_members me join workspace_members them on me.workspace_id = them.workspace_id
    where me.user_id = auth.uid() and me.role in ('owner','admin') and them.user_id = target)
$$;

drop policy if exists "presence select" on presence;
create policy "presence select" on presence for select using (can_see_presence(user_id));

-- Ghi giờ theo đồng hồ máy chủ để không lệch giờ giữa các máy
create or replace function touch_presence() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  insert into presence (user_id, last_seen) values (auth.uid(), now())
  on conflict (user_id) do update set last_seen = now();
end $$;
