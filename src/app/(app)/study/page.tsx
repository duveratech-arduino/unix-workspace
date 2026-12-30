"use client";
import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import type { Assignment, Course, Exam } from "@/lib/types";

export default function StudyPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [asg, setAsg] = useState<Assignment[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [c, setC] = useState({ name: "", goal: "" });
  const [a, setA] = useState({ course_id: "", title: "", due_date: "" });
  const [x, setX] = useState({ course_id: "", title: "Thi cuối kỳ", exam_date: "", location: "" });

  const load = useCallback(async () => {
    const sb = getSupabase();
    const [r1, r2, r3] = await Promise.all([
      sb.from("courses").select("*").order("created_at"),
      sb.from("assignments").select("*").order("due_date", { ascending: true, nullsFirst: false }),
      sb.from("exams").select("*").order("exam_date"),
    ]);
    setCourses((r1.data ?? []) as Course[]);
    setAsg((r2.data ?? []) as Assignment[]);
    setExams((r3.data ?? []) as Exam[]);
  }, []);
  useEffect(() => { load(); }, [load]);

  const sb = () => getSupabase();
  const cname = (id: string | null) => courses.find((k) => k.id === id)?.name ?? "—";
  const days = (d: string) => Math.ceil((new Date(d + "T00:00:00").getTime() - Date.now()) / 864e5);

  async function addCourse(e: React.FormEvent) {
    e.preventDefault();
    await sb().from("courses").insert({ name: c.name.trim(), goal: c.goal.trim() || null });
    setC({ name: "", goal: "" }); load();
  }
  async function addAsg(e: React.FormEvent) {
    e.preventDefault();
    await sb().from("assignments").insert({ course_id: a.course_id || null, title: a.title.trim(), due_date: a.due_date || null });
    setA({ ...a, title: "", due_date: "" }); load();
  }
  async function addExam(e: React.FormEvent) {
    e.preventDefault();
    await sb().from("exams").insert({ course_id: x.course_id || null, title: x.title.trim(), exam_date: x.exam_date, location: x.location.trim() || null });
    setX({ ...x, exam_date: "", location: "" }); load();
  }
  async function del(table: string, id: string) {
    await sb().from(table).delete().eq("id", id); load();
  }
  async function toggle(t: Assignment) {
    await sb().from("assignments").update({ done: !t.done }).eq("id", t.id); load();
  }

  const courseSelect = (v: string, set: (s: string) => void) => (
    <select className="input" value={v} onChange={(e) => set(e.target.value)}>
      <option value="">Chọn môn học</option>
      {courses.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
    </select>
  );

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Môn học</h1>

      <section className="space-y-3">
        <h2 className="font-semibold">Môn học và mục tiêu</h2>
        <form onSubmit={addCourse} className="card flex flex-col gap-2 md:flex-row">
          <input className="input md:w-64" placeholder="Tên môn học" value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} required />
          <input className="input" placeholder="Mục tiêu (vd: đạt 8.0)" value={c.goal} onChange={(e) => setC({ ...c, goal: e.target.value })} />
          <button className="btn whitespace-nowrap">Thêm môn</button>
        </form>
        <div className="grid gap-3 md:grid-cols-3">
          {courses.length === 0 && <p className="text-sm text-slate-400">Chưa có môn học nào.</p>}
          {courses.map((k) => {
            const list = asg.filter((t) => t.course_id === k.id);
            const d = list.filter((t) => t.done).length;
            const v = list.length ? Math.round((d / list.length) * 100) : 0;
            return (
              <div key={k.id} className="card">
                <div className="flex justify-between"><b>{k.name}</b><button className="btn-ghost" onClick={() => del("courses", k.id)}>Xoá</button></div>
                {k.goal && <div className="text-sm text-slate-400">Mục tiêu: {k.goal}</div>}
                <div className="mt-2 h-2 rounded bg-slate-800"><div className="h-2 rounded bg-violet-500" style={{ width: v + "%" }} /></div>
                <div className="mt-1 text-xs text-slate-400">{d}/{list.length} bài tập xong</div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">Bài tập</h2>
        <form onSubmit={addAsg} className="card grid gap-2 md:grid-cols-4">
          {courseSelect(a.course_id, (s) => setA({ ...a, course_id: s }))}
          <input className="input" placeholder="Tên bài tập" value={a.title} onChange={(e) => setA({ ...a, title: e.target.value })} required />
          <input className="input" type="date" value={a.due_date} onChange={(e) => setA({ ...a, due_date: e.target.value })} aria-label="Hạn nộp" />
          <button className="btn">Thêm bài tập</button>
        </form>
        {asg.length === 0 && <p className="text-sm text-slate-400">Chưa có bài tập nào.</p>}
        {asg.map((t) => (
          <div key={t.id} className="card flex items-center gap-3">
            <input type="checkbox" checked={t.done} onChange={() => toggle(t)} className="h-4 w-4 accent-emerald-500" />
            <div className="flex-1">
              <div className={t.done ? "text-slate-500 line-through" : ""}>{t.title}</div>
              <div className="text-xs text-slate-400">{cname(t.course_id)}{t.due_date && ` · hạn ${t.due_date}`}</div>
            </div>
            <button className="btn-ghost" onClick={() => del("assignments", t.id)}>Xoá</button>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">Lịch thi</h2>
        <form onSubmit={addExam} className="card grid gap-2 md:grid-cols-5">
          {courseSelect(x.course_id, (s) => setX({ ...x, course_id: s }))}
          <input className="input" placeholder="Tên kỳ thi" value={x.title} onChange={(e) => setX({ ...x, title: e.target.value })} required />
          <input className="input" type="date" value={x.exam_date} onChange={(e) => setX({ ...x, exam_date: e.target.value })} required aria-label="Ngày thi" />
          <input className="input" placeholder="Phòng thi" value={x.location} onChange={(e) => setX({ ...x, location: e.target.value })} />
          <button className="btn">Thêm lịch thi</button>
        </form>
        {exams.length === 0 && <p className="text-sm text-slate-400">Chưa có lịch thi nào.</p>}
        {exams.map((e) => {
          const n = days(e.exam_date);
          return (
            <div key={e.id} className="card flex items-center gap-3">
              <div className="flex-1">
                <div>{cname(e.course_id)} · {e.title}</div>
                <div className="text-xs text-slate-400">{e.exam_date}{e.location && ` · ${e.location}`}</div>
              </div>
              <span className={`text-sm ${n >= 0 && n <= 7 ? "text-red-400" : "text-slate-400"}`}>{n < 0 ? "Đã qua" : n === 0 ? "Hôm nay" : `Còn ${n} ngày`}</span>
              <button className="btn-ghost" onClick={() => del("exams", e.id)}>Xoá</button>
            </div>
          );
        })}
      </section>
    </div>
  );
}
