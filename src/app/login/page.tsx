"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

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
    <main className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-3">
        <h1 className="text-xl font-bold">UNIX Workspace</h1>
        <p className="text-sm text-slate-400">
          {mode === "login" ? "Đăng nhập để tiếp tục" : mode === "signup" ? "Tạo tài khoản mới" : "Nhập email để nhận link đặt lại mật khẩu"}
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
    </main>
  );
}