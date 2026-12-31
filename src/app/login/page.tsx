"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

type Mode = "login" | "signup" | "forgot";

const NAV: [string, string][] = [["#loi-ich", "Lợi ích"], ["#tinh-nang", "Tính năng"], ["#lo-trinh", "Lộ trình"], ["#hoi-dap", "Hỏi đáp"]];
const STATS: [string, string][] = [["10+", "mục chức năng"], ["4", "vai trò trong nhóm"], ["1", "nơi cho việc, học, dự án"], ["100%", "giao diện tiếng Việt"]];
const WHY = [
  { i: "🗂️", t: "Mọi thứ ở một nơi", d: "Việc cần làm, dự án, bài tập, lịch thi và ghi chú nằm chung, không phải nhảy qua nhiều app." },
  { i: "👥", t: "Làm nhóm rõ ràng", d: "Giao việc, xem tiến độ từng người, ai trễ hạn thấy ngay. Mỗi người có vai trò riêng." },
  { i: "🤖", t: "AI đề xuất, bạn duyệt", d: "AI gợi ý lịch học và việc cần làm, bạn xem rồi mới bấm thêm. Không tự ý đổi dữ liệu." },
  { i: "📱", t: "Dùng được trên điện thoại", d: "Giao diện tự co giãn theo màn hình, có chế độ tối dễ nhìn khi làm khuya." },
  { i: "🔒", t: "Dữ liệu có phân quyền", d: "Dữ liệu cá nhân chỉ bạn thấy. Dữ liệu nhóm chỉ thành viên thấy, theo đúng vai trò." },
  { i: "⚡", t: "Đồng bộ trực tiếp", d: "Ai sửa file hay thêm ảnh trong Sandbox thì cả nhóm thấy ngay, không cần tải lại." },
];
const FEATURES = [
  { i: "✅", t: "Công việc", d: "Cần làm, Đang làm, Xong. Có mức ưu tiên và hạn nộp." },
  { i: "📁", t: "Dự án", d: "Mục tiêu và số việc đã xong của từng dự án." },
  { i: "📚", t: "Học tập", d: "Môn học, bài tập, lịch thi, việc gần hạn lên trước." },
  { i: "📅", t: "Lịch", d: "Xem theo ngày, thêm sửa xoá nhanh, gợi ý xếp lịch." },
  { i: "📝", t: "Ghi chú", d: "Ghi nhanh ý tưởng, gắn thẻ để tìm lại." },
  { i: "💻", t: "Sandbox", d: "File code, văn bản và ảnh dùng chung cho cả nhóm." },
  { i: "⏱️", t: "Nhật ký 1 giờ", d: "Đồng hồ 60 phút, ghi lại giờ vừa rồi, xem điểm tập trung." },
  { i: "✨", t: "AI Assistant", d: "Phân tích tiến độ, lập kế hoạch, đề xuất lịch từ mô tả hoặc ảnh." },
];
const STEPS = [
  { t: "Tạo tài khoản", d: "Đăng ký bằng email, có ngay không gian làm việc riêng.", s: "Sẵn sàng bắt đầu" },
  { t: "Nhập việc và lịch", d: "Thêm công việc, môn học, lịch thi, hoặc nhờ AI đề xuất.", s: "Mọi thứ vào một chỗ" },
  { t: "Mời nhóm vào", d: "Mời bạn bè bằng email, mỗi người một vai trò.", s: "Cùng theo dõi tiến độ" },
  { t: "Giữ nhịp mỗi ngày", d: "Dùng Nhật ký 1 giờ và AI để biết thời gian trôi đi đâu.", s: "Bớt trễ hạn" },
];
const FAQ = [
  ["Dữ liệu của tôi ai xem được?", "Việc, môn học, lịch thi và ghi chú cá nhân chỉ bạn xem được. Dữ liệu nhóm chỉ thành viên nhóm thấy, theo vai trò. Chủ web xem được thống kê cơ bản như số tài khoản, số nhóm và trạng thái online."],
  ["Tôi quên mật khẩu thì sao?", "Bấm “Quên mật khẩu?” ở khung đăng nhập, nhập email, rồi mở link trong thư bằng chính trình duyệt bạn vừa dùng để yêu cầu."],
  ["AI có tự thay đổi dữ liệu của tôi không?", "Không. AI chỉ đề xuất các mục. Bạn xem, bỏ mục không ưng, rồi bấm “Thêm tất cả” thì mới ghi vào dữ liệu."],
  ["Mời bạn vào nhóm bằng cách nào?", "Chủ nhóm hoặc quản trị viên mời bằng email. Người được mời bấm Chấp nhận trong trang Team là vào nhóm."],
  ["Dùng được trên điện thoại không?", "Được. Giao diện tự co giãn theo màn hình và có chế độ tối."],
];

