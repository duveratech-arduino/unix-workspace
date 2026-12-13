"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

const BENEFITS = [
  { icon: "🗂️", title: "Mọi thứ ở một nơi", text: "Việc cần làm, dự án, bài tập, lịch thi và ghi chú nằm chung một chỗ, không phải nhảy qua nhiều app." },
  { icon: "👥", title: "Làm nhóm rõ ràng", text: "Giao việc, xem tiến độ từng người, ai trễ hạn thì thấy ngay. Mỗi người có vai trò riêng trong nhóm." },
  { icon: "🤖", title: "Có AI hỗ trợ", text: "Hỏi AI nên làm gì tiếp theo, hoặc nhờ AI đề xuất lịch học, lịch làm việc rồi bạn duyệt trước khi thêm." },
];

const FEATURES = [
  { icon: "✅", title: "Công việc", text: "Chia việc theo trạng thái Cần làm, Đang làm, Xong. Có mức ưu tiên và hạn nộp." },
  { icon: "📁", title: "Dự án", text: "Theo dõi mục tiêu và số việc đã xong của từng dự án, cá nhân hay theo nhóm." },
  { icon: "📚", title: "Học tập", text: "Quản lý môn học, bài tập và lịch thi, việc nào gần hạn được đưa lên trước." },
  { icon: "📅", title: "Lịch", text: "Xem sự kiện theo ngày, thêm sửa xoá nhanh, và có gợi ý xếp lịch tự động." },
  { icon: "📝", title: "Ghi chú", text: "Viết nhanh ý tưởng, gắn thẻ để tìm lại dễ dàng." },
  { icon: "💻", title: "Sandbox", text: "File code và văn bản dùng chung cho cả nhóm, ai sửa thì mọi người thấy ngay." },
  { icon: "🔔", title: "Thông báo & lời mời", text: "Chủ nhóm gửi thông báo cho cả nhóm, mời thành viên bằng email." },
  { icon: "✨", title: "AI Assistant", text: "Phân tích tiến độ, lập kế hoạch học tập, đề xuất lịch từ mô tả hoặc ảnh thời khoá biểu." },
];

const STEPS = [
  { n: "1", title: "Tạo tài khoản", text: "Đăng ký bằng email, bạn có ngay không gian làm việc riêng." },
  { n: "2", title: "Nhập việc và lịch", text: "Thêm công việc, môn học, lịch thi, hoặc để AI đề xuất giúp." },
  { n: "3", title: "Mời nhóm vào", text: "Mời bạn bè hoặc đồng đội để cùng theo dõi tiến độ." },
];

