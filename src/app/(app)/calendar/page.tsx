"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import type { EventRow, Task } from "@/lib/types";

type Kind = "task" | "assign" | "exam" | "event";
type Item = { date: string; label: string; kind: Kind };
const COLOR: Record<Kind, string> = {
  task: "bg-sky-500/20 text-sky-300",
  assign: "bg-violet-500/20 text-violet-300",
  exam: "bg-red-500/20 text-red-300",
  event: "bg-emerald-500/20 text-emerald-300",
};
const KIND_LABEL = { personal: "Cá nhân", class: "Lịch học", meeting: "Họp" };
const ld = (d: Date) => d.toLocaleDateString("sv-SE");
const hm = (iso: string) => new Date(iso).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
const RANK = { high: 0, medium: 1, low: 2 };

export default function CalendarPage() {
  const [cur, setCur] = useState(() => { const d = new Date(); d.setDate(1); return d; });
  const [items, setItems] = useState<Item[]>([]);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [f, setF] = useState({ title: "", kind: "personal", start: "", end: "" });
  const [sel, setSel] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [ef, setEf] = useState({ title: "", kind: "personal", start: "", end: "" });

  const load = useCallback(async () => {
    const sb = getSupabase();
    const [t, a, x, e] = await Promise.all([
      sb.from("tasks").select("*").neq("status", "done").not("due_date", "is", null),
      sb.from("assignments").select("title,due_date").eq("done", false).not("due_date", "is", null),
      sb.from("exams").select("title,exam_date"),
      sb.from("events").select("*").order("starts_at"),
    ]);
    const ts = (t.data ?? []) as Task[];
    const ev = (e.data ?? []) as EventRow[];
    setTasks(ts);
    setEvents(ev);
    setItems([
      ...ts.map((r) => ({ date: r.due_date!, label: r.title, kind: "task" as Kind })),
      ...((a.data ?? []) as { title: string; due_date: string }[]).map((r) => ({ date: r.due_date, label: r.title, kind: "assign" as Kind })),
      ...((x.data ?? []) as { title: string; exam_date: string }[]).map((r) => ({ date: r.exam_date, label: "Thi: " + r.title, kind: "exam" as Kind })),
      ...ev.map((r) => ({ date: ld(new Date(r.starts_at)), label: hm(r.starts_at) + " " + r.title, kind: "event" as Kind })),
    ]);
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setSel(ld(new Date())); }, []);

  async function addEvent(e: React.FormEvent) {
    e.preventDefault();
    const s = new Date(f.start), en = new Date(f.end);
    if (en <= s) return alert("Giờ kết thúc phải sau giờ bắt đầu.");
    await getSupabase().from("events").insert({ title: f.title.trim(), kind: f.kind, starts_at: s.toISOString(), ends_at: en.toISOString() });
    setF({ ...f, title: "" }); load();
  }

  function pickDay(key: string) {
    setSel(key);
    setEditId(null);
    if (!f.title) setF((p) => ({ ...p, start: `${key}T09:00`, end: `${key}T10:00` }));
    document.getElementById("day-panel")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function startEdit(e: EventRow) {
    setEditId(e.id);
    setEf({ title: e.title, kind: e.kind, start: toLocalInput(e.starts_at), end: toLocalInput(e.ends_at) });
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editId) return;
    const s = new Date(ef.start), en = new Date(ef.end);
    if (en <= s) return alert("Giờ kết thúc phải sau giờ bắt đầu.");
    await getSupabase().from("events").update({ title: ef.title.trim(), kind: ef.kind, starts_at: s.toISOString(), ends_at: en.toISOString() }).eq("id", editId);
    setEditId(null); load();
  }

  async function delEvent(id: string) {
    if (!confirm("Xoá sự kiện này?")) return;
    await getSupabase().from("events").delete().eq("id", id);
    if (editId === id) setEditId(null);
    load();
  }

  // Tự sắp xếp: xếp việc đang mở vào các khung 1 giờ trống (9h-17h), 7 ngày tới.
  const suggestions = useMemo(() => {
    const scheduled = new Set(events.filter((e) => e.title.startsWith("Làm: ")).map((e) => e.title));
    const queue = tasks.filter((t) => !scheduled.has("Làm: " + t.title)).sort((a, b) => RANK[a.priority] - RANK[b.priority] || (a.due_date! > b.due_date! ? 1 : -1));
    const out: { task: Task; start: Date }[] = [];
    const now = new Date();
    for (let d = 0; d < 7 && out.length < queue.length && out.length < 8; d++) {
      for (let h = 9; h < 17 && out.length < queue.length && out.length < 8; h++) {
        const s = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, h);
        const en = new Date(s.getTime() + 36e5);
        if (s <= now) continue;
        const busy = events.some((e) => new Date(e.starts_at) < en && new Date(e.ends_at) > s) || out.some((o) => o.start.getTime() === s.getTime());
        if (!busy) out.push({ task: queue[out.length], start: s });
      }
    }
    return out;
  }, [tasks, events]);

  async function accept(o: { task: Task; start: Date }) {
    await getSupabase().from("events").insert({ title: "Làm: " + o.task.title, kind: "personal", starts_at: o.start.toISOString(), ends_at: new Date(o.start.getTime() + 36e5).toISOString() });
    load();
  }

  const y = cur.getFullYear(), m = cur.getMonth();
  const off = (new Date(y, m, 1).getDay() + 6) % 7;
  const n = new Date(y, m + 1, 0).getDate();
  const cells = [...Array(off).fill(null), ...Array.from({ length: n }, (_, i) => i + 1)];
  const todayKey = ld(new Date());
  const upcoming = events.filter((e) => new Date(e.ends_at) > new Date()).slice(0, 6);
  const dayEvents = events.filter((e) => ld(new Date(e.starts_at)) === sel);
  const dayOthers = items.filter((it) => it.date === sel && it.kind !== "event");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Calendar</h1>
      <form onSubmit={addEvent} className="card grid gap-2 md:grid-cols-5">
        <input className="input" placeholder="Tên sự kiện" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required />
        <select className="input" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
          {Object.entries(KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <input className="input" type="datetime-local" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} required aria-label="Bắt đầu" />
        <input className="input" type="datetime-local" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} required aria-label="Kết thúc" />
        <button className="btn">Thêm sự kiện</button>
      </form>

      <div className="card">
        <div className="mb-3 flex items-center justify-between">
          <button className="btn-ghost" onClick={() => setCur(new Date(y, m - 1, 1))}>◀</button>
          <b>Tháng {m + 1}/{y}</b>
          <button className="btn-ghost" onClick={() => setCur(new Date(y, m + 1, 1))}>▶</button>
        </div>
        <div className="mb-2 flex flex-wrap gap-3 text-xs">
          <span className="text-sky-300">● Việc</span><span className="text-violet-300">● Bài tập</span><span className="text-red-300">● Thi</span><span className="text-emerald-300">● Sự kiện</span>
        </div>
        <div className="overflow-x-auto">
          <div className="grid min-w-[640px] grid-cols-7 gap-1 text-xs">
            {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => <div key={d} className="p-1 text-center text-slate-400">{d}</div>)}
            {cells.map((d, i) => {
              if (!d) return <div key={i} />;
              const key = ld(new Date(y, m, d));
              const list = items.filter((it) => it.date === key);
              const border = key === sel ? "border-emerald-300 bg-slate-800/70" : key === todayKey ? "border-emerald-500/60" : "border-slate-800";
              return (
                <div
                  key={i}
                  role="button"
                  tabIndex={0}
                  onClick={() => pickDay(key)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pickDay(key); } }}
                  className={`min-h-20 cursor-pointer rounded-lg border p-1 hover:bg-slate-800/40 ${border}`}
                >
                  <div className="mb-1 text-slate-400">{d}</div>
                  {list.slice(0, 3).map((it, j) => <div key={j} className={`mb-0.5 truncate rounded px-1 ${COLOR[it.kind]}`}>{it.label}</div>)}
                  {list.length > 3 && <div className="text-slate-500">+{list.length - 3} nữa</div>}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {sel && (
        <div id="day-panel" className="card">
          <h2 className="mb-3 font-semibold capitalize">
            {new Date(sel + "T00:00").toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" })}
          </h2>
          {dayEvents.length === 0 && dayOthers.length === 0 && <p className="text-sm text-slate-400">Ngày này chưa có gì. Điền form phía trên để thêm sự kiện.</p>}

          {dayEvents.map((e) =>
            editId === e.id ? (
              <form key={e.id} onSubmit={saveEdit} className="mb-2 grid gap-2 rounded-lg border border-slate-700 p-2 md:grid-cols-5">
                <input className="input" value={ef.title} onChange={(x) => setEf({ ...ef, title: x.target.value })} required aria-label="Tên sự kiện" />
                <select className="input" value={ef.kind} onChange={(x) => setEf({ ...ef, kind: x.target.value })}>
                  {Object.entries(KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <input className="input" type="datetime-local" value={ef.start} onChange={(x) => setEf({ ...ef, start: x.target.value })} required aria-label="Bắt đầu" />
                <input className="input" type="datetime-local" value={ef.end} onChange={(x) => setEf({ ...ef, end: x.target.value })} required aria-label="Kết thúc" />
                <div className="flex gap-2">
                  <button className="btn flex-1">Lưu</button>
                  <button type="button" className="btn-ghost" onClick={() => setEditId(null)}>Huỷ</button>
                </div>
              </form>
            ) : (
              <div key={e.id} className="flex flex-wrap items-center gap-2 border-b border-slate-800 py-2 text-sm last:border-0">
                <span className="min-w-0 flex-1">
                  <span className="text-emerald-300">{e.title}</span>
                  <span className="block text-xs text-slate-400">{KIND_LABEL[e.kind]} · {hm(e.starts_at)} – {hm(e.ends_at)}</span>
                </span>
                <button className="btn-ghost" onClick={() => startEdit(e)}>Sửa</button>
                <button className="btn-ghost" onClick={() => delEvent(e.id)}>Xoá</button>
              </div>
            )
          )}

          {dayOthers.map((it, j) => (
            <div key={j} className="flex items-center gap-2 border-b border-slate-800 py-2 text-sm last:border-0">
              <span className={`rounded px-1 text-xs ${COLOR[it.kind]}`}>{it.kind === "task" ? "Việc" : it.kind === "assign" ? "Bài tập" : "Thi"}</span>
              <span className="min-w-0 flex-1 truncate">{it.label}</span>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card">
          <h2 className="mb-1 font-semibold">Gợi ý sắp xếp thời gian</h2>
          <p className="mb-3 text-xs text-slate-400">Xếp việc đang mở (ưu tiên cao và hạn gần trước) vào các giờ trống từ 9h đến 17h.</p>
          {suggestions.length === 0 && <p className="text-sm text-slate-400">Không có việc nào cần xếp lịch, hoặc chưa có giờ trống.</p>}
          {suggestions.map((o) => (
            <div key={o.task.id} className="flex items-center justify-between gap-2 border-b border-slate-800 py-2 text-sm last:border-0">
              <span className="min-w-0 flex-1 truncate">{o.task.title}<span className="block text-xs text-slate-400">{o.start.toLocaleString("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span></span>
              <button className="btn-ghost" onClick={() => accept(o)}>Thêm vào lịch</button>
            </div>
          ))}
        </div>
        <div className="card">
          <h2 className="mb-3 font-semibold">Sự kiện sắp tới</h2>
          {upcoming.length === 0 && <p className="text-sm text-slate-400">Chưa có sự kiện nào.</p>}
          {upcoming.map((e) => (
            <div key={e.id} className="flex items-center justify-between gap-2 border-b border-slate-800 py-2 text-sm last:border-0">
              <span className="min-w-0 flex-1 truncate">{e.title}<span className="block text-xs text-slate-400">{KIND_LABEL[e.kind]} · {new Date(e.starts_at).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span></span>
              <button className="btn-ghost" onClick={() => delEvent(e.id)}>Xoá</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}