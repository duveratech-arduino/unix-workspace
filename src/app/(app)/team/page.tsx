"use client";
import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import Collapsible from "@/components/Collapsible";
import SendNotice from "@/components/SendNotice";
import { loadMembers, memberName, ROLE_LABEL, useWorkspace, type Member, type Role } from "@/lib/workspace";
import type { Task } from "@/lib/types";
import PresenceList from "@/components/PresenceList";

type Invite = { id: string; email: string; role: string; status: "pending" | "accepted" | "rejected"; created_at: string };
type MyInvite = { id: string; workspace_id: string; workspace_name: string; role: string; invited_by_email: string | null; created_at: string };

const INV_STATUS: Record<Invite["status"], { label: string; cls: string }> = {
  pending: { label: "Đang chờ", cls: "bg-amber-500/20 text-amber-300" },
  accepted: { label: "Đã chấp nhận", cls: "bg-emerald-500/20 text-emerald-300" },
  rejected: { label: "Đã từ chối", cls: "bg-red-500/20 text-red-300" },
};

export default function TeamPage() {
  const { ws, userId, isSuper, canManage, setWsId, reload } = useWorkspace();
  const [members, setMembers] = useState<Member[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [sentInv, setSentInv] = useState<Invite[]>([]);
  const [mine, setMine] = useState<MyInvite[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("member");
  const [newWs, setNewWs] = useState("");
  const [msg, setMsg] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [savingName, setSavingName] = useState(false);

  const load = useCallback(async () => {
    const sb = getSupabase();
    setMembers(await loadMembers(ws.id));
    const { data } = await sb.from("tasks").select("*").eq("workspace_id", ws.id);
    setTasks((data ?? []) as Task[]);

    const my = await sb.rpc("my_invitations");
    setMine((my.data ?? []) as MyInvite[]);

    if (canManage) {
      const sent = await sb
        .from("workspace_invitations")
        .select("id,email,role,status,created_at")
        .eq("workspace_id", ws.id)
        .order("created_at", { ascending: false })
        .limit(20);
      setSentInv((sent.data ?? []) as Invite[]);
    } else {
      setSentInv([]);
    }
  }, [ws.id, canManage]);
  useEffect(() => { load(); }, [load]);

  // Đổi workspace thì thoát chế độ sửa tên
  useEffect(() => { setEditingName(false); }, [ws.id]);

  function startRename() {
    setMsg("");
    setNameDraft(ws.name);
    setEditingName(true);
  }

  async function saveRename(e: React.FormEvent) {
    e.preventDefault();
    const name = nameDraft.trim();
    if (!name) return setMsg("Tên nhóm không được để trống.");
    if (name.length > 60) return setMsg("Tên nhóm tối đa 60 ký tự.");
    if (name === ws.name) return setEditingName(false);
    setSavingName(true);
    setMsg("");
    const { error } = await getSupabase().rpc("rename_workspace", { p_ws: ws.id, p_name: name });
    setSavingName(false);
    if (error) return setMsg(error.message);
    const id = ws.id;
    await reload();
    setWsId(id);
    setEditingName(false);
    setMsg("Đã đổi tên nhóm.");
  }

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const { error } = await getSupabase().rpc("invite_member", { p_ws: ws.id, p_email: email, p_role: role });
    if (error) return setMsg(error.message);
    setEmail("");
    setMsg("Đã gửi lời mời. Người nhận sẽ thấy ở trang Team khi đăng nhập và có thể chấp nhận hoặc từ chối.");
    load();
  }
  async function respond(i: MyInvite, accept: boolean) {
    setMsg("");
    const { error } = await getSupabase().rpc("respond_invitation", { p_id: i.id, p_accept: accept });
    if (error) return setMsg(error.message);
    if (accept) {
      await reload();
      setWsId(i.workspace_id);
      setMsg(`Bạn đã tham gia “${i.workspace_name}”.`);
    } else {
      setMsg("Đã từ chối lời mời.");
      load();
    }
  }
  async function deleteInvite(id: string) {
    setMsg("");
    const { error } = await getSupabase().rpc("delete_invitation", { p_id: id });
    if (error) return setMsg(error.message);
    load();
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
        <h1 className="text-2xl font-bold">Thành viên</h1>
        {editingName ? (
          <form onSubmit={saveRename} className="mt-2 flex flex-col gap-2 md:flex-row">
            <input
              className="input md:max-w-sm"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              maxLength={60}
              autoFocus
              required
            />
            <div className="flex gap-2">
              <button className="btn whitespace-nowrap" disabled={savingName}>{savingName ? "Đang lưu…" : "Lưu"}</button>
              <button type="button" className="btn-ghost whitespace-nowrap" onClick={() => setEditingName(false)}>Huỷ</button>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-400">
            <span>{ws.name} · {members.length} thành viên</span>
            {canManage && (
              <button type="button" className="btn-ghost px-2 py-1 text-xs" onClick={startRename}>
                ✎ Đổi tên
              </button>
            )}
          </div>
        )}
      </div>

      {mine.length > 0 && (
        <div className="card space-y-3 border-emerald-700">
          <h2 className="font-semibold">Lời mời dành cho bạn ({mine.length})</h2>
          {mine.map((i) => (
            <div key={i.id} className="flex flex-wrap items-center gap-3 border-t border-slate-800 pt-3 first:border-0 first:pt-0">
              <div className="min-w-0 flex-1 text-sm">
                <div>Tham gia “<b>{i.workspace_name}</b>” với vai trò <b>{ROLE_LABEL[i.role as Role] ?? i.role}</b></div>
                {i.invited_by_email && <div className="truncate text-xs text-slate-400">Người mời: {i.invited_by_email}</div>}
              </div>
              <button className="btn" onClick={() => respond(i, true)}>Chấp nhận</button>
              <button className="btn-ghost" onClick={() => respond(i, false)}>Từ chối</button>
            </div>
          ))}
        </div>
      )}

      {canManage && (
        <form onSubmit={invite} className="card flex flex-col gap-2 md:flex-row">
          <input className="input" type="email" placeholder="Email người cần mời" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <select className="input md:w-44" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="admin">Quản trị</option>
            <option value="member">Thành viên</option>
            <option value="viewer">Chỉ xem</option>
          </select>
          <button className="btn whitespace-nowrap">Gửi lời mời</button>
        </form>
      )}
      {msg && <p className="text-sm text-amber-400">{msg}</p>}

      {canManage && sentInv.length > 0 && (
        <div className="card">
          <h2 className="mb-2 font-semibold">Lời mời đã gửi</h2>
          <Collapsible maxHeight={240}>
          {sentInv.map((i) => (
            <div key={i.id} className="flex flex-wrap items-center gap-2 border-b border-slate-800 py-2 text-sm last:border-0">
              <span className="min-w-0 flex-1 truncate">
                {i.email}
                <span className="ml-2 text-xs text-slate-400">{ROLE_LABEL[i.role as Role] ?? i.role}</span>
              </span>
              <span className={`rounded px-2 py-0.5 text-xs ${INV_STATUS[i.status].cls}`}>{INV_STATUS[i.status].label}</span>
              <button className="btn-ghost" onClick={() => deleteInvite(i.id)}>{i.status === "pending" ? "Huỷ" : "Xoá"}</button>
            </div>
          ))}
          </Collapsible>
        </div>
      )}

      {ws.role === "owner" && <SendNotice members={members} />}

      {canManage && <PresenceList members={members} />}
      <div className="grid gap-3 md:grid-cols-2">
        {members.map((m) => {
          const mineTasks = tasks.filter((t) => t.assignee_id === m.user_id);
          const done = mineTasks.filter((t) => t.status === "done").length;
          const late = mineTasks.filter((t) => t.status !== "done" && t.due_date && t.due_date < today).length;
          const v = mineTasks.length ? Math.round((done / mineTasks.length) * 100) : 0;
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
                <span>{done}/{mineTasks.length} việc xong · {v}%</span>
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