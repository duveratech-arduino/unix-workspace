"use client";
import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { useWorkspace } from "@/lib/workspace";
import type { Project, Task } from "@/lib/types";

export default function ProjectsPage() {
  const { ws, canEdit, canManage } = useWorkspace();
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("");

  const load = useCallback(async () => {
    const sb = getSupabase();
    const [p, t] = await Promise.all([
      sb.from("projects").select("*").eq("workspace_id", ws.id).order("created_at", { ascending: false }),
      sb.from("tasks").select("*").eq("workspace_id", ws.id),
    ]);
    setProjects((p.data ?? []) as Project[]);
    setTasks((t.data ?? []) as Task[]);
  }, [ws.id]);
  useEffect(() => { load(); }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    await getSupabase().from("projects").insert({ workspace_id: ws.id, name: name.trim(), goal: goal.trim() || null });
    setName(""); setGoal(""); load();
  }
  async function remove(id: string) {
    if (!confirm("Xoá dự án này? Các việc bên trong sẽ không còn thuộc dự án nào.")) return;
    await getSupabase().from("projects").delete().eq("id", id);
    load();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Projects</h1>
      {canEdit ? (
        <form onSubmit={add} className="card flex flex-col gap-2 md:flex-row">
          <input className="input md:w-64" placeholder="Tên dự án" value={name} onChange={(e) => setName(e.target.value)} required />
          <input className="input" placeholder="Mục tiêu (tuỳ chọn)" value={goal} onChange={(e) => setGoal(e.target.value)} />
          <button className="btn whitespace-nowrap">Tạo dự án</button>
        </form>
      ) : (
        <p className="text-sm text-slate-400">Bạn chỉ có quyền xem trong workspace này.</p>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {projects.length === 0 && <p className="text-sm text-slate-400">Chưa có dự án nào.</p>}
        {projects.map((p) => {
          const pt = tasks.filter((t) => t.project_id === p.id);
          const d = pt.filter((t) => t.status === "done").length;
          const v = pt.length ? Math.round((d / pt.length) * 100) : 0;
          return (
            <div key={p.id} className="card">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-semibold">{p.name}</div>
                  {p.goal && <div className="text-sm text-slate-400">{p.goal}</div>}
                </div>
                {canManage && <button className="btn-ghost" onClick={() => remove(p.id)}>Xoá</button>}
              </div>
              <div className="mt-3 h-2 rounded bg-slate-800"><div className="h-2 rounded bg-emerald-500" style={{ width: v + "%" }} /></div>
              <div className="mt-1 text-xs text-slate-400">{d}/{pt.length} việc xong · {v}%</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
