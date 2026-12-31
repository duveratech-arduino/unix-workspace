import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { PROVIDERS, callProvider } from "@/lib/ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const lastCall = new Map<string, number>();
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const SYSTEM = `Bạn lập kế hoạch cho một phiên học hoặc nghiên cứu của sinh viên.
Chỉ trả về JSON đúng dạng: {"steps":[{"minutes":15,"task":"...","how":"..."}]}
- Tổng "minutes" bằng đúng thời lượng phiên, mỗi bước ít nhất 5 phút, tối đa 8 bước, xếp theo thứ tự làm.
- Có ghi nhiệm vụ thì bám theo đó, không bỏ việc nào, không thêm việc lạc đề. Chưa ghi thì đề xuất dựa trên tên phiên.
- "task" là việc cụ thể (tối đa 12 từ). "how" nói học gì, làm thế nào, xong thì có kết quả gì (tối đa 30 từ).
- Không bịa tên tài liệu, chương, số trang hay link. Viết tiếng Việt.`;

export async function POST(req: Request) {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return fail("Chưa đăng nhập", 401);
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: u } = await sb.auth.getUser(token);
  if (!u.user) return fail("Phiên đăng nhập không hợp lệ", 401);
  // Cùng quy định với giám sát AI: mặc định chỉ chủ web, mở cho mọi người bằng FOCUS_AI_PUBLIC=on
  if (process.env.FOCUS_AI_PUBLIC !== "on") {
    const { data: sup } = await sb.rpc("is_super");
    if (sup !== true) return fail("Tính năng này đang giới hạn cho chủ web.", 403);
  }
  if (Date.now() - (lastCall.get(u.user.id) ?? 0) < 5_000) return fail("Gửi quá nhanh, thử lại sau ít giây.", 429);
  lastCall.set(u.user.id, Date.now());
  if (!PROVIDERS.gemini?.enabled()) return fail("Gemini chưa được cấu hình", 400);

  const body = await req.json().catch(() => null);
  const title = String(body?.title ?? "").slice(0, 140);
  const note = String(body?.note ?? "").slice(0, 1500);
  const total = Math.round(Number(body?.minutes));
  if (!title || !(total >= 5 && total <= 720)) return fail("Phiên cần dài từ 5 phút đến 12 giờ", 400);

  try {
    const raw = await callProvider("gemini", SYSTEM,
      [{ role: "user", content: `Tên phiên: ${title}\nThời lượng: ${total} phút\nNhiệm vụ đã ghi:\n${note || "(chưa ghi)"}` }],
      { json: true, maxTokens: 3000 });
    const parsed = JSON.parse(raw.match(/\{[\s\S]*\}/)?.[0] ?? raw);
    let used = 0;
    const steps: { minutes: number; task: string; how: string }[] = [];
    for (const s of Array.isArray(parsed.steps) ? parsed.steps.slice(0, 8) : []) {
      const minutes = Math.min(Math.max(1, Math.round(Number(s.minutes) || 0)), total - used);
      if (minutes <= 0) break;
      used += minutes;
      steps.push({ minutes, task: String(s.task ?? "").slice(0, 140), how: String(s.how ?? "").slice(0, 300) });
    }
    if (!steps.length) return fail("AI chưa chia được, thử lại.", 502);
    steps[steps.length - 1].minutes += total - used; // cho khớp đúng thời lượng phiên
    return NextResponse.json({ steps });
  } catch {
    return fail("Lỗi khi gọi AI, thử lại sau.", 502);
  }
}