function Preview() {
  const projects = [["Đồ án Arduino", 70], ["Ôn thi cuối kỳ", 45], ["Website nhóm", 90]] as const;
  const tasks = [["Nộp báo cáo tuần 3", "Cao", "bg-red-500/20 text-red-300"], ["Ôn chương 4 Giải tích", "Vừa", "bg-amber-500/20 text-amber-300"], ["Dọn lại ghi chú", "Thấp", "bg-slate-700 text-slate-300"]] as const;
  return (
    <div className="card space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Tổng quan</h3>
        <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-400">Ví dụ minh hoạ</span>
      </div>
      <div className="space-y-3">
        {projects.map(([n, p]) => (
          <div key={n}>
            <div className="mb-1 flex justify-between text-sm"><span>{n}</span><span className="text-slate-400">{p}%</span></div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${p}%` }} /></div>
          </div>
        ))}
      </div>
      <div className="space-y-2">
        {tasks.map(([t, p, c]) => (
          <div key={t} className="flex items-center justify-between rounded-lg bg-slate-900 px-3 py-2 text-sm">
            <span>{t}</span><span className={`rounded px-2 py-0.5 text-xs ${c}`}>{p}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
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
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
      setBusy(false);
      if (error) return setMsg(error.message);
      return setMsg("Nếu email này có tài khoản, một thư đặt lại mật khẩu đã được gửi. Kiểm tra cả mục thư rác, rồi mở link bằng chính trình duyệt này.");
    }

    const { data, error } =
      mode === "login" ? await sb.auth.signInWithPassword({ email, password }) : await sb.auth.signUp({ email, password });
    setBusy(false);
    if (error) return setMsg(error.message);
    if (data.session) router.replace("/");
    else setMsg("Kiểm tra email để xác nhận tài khoản, rồi đăng nhập.");
  }

  function go(m: Mode) {
    setMode(m);
    setMsg("");
    document.getElementById("dang-nhap")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <main className="min-h-screen scroll-smooth">
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="text-lg font-bold"><span className="text-emerald-400">UNIX</span> Workspace</div>
          <nav className="hidden gap-6 text-sm text-slate-400 md:flex">
            {NAV.map(([h, l]) => <a key={h} href={h} className="transition-colors hover:text-emerald-400">{l}</a>)}
          </nav>
          <button className="btn" onClick={() => go("login")}>Đăng nhập</button>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4">
        <section className="grid items-start gap-8 py-10 lg:grid-cols-[1fr_380px] lg:py-16">
          <div className="order-last space-y-6 lg:order-first">
            <span className="inline-block rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-300">
              Tiếng Việt · Chế độ sáng và tối · Dùng được trên điện thoại
            </span>
            <h1 className="text-3xl font-bold leading-tight md:text-5xl">
              Quản lý công việc, học tập và dự án <span className="text-emerald-400">trong một nơi</span>
            </h1>
            <p className="max-w-xl text-slate-400">
              UNIX Workspace giúp bạn và nhóm không quên việc, không trễ hạn, không lạc nhau giữa nhiều công cụ.
            </p>
            <div className="flex flex-wrap gap-3">
              <button className="btn px-5 py-3" onClick={() => go("signup")}>Tạo tài khoản</button>
              <a href="#tinh-nang" className="btn-ghost inline-block px-5 py-3">Xem tính năng</a>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2 md:grid-cols-4">
              {STATS.map(([n, l]) => (
                <div key={l} className="card">
                  <div className="text-2xl font-bold text-emerald-400">{n}</div>
                  <div className="text-xs text-slate-400">{l}</div>
                </div>
              ))}
            </div>
          </div>

          <form id="dang-nhap" onSubmit={submit} className="card order-first w-full space-y-3 lg:sticky lg:top-20">
            <h2 className="text-xl font-bold">{mode === "login" ? "Đăng nhập" : mode === "signup" ? "Tạo tài khoản" : "Quên mật khẩu"}</h2>
            <p className="text-sm text-slate-400">
              {mode === "login" ? "Đăng nhập để tiếp tục" : mode === "signup" ? "Chỉ cần email và mật khẩu" : "Nhập email để nhận link đặt lại mật khẩu"}
            </p>
            <input className="input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            {mode !== "forgot" && (
              <input className="input" type="password" placeholder="Mật khẩu (tối thiểu 6 ký tự)" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required />
            )}
            {msg && <p className="text-sm text-amber-400">{msg}</p>}
            <button className="btn w-full" disabled={busy}>
              {busy ? "Đang xử lý…" : mode === "login" ? "Đăng nhập" : mode === "signup" ? "Đăng ký" : "Gửi link đặt lại mật khẩu"}
            </button>
            {mode === "login" && (
              <button type="button" className="w-full text-sm text-slate-400 hover:text-emerald-400" onClick={() => { setMode("forgot"); setMsg(""); }}>Quên mật khẩu?</button>
            )}
            {mode === "forgot" ? (
              <button type="button" className="btn-ghost w-full" onClick={() => { setMode("login"); setMsg(""); }}>Quay lại đăng nhập</button>
            ) : (
              <button type="button" className="btn-ghost w-full" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setMsg(""); }}>
                {mode === "login" ? "Chưa có tài khoản? Đăng ký" : "Đã có tài khoản? Đăng nhập"}
              </button>
            )}
          </form>
        </section>

        <section id="loi-ich" className="scroll-mt-20 space-y-6 py-10">
          <div className="space-y-2 text-center">
            <h2 className="text-2xl font-bold md:text-3xl">Vì sao nên dùng UNIX Workspace</h2>
            <p className="mx-auto max-w-2xl text-slate-400">Làm ít công cụ hơn, nhìn rõ tiến độ hơn, và giữ nhịp học làm mỗi ngày.</p>
          </div>
          <div className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {WHY.map((w) => (
              <div key={w.t} className="card space-y-2">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-2xl">{w.i}</div>
                <div className="font-semibold">{w.t}</div>
                <p className="text-sm text-slate-400">{w.d}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="grid items-center gap-8 py-10 lg:grid-cols-2">
          <div className="space-y-3">
            <h2 className="text-2xl font-bold md:text-3xl">Nhìn một lần là biết đang đến đâu</h2>
            <p className="text-slate-400">Tiến độ từng dự án, việc nào gấp, việc nào đã xong đều hiện trên trang tổng quan. Khỏi phải ngồi cộng trừ hay hỏi từng người.</p>
          </div>
          <Preview />
        </section>

        <section id="tinh-nang" className="scroll-mt-20 space-y-6 py-10">
          <h2 className="text-center text-2xl font-bold md:text-3xl">Có những gì bên trong</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <div key={f.t} className="card space-y-2">
                <div className="text-2xl">{f.i}</div>
                <div className="font-semibold">{f.t}</div>
                <p className="text-sm text-slate-400">{f.d}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="lo-trinh" className="scroll-mt-20 space-y-6 py-10">
          <h2 className="text-center text-2xl font-bold md:text-3xl">Bắt đầu trong 4 bước</h2>
          <div className="grid gap-4 md:grid-cols-4">
            {STEPS.map((s, i) => (
              <div key={s.t} className="card relative space-y-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500 font-bold text-slate-950">{i + 1}</div>
                <div className="font-semibold">{s.t}</div>
                <p className="text-sm text-slate-400">{s.d}</p>
                <div className="text-xs font-medium text-emerald-400">{s.s}</div>
              </div>
            ))}
          </div>
        </section>

        <section id="hoi-dap" className="mx-auto max-w-3xl scroll-mt-20 space-y-4 py-10">
          <h2 className="text-center text-2xl font-bold md:text-3xl">Câu hỏi thường gặp</h2>
          {FAQ.map(([q, a]) => (
            <details key={q} className="group card">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-medium">
                {q}
                <span className="text-emerald-400 transition-transform group-open:rotate-180" aria-hidden="true">▾</span>
              </summary>
              <p className="mt-3 text-sm text-slate-400">{a}</p>
            </details>
          ))}
        </section>

        <section className="my-10 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-8 text-center">
          <h2 className="text-2xl font-bold">Sẵn sàng giữ nhịp học và làm?</h2>
          <p className="mx-auto mt-2 max-w-xl text-slate-300">Tạo tài khoản chỉ mất một phút, bạn có ngay không gian làm việc riêng.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button className="btn px-5 py-3" onClick={() => go("signup")}>Tạo tài khoản</button>
            <button className="btn-ghost px-5 py-3" onClick={() => go("login")}>Tôi đã có tài khoản</button>
          </div>
        </section>
      </div>

      <footer className="border-t border-slate-800 py-8 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-6xl space-y-2 px-4">
          <div className="flex flex-wrap justify-center gap-5 text-slate-400">
            {NAV.map(([h, l]) => <a key={h} href={h} className="hover:text-emerald-400">{l}</a>)}
          </div>
          <p>Minh bạch: chủ web xem được thống kê cơ bản như số tài khoản, số nhóm và trạng thái online.</p>
          <p>© UNIX Workspace</p>
        </div>
      </footer>

      <button
        onClick={() => go("login")}
        className="fixed bottom-4 left-4 z-30 rounded-full bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 shadow-lg md:hidden"
      >
        Đăng nhập
      </button>
    </main>
  );
}