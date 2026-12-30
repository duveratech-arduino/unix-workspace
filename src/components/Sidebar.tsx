"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import { startPresence, stopPresence } from "@/lib/presence";
import { ROLE_LABEL, useWorkspace } from "@/lib/workspace";

const LINKS: [string, string][] = [
  ["/", "Dashboard"],
  ["/projects", "Projects"],
  ["/tasks", "Tasks"],
  ["/study", "Study"],
  ["/calendar", "Calendar"],
  ["/team", "Team"],
  ["/notes", "Notes"],
  ["/focus", "Nhật ký 1 giờ"],
  ["/sandbox", "Sandbox"],
  ["/ai", "AI Assistant"],
  ["/feedback", "Góp ý"],
  ["/admin", "Admin"],
];

export default function Sidebar() {
  const path = usePathname();
  const router = useRouter();
  const { workspaces, ws, setWsId, isSuper, userId } = useWorkspace();
  const [pending, setPending] = useState(0);
  const [newFb, setNewFb] = useState(0);

  // Báo danh "đang online" trong lúc mở web
  useEffect(() => {
    if (!userId) return;
    startPresence(userId);
    return () => stopPresence();
  }, [userId]);

  // Đếm lời mời đang chờ, cập nhật lại mỗi lần chuyển trang
  useEffect(() => {
    let cancelled = false;
    getSupabase()
      .rpc("my_invitations")
      .then(({ data }) => {
        if (!cancelled) setPending(Array.isArray(data) ? data.length : 0);
      });
    return () => { cancelled = true; };
  }, [path]);

  // Chủ web: đếm góp ý mới
  useEffect(() => {
    if (!isSuper) { setNewFb(0); return; }
    let cancelled = false;
    getSupabase()
      .from("feedback")
      .select("id", { count: "exact", head: true })
      .eq("status", "new")
      .then(({ count }) => {
        if (!cancelled) setNewFb(count ?? 0);
      });
    return () => { cancelled = true; };
  }, [path, isSuper]);

  async function logout() {
    stopPresence();
    await getSupabase().auth.signOut();
    router.replace("/login");
  }

  return (
    <aside className="border-b border-slate-800 p-3 md:sticky md:top-0 md:h-screen md:w-56 md:shrink-0 md:border-b-0 md:border-r md:p-4">
      <div className="mb-3 text-lg font-bold md:mb-4">UNIX Workspace</div>
      <select className="input mb-1" value={ws.id} onChange={(e) => setWsId(e.target.value)} aria-label="Chọn workspace">
        {workspaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
      </select>
      <div className="mb-3 text-xs text-slate-400 md:mb-4">Vai trò của bạn: {ROLE_LABEL[ws.role]}</div>
      <nav className="flex gap-1 overflow-x-auto md:flex-col">
        {LINKS.filter(([href]) => href !== "/admin" || isSuper).map(([href, label]) => {
          const on = href === "/" ? path === "/" : path.startsWith(href);
          const dotCount = href === "/team" ? pending : href === "/feedback" && isSuper ? newFb : 0;
          const dotTitle = href === "/team" ? `${dotCount} lời mời đang chờ` : `${dotCount} góp ý mới`;
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center justify-between gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm ${on ? "bg-emerald-500 font-semibold text-slate-950" : "text-slate-300 hover:bg-slate-800"}`}
            >
              <span>{label}</span>
              {dotCount > 0 && (
                <span className="h-2.5 w-2.5 rounded-full bg-red-500" title={dotTitle} aria-label={dotTitle} />
              )}
            </Link>
          );
        })}
        <a
          href="https://lab-hoc.vercel.app"
          target="_blank"
          rel="noopener noreferrer"
          className="whitespace-nowrap rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-slate-800"
        >
          Phòng lab học tập ↗
        </a>
      </nav>
      <button onClick={logout} className="btn-ghost mt-3 md:mt-6">Đăng xuất</button>
    </aside>
  );
}