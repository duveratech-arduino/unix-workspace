"use client";
import { useState } from "react";
import { UPDATES } from "@/lib/updates";

// Ngày theo giờ máy người dùng (không dùng toISOString vì bị lệch múi giờ)
function localToday() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export default function UpdatesCard() {
  const [showAll, setShowAll] = useState(false);
  const today = localToday();

  const todayItems = UPDATES.filter((u) => u.date === today);
  const latestDate = UPDATES[0]?.date;
  const items = todayItems.length > 0 ? todayItems : UPDATES.filter((u) => u.date === latestDate);
  const older = UPDATES.filter((u) => !items.includes(u));

  if (UPDATES.length === 0) return null;

  const Row = ({ u }: { u: (typeof UPDATES)[number] }) => (
    <div className="flex gap-3 border-b border-slate-800 py-2 text-sm last:border-0">
      <span className="h-fit whitespace-nowrap rounded bg-emerald-500/20 px-2 py-0.5 font-mono text-xs text-emerald-300">
        v{u.version}
      </span>
      <div className="min-w-0">
        <div className="font-medium">{u.title}</div>
        <div className="text-xs text-slate-400">{u.detail}</div>
      </div>
    </div>
  );

  return (
    <div className="card">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">
          {todayItems.length > 0 ? "Cập nhật hôm nay" : "Cập nhật gần nhất"}
        </h2>
        <span className="text-xs text-slate-500">
          {todayItems.length > 0 ? today : items[0]?.date} · bản mới nhất v{UPDATES[0].version}
        </span>
      </div>

      {items.map((u) => <Row key={u.version} u={u} />)}

      {older.length > 0 && (
        <>
          <button type="button" className="btn-ghost mt-2 px-2 py-1 text-xs" onClick={() => setShowAll(!showAll)}>
            {showAll ? "Ẩn các bản trước" : `Xem các bản trước (${older.length})`}
          </button>
          {showAll && (
            <div className="mt-1">
              {older.map((u) => (
                <div key={u.version}>
                  <Row u={u} />
                  <div className="-mt-1 pb-1 pl-1 text-[11px] text-slate-600">{u.date}</div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}