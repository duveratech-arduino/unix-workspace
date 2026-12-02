"use client";
import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { memberName, useWorkspace, type Member } from "@/lib/workspace";
import type { Notice } from "./NotificationsCard";

export default function SendNotice({ members }: { members: Member[] }) {
  const { ws, userId } = useWorkspace();
  const [to, setTo] = useState("all");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [msg, setMsg] = useState("");
  const [sent, setSent] = useState<Notice[]>([]);

  const loadSent = useCallback(async () => {
    const { data } = await getSupabase().from("notifications").select("*")
      .eq("workspace_id", ws.id).eq("sender_id", userId).order("created_at", { ascending: false }).limit(10);
    setSent((data ?? []) as Notice[]);
  }, [ws.id, userId]);
  useEffect(() => { loadSent(); }, [loadSent]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const { error } = await getSupabase().from("notifications").insert({
      workspace_id: ws.id, sender_id: userId, recipient_id: to === "all" ? null : to,
      title: title.trim(), body: body.trim(),
    });
    if (error) return setMsg(error.message);
    setTitle(""); setBody(""); setMsg("Đã gửi thông báo."); loadSent();
  }
  async function remove(id: string) {
    await getSupabase().from("notifications").delete().eq("id", id);
    loadSent();
  }

  const others = members.filter((m) => m.user_id !== userId);
  const label = (n: Notice) => (n.recipient_id ? memberName(members.find((m) => m.user_id === n.recipient_id)) : "Cả nhóm");

  return (
    <div className="card space-y-3">
      <h2 className="font-semibold">Gửi thông báo</h2>
      <form onSubmit={send} className="space-y-2">
        <select className="input" value={to} onChange={(e) => setTo(e.target.value)} aria-label="Người nhận">
          <option value="all">Cả nhóm (mọi thành viên)</option>
          {others.map((m) => <option key={m.user_id} value={m.user_id}>Riêng: {memberName(m)}</option>)}
        </select>
        <input className="input" placeholder="Tiêu đề" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} required />
        <textarea className="input h-24" placeholder="Nội dung (tuỳ chọn)" maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} />
        <div className="flex items-center gap-3">
          <button className="btn">Gửi</button>
          {msg && <span className="text-sm text-amber-400">{msg}</span>}
        </div>
      </form>
      {sent.length > 0 && (
        <div>
          <div className="mb-1 text-xs text-slate-400">Đã gửi gần đây</div>
          {sent.map((n) => (
            <div key={n.id} className="flex items-center justify-between gap-2 border-b border-slate-800 py-2 text-sm last:border-0">
              <span className="min-w-0 flex-1 truncate">{n.title} <span className="text-xs text-slate-400">→ {label(n)}</span></span>
              <button className="btn-ghost" onClick={() => remove(n.id)}>Xoá</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
