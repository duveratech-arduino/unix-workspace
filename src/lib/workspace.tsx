"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getSupabase } from "./supabase";

export const SUPER_EMAIL = "dangvohai2002@gmail.com";
export type Role = "owner" | "admin" | "member" | "viewer";
export const ROLE_LABEL: Record<Role, string> = { owner: "Chủ", admin: "Quản trị", member: "Thành viên", viewer: "Chỉ xem" };
export type Ws = { id: string; name: string; role: Role };
export type Member = { user_id: string; role: Role; profiles: { full_name: string | null; email: string | null } | null };
type Ctx = {
  userId: string; isSuper: boolean; workspaces: Ws[]; ws: Ws; setWsId: (id: string) => void;
  reload: () => Promise<void>; canEdit: boolean; canManage: boolean;
};

const C = createContext<Ctx | null>(null);
export function useWorkspace() {
  const c = useContext(C);
  if (!c) throw new Error("WorkspaceProvider missing");
  return c;
}

export async function loadMembers(wsId: string): Promise<Member[]> {
  const { data } = await getSupabase().from("workspace_members").select("user_id, role, profiles(full_name,email)").eq("workspace_id", wsId);
  return (data ?? []) as unknown as Member[];
}
export const memberName = (m?: Member) => m?.profiles?.full_name || m?.profiles?.email || "—";

type Inv = { id: string; workspace_id: string; workspace_name: string; role: string; invited_by_email: string | null };

// Màn hình cho người chưa thuộc workspace nào: hiện lời mời để Chấp nhận / Từ chối.
function NoWorkspace({ reload }: { reload: () => Promise<void> }) {
  const [invs, setInvs] = useState<Inv[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const { data } = await getSupabase().rpc("my_invitations");
    setInvs((data ?? []) as Inv[]);
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function respond(i: Inv, accept: boolean) {
    setMsg("");
    const { error } = await getSupabase().rpc("respond_invitation", { p_id: i.id, p_accept: accept });
    if (error) return setMsg(error.message);
    if (accept) await reload(); else load();
  }

  return (
    <div className="mx-auto max-w-md p-6">
      <div className="card space-y-3">
        <h1 className="text-lg font-bold">Bạn chưa thuộc workspace nào</h1>

        {loading ? (
          <p className="text-sm text-slate-400">Đang kiểm tra lời mời…</p>
        ) : invs.length > 0 ? (
          <div className="space-y-3">
            <p className="text-sm text-slate-400">Bạn có {invs.length} lời mời tham gia:</p>
            {invs.map((i) => (
              <div key={i.id} className="space-y-2 rounded-lg border border-emerald-700 p-3">
                <div className="text-sm">
                  “<b>{i.workspace_name}</b>” · vai trò <b>{ROLE_LABEL[i.role as Role] ?? i.role}</b>
                  {i.invited_by_email && <div className="truncate text-xs text-slate-400">Người mời: {i.invited_by_email}</div>}
                </div>
                <div className="flex gap-2">
                  <button className="btn" onClick={() => respond(i, true)}>Chấp nhận</button>
                  <button className="btn-ghost" onClick={() => respond(i, false)}>Từ chối</button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400">
            Chưa có lời mời nào và chưa tạo được workspace riêng. Bấm Tải lại để thử lại, hoặc nhờ chủ ({SUPER_EMAIL}) gửi lời mời tới email của bạn trong mục Team.
          </p>
        )}

        {msg && <p className="text-sm text-amber-400">{msg}</p>}
        <div className="flex gap-2">
          <button className="btn" onClick={() => { load(); reload(); }}>Tải lại</button>
          <button className="btn-ghost" onClick={async () => { await getSupabase().auth.signOut(); window.location.href = "/login"; }}>Đăng xuất</button>
        </div>
      </div>
    </div>
  );
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [userId, setUserId] = useState("");
  const [isSuper, setIsSuper] = useState(false);
  const [list, setList] = useState<Ws[]>([]);
  const [id, setId] = useState("");
  const [ready, setReady] = useState(false);

  const reload = useCallback(async () => {
    const sb = getSupabase();
    const { data: u } = await sb.auth.getUser();
    const uid = u.user?.id ?? "";
    const sup = (u.user?.email ?? "").toLowerCase() === SUPER_EMAIL;
    setUserId(uid);
    setIsSuper(sup);
    const query = async () => {
      const { data } = await sb.from("workspace_members").select("role, workspaces(id,name)").eq("user_id", uid);
      return ((data ?? []) as unknown as { role: Role; workspaces: { id: string; name: string } | null }[])
        .filter((r) => r.workspaces)
        .map((r) => ({ id: r.workspaces!.id, name: r.workspaces!.name, role: r.role }));
    };
    let rows = await query();
    if (rows.length === 0) {
      // Ai đăng ký cũng tự có workspace riêng (hàm create_personal_workspace chạy ở database)
      const local = (u.user?.email ?? "").split("@")[0];
      await sb.rpc("create_personal_workspace", { p_name: "Workspace của " + (local || "tôi") });
      rows = await query();
    }
    let saved = "";
    try { saved = localStorage.getItem("uw-ws") ?? ""; } catch { /* bỏ qua */ }
    setList(rows);
    setId((prev) => rows.find((r) => r.id === prev)?.id ?? rows.find((r) => r.id === saved)?.id ?? rows[0]?.id ?? "");
    setReady(true);
  }, []);
  useEffect(() => { reload(); }, [reload]);

  const setWsId = (v: string) => {
    setId(v);
    try { localStorage.setItem("uw-ws", v); } catch { /* bỏ qua */ }
  };
  const ws = list.find((w) => w.id === id);
  if (!ready) return <div className="p-6 text-slate-400">Đang tải workspace…</div>;
  if (!ws) return <NoWorkspace reload={reload} />;
  const canManage = ws.role === "owner" || ws.role === "admin";
  return (
    <C.Provider value={{ userId, isSuper, workspaces: list, ws, setWsId, reload, canEdit: ws.role !== "viewer", canManage }}>
      {children}
    </C.Provider>
  );
}