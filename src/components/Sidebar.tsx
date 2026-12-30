"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import { startPresence, stopPresence } from "@/lib/presence";
import { ROLE_LABEL, useWorkspace } from "@/lib/workspace";

type Item = { href: string; label: string };
type Group = { label: string; short: string; icon: string; items: Item[] };

const LAB_URL = "https://lab-hoc.vercel.app";

const GROUPS: Group[] = [
  { label: "Hôm nay", short: "Hôm nay", icon: "M3 11l9-8 9 8M5 10v10h14V10", items: [{ href: "/", label: "Hôm nay" }] },
  { label: "Công việc", short: "Công việc", icon: "M4 6h16M4 12h16M4 18h10", items: [
    { href: "/projects", label: "Dự án" },
    { href: "/tasks", label: "Việc cần làm" },
    { href: "/sandbox", label: "Tệp chung" },
  ] },
  { label: "Học tập", short: "Học tập", icon: "M3 5h7a2 2 0 012 2v12a2 2 0 00-2-2H3zM21 5h-7a2 2 0 00-2 2v12a2 2 0 012-2h7z", items: [
    { href: "/study", label: "Môn học" },
    { href: "/calendar", label: "Lịch" },
    { href: "/notes", label: "Ghi chú" },
    { href: "/focus", label: "Nhật ký 1 giờ" },
  ] },
  { label: "Nhóm", short: "Nhóm", icon: "M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M16 4a4 4 0 010 7M22 21a7 7 0 00-5-6.7", items: [{ href: "/team", label: "Thành viên" }] },
  { label: "Trợ lý AI", short: "AI", icon: "M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z", items: [{ href: "/ai", label: "Trợ lý AI" }] },
];

const isOn = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href));
const Dot = ({ title }: { title: string }) => (
  <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-red-500" role="img" title={title} aria-label={title} />
);

export default function Sidebar() {
  const path = usePathname();
  const router = useRouter();
  const { workspaces, ws, setWsId, isSuper, userId } = useWorkspace();
  const [pending, setPending] = useState(0);
  const [newFb, setNewFb] = useState(0);
  const [menu, setMenu] = useState(false);

  useEffect(() => { setMenu(false); }, [path]);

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

  const current = GROUPS.find((g) => g.items.some((i) => isOn(path, i.href)));
  const invite = pending > 0 ? <Dot title={`${pending} lời mời đang chờ`} /> : null;
  const fbDot = newFb > 0 ? <Dot title={`${newFb} góp ý mới`} /> : null;

  const link = (href: string, label: string, extra?: React.ReactNode) => (
    <Link
      key={href}
      href={href}
      aria-current={isOn(path, href) ? "page" : undefined}
      className="nav-link"
    >
      <span>{label}</span>
      {extra}
    </Link>
  );
  const lab = (
    <a href={LAB_URL} target="_blank" rel="noopener noreferrer" className="nav-link">Phòng lab học tập ↗</a>
  );
  const picker = (
    <div>
      <select className="input" value={ws.id} onChange={(e) => setWsId(e.target.value)} aria-label="Chọn workspace">
        {workspaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
      </select>
      <div className="mt-1 text-xs text-slate-400">Vai trò: {ROLE_LABEL[ws.role]}</div>
    </div>
  );
  const account = (
    <div className="space-y-0.5 border-t border-slate-800 pt-2">
      {link("/feedback", "Góp ý", fbDot)}
      {link("/updates", "Cập nhật")}
      {isSuper && link("/admin", "Quản trị")}
      <button onClick={logout} className="nav-link w-full">Đăng xuất</button>
    </div>
  );

  return (
    <>
      {/* Máy tính: thanh bên */}
      <aside className="hidden w-60 shrink-0 flex-col gap-4 overflow-y-auto border-r border-slate-800 bg-slate-900/50 p-4 md:sticky md:top-0 md:flex md:h-screen">
        <div className="text-lg font-bold">UNIX Workspace</div>
        {picker}
        <nav className="flex-1 space-y-4" aria-label="Menu chính">
          {GROUPS.map((g) =>
            g.items.length === 1 ? (
              <div key={g.label}>{link(g.items[0].href, g.label, g.items[0].href === "/team" ? invite : null)}</div>
            ) : (
              <div key={g.label} className="space-y-0.5">
                <div className="px-3 pb-1 text-xs font-semibold text-slate-500">{g.label}</div>
                {g.items.map((i) => link(i.href, i.label))}
                {g.label === "Học tập" && lab}
              </div>
            )
          )}
        </nav>
        {account}
      </aside>

      {/* Điện thoại: thanh trên, mục con và thanh dưới */}
      <header className="border-b border-slate-800 px-4 py-2 md:hidden">
        <div className="flex items-center justify-between">
          <div className="font-bold">UNIX Workspace</div>
          <button className="btn-ghost flex items-center gap-2 py-2 text-sm" onClick={() => setMenu(!menu)} aria-expanded={menu}>
            {menu ? "Đóng" : "Tài khoản"} {fbDot}
          </button>
        </div>
        {menu && <div className="space-y-2 py-2">{picker}{account}</div>}
        {current && current.items.length > 1 && (
          <nav className="mt-1 flex gap-1 overflow-x-auto" aria-label={current.label}>
            {current.items.map((i) => link(i.href, i.label))}
            {current.label === "Học tập" && lab}
          </nav>
        )}
      </header>
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-slate-800 bg-slate-900 pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="Menu chính">
        {GROUPS.map((g) => (
          <Link
            key={g.label}
            href={g.items[0].href}
            aria-current={current === g ? "page" : undefined}
            className={`flex h-14 flex-col items-center justify-center gap-1 text-[11px] ${current === g ? "text-emerald-400" : "text-slate-400"}`}
          >
            <span className="relative">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={g.icon} /></svg>
              {g.items[0].href === "/team" && <span className="absolute -right-2 -top-1">{invite}</span>}
            </span>
            {g.short}
          </Link>
        ))}
      </nav>
    </>
  );
}