function Preview() {
  const projects = [
    { name: "Đồ án Arduino", pct: 70 },
    { name: "Ôn thi cuối kỳ", pct: 45 },
    { name: "Website nhóm", pct: 90 },
  ];
  const tasks = [
    { t: "Nộp báo cáo tuần 3", p: "Cao", c: "bg-red-500/20 text-red-300" },
    { t: "Ôn chương 4 Giải tích", p: "Vừa", c: "bg-amber-500/20 text-amber-300" },
    { t: "Dọn lại ghi chú", p: "Thấp", c: "bg-slate-700 text-slate-300" },
  ];
  return (
    <div className="card space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Tổng quan</h3>
        <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-400">Ví dụ minh hoạ</span>
      </div>
      <div className="space-y-3">
        {projects.map((p) => (
          <div key={p.name}>
            <div className="mb-1 flex justify-between text-sm">
              <span>{p.name}</span>
              <span className="text-slate-400">{p.pct}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-800">
              <div className="h-full rounded-full bg-emerald-500" style={{ width: `${p.pct}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="space-y-2">
        {tasks.map((x) => (
          <div key={x.t} className="flex items-center justify-between rounded-lg bg-slate-900 px-3 py-2 text-sm">
            <span>{x.t}</span>
            <span className={`rounded px-2 py-0.5 text-xs ${x.c}`}>{x.p}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const sb = getSupabase();

    if (mode === "forgot") {
      const { error } = await sb.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      setBusy(false);
      if (error) return setMsg(error.message);
      return setMsg("Nếu email này có tài khoản, một thư đặt lại mật khẩu đã được gửi. Kiểm tra cả mục thư rác, rồi mở link bằng chính trình duyệt này.");
    }

    const { data, error } =
      mode === "login"
        ? await sb.auth.signInWithPassword({ email, password })
        : await sb.auth.signUp({ email, password });
    setBusy(false);
    if (error) return setMsg(error.message);
    if (data.session) router.replace("/");
    else setMsg("Kiểm tra email để xác nhận tài khoản, rồi đăng nhập.");
  }

  function switchMode(m: "login" | "signup" | "forgot") {
    setMode(m);
    setMsg("");
  }

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-6xl px-4 py-8 md:py-14">
        <header className="mb-8 flex items-center justify-between">
          <div className="text-lg font-bold">
            <span className="text-emerald-400">UNIX</span> Workspace
          </div>
          <a href="#tinh-nang" className="text-sm text-slate-400 hover:text-emerald-400">Tính năng</a>
        </header>

        <section className="grid items-start gap-8 lg:grid-cols-[1fr_380px]">
          <div className="order-last space-y-6 lg:order-first">
            <div className="space-y-3">
              <h1 className="text-3xl font-bold leading-tight md:text-4xl">
                Quản lý công việc, học tập và dự án <span className="text-emerald-400">trong một nơi</span>
              </h1>
              <p className="max-w-xl text-slate-400">
                UNIX Workspace giúp bạn và nhóm của bạn không bị quên việc, trễ hạn hay lạc nhau giữa nhiều công cụ. Giao diện tiếng Việt, chế độ tối dễ nhìn, dùng được cả trên điện thoại.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {BENEFITS.map((b) => (
                <div key={b.title} className="card space-y-2">
                  <div className="text-2xl">{b.icon}</div>
                  <div className="font-semibold">{b.title}</div>
                  <p className="text-sm text-slate-400">{b.text}</p>
                </div>
              ))}
            </div>
          </div>

          <form id="dang-nhap" onSubmit={submit} className="card order-first w-full space-y-3 lg:sticky lg:top-8">
            <h2 className="text-xl font-bold">
              {mode === "login" ? "Đăng nhập" : mode === "signup" ? "Tạo tài khoản" : "Quên mật khẩu"}
            </h2>
            <p className="text-sm text-slate-400">
              {mode === "login" ? "Đăng nhập để tiếp tục" : mode === "signup" ? "Chỉ cần email và mật khẩu" : "Nhập email để nhận link đặt lại mật khẩu"}
            </p>
            <input className="input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            {mode !== "forgot" && (
              <input className="input" type="password" placeholder="Mật khẩu (tối thiểu 6 ký tự)" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required />
            )}
            {msg && <p className="text-sm text-amber-400">{msg}</p>}
            <button className="btn w-full" disabled={busy}>
              {mode === "login" ? "Đăng nhập" : mode === "signup" ? "Đăng ký" : "Gửi link đặt lại mật khẩu"}
            </button>
            {mode === "login" && (
              <button type="button" className="w-full text-sm text-slate-400 hover:text-emerald-400" onClick={() => switchMode("forgot")}>
                Quên mật khẩu?
              </button>
            )}
            {mode === "forgot" ? (
              <button type="button" className="btn-ghost w-full" onClick={() => switchMode("login")}>Quay lại đăng nhập</button>
            ) : (
              <button type="button" className="btn-ghost w-full" onClick={() => switchMode(mode === "login" ? "signup" : "login")}>
                {mode === "login" ? "Chưa có tài khoản? Đăng ký" : "Đã có tài khoản? Đăng nhập"}
              </button>
            )}
          </form>
        </section>

        <section className="mt-14 grid items-center gap-8 lg:grid-cols-2">
          <div className="space-y-3">
            <h2 className="text-2xl font-bold">Nhìn một lần là biết đang đến đâu</h2>
            <p className="text-slate-400">
              Tiến độ từng dự án, việc nào gấp, việc nào đã xong đều hiện ngay trên trang tổng quan. Khỏi phải ngồi cộng trừ hay hỏi từng người.
            </p>
          </div>
          <Preview />
        </section>

        <section id="tinh-nang" className="mt-14 space-y-5">
          <h2 className="text-2xl font-bold">Có những gì bên trong</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <div key={f.title} className="card space-y-2">
                <div className="text-2xl">{f.icon}</div>
                <div className="font-semibold">{f.title}</div>
                <p className="text-sm text-slate-400">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-14 space-y-5">
          <h2 className="text-2xl font-bold">Bắt đầu trong 3 bước</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n} className="card flex gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500 font-bold text-slate-950">{s.n}</div>
                <div>
                  <div className="font-semibold">{s.title}</div>
                  <p className="text-sm text-slate-400">{s.text}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="text-center">
            <a href="#dang-nhap" className="btn inline-block">Đăng nhập hoặc tạo tài khoản</a>
          </div>
        </section>

        <footer className="mt-14 border-t border-slate-800 pt-6 text-center text-xs text-slate-500">
          <p>Minh bạch: chủ web xem được thống kê cơ bản như số tài khoản, số nhóm và trạng thái online.</p>
          <p className="mt-1">© UNIX Workspace</p>
        </footer>
      </div>
    </main>
  );
}