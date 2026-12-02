"use client";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { useWorkspace } from "@/lib/workspace";
import type { Project, Task } from "@/lib/types";

export default function Dashboard() {
  const { ws, userId } = useWorkspace();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    const sb = getSupabase();
    Promise.all([
      sb.from("tasks").select("*").eq("workspace_id", ws.id),
      sb.from("projects").select("*").eq("workspace_id", ws.id),
    ]).then(([t, p]) => {
      setTasks((t.data ?? []) as Task[]);
      setProjects((p.data ?? []) as Project[]);
    });
  }, [ws.id]);

  const today = new Date().toISOString().slice(0, 10);
  const week = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const open = tasks.filter((t) => t.status !== "done");
  const overdue = open.filter((t) => t.due_date && t.due_date < today);
  const mine = open.filter((t) => t.assignee_id === userId);
  const soon = open.filter((t) => t.due_date && t.due_date >= today && t.due_date <= week).sort((a, b) => (a.due_date! > b.due_date! ? 1 : -1));
  const pct = tasks.length ? Math.round(((tasks.length - open.length) / tasks.length) * 100) : 0;

  const stats: [string, string | number][] = [
    ["Việc đang mở", open.length],
    ["Việc của tôi", mine.length],
    ["Trễ hạn", overdue.length],
    ["Hoàn thành", pct + "%"],
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-slate-400">{ws.name} · {projects.length} dự án</p>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([label, v]) => (
          <div key={label} className="card">
            <div className={`text-3xl font-bold ${label === "Trễ hạn" && overdue.length ? "text-red-400" : ""}`}>{v}</div>
            <div className="text-sm text-slate-400">{label}</div>
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card">
          <h2 className="mb-3 font-semibold">Đến hạn trong 7 ngày</h2>
          {soon.length === 0 && <p className="text-sm text-slate-400">Chưa có việc nào sắp đến hạn.</p>}
          {soon.map((t) => (
            <div key={t.id} className="flex justify-between border-b border-slate-800 py-2 text-sm last:border-0">
              <span>{t.title}</span><span className="text-slate-400">{t.due_date}</span>
            </div>
          ))}
        </div>
        <div className="card">
          <h2 className="mb-3 font-semibold">Tiến độ dự án</h2>
          {projects.length === 0 && <p className="text-sm text-slate-400">Tạo dự án đầu tiên ở mục Projects.</p>}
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
      </div>
    </div>
  );
}
