"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

type Mins = { focus: number; slight: number; lost: number };
const WHOLE: Record<string, Mins> = {
  positive: { focus: 60, slight: 0, lost: 0 },
  neutral: { focus: 0, slight: 60, lost: 0 },
  distracted: { focus: 0, slight: 0, lost: 60 },
};

// Nhật ký 1 giờ lưu trong trình duyệt (localStorage), cùng địa chỉ web nên trang chủ đọc được
function read() {
  const sum: Mins = { focus: 0, slight: 0, lost: 0 };
  let count = 0, running = false;
  const add = (m: Mins) => { sum.focus += m.focus || 0; sum.slight += m.slight || 0; sum.lost += m.lost || 0; };
  try {
    const today = new Date().toLocaleDateString("vi-VN");
    const logs = JSON.parse(localStorage.getItem("hourly_focus_logs_v1") || "[]");
    for (const l of logs) if (l.date === today) { add(l.m ?? WHOLE[l.impact] ?? WHOLE.neutral); count++; }
    const t = JSON.parse(localStorage.getItem("hfl.timer") || "null");
    if (t?.run && t.endAt > Date.now()) {
      running = true;
      const acc: Mins = { ...t.fs.acc };
      acc[t.fs.st as keyof Mins] += (Date.now() - t.fs.since) / 1000;
      add({ focus: acc.focus / 60, slight: acc.slight / 60, lost: acc.lost / 60 });
    }
  } catch {}
  return { ...sum, count, running };
}

export default function FocusToday() {
  const [d, setD] = useState<ReturnType<typeof read> | null>(null);
  useEffect(() => {
    const update = () => setD(read());
    update();
    const id = setInterval(update, 15_000);
    window.addEventListener("storage", update); // cập nhật ngay khi tab khác ghi nhật ký
    window.addEventListener("focus", update);
    return () => { clearInterval(id); window.removeEventListener("storage", update); window.removeEventListener("focus", update); };
  }, []);

  const total = d ? d.focus + d.slight + d.lost : 0;
  const score = d && total ? Math.round(((d.focus + d.slight * 0.5) / total) * 100) : 0;
  const R = 42, C = 2 * Math.PI * R;

  return (
    <div className="card flex items-center gap-5">
      <div className="relative h-24 w-24 shrink-0">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle cx="50" cy="50" r={R} fill="none" strokeWidth="9" className="stroke-slate-800" />
          <circle cx="50" cy="50" r={R} fill="none" strokeWidth="9" strokeLinecap="round" className="stroke-emerald-500 transition-[stroke-dashoffset] duration-700" strokeDasharray={C} strokeDashoffset={C * (1 - score / 100)} opacity={score ? 1 : 0} />
        </svg>
        {d?.running && <span className="absolute -inset-1 animate-spin rounded-full border-2 border-transparent border-t-emerald-300 [animation-duration:2.4s] motion-reduce:animate-none" aria-hidden="true" />}
        <div className="absolute inset-0 flex items-center justify-center text-xl font-bold">{total ? score + "%" : "—"}</div>
      </div>
      <div className="min-w-0">
        <h2 className="text-lg font-semibold">Tập trung hôm nay</h2>
        <p className="text-sm text-slate-400">
          {!d ? "Đang đọc nhật ký…" : total ? `🟢 ${Math.round(d.focus)} phút · 🟡 ${Math.round(d.slight)} phút · 🔴 ${Math.round(d.lost)} phút` : "Chưa ghi phiên nào trên trình duyệt này."}
        </p>
        {d && <p className="text-xs text-slate-500">{d.count} dòng nhật ký{d.running ? " · đang chạy một phiên" : ""}</p>}
        <Link href="/focus" className="btn-ghost -ml-2 mt-1 inline-block">Mở Nhật ký 1 giờ</Link>
      </div>
    </div>
  );
}
