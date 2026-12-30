"use client";
import { useEffect } from "react";
import { getSupabase } from "@/lib/supabase";

declare global {
  interface Window { __uwToken?: () => Promise<string | null> }
}

export default function FocusPage() {
  // Trang Nhật ký 1 giờ (nằm trong iframe cùng tên miền) xin token ở đây để gọi API giám sát AI.
  useEffect(() => {
    window.__uwToken = async () => (await getSupabase().auth.getSession()).data.session?.access_token ?? null;
    return () => { delete window.__uwToken; };
  }, []);

  return (
    <div className="space-y-3">
      <iframe
        src="/focus-log/index.html"
        title="Nhật ký 1 giờ"
        allow="display-capture; picture-in-picture; fullscreen"
        className="h-[calc(100vh-6rem)] min-h-[680px] w-full rounded-xl border border-slate-800 bg-slate-950"
      />
    </div>
  );
}
