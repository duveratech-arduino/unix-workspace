"use client";
import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import type { Note } from "@/lib/types";

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [d, setD] = useState({ title: "", body: "", tag: "" });
  const [q, setQ] = useState("");
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    const { data } = await getSupabase().from("notes").select("*").order("updated_at", { ascending: false });
    setNotes((data ?? []) as Note[]);
  }, []);
  useEffect(() => { load(); }, [load]);

  function open(n: Note) {
    setSel(n.id); setD({ title: n.title, body: n.body, tag: n.tag ?? "" }); setSaved(false);
  }
  async function create() {
    const { data } = await getSupabase().from("notes").insert({ title: "Ghi chú mới", body: "" }).select().single();
    await load();
    if (data) open(data as Note);
  }
  async function save() {
    if (!sel) return;
    await getSupabase().from("notes").update({ title: d.title.trim() || "Không tên", body: d.body, tag: d.tag.trim() || null, updated_at: new Date().toISOString() }).eq("id", sel);
    setSaved(true); load();
  }
  async function remove() {
    if (!sel || !confirm("Xoá ghi chú này?")) return;
    await getSupabase().from("notes").delete().eq("id", sel);
    setSel(null); load();
  }

  const shown = notes.filter((n) => (n.title + n.body + (n.tag ?? "")).toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Ghi chú</h1>
        <button className="btn" onClick={create}>Ghi chú mới</button>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2">
          <input className="input" placeholder="Tìm ghi chú" value={q} onChange={(e) => setQ(e.target.value)} />
          {shown.length === 0 && <p className="text-sm text-slate-400">Chưa có ghi chú nào.</p>}
          {shown.map((n) => (
            <button key={n.id} onClick={() => open(n)} className={`card block w-full text-left ${sel === n.id ? "border-emerald-500" : ""}`}>
              <div className="truncate font-medium">{n.title}</div>
              <div className="truncate text-xs text-slate-400">{n.tag ? `#${n.tag} · ` : ""}{n.body || "Trống"}</div>
            </button>
          ))}
        </div>
        <div className="md:col-span-2">
          {!sel ? (
            <div className="card text-sm text-slate-400">Chọn một ghi chú bên trái hoặc bấm “Ghi chú mới”.</div>
          ) : (
            <div className="card space-y-2">
              <input className="input text-base font-semibold" value={d.title} onChange={(e) => { setD({ ...d, title: e.target.value }); setSaved(false); }} />
              <input className="input" placeholder="Thẻ (vd: ý tưởng, tài liệu)" value={d.tag} onChange={(e) => { setD({ ...d, tag: e.target.value }); setSaved(false); }} />
              <textarea className="input h-72" placeholder="Nội dung…" value={d.body} onChange={(e) => { setD({ ...d, body: e.target.value }); setSaved(false); }} />
              <div className="flex items-center gap-2">
                <button className="btn" onClick={save}>Lưu</button>
                <button className="btn-ghost" onClick={remove}>Xoá</button>
                {saved && <span className="text-xs text-emerald-400">Đã lưu</span>}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
