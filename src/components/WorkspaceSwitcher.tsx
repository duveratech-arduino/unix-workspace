"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ROLE_LABEL, useWorkspace } from "@/lib/workspace";

// Menu thả xuống chọn workspace (thay cho ô chọn mặc định của trình duyệt).
// Danh sách vẽ ra ngoài thanh bên (portal) để không bị cắt khi thanh bên cuộn.
const hue = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
  return h;
};

function Avatar({ name }: { name: string }) {
  const h = hue(name);
  return (
    <span
      aria-hidden="true"
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold"
      style={{ background: `hsl(${h} 70% 60% / .18)`, color: `hsl(${h} 85% 78%)` }}
    >
      {(name.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}

type Pos = { left: number; width: number; top?: number; bottom?: number; maxH: number };

export default function WorkspaceSwitcher() {
  const { workspaces, ws, setWsId } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<Pos | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);

  const place = useCallback(() => {
    const r = btn.current?.getBoundingClientRect();
    if (!r) return;
    const width = Math.max(r.width, 240);
    const left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8));
    const below = window.innerHeight - r.bottom - 12;
    const above = r.top - 12;
    if (below < 180 && above > below) setPos({ left, width, bottom: window.innerHeight - r.top + 6, maxH: Math.min(320, above) });
    else setPos({ left, width, top: r.bottom + 6, maxH: Math.min(320, below) });
  }, []);

  const close = useCallback((refocus = false) => {
    setOpen(false);
    if (refocus) btn.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    place();
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (btn.current?.contains(t) || pop.current?.contains(t)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(true); };
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, place, close]);

  // Mở ra thì đưa con trỏ vào mục đang chọn để dùng được bằng bàn phím
  useEffect(() => {
    if (!open || !pos) return;
    const i = Math.max(0, workspaces.findIndex((w) => w.id === ws.id));
    items.current[i]?.focus();
    // chỉ chạy khi vừa mở xong và đã có vị trí
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pos === null]);

  function onListKey(e: React.KeyboardEvent) {
    const list = items.current.filter(Boolean) as HTMLButtonElement[];
    const i = list.indexOf(document.activeElement as HTMLButtonElement);
    let n = -1;
    if (e.key === "ArrowDown") n = (i + 1) % list.length;
    else if (e.key === "ArrowUp") n = (i - 1 + list.length) % list.length;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = list.length - 1;
    if (n >= 0) { e.preventDefault(); list[n]?.focus(); }
  }

  return (
    <>
      <button
        ref={btn}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Chọn workspace"
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => { if (e.key === "ArrowDown" && !open) { e.preventDefault(); setOpen(true); } }}
        className={`flex w-full items-center gap-2.5 rounded-xl border bg-slate-950 px-2.5 py-2 text-left transition-colors hover:border-slate-500 ${open ? "border-emerald-500" : "border-slate-700"}`}
      >
        <Avatar name={ws.name} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-slate-100">{ws.name}</span>
          <span className="block text-xs text-slate-400">Vai trò: {ROLE_LABEL[ws.role]}</span>
        </span>
        <svg
          width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
          className={`shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && pos && typeof document !== "undefined" &&
        createPortal(
          <div
            ref={pop}
            role="listbox"
            aria-label="Chọn workspace"
            onKeyDown={onListKey}
            className="ux-pop fixed z-[80] overflow-y-auto rounded-xl border border-slate-700 bg-slate-900 p-1.5 shadow-2xl"
            style={{ left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom, maxHeight: pos.maxH, boxShadow: "0 24px 48px -12px rgb(0 0 0 / .75)" }}
          >
            <div className="px-2 pb-1.5 pt-1 text-xs font-semibold text-slate-500">Workspace của bạn ({workspaces.length})</div>
            {workspaces.map((w, i) => {
              const on = w.id === ws.id;
              return (
                <button
                  key={w.id}
                  ref={(el) => { items.current[i] = el; }}
                  type="button"
                  role="option"
                  aria-selected={on}
                  onClick={() => { setWsId(w.id); close(true); }}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left outline-none transition-colors ${on ? "bg-emerald-500/15" : "hover:bg-slate-800 focus-visible:bg-slate-800"}`}
                >
                  <Avatar name={w.name} />
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate text-sm font-medium ${on ? "text-emerald-300" : "text-slate-100"}`}>{w.name}</span>
                    <span className="block text-xs text-slate-400">{ROLE_LABEL[w.role]}</span>
                  </span>
                  {on && (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-emerald-300" aria-hidden="true">
                      <path d="M5 12l5 5 9-10" />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
}
