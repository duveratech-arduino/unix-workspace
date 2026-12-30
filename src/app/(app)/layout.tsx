"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import { WorkspaceProvider } from "@/lib/workspace";
import Sidebar from "@/components/Sidebar";
import Heartbeat from "@/components/Heartbeat";
import Snow from "@/components/Snow";
import DatePickerOpen from "@/components/DatePickerOpen";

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

  if (!ready) return <div className="p-6 text-slate-400">Đang tải…</div>;
  return (
    <WorkspaceProvider>
      <div className="flex min-h-screen flex-col md:flex-row">
        <Heartbeat />
        <Sidebar />
        <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 p-4 pb-24 md:p-8">{children}</main>
      </div>
      <Snow />
      <DatePickerOpen />
    </WorkspaceProvider>
  );
}