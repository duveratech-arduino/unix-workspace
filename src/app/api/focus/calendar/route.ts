import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { blocksBetween } from "@/lib/ical";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

// Tải lịch iCal của Google rồi trả về các sự kiện trong ngày. Không lưu và không ghi log link.
export async function POST(req: Request) {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return fail("Chưa đăng nhập", 401);
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data } = await sb.auth.getUser(token);
  if (!data.user) return fail("Phiên đăng nhập không hợp lệ", 401);

  const body = await req.json().catch(() => null);
  const { url, from, to } = body ?? {};
  // Chỉ cho phép link lịch của Google, tránh việc máy chủ bị dùng để gọi địa chỉ khác
  if (typeof url !== "string" || !/^https:\/\/calendar\.google\.com\/calendar\/ical\/[^?#]+\.ics$/.test(url))
    return fail("Link chưa đúng. Cần địa chỉ iCal của Google Calendar, kết thúc bằng .ics", 400);
  if (typeof from !== "number" || typeof to !== "number" || to <= from || to - from > 2 * 864e5)
    return fail("Khoảng ngày không hợp lệ", 400);

  try {
    const res = await fetch(url, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15_000) });
    if (!res.ok) return fail("Google không trả về lịch. Kiểm tra lại link.", 502);
    const ics = await res.text();
    if (ics.length > 5_000_000) return fail("Lịch quá lớn", 413);
    return NextResponse.json({ blocks: blocksBetween(ics, from, to) });
  } catch {
    return fail("Không tải hoặc không đọc được lịch", 502);
  }
}
