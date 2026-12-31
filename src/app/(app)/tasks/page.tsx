"use client";
import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import Collapsible from "@/components/Collapsible";
import { loadMembers, memberName, useWorkspace, type Member } from "@/lib/workspace";
import { PRIORITY_LABEL, STATUS_LABEL, type Priority, type Project, type Status, type Task } from "@/lib/types";

const PRIO_COLOR: Record<Priority, string> = { high: "text-red-400", medium: "text-amber-400", low: "text-slate-400" };

export default function TasksPage() {
  const { ws, canEdit, userId } = useWorkspace();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [filter, setFilter] = useState<Status | "all">("all");
  const [onlyMine, setOnlyMine] = useState(false);
  const [f, setF] = useState({ title: "", project_id: "", priority: "medium", due_date: "", assignee_id: "" });

  const load = useCallback(async () => {
    const sb = getSupabase();
    const [t, p, m] = await Promise.all([
      sb.from("tasks").select("*").eq("workspace_id", ws.id).order("due_date", { ascending: true, nullsFirst: false }),
      sb.from("projects").select("id,name,goal").eq("workspace_id", ws.id),
      loadMembers(ws.id),
    ]);
    setTasks((t.data ?? []) as Task[]);
    setProjects((p.data ?? []) as Project[]);
    setMembers(m);
  }, [ws.id]);
  useEffect(() => { load(); }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    await getSupabase().from("tasks").insert({
      workspace_id: ws.id,
      title: f.title.trim(),
      project_id: f.project_id || null,
      priority: f.priority,
      due_date: f.due_date || null,
      assignee_id: f.assignee_id || null,
    });
    setF({ ...f, title: "", due_date: "" });
    load();
  }
  async function setStatus(id: string, status: Status) {
    await getSupabase().from("tasks").update({ status }).eq("id", id);
    load();
  }
  async function remove(id: string) {
    await getSupabase().from("tasks").delete().eq("id", id);
    load();
  }

  const today = new Date().toISOString().slice(0, 10);
  const shown = tasks.filter((t) => (filter === "all" || t.status === filter) && (!onlyMine || t.assignee_id === userId));
  const pname = (id: string | null) => projects.find((p) => p.id === id)?.name;
  const who = (t: Task) => (t.assignee_id ? memberName(members.find((m) => m.user_id === t.assignee_id)) : t.assignee);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Việc cần làm</h1>
      {canEdit && (
        <form onSubmit={add} className="card grid gap-2 md:grid-cols-6">
          <input className="input md:col-span-2" placeholder="Việc cần làm" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required />
          <select className="input" value={f.project_id} onChange={(e) => setF({ ...f, project_id: e.target.value })}>
            <option value="">Không thuộc dự án</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select className="input" value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}>
            {(Object.keys(PRIORITY_LABEL) as Priority[]).map((k) => <option key={k} value={k}>Ưu tiên: {PRIORITY_LABEL[k]}</option>)}
          </select>
          <input className="input" type="date" value={f.due_date} onChange={(e) => setF({ ...f, due_date: e.target.value })} aria-label="Hạn" />
          <select className="input" value={f.assignee_id} onChange={(e) => setF({ ...f, assignee_id: e.target.value })}>
            <option value="">Chưa giao</option>
            {members.filter((m) => m.role !== "viewer").map((m) => <option key={m.user_id} value={m.user_id}>{memberName(m)}</option>)}
          </select>
          <button className="btn md:col-span-6">Thêm việc</button>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {(["all", "todo", "doing", "done"] as const).map((k) => (
          <button key={k} onClick={() => setFilter(k)} className={`rounded-lg px-3 py-1 text-sm ${filter === k ? "bg-slate-100 text-slate-900" : "bg-slate-800 text-slate-300"}`}>
            {k === "all" ? "Tất cả" : STATUS_LABEL[k]}
          </button>
        ))}
        <label className="ml-2 flex items-center gap-1 text-sm text-slate-300">
          <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} className="accent-emerald-500" /> Việc của tôi
        </label>
      </div>

      <Collapsible maxHeight={720}>
      <div className="space-y-2">
        {shown.length === 0 && <p className="text-sm text-slate-400">Không có việc nào.</p>}
        {shown.map((t) => {
          const late = t.status !== "done" && t.due_date && t.due_date < today;
          return (
            <div key={t.id} className="card flex flex-wrap items-center gap-3">
              <div className="min-w-0 flex-1">
                <div className={t.status === "done" ? "text-slate-500 line-through" : ""}>{t.title}</div>
                <div className="text-xs text-slate-400">
                  {pname(t.project_id) && <>{pname(t.project_id)} · </>}
                  {who(t) && <>{who(t)} · </>}
                  <span className={PRIO_COLOR[t.priority]}>Ưu tiên {PRIORITY_LABEL[t.priority].toLowerCase()}</span>
                  {t.due_date && <span className={late ? "text-red-400" : ""}> · {t.due_date}{late ? " (trễ)" : ""}</span>}
                </div>
              </div>
              {canEdit ? (
                <>
                  <select className="input w-32" value={t.status} onChange={(e) => setStatus(t.id, e.target.value as Status)}>
                    {(Object.keys(STATUS_LABEL) as Status[]).map((k) => <option key={k} value={k}>{STATUS_LABEL[k]}</option>)}
                  </select>
                  <button className="btn-ghost" onClick={() => remove(t.id)}>Xoá</button>
                </>
              ) : (
                <span className="text-sm text-slate-400">{STATUS_LABEL[t.status]}</span>
              )}
            </div>
          );
        })}
      </div>
      </Collapsible>
    </div>
  );
}
