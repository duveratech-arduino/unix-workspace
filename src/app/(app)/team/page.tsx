"use client";
import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { loadMembers, memberName, ROLE_LABEL, useWorkspace, type Member, type Role } from "@/lib/workspace";
import type { Task } from "@/lib/types";

export default function TeamPage() {
  const { ws, userId, isSuper, canManage, setWsId, reload } = useWorkspace();
  const [members, setMembers] = useState<Member[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("member");
  const [newWs, setNewWs] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    setMembers(await loadMembers(ws.id));
    const { data } = await getSupabase().from("tasks").select("*").eq("workspace_id", ws.id);
    setTasks((data ?? []) as Task[]);
  }, [ws.id]);
  useEffect(() => { load(); }, [load]);

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const { error } = await getSupabase().rpc("add_member_by_email", { ws: ws.id, member_email: email, member_role: role });
    if (error) return setMsg(error.message);
    setEmail(""); setMsg("Đã thêm thành viên."); load();
  }
  async function changeRole(uid: string, r: string) {
    await getSupabase().from("workspace_members").update({ role: r }).eq("workspace_id", ws.id).eq("user_id", uid);
    load();
  }
  async function remove(uid: string) {
    if (!confirm(uid === userId ? "Rời khỏi workspace này?" : "Xoá thành viên này khỏi workspace?")) return;
    await getSupabase().from("workspace_members").delete().eq("workspace_id", ws.id).eq("user_id", uid);
    if (uid === userId) await reload(); else load();
  }
  async function createWs(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const { data, error } = await getSupabase().rpc("create_workspace", { ws_name: newWs.trim() });
    if (error) return setMsg(error.message);
    setNewWs("");
    await reload();
    setWsId(data as string);
  }

  async function deleteWs() {
    const t = prompt(`Xoá workspace "${ws.name}" sẽ xoá toàn bộ dự án và việc trong đó, không khôi phục được. Gõ đúng tên workspace để xác nhận:`);
    if (t !== ws.name) return;
    const { data, error } = await getSupabase().from("workspaces").delete().eq("id", ws.id).select();
    if (error) return setMsg(error.message);
    if (!data || data.length === 0) return setMsg("Không xoá được workspace này.");
    await reload();
  }

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Team</h1>
        <p className="text-sm text-slate-400">{ws.name} · {members.length} thành viên</p>
      </div>

      {canManage && (
        <form onSubmit={invite} className="card flex flex-col gap-2 md:flex-row">
          <input className="input" type="email" placeholder="Email người cần thêm (họ phải đăng ký trước)" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <select className="input md:w-44" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="admin">Quản trị</option>
            <option value="member">Thành viên</option>
            <option value="viewer">Chỉ xem</option>
          </select>
          <button className="btn whitespace-nowrap">Thêm thành viên</button>
        </form>
      )}
      {msg && <p className="text-sm text-amber-400">{msg}</p>}

      <div className="grid gap-3 md:grid-cols-2">
        {members.map((m) => {
          const mine = tasks.filter((t) => t.assignee_id === m.user_id);
          const done = mine.filter((t) => t.status === "done").length;
          const late = mine.filter((t) => t.status !== "done" && t.due_date && t.due_date < today).length;
          const v = mine.length ? Math.round((done / mine.length) * 100) : 0;
          return (
            <div key={m.user_id} className="card">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate font-semibold">{memberName(m)}{m.user_id === userId && " (bạn)"}</div>
                  <div className="truncate text-xs text-slate-400">{m.profiles?.email}</div>
                </div>
                {canManage && m.role !== "owner" ? (
                  <select className="input w-32" value={m.role} onChange={(e) => changeRole(m.user_id, e.target.value)}>
                    {(["admin", "member", "viewer"] as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                  </select>
                ) : (
                  <span className="rounded bg-slate-800 px-2 py-1 text-xs">{ROLE_LABEL[m.role]}</span>
                )}
              </div>
              <div className="mt-3 h-2 rounded bg-slate-800"><div className="h-2 rounded bg-emerald-500" style={{ width: v + "%" }} /></div>
              <div className="mt-1 flex justify-between text-xs text-slate-400">
                <span>{done}/{mine.length} việc xong · {v}%</span>
                <span className={late ? "text-red-400" : ""}>{late} trễ hạn</span>
              </div>
              {m.role !== "owner" && (canManage || m.user_id === userId) && (
                <button className="btn-ghost mt-2" onClick={() => remove(m.user_id)}>{m.user_id === userId ? "Rời workspace" : "Xoá khỏi workspace"}</button>
              )}
            </div>
          );
        })}
      </div>

      {isSuper && (
        <form onSubmit={createWs} className="card flex flex-col gap-2 md:flex-row">
          <input className="input" placeholder="Tên workspace mới (vd: Nhóm đồ án)" value={newWs} onChange={(e) => setNewWs(e.target.value)} required />
          <button className="btn whitespace-nowrap">Tạo workspace</button>
        </form>
      )}

      {ws.role === "owner" && (
        <div className="card flex items-center justify-between gap-3 border-red-900">
          <div className="text-sm">
            <div className="font-semibold text-red-400">Xoá workspace</div>
            <div className="text-slate-400">Xoá toàn bộ dự án, việc và thành viên của “{ws.name}”.</div>
          </div>
          <button className="rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-400" onClick={deleteWs}>Xoá</button>
        </div>
      )}
    </div>
  );
}
