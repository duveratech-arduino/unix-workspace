"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const sb = getSupabase();
    const { data, error } =
      mode === "login"
        ? await sb.auth.signInWithPassword({ email, password })
        : await sb.auth.signUp({ email, password });
    setBusy(false);
    if (error) return setMsg(error.message);
    if (data.session) router.replace("/");
    else setMsg("Kiểm tra email để xác nhận tài khoản, rồi đăng nhập.");
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-3">
        <h1 className="text-xl font-bold">UNIX Workspace</h1>
        <p className="text-sm text-slate-400">{mode === "login" ? "Đăng nhập để tiếp tục" : "Tạo tài khoản mới"}</p>
        <input className="input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className="input" type="password" placeholder="Mật khẩu (tối thiểu 6 ký tự)" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required />
        {msg && <p className="text-sm text-amber-400">{msg}</p>}
        <button className="btn w-full" disabled={busy}>{mode === "login" ? "Đăng nhập" : "Đăng ký"}</button>
        <button type="button" className="btn-ghost w-full" onClick={() => setMode(mode === "login" ? "signup" : "login")}>
          {mode === "login" ? "Chưa có tài khoản? Đăng ký" : "Đã có tài khoản? Đăng nhập"}
        </button>
      </form>
    </main>
  );
}
