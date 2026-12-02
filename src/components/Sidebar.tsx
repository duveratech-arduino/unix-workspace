"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import { ROLE_LABEL, useWorkspace } from "@/lib/workspace";

const LINKS = [
  ["/", "Dashboard"],
  ["/projects", "Projects"],
  ["/tasks", "Tasks"],
  ["/study", "Study"],
  ["/calendar", "Calendar"],
  ["/team", "Team"],
  ["/notes", "Notes"],
  ["/ai", "AI Assistant"],
  ["/admin", "Admin"],
];

export default function Sidebar() {
  const path = usePathname();
  const router = useRouter();
  const { workspaces, ws, setWsId } = useWorkspace();
  async function logout() {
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
        {LINKS.map(([href, label]) => {
          const on = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <Link key={href} href={href} className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm ${on ? "bg-emerald-500 font-semibold text-slate-950" : "text-slate-300 hover:bg-slate-800"}`}>
              {label}
            </Link>
          );
        })}
      </nav>
      <button onClick={logout} className="btn-ghost mt-3 md:mt-6">Đăng xuất</button>
    </aside>
  );
}
