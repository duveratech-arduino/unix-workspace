"use client";

type Status = "done" | "doing" | "todo";

type SystemItem = {
  name: string;
  desc: string;
  status: Status;
  progress: number; // 0-100
};

type LogItem = {
  date: string; // YYYY-MM-DD
  title: string;
  detail: string;
};

const STATUS: Record<Status, { label: string; cls: string; bar: string }> = {
  done: { label: "Đã hoàn thành", cls: "bg-emerald-500/20 text-emerald-300", bar: "bg-emerald-500" },
  doing: { label: "Đang làm", cls: "bg-amber-500/20 text-amber-300", bar: "bg-amber-500" },
  todo: { label: "Sắp tới", cls: "bg-slate-700 text-slate-300", bar: "bg-slate-500" },
};

// Sửa danh sách này mỗi khi có hệ thống mới được cập nhật
const SYSTEMS: SystemItem[] = [
  { name: "Đăng nhập và đăng ký", desc: "Ai đăng ký cũng tự có workspace riêng.", status: "done", progress: 100 },
  { name: "Công việc (Tasks)", desc: "Người phụ trách, hạn chót, mức ưu tiên.", status: "done", progress: 100 },
  { name: "Học tập (Study)", desc: "Môn học, bài tập, lịch thi.", status: "done", progress: 100 },
  { name: "Ghi chú (Notes)", desc: "Ghi chú cá nhân theo thẻ.", status: "done", progress: 100 },
  { name: "Lịch (Calendar)", desc: "Xem theo ngày, sửa/xoá sự kiện, gợi ý xếp lịch.", status: "done", progress: 100 },
  { name: "Nhóm (Team)", desc: "Vai trò, tiến độ từng người, lời mời, đổi tên nhóm.", status: "done", progress: 100 },
  { name: "Thông báo", desc: "Chủ nhóm gửi thông báo cho thành viên.", status: "done", progress: 100 },
  { name: "Trợ lý AI", desc: "Trò chuyện với AI ngay trong workspace.", status: "done", progress: 100 },
  { name: "Chi tiết dự án", desc: "Bấm vào dự án, tick việc nhỏ, tự tính % hoàn thành.", status: "doing", progress: 0 },
  { name: "Tổng quan (Dashboard)", desc: "Hiện việc đến hạn, học tập, lịch tuần, tiến độ dự án.", status: "doing", progress: 0 },
  { name: "Nhật ký hoạt động", desc: "Xem lại ai đã làm gì trong nhóm.", status: "todo", progress: 0 },
];

// Thêm dòng mới lên ĐẦU danh sách này
const LOG: LogItem[] = [
  {
    date: "2026-12-02",
    title: "Đổi tên nhóm",
    detail: "Chủ nhóm và quản trị viên có thể đổi tên nhóm ngay ở trang Team.",
  },
  {
    date: "2026-12-02",
    title: "Trang Cập nhật",
    detail: "Thêm trang này để theo dõi hệ thống nào đã xong và đang làm.",
  },
];

export default function UpdatesPage() {
  const done = SYSTEMS.filter((s) => s.status === "done").length;
  const total = SYSTEMS.length;
  const overall = Math.round(SYSTEMS.reduce((sum, s) => sum + s.progress, 0) / total);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Cập nhật hệ thống</h1>
        <p className="text-sm text-slate-400">Theo dõi những phần đã hoàn thiện và những phần đang được làm thêm.</p>
      </div>

      <div className="card">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold">Tiến độ chung</span>
          <span className="text-slate-400">{done}/{total} hệ thống hoàn thành · {overall}%</span>
        </div>
        <div className="mt-2 h-2 rounded bg-slate-800">
          <div className="h-2 rounded bg-emerald-500" style={{ width: overall + "%" }} />
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {SYSTEMS.map((s) => (
          <div key={s.name} className="card">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-semibold">{s.name}</div>
                <div className="text-xs text-slate-400">{s.desc}</div>
              </div>
              <span className={`whitespace-nowrap rounded px-2 py-0.5 text-xs ${STATUS[s.status].cls}`}>
                {STATUS[s.status].label}
              </span>
            </div>
            <div className="mt-3 h-2 rounded bg-slate-800">
              <div className={`h-2 rounded ${STATUS[s.status].bar}`} style={{ width: s.progress + "%" }} />
            </div>
            <div className="mt-1 text-right text-xs text-slate-400">{s.progress}%</div>
          </div>
        ))}
      </div>

      <div className="card">
        <h2 className="mb-2 font-semibold">Có gì mới</h2>
        {LOG.map((l, i) => (
          <div key={i} className="border-b border-slate-800 py-2 text-sm last:border-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{l.title}</span>
              <span className="text-xs text-slate-500">{l.date}</span>
            </div>
            <div className="text-slate-400">{l.detail}</div>
          </div>
        ))}
      </div>
    </div>
  );
}