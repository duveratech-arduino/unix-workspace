-- UNIX Workspace · Thông báo (cá nhân hoặc cả nhóm, chỉ Chủ được gửi). Chạy trong Supabase > SQL Editor.
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces on delete cascade,
  sender_id uuid default auth.uid() references profiles(id) on delete set null,
  recipient_id uuid references profiles(id) on delete cascade,  -- null = cả nhóm
  title text not null check (char_length(title) <= 120),
  body text not null default '' check (char_length(body) <= 2000),
  created_at timestamptz default now()
);

create table if not exists notification_reads (
  notification_id uuid not null references notifications on delete cascade,
  user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
  read_at timestamptz default now(),
  primary key (notification_id, user_id)
);

alter table notifications enable row level security;
alter table notification_reads enable row level security;
grant select, insert, delete on notifications, notification_reads to authenticated;

drop policy if exists "notif select" on notifications;
drop policy if exists "notif insert" on notifications;
drop policy if exists "notif delete" on notifications;
create policy "notif select" on notifications for select
  using (is_member(workspace_id) and (recipient_id is null or recipient_id = auth.uid() or sender_id = auth.uid()));
create policy "notif insert" on notifications for insert
  with check (
    has_role(workspace_id, array['owner']) and sender_id = auth.uid()
    and (recipient_id is null or exists (
      select 1 from workspace_members m where m.workspace_id = notifications.workspace_id and m.user_id = notifications.recipient_id))
  );
create policy "notif delete" on notifications for delete using (has_role(workspace_id, array['owner']));

drop policy if exists "reads select" on notification_reads;
drop policy if exists "reads insert" on notification_reads;
drop policy if exists "reads delete" on notification_reads;
create policy "reads select" on notification_reads for select using (user_id = auth.uid());
create policy "reads insert" on notification_reads for insert with check (user_id = auth.uid());
create policy "reads delete" on notification_reads for delete using (user_id = auth.uid());
