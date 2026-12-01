"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

const LINKS = [
  ["/", "Dashboard"],
  ["/projects", "Projects"],
  ["/tasks", "Tasks"],
  ["/study", "Study"],
  ["/calendar", "Calendar"],
  ["/team", "Team"],
  ["/notes", "Notes"],
  ["/ai", "AI Assistant"],
];

export default function Sidebar() {
  const path = usePathname();
  const router = useRouter();
  async function logout() {
    await getSupabase().auth.signOut();
    router.replace("/login");
  }
  return (
    <aside className="border-b border-slate-800 p-3 md:sticky md:top-0 md:h-screen md:w-56 md:shrink-0 md:border-b-0 md:border-r md:p-4">
      <div className="mb-3 text-lg font-bold md:mb-6">UNIX Workspace</div>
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
