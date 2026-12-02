"use client";
import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { useWorkspace } from "@/lib/workspace";

type Ws = { id: string; name: string };

export default function AdminAddMember() {
  const { userId, isSuper, reload } = useWorkspace();
  const [list, setList] = useState<Ws[]>([]);
  const [wsId, setWsId] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("member");
  const [msg, setMsg] = useState("");
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data } = await getSupabase()
      .from("workspaces")
      .select("id,name")
      .eq("created_by", userId)
      .order("created_at", { ascending: false });
    const rows = (data ?? []) as Ws[];
    setList(rows);
    setWsId((cur) => cur || rows[0]?.id || "");
  }, [userId]);
  useEffect(() => { if (isSuper) load(); }, [isSuper, load]);

  if (!isSuper) return null;

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setBusy(true);
    const { error } = await getSupabase().rpc("admin_add_member", {
      p_ws: wsId,
      p_email: email.trim(),
      p_role: role,
    });
    setBusy(false);
    if (error) { setOk(false); return setMsg(error.message); }
    setOk(true);
    setMsg(`Đã thêm ${email.trim()} vào nhóm.`);
    setEmail("");
    reload();
  }

  return (
    <form onSubmit={add} className="card space-y-3">
      <div>
        <h2 className="font-semibold">Thêm thành viên trực tiếp</h2>
        <p className="text-xs text-slate-400">
          Chỉ chủ web thấy. Thêm thẳng vào nhóm do bạn tạo, người được thêm không cần bấm Chấp nhận. Tài khoản phải đã đăng ký.
        </p>
      </div>
      {list.length === 0 ? (
        <p className="text-sm text-slate-400">Bạn chưa tạo nhóm nào. Tạo nhóm ở trang Team trước.</p>
      ) : (
        <div className="flex flex-col gap-2 md:flex-row">
          <select className="input md:w-56" value={wsId} onChange={(e) => setWsId(e.target.value)}>
            {list.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
          <input className="input" type="email" placeholder="Email người cần thêm" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <select className="input md:w-40" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="admin">Quản trị</option>
            <option value="member">Thành viên</option>
            <option value="viewer">Chỉ xem</option>
          </select>
          <button className="btn whitespace-nowrap" disabled={busy || !wsId}>{busy ? "Đang thêm…" : "Thêm vào nhóm"}</button>
        </div>
      )}
      {msg && <p className={`text-sm ${ok ? "text-emerald-400" : "text-amber-400"}`}>{msg}</p>}
    </form>
  );
}