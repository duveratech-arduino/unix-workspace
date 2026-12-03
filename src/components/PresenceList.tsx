"use client";
import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { memberName, ROLE_LABEL, useWorkspace, type Member } from "@/lib/workspace";

const ONLINE_MINUTES = 2;

function status(last: string | undefined, isMe: boolean): { on: boolean; text: string; mins: number } {
  if (isMe) return { on: true, text: "Online", mins: 0 };
  if (!last) return { on: false, text: "Chưa từng truy cập", mins: Infinity };
  const mins = Math.max(0, Math.floor((Date.now() - new Date(last).getTime()) / 60000));
  if (mins < ONLINE_MINUTES) return { on: true, text: "Online", mins };
  if (mins < 60) return { on: false, text: `Offline · ${mins} phút trước`, mins };
  const h = Math.floor(mins / 60);
  if (h < 24) return { on: false, text: `Offline · ${h} giờ trước`, mins };
  return { on: false, text: `Offline · ${Math.floor(h / 24)} ngày trước`, mins };
}

export default function PresenceList({ members }: { members: Member[] }) {
  const { userId } = useWorkspace();
  const [seen, setSeen] = useState<Record<string, string>>({});
  const ids = members.map((m) => m.user_id).join(",");

  const load = useCallback(async () => {
    if (!ids) return;
    const { data } = await getSupabase().from("presence").select("user_id,last_seen").in("user_id", ids.split(","));
    const o: Record<string, string> = {};
    for (const r of (data ?? []) as { user_id: string; last_seen: string }[]) o[r.user_id] = r.last_seen;
    setSeen(o);
  }, [ids]);

  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]);

  const rows = members
    .map((m) => ({ m, s: status(seen[m.user_id], m.user_id === userId) }))
    .sort((a, b) => Number(b.s.on) - Number(a.s.on) || a.s.mins - b.s.mins);
  const online = rows.filter((r) => r.s.on).length;

  return (
    <div className="card">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">Trạng thái thành viên</h2>
        <span className="text-sm text-slate-400">{online}/{rows.length} đang online</span>
      </div>
      {rows.map(({ m, s }) => (
        <div key={m.user_id} className="flex items-center justify-between gap-2 border-b border-slate-800 py-2 text-sm last:border-0">
          <span className="flex min-w-0 items-center gap-2">
            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${s.on ? "bg-emerald-400" : "bg-slate-600"}`} />
            <span className="truncate">{memberName(m)}{m.user_id === userId && " (bạn)"} <span className="text-xs text-slate-400">· {ROLE_LABEL[m.role]}</span></span>
          </span>
          <span className={s.on ? "text-emerald-400" : "text-slate-400"}>{s.text}</span>
        </div>
      ))}
      <p className="mt-2 text-xs text-slate-500">Online nghĩa là đang mở web và đang xem tab. Đóng tab hoặc chuyển sang tab khác quá {ONLINE_MINUTES} phút sẽ hiện Offline.</p>
    </div>
  );
}
