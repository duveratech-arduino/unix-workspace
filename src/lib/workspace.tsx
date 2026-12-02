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
    if (rows.length === 0 && sup) {
      await sb.rpc("create_workspace", { ws_name: "Workspace của tôi" });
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
  if (!ws) {
    return (
      <div className="mx-auto max-w-md p-6">
        <div className="card space-y-3">
          <h1 className="text-lg font-bold">Bạn chưa thuộc workspace nào</h1>
          <p className="text-sm text-slate-400">Nhờ chủ ({SUPER_EMAIL}) thêm email của bạn trong mục Team, rồi bấm Tải lại.</p>
          <div className="flex gap-2">
            <button className="btn" onClick={() => reload()}>Tải lại</button>
            <button className="btn-ghost" onClick={async () => { await getSupabase().auth.signOut(); window.location.href = "/login"; }}>Đăng xuất</button>
          </div>
        </div>
      </div>
    );
  }
  const canManage = ws.role === "owner" || ws.role === "admin";
  return (
    <C.Provider value={{ userId, isSuper, workspaces: list, ws, setWsId, reload, canEdit: ws.role !== "viewer", canManage }}>
      {children}
    </C.Provider>
  );
}
