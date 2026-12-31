"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import Collapsible from "@/components/Collapsible";
import { onOnlineChange } from "@/lib/presence";
import { useWorkspace } from "@/lib/workspace";
import AdminAddMember from "@/components/AdminAddMember";

type Row = {
  uid: string; u_email: string | null; u_name: string | null; created: string; last_login: string | null;
  ws_count: number; owned_ws: number; project_count: number; task_total: number; task_done: number;
  note_count: number; event_count: number; course_count: number; assignment_count: number; exam_count: number;
};
type Sort = "online" | "new" | "active" | "work";

const DAY = 86400000;
const work = (r: Row) => r.task_total + r.project_count + r.note_count + r.event_count + r.assignment_count + r.exam_count;
const date = (iso: string) => new Date(iso).toLocaleDateString("vi-VN");
const ago = (iso: string | null) => {
  if (!iso) return "Chưa đăng nhập";
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "Vừa xong";
  if (m < 60) return `${m} phút trước`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} giờ trước`;
  const d = Math.floor(h / 24);
  return d < 30 ? `${d} ngày trước` : date(iso);
};

export default function AdminPage() {
  const { isSuper, userId } = useWorkspace();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("online");
  const [online, setOnline] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    const { data, error } = await getSupabase().rpc("admin_overview");
    if (error) setErr(error.message);
    else setRows((data ?? []) as Row[]);
    setLoading(false);
  }, []);
  useEffect(() => { if (isSuper) load(); }, [isSuper, load]);

  // Theo dõi ai đang online
  useEffect(() => onOnlineChange(setOnline), []);

  const stats = useMemo(() => {
    const now = Date.now();
    return {
      total: rows.length,
      online: rows.filter((r) => online.has(r.uid)).length,
      newWeek: rows.filter((r) => now - new Date(r.created).getTime() < 7 * DAY).length,
      activeWeek: rows.filter((r) => r.last_login && now - new Date(r.last_login).getTime() < 7 * DAY).length,
      tasks: rows.reduce((s, r) => s + r.task_total, 0),
    };
  }, [rows, online]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = rows.filter((r) => !s || `${r.u_email ?? ""} ${r.u_name ?? ""}`.toLowerCase().includes(s));
    return [...list].sort((a, b) => {
      if (sort === "online") {
        const d = Number(online.has(b.uid)) - Number(online.has(a.uid));
        if (d !== 0) return d;
        return (b.last_login ?? "").localeCompare(a.last_login ?? "");
      }
      if (sort === "active") return (b.last_login ?? "").localeCompare(a.last_login ?? "");
      if (sort === "work") return work(b) - work(a);
      return b.created.localeCompare(a.created);
    });
  }, [rows, q, sort, online]);

  if (!isSuper) {
    return (
      <div className="card max-w-md">
        <h1 className="text-lg font-bold">Không có quyền</h1>
        <p className="mt-1 text-sm text-slate-400">Trang này chỉ dành cho chủ web.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Quản trị</h1>
          <p className="text-sm text-slate-400">Chỉ chủ web thấy trang này.</p>
        </div>
        <button className="btn-ghost" onClick={load}>Làm mới</button>
      </div>

      <AdminAddMember />

      {err && <p className="text-sm text-amber-400">{err}</p>}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {[
          ["Tổng tài khoản", stats.total],
          ["Đang online", stats.online],
          ["Mới trong 7 ngày", stats.newWeek],
          ["Hoạt động 7 ngày", stats.activeWeek],
          ["Tổng số việc", stats.tasks],
        ].map(([label, v]) => (
          <div key={label as string} className="card">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              {label === "Đang online" && <span className="h-2 w-2 rounded-full bg-emerald-400" />}
              {label}
            </div>
            <div className="text-2xl font-bold">{v}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2 md:flex-row">
        <input className="input" placeholder="Tìm theo email hoặc tên" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input md:w-56" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
          <option value="online">Online trước</option>
          <option value="new">Mới tham gia trước</option>
          <option value="active">Đăng nhập gần đây trước</option>
          <option value="work">Hoạt động nhiều nhất</option>
        </select>
      </div>

      <div className="card p-0">
        <Collapsible flush maxHeight={520}>
        <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="text-xs text-slate-400">
            <tr className="border-b border-slate-800">
              <th className="p-3">Người dùng</th>
              <th className="p-3">Trạng thái</th>
              <th className="p-3">Tham gia</th>
              <th className="p-3">Đăng nhập gần nhất</th>
              <th className="p-3 text-center">Nhóm</th>
              <th className="p-3 text-center">Dự án</th>
              <th className="p-3 text-center">Việc (xong/tổng)</th>
              <th className="p-3 text-center">Ghi chú</th>
              <th className="p-3 text-center">Lịch</th>
              <th className="p-3 text-center">Học tập</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td className="p-3 text-slate-400" colSpan={10}>Đang tải…</td></tr>}
            {!loading && shown.length === 0 && <tr><td className="p-3 text-slate-400" colSpan={10}>Không có tài khoản nào.</td></tr>}
            {shown.map((r) => {
              const on = online.has(r.uid);
              return (
                <tr key={r.uid} className="border-b border-slate-800 last:border-0">
                  <td className="max-w-[240px] p-3">
                    <div className="truncate font-medium">{r.u_name || r.u_email}{r.uid === userId && " (bạn)"}</div>
                    {r.u_name && <div className="truncate text-xs text-slate-400">{r.u_email}</div>}
                  </td>
                  <td className="p-3">
                    {on ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-300">
                        <span className="h-2 w-2 rounded-full bg-emerald-400" />Online
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-slate-500">
                        <span className="h-2 w-2 rounded-full bg-slate-600" />Offline
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-slate-300">{date(r.created)}</td>
                  <td className="p-3 text-slate-300">{ago(r.last_login)}</td>
                  <td className="p-3 text-center">{r.ws_count}</td>
                  <td className="p-3 text-center">{r.project_count}</td>
                  <td className="p-3 text-center">{r.task_done}/{r.task_total}</td>
                  <td className="p-3 text-center">{r.note_count}</td>
                  <td className="p-3 text-center">{r.event_count}</td>
                  <td className="p-3 text-center" title="Môn / bài tập / lịch thi">{r.course_count} / {r.assignment_count} / {r.exam_count}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
        </Collapsible>
      </div>

      <p className="text-xs text-slate-500">
        Trang chỉ hiện số liệu tổng hợp (ngày tham gia, lần đăng nhập, trạng thái online, số lượng mục). Nội dung việc, ghi chú của từng người không được hiển thị.
      </p>
    </div>
  );
}