"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import { WorkspaceProvider } from "@/lib/workspace";
import Sidebar from "@/components/Sidebar";
import Heartbeat from "@/components/Heartbeat";
import Snow from "@/components/Snow";
import DatePickerOpen from "@/components/DatePickerOpen";
import AutoMenu from "@/components/AutoMenu";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sb = getSupabase();
    sb.auth.getSession().then(({ data }) => {
      if (!data.session) router.replace("/login");
      else setReady(true);
    });
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => {
      if (!session) router.replace("/login");
    });
    return () => sub.subscription.unsubscribe();
  }, [router]);

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-slate-400" role="status">
        <div className="spinner" />
        <span className="text-sm">Đang tải…</span>
      </div>
    );
  }
  return (
    <WorkspaceProvider>
      <div className="flex min-h-screen flex-col md:flex-row">
        <Heartbeat />
        <AutoMenu />
        <Sidebar />
        <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
      </div>
      <Snow />
      <DatePickerOpen />
    </WorkspaceProvider>
  );
}
