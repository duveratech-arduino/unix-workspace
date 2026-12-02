import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { availableProviders } from "@/lib/ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data } = await sb.auth.getUser(token);
  if (!data.user) return NextResponse.json({ error: "Phiên đăng nhập không hợp lệ" }, { status: 401 });
  return NextResponse.json({ providers: availableProviders() });
}
