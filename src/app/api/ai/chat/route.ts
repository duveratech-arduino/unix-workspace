import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { PROVIDERS, SYSTEM_PROMPT, buildContext, callProvider, type ChatMsg } from "@/lib/ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

  // Client mang token của người dùng, nên mọi truy vấn đều chịu RLS: AI chỉ đọc được dữ liệu người đó được phép xem.
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: u } = await sb.auth.getUser(token);
  if (!u.user) return NextResponse.json({ error: "Phiên đăng nhập không hợp lệ" }, { status: 401 });

  let body: { provider?: string; workspace_id?: string; messages?: { role?: string; content?: unknown }[] };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ" }, { status: 400 }); }

  const provider = body.provider ?? "";
  if (!PROVIDERS[provider] || !PROVIDERS[provider].enabled()) return NextResponse.json({ error: "Nhà cung cấp AI chưa được cấu hình" }, { status: 400 });
  if (!body.workspace_id) return NextResponse.json({ error: "Thiếu workspace" }, { status: 400 });

  let msgs: ChatMsg[] = (body.messages ?? [])
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-20)
    .map((m) => ({ role: m.role as "user" | "assistant", content: String(m.content).slice(0, 4000) }));
  while (msgs.length && msgs[0].role !== "user") msgs = msgs.slice(1);
  if (!msgs.length || msgs[msgs.length - 1].role !== "user") return NextResponse.json({ error: "Thiếu câu hỏi" }, { status: 400 });

  const ctx = await buildContext(sb, body.workspace_id, u.user.id);
  if (!ctx) return NextResponse.json({ error: "Không có quyền truy cập workspace này" }, { status: 403 });

  try {
    const reply = await callProvider(provider, `${SYSTEM_PROMPT}\n\n=== DỮ LIỆU WORKSPACE ===\n${ctx}`, msgs);
    return NextResponse.json({ reply: reply || "(AI không trả lời nội dung nào)" });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Lỗi khi gọi AI" }, { status: 502 });
  }
}
