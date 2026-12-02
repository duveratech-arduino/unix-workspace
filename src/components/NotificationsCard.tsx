"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";
import { loadMembers, memberName, useWorkspace, type Member } from "@/lib/workspace";

export type Notice = {
  id: string; workspace_id: string; sender_id: string | null; recipient_id: string | null;
  title: string; body: string; created_at: string;
};

export default function NotificationsCard() {
  const { ws, userId } = useWorkspace();
  const [items, setItems] = useState<Notice[]>([]);
  const [read, setRead] = useState<Set<string>>(new Set());
  const [members, setMembers] = useState<Member[]>([]);
  const [all, setAll] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const sb = getSupabase();
    const [n, r, m] = await Promise.all([
      sb.from("notifications").select("*").eq("workspace_id", ws.id)
        .or(`recipient_id.is.null,recipient_id.eq.${userId}`)
        .order("created_at", { ascending: false }).limit(30),
      sb.from("notification_reads").select("notification_id").eq("user_id", userId),
      loadMembers(ws.id),
    ]);
    setErr(n.error ? n.error.message : "");
    setItems((n.data ?? []) as Notice[]);
    setRead(new Set(((r.data ?? []) as { notification_id: string }[]).map((x) => x.notification_id)));
    setMembers(m);
  }, [ws.id, userId]);

  useEffect(() => {
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, [load]);

  async function markRead(ids: string[]) {
    if (!ids.length) return;
    await getSupabase().from("notification_reads").upsert(
      ids.map((id) => ({ notification_id: id, user_id: userId })),
      { onConflict: "notification_id,user_id", ignoreDuplicates: true }
    );
    setRead((prev) => new Set([...prev, ...ids]));
  }

  const unread = items.filter((i) => !read.has(i.id));
  const shown = all ? items : items.slice(0, 5);
  const sender = (id: string | null) => (id === userId ? "Bạn" : id ? memberName(members.find((m) => m.user_id === id)) : "Chủ");

  return (
    <div className="card">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">
          Thông báo {unread.length > 0 && <span className="ml-1 rounded-full bg-emerald-500 px-2 py-0.5 text-xs font-bold text-slate-950">{unread.length} mới</span>}
        </h2>
        <div className="flex items-center gap-2">
          {unread.length > 0 && <button className="btn-ghost" onClick={() => markRead(unread.map((i) => i.id))}>Đọc hết</button>}
          {ws.role === "owner" && <Link href="/team" className="text-xs text-emerald-400 hover:text-emerald-300">Gửi thông báo</Link>}
        </div>
      </div>
      {err && <p className="mb-2 text-xs text-red-400">Không tải được thông báo: {err}</p>}
      {!err && items.length === 0 && <p className="text-sm text-slate-400">Chưa có thông báo nào.</p>}
      <div className="space-y-2">
        {shown.map((n) => {
          const isNew = !read.has(n.id);
          return (
            <div key={n.id} className={`rounded-lg border-l-4 bg-slate-950 p-3 ${isNew ? "border-emerald-500" : "border-slate-800"}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className={`text-sm ${isNew ? "font-semibold" : "text-slate-300"}`}>{n.title}</div>
                <span className={`rounded px-2 py-0.5 text-xs ${n.recipient_id ? "bg-sky-500/20 text-sky-300" : "bg-violet-500/20 text-violet-300"}`}>
                  {n.recipient_id ? "Riêng bạn" : "Cả nhóm"}
                </span>
              </div>
              {n.body && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-300">{n.body}</p>}
              <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                <span>{sender(n.sender_id)} · {new Date(n.created_at).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span>
                {isNew && <button className="btn-ghost" onClick={() => markRead([n.id])}>Đã đọc</button>}
              </div>
            </div>
          );
        })}
      </div>
      {items.length > 5 && (
        <button className="btn-ghost mt-2" onClick={() => setAll(!all)}>{all ? "Thu gọn" : `Xem thêm (${items.length - 5})`}</button>
      )}
    </div>
  );
}
