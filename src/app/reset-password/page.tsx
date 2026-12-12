"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [status, setStatus] = useState<"checking" | "ready" | "invalid" | "done">("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const sb = getSupabase();
    let alive = true;
    // getSession chờ Supabase đọc xong link trong email (đổi mã thành phiên tạm) rồi mới trả kết quả
    sb.auth.getSession().then(({ data }) => {
      if (alive) setStatus(data.session ? "ready" : "invalid");
    });
    const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session)) setStatus((s) => (s === "done" ? s : "ready"));
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    if (password.length < 6) return setMsg("Mật khẩu cần tối thiểu 6 ký tự.");
    if (password !== confirm) return setMsg("Hai ô mật khẩu chưa giống nhau.");
    setBusy(true);
    const { error } = await getSupabase().auth.updateUser({ password });
    setBusy(false);
    if (error) return setMsg(error.message);
    setStatus("done");
    setTimeout(() => router.replace("/"), 1500);
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-sm space-y-3">
        <h1 className="text-xl font-bold">Đặt lại mật khẩu</h1>

        {status === "checking" && <p className="text-sm text-slate-400">Đang kiểm tra link…</p>}

        {status === "invalid" && (
          <>
            <p className="text-sm text-amber-400">
              Link không hợp lệ, đã hết hạn, hoặc bạn đang mở bằng trình duyệt khác với nơi đã bấm “Quên mật khẩu”. Hãy yêu cầu gửi lại link và mở bằng cùng một trình duyệt.
            </p>
            <button type="button" className="btn w-full" onClick={() => router.replace("/login")}>Về trang đăng nhập</button>
          </>
        )}

        {status === "ready" && (
          <form onSubmit={submit} className="space-y-3">
            <p className="text-sm text-slate-400">Nhập mật khẩu mới cho tài khoản của bạn.</p>
            <input className="input" type="password" placeholder="Mật khẩu mới (tối thiểu 6 ký tự)" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required />
            <input className="input" type="password" placeholder="Nhập lại mật khẩu mới" minLength={6} value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
            {msg && <p className="text-sm text-amber-400">{msg}</p>}
            <button className="btn w-full" disabled={busy}>{busy ? "Đang lưu…" : "Lưu mật khẩu mới"}</button>
          </form>
        )}

        {status === "done" && <p className="text-sm text-emerald-400">Đã đổi mật khẩu. Đang chuyển vào web…</p>}
      </div>
    </main>
  );
}