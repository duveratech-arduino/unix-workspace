"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";
import Collapsible from "@/components/Collapsible";
import FocusToday from "@/components/FocusToday";
import NotificationsCard from "@/components/NotificationsCard";
import UpdatesCard from "@/components/UpdatesCard";
import { ROLE_LABEL, useWorkspace } from "@/lib/workspace";
import { PRIORITY_LABEL, type Assignment, type Course, type EventRow, type Exam, type Note, type Priority, type Project, type Task } from "@/lib/types";

const ld = (d: Date) => d.toLocaleDateString("sv-SE");
const RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
const PRIO_COLOR: Record<Priority, string> = { high: "text-red-400", medium: "text-amber-400", low: "text-slate-400" };
const hhmm = (s: string) => new Date(s).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

export default function Dashboard() {
  const { ws, userId, canEdit } = useWorkspace();
  const [name, setName] = useState("");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [asg, setAsg] = useState<Assignment[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);

  const load = useCallback(async () => {
    const sb = getSupabase();
    const now = new Date();
    const d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const d1 = new Date(d0.getTime() + 864e5);
    const [t, p, prof, a, x, c, e, n] = await Promise.all([
      sb.from("tasks").select("*").eq("workspace_id", ws.id),
      sb.from("projects").select("*").eq("workspace_id", ws.id),
      sb.from("profiles").select("full_name").eq("id", userId).maybeSingle(),
      sb.from("assignments").select("*").eq("done", false).not("due_date", "is", null).lte("due_date", ld(new Date(d0.getTime() + 7 * 864e5))).order("due_date").limit(6),
      sb.from("exams").select("*").gte("exam_date", ld(d0)).order("exam_date").limit(3),
      sb.from("courses").select("id,name,goal"),
      sb.from("events").select("*").gte("ends_at", d0.toISOString()).lt("starts_at", d1.toISOString()).order("starts_at"),
      sb.from("notes").select("id,title,body,tag,updated_at").order("updated_at", { ascending: false }).limit(3),
    ]);
    setTasks((t.data ?? []) as Task[]);
    setProjects((p.data ?? []) as Project[]);
    setName((prof.data as { full_name: string | null } | null)?.full_name ?? "");
    setAsg((a.data ?? []) as Assignment[]);
    setExams((x.data ?? []) as Exam[]);
    setCourses((c.data ?? []) as Course[]);
    setEvents((e.data ?? []) as EventRow[]);
    setNotes((n.data ?? []) as Note[]);
  }, [ws.id, userId]);
  useEffect(() => { load(); }, [load]);

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    const v = draft.trim();
    if (!v) return;
    await getSupabase().from("profiles").update({ full_name: v }).eq("id", userId);
    setName(v); setEditing(false);
  }
  async function done(id: string) {
    await getSupabase().from("tasks").update({ status: "done" }).eq("id", id);
    load();
  }

  const now = new Date();
  const today = ld(now);
  const d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const h = now.getHours();
  const hello = h < 11 ? "Chào buổi sáng" : h < 14 ? "Chào buổi trưa" : h < 18 ? "Chào buổi chiều" : "Chào buổi tối";

  const mineAll = tasks.filter((t) => t.assignee_id === userId);
  const mine = mineAll.filter((t) => t.status !== "done").sort((a, b) => RANK[a.priority] - RANK[b.priority] || (a.due_date ?? "9999") .localeCompare(b.due_date ?? "9999"));
  const mineLate = mine.filter((t) => t.due_date && t.due_date < today);
  const mineToday = mine.filter((t) => t.due_date && t.due_date <= today);
  const pct = mineAll.length ? Math.round(((mineAll.length - mine.length) / mineAll.length) * 100) : 0;
  const teamOpen = tasks.filter((t) => t.status !== "done").length;
  const teamPct = tasks.length ? Math.round(((tasks.length - teamOpen) / tasks.length) * 100) : 0;
  const cname = (id: string | null) => courses.find((k) => k.id === id)?.name ?? "—";
  const dayLeft = (d: string) => Math.ceil((new Date(d + "T00:00:00").getTime() - d0.getTime()) / 864e5);
  const nextExam = exams[0];

  const stats: [string, string | number, boolean][] = [
    ["Việc của tôi đang mở", mine.length, false],
    ["Việc của tôi trễ hạn", mineLate.length, mineLate.length > 0],
    ["Tôi đã hoàn thành", mineAll.length ? pct + "%" : "—", false],
    ["Kỳ thi gần nhất", nextExam ? (dayLeft(nextExam.exam_date) === 0 ? "Hôm nay" : `${dayLeft(nextExam.exam_date)} ngày`) : "—", nextExam ? dayLeft(nextExam.exam_date) <= 7 : false],
  ];

  return (
    <div className="space-y-6">
      <div>
        {editing ? (
          <form onSubmit={saveName} className="flex gap-2">
            <input className="input max-w-xs" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Tên hiển thị" autoFocus />
            <button className="btn">Lưu</button>
            <button type="button" className="btn-ghost" onClick={() => setEditing(false)}>Huỷ</button>
          </form>
        ) : (
          <h1 className="text-2xl font-bold">
            {hello}, {name || "bạn"}{" "}
            <button className="btn-ghost align-middle" onClick={() => { setDraft(name); setEditing(true); }}>Đổi tên</button>
          </h1>
        )}
        <p className="text-sm text-slate-400">
          {now.toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" })} · {ws.name} · {ROLE_LABEL[ws.role]}
        </p>
      </div>

      <NotificationsCard />

      <FocusToday />

      <div className="card grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([label, v, warn]) => (
          <div key={label}>
            <div className={`text-2xl font-bold ${warn ? "text-red-400" : ""}`}>{v}</div>
            <div className="text-sm text-slate-400">{label}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card">
          <h2 className="mb-3 text-lg font-semibold">Hôm nay của tôi</h2>
          <Collapsible maxHeight={240}>
          {events.length === 0 && mineToday.length === 0 && <p className="text-sm text-slate-400">Hôm nay chưa có lịch hay việc đến hạn.</p>}
          {events.map((e) => (
            <div key={e.id} className="flex justify-between border-b border-slate-800 py-2 text-sm last:border-0">
              <span>{e.title}</span><span className="text-emerald-300">{hhmm(e.starts_at)} – {hhmm(e.ends_at)}</span>
            </div>
          ))}
          {mineToday.map((t) => (
            <div key={t.id} className="flex justify-between border-b border-slate-800 py-2 text-sm last:border-0">
              <span>{t.title}</span><span className={t.due_date! < today ? "text-red-400" : "text-sky-300"}>{t.due_date! < today ? "Trễ hạn" : "Hạn hôm nay"}</span>
            </div>
          ))}
          </Collapsible>
        </div>

        <div className="card">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Việc của tôi</h2>
            <Link href="/tasks" className="text-xs text-slate-400 hover:text-slate-100">Xem tất cả</Link>
          </div>
          <Collapsible maxHeight={260}>
          {mine.length === 0 && <p className="text-sm text-slate-400">Chưa có việc nào giao cho bạn.</p>}
          {mine.slice(0, 6).map((t) => (
            <div key={t.id} className="flex items-center justify-between gap-2 border-b border-slate-800 py-2 text-sm last:border-0">
              <span className="min-w-0 flex-1 truncate">{t.title}
                <span className="block text-xs text-slate-400"><span className={PRIO_COLOR[t.priority]}>Ưu tiên {PRIORITY_LABEL[t.priority].toLowerCase()}</span>{t.due_date && ` · hạn ${t.due_date}`}</span>
              </span>
              {canEdit && <button className="btn-ghost" onClick={() => done(t.id)}>Xong</button>}
            </div>
          ))}
          </Collapsible>
        </div>

        <div className="card">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Học tập</h2>
            <Link href="/study" className="text-xs text-slate-400 hover:text-slate-100">Mở Môn học</Link>
          </div>
          <Collapsible maxHeight={260}>
          {exams.length === 0 && asg.length === 0 && <p className="text-sm text-slate-400">Chưa có lịch thi hay bài tập sắp đến hạn.</p>}
          {exams.map((x) => (
            <div key={x.id} className="flex justify-between border-b border-slate-800 py-2 text-sm last:border-0">
              <span>Thi {cname(x.course_id)} · {x.title}</span>
              <span className={dayLeft(x.exam_date) <= 7 ? "text-red-400" : "text-slate-400"}>{dayLeft(x.exam_date) === 0 ? "Hôm nay" : `Còn ${dayLeft(x.exam_date)} ngày`}</span>
            </div>
          ))}
          {asg.map((a) => (
            <div key={a.id} className="flex justify-between border-b border-slate-800 py-2 text-sm last:border-0">
              <span>{a.title} <span className="text-slate-400">· {cname(a.course_id)}</span></span>
              <span className={a.due_date! < today ? "text-red-400" : "text-slate-400"}>{a.due_date}{a.due_date! < today ? " (trễ)" : ""}</span>
            </div>
          ))}
          </Collapsible>
        </div>

        <div className="card">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Ghi chú gần đây</h2>
            <Link href="/notes" className="text-xs text-slate-400 hover:text-slate-100">Mở Ghi chú</Link>
          </div>
          {notes.length === 0 && <p className="text-sm text-slate-400">Chưa có ghi chú nào.</p>}
          {notes.map((n) => (
            <div key={n.id} className="border-b border-slate-800 py-2 text-sm last:border-0">
              <div className="truncate">{n.title}</div>
              <div className="truncate text-xs text-slate-400">{n.tag ? `#${n.tag} · ` : ""}{n.body || "Trống"}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Cả nhóm · {ws.name}</h2>
          <span className="text-sm text-slate-400">{tasks.length - teamOpen}/{tasks.length} việc xong · {teamPct}%</span>
        </div>
        {projects.length === 0 && <p className="text-sm text-slate-400">Tạo dự án đầu tiên ở mục Dự án.</p>}
        <Collapsible maxHeight={220}>
        <div className="grid gap-x-6 md:grid-cols-2">
          {projects.map((p) => {
            const pt = tasks.filter((t) => t.project_id === p.id);
            const d = pt.filter((t) => t.status === "done").length;
            const v = pt.length ? Math.round((d / pt.length) * 100) : 0;
            return (
              <div key={p.id} className="mb-3">
                <div className="flex justify-between text-sm"><span>{p.name}</span><span className="text-slate-400">{d}/{pt.length}</span></div>
                <div className="mt-1 h-2 rounded bg-slate-800"><div className="h-2 rounded bg-emerald-500" style={{ width: v + "%" }} /></div>
              </div>
            );
          })}
        </div>
        </Collapsible>
      </div>

      <UpdatesCard />
    </div>
  );
}