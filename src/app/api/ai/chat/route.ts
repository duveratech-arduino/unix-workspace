import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { PROVIDERS, SYSTEM_PROMPT, buildContext, callProvider, parseProposals, planPrompt, type ChatMsg, type ImgPart } from "@/lib/ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const IMG_MIMES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGES = 4;
const MAX_IMG_CHARS = 3_600_000; // tổng độ dài base64, giữ dưới giới hạn ~4,5MB của Vercel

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

  let body: {
    provider?: string;
    workspace_id?: string;
    mode?: string;
    images?: { mime?: string; data?: string }[];
    messages?: { role?: string; content?: unknown }[];
  };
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

  const isPlan = body.mode === "plan";

  // Ảnh chỉ nhận ở chế độ lên lịch
  const images: ImgPart[] = [];
  let total = 0;
  if (isPlan) {
    for (const im of (body.images ?? []).slice(0, MAX_IMAGES)) {
      if (typeof im?.data !== "string" || typeof im?.mime !== "string" || !IMG_MIMES.includes(im.mime)) continue;
      total += im.data.length;
      images.push({ mime: im.mime, data: im.data });
    }
    if (total > MAX_IMG_CHARS) return NextResponse.json({ error: "Ảnh quá nặng, hãy gửi ít ảnh hơn hoặc ảnh nhỏ hơn." }, { status: 413 });
    if (images.length && provider === "ollama") return NextResponse.json({ error: "Ollama không đọc được ảnh, hãy chọn Gemini, Claude hoặc OpenAI." }, { status: 400 });
  }

  const ctx = await buildContext(sb, body.workspace_id, u.user.id);
  if (!ctx) return NextResponse.json({ error: "Không có quyền truy cập workspace này" }, { status: 403 });

  try {
    if (isPlan) {
      const last = msgs[msgs.length - 1];
      const raw = await callProvider(
        provider,
        `${planPrompt()}\n\n=== DỮ LIỆU WORKSPACE ===\n${ctx}`,
        [{ role: "user", content: last.content, images }],
        { json: true, maxTokens: 8000 },
      );
      const { summary, items } = parseProposals(raw);
      return NextResponse.json({
        reply: summary || (items.length ? "Đây là các mục AI đề xuất." : "AI không tìm thấy mục nào để đề xuất."),
        proposals: items,
      });
    }

    const reply = await callProvider(provider, `${SYSTEM_PROMPT}\n\n=== DỮ LIỆU WORKSPACE ===\n${ctx}`, msgs);
    return NextResponse.json({ reply: reply || "(AI không trả lời nội dung nào)" });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Lỗi khi gọi AI" }, { status: 502 });
  }
}