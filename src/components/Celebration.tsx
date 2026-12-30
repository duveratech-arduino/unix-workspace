"use client";
import { useEffect, useMemo, useState } from "react";
import { getSupabase } from "@/lib/supabase";

const CELEBRATION_ID = "anni-2026-12-12";
const TARGET = Date.parse("2026-12-12T00:00:00+07:00"); // 0h ngày 12/12/2026 giờ Việt Nam
type Row = { id: string; title: string; body: string };

// Nội dung lời chúc nằm trong database (bảng celebrations) và chỉ đọc được đúng người, đúng giờ.
export default function Celebration() {
  const [row, setRow] = useState<Row | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let started = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    const wasBefore = Date.now() < TARGET;
    const preview = new URLSearchParams(window.location.search).has("xemthu");

    const reveal = (r: Row, live: boolean) => {
      setRow(r);
      let seen = false;
      try { seen = localStorage.getItem("celebrate-" + r.id) === "1"; } catch { /* bỏ qua */ }
      if (live || !seen) setOpen(true);
    };
    const attempt = async (live: boolean, tries: number): Promise<void> => {
      const { data } = await getSupabase().from("celebrations").select("id,title,body").eq("id", CELEBRATION_ID).maybeSingle();
      if (cancelled) return;
      if (data) return reveal(data as Row, live);
      if (live && tries < 10) setTimeout(() => attempt(true, tries + 1), 3000); // chờ đồng hồ máy chủ chạy tới 0h
    };
    const tick = () => {
      if (started || Date.now() < TARGET) return;
      started = true;
      if (timer) clearInterval(timer);
      attempt(wasBefore, 0);
    };

    if (preview) { started = true; attempt(true, 0); }
    else { tick(); if (!started) timer = setInterval(tick, 1000); }
    document.addEventListener("visibilitychange", tick);
    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  const particles = useMemo(
    () => Array.from({ length: 70 }, () => ({
      left: Math.random() * 100,
      size: 10 + Math.random() * 20,
      dur: 6 + Math.random() * 9,
      delay: -Math.random() * 14,
      ch: ["❄", "❄", "❄", "❄", "❤", "✨", "🎄"][Math.floor(Math.random() * 7)],
      op: 0.5 + Math.random() * 0.5,
    })),
    []
  );

  function close() {
    setOpen(false);
    try { if (row) localStorage.setItem("celebrate-" + row.id, "1"); } catch { /* bỏ qua */ }
  }

  if (!row) return null;
  const css = `
    @keyframes anni-fall { from { transform: translateY(-10vh) rotate(0deg); } to { transform: translateY(110vh) rotate(360deg); } }
    @keyframes anni-pop { from { transform: scale(.85); opacity: 0; } to { transform: scale(1); opacity: 1; } }
    .anni-p { position: absolute; top: 0; animation: anni-fall linear infinite; pointer-events: none; color: #fff; }
    .anni-p.heart { color: #ff4d6d; }
    .anni-card { animation: anni-pop .6s ease-out both; }
    @media (prefers-reduced-motion: reduce) { .anni-p { display: none; } .anni-card { animation: none; } }
  `;

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} aria-label="Xem lại lời chúc" title="Xem lại lời chúc"
        className="fixed bottom-20 right-4 md:bottom-4 z-40 h-12 w-12 rounded-full bg-red-500 text-xl shadow-lg hover:bg-red-400">🎄</button>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] overflow-hidden bg-gradient-to-b from-red-950/95 via-slate-950/95 to-green-950/95" role="dialog" aria-modal="true" aria-label={row.title}>
      <style>{css}</style>
      {particles.map((p, i) => (
        <span key={i} className={`anni-p ${p.ch === "❤" ? "heart" : ""}`}
          style={{ left: p.left + "%", fontSize: p.size, opacity: p.op, animationDuration: p.dur + "s", animationDelay: p.delay + "s" }}>{p.ch}</span>
      ))}
      <div className="relative flex h-full items-center justify-center p-4">
        <div className="anni-card max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-2xl border-4 border-amber-400 bg-slate-900 shadow-2xl">
          <div className="bg-gradient-to-r from-red-600 via-emerald-600 to-red-600 px-4 py-3 text-center text-sm font-bold tracking-widest text-white">
            🎄 12 · 12 · 2026 🎄
          </div>
          <div className="space-y-4 p-6">
            <h2 className="text-center text-2xl font-bold text-amber-300">{row.title}</h2>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-100">{row.body}</p>
            <button className="w-full rounded-lg bg-red-500 py-2 text-sm font-bold text-white hover:bg-red-400" onClick={close}>Đóng ❤️</button>
          </div>
        </div>
      </div>
    </div>
  );
}
