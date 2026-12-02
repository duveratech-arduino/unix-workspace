"use client";
import { useEffect, useRef, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { useWorkspace } from "@/lib/workspace";
import { PRIORITY_LABEL } from "@/lib/types";

// Bản sao kiểu "đề xuất" của lib/ai.ts (không import trực tiếp vì ai.ts chỉ dùng ở server)
type Proposal =
  | { type: "event"; title: string; kind: "personal" | "class" | "meeting"; starts_at: string; ends_at: string }
  | { type: "task"; title: string; priority: "low" | "medium" | "high"; due_date: string | null; project: string | null }
  | { type: "assignment"; title: string; due_date: string | null; course: string | null }
  | { type: "exam"; title: string; exam_date: string; location: string | null; course: string | null }
  | { type: "note"; title: string; body: string; tag: string | null };

type Msg = {
  role: "user" | "assistant";
  content: string;
  proposals?: Proposal[];
  status?: "pending" | "added" | "skipped";
  result?: string;
};
type Prov = { id: string; label: string; model: string };
type Img = { name: string; mime: string; data: string; preview: string };
type Row = Record<string, unknown>;

const TZ = "Asia/Ho_Chi_Minh";
const MAX_IMAGES = 4;
const MAX_IMG_CHARS = 3_400_000;
const TYPE_LABEL: Record<Proposal["type"], string> = { event: "Sự kiện", task: "Việc", assignment: "Bài tập", exam: "Lịch thi", note: "Ghi chú" };
const KIND_LABEL = { personal: "cá nhân", class: "lớp học", meeting: "họp" };

const fmtDT = (iso: string) => new Date(iso).toLocaleString("vi-VN", { timeZone: TZ, weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString("vi-VN", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
const fmtD = (d: string) => d.split("-").reverse().join("/");

function detail(p: Proposal): string {
  switch (p.type) {
    case "event": return `${fmtDT(p.starts_at)} đến ${fmtTime(p.ends_at)} · ${KIND_LABEL[p.kind]}`;
    case "task": return `Ưu tiên ${PRIORITY_LABEL[p.priority]}${p.due_date ? ` · hạn ${fmtD(p.due_date)}` : ""}${p.project ? ` · dự án ${p.project}` : ""}`;
    case "assignment": return `${p.due_date ? `hạn ${fmtD(p.due_date)}` : "không hạn"}${p.course ? ` · môn ${p.course}` : ""}`;
    case "exam": return `ngày ${fmtD(p.exam_date)}${p.location ? ` · ${p.location}` : ""}${p.course ? ` · môn ${p.course}` : ""}`;
    case "note": return p.body.slice(0, 120);
  }
}

// Thu nhỏ ảnh trên máy trước khi gửi (Vercel giới hạn ~4,5MB mỗi request)
async function shrink(file: File): Promise<Img> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => rej(new Error("Không đọc được ảnh"));
      im.src = url;
    });
    const scale = Math.min(1, 1800 / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d");
    if (!ctx) throw new Error("Không xử lý được ảnh");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const dataUrl = c.toDataURL("image/jpeg", 0.82);
    return { name: file.name, mime: "image/jpeg", data: dataUrl.split(",")[1], preview: dataUrl };
  } finally {
    URL.revokeObjectURL(url);
  }
}

const QUICK: { label: string; prompt: string; send: boolean }[] = [
  { label: "Phân tích tiến độ dự án", send: true, prompt: "Phân tích tiến độ các dự án trong workspace: dự án nào đang tốt, dự án nào có rủi ro, và vì sao. Kết thúc bằng các việc cần xử lý ngay." },
  { label: "Lập kế hoạch học tập", send: true, prompt: "Dựa vào môn học, bài tập và lịch thi của tôi, lập kế hoạch học tập cho 7 ngày tới, chia theo từng ngày và ưu tiên việc gần hạn." },
  { label: "Chia nhỏ mục tiêu", send: false, prompt: "Hãy chia nhỏ mục tiêu này thành các nhiệm vụ cụ thể, có thứ tự và thời gian ước tính: " },
  { label: "Phân tích hiệu suất thành viên", send: true, prompt: "Phân tích hiệu suất của từng thành viên: ai đang quá tải, ai còn rảnh, ai hay trễ hạn. Đề xuất cách phân việc lại cho cân bằng." },
  { label: "Bước tiếp theo", send: true, prompt: "Tôi nên làm gì tiếp theo? Đề xuất 3 việc ưu tiên nhất hôm nay và giải thích ngắn gọn lý do." },
];

export default function AiPage() {
  const { ws, userId, canEdit } = useWorkspace();
  const [providers, setProviders] = useState<Prov[]>([]);
  const [provider, setProvider] = useState("");
  const [mode, setMode] = useState<"chat" | "plan">("chat");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [images, setImages] = useState<Img[]>([]);
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState<number | null>(null);
  const [err, setErr] = useState("");
  const [loaded, setLoaded] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function token() {
    const { data } = await getSupabase().auth.getSession();
    return data.session?.access_token ?? "";
  }

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch("/api/ai/providers", { headers: { Authorization: `Bearer ${await token()}` } });
        const d = (await r.json()) as { providers?: Prov[] };
        const list = d.providers ?? [];
        setProviders(list);
        setProvider((p) => p || list[0]?.id || "");
      } catch { /* bỏ qua */ }
      setLoaded(true);
    })();
  }, []);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, busy]);

  async function onFiles(files: FileList | null) {
    if (!files || !files.length) return;
    setErr("");
    const room = MAX_IMAGES - images.length;
    if (room <= 0) { setErr(`Chỉ đính kèm tối đa ${MAX_IMAGES} ảnh.`); return; }
    const added: Img[] = [];
    for (const f of Array.from(files).slice(0, room)) {
      if (!f.type.startsWith("image/")) continue;
      try { added.push(await shrink(f)); } catch { setErr(`Không đọc được ảnh "${f.name}". Thử chụp màn hình hoặc lưu ảnh dạng JPG/PNG.`); }
    }
    const all = [...images, ...added];
    if (all.reduce((n, i) => n + i.data.length, 0) > MAX_IMG_CHARS) { setErr("Ảnh quá nặng, hãy bớt ảnh hoặc dùng ảnh nhỏ hơn."); return; }
    setImages(all);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function send(text: string) {
    if (busy || !provider) return;
    const planMode = mode === "plan";
    let q = text.trim();
    if (!q && planMode && images.length) q = "Đọc ảnh đính kèm và đề xuất các mục để thêm vào lịch, việc, bài tập, lịch thi.";
    if (!q) return;
    const shown = planMode && images.length ? `${q}\n[kèm ${images.length} ảnh]` : q;
    const next: Msg[] = [...msgs, { role: "user", content: shown }];
    const sendImages = planMode ? images : [];
    setMsgs(next); setInput(""); setImages([]); setBusy(true); setErr("");
    try {
      const payload = planMode
        ? { provider, workspace_id: ws.id, mode: "plan", messages: [{ role: "user", content: q }], images: sendImages.map((i) => ({ mime: i.mime, data: i.data })) }
        : { provider, workspace_id: ws.id, messages: next.map((m) => ({ role: m.role, content: m.content })) };
      const r = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${await token()}` },
        body: JSON.stringify(payload),
      });
      const d = (await r.json()) as { reply?: string; error?: string; proposals?: Proposal[] };
      if (!r.ok || !d.reply) setErr(d.error ?? "Có lỗi xảy ra.");
      else {
        const props = d.proposals ?? [];
        setMsgs([...next, { role: "assistant", content: d.reply, proposals: planMode && props.length ? props : undefined, status: planMode && props.length ? "pending" : undefined }]);
      }
    } catch {
      setErr("Không kết nối được tới máy chủ.");
    }
    setBusy(false);
  }

  function removeItem(i: number, j: number) {
    setMsgs((cur) => cur.map((m, k) => (k === i ? { ...m, proposals: (m.proposals ?? []).filter((_, x) => x !== j) } : m)));
  }

  function skip(i: number) {
    setMsgs((cur) => cur.map((m, k) => (k === i ? { ...m, status: "skipped", result: "Đã bỏ qua." } : m)));
  }

  // Trình duyệt ghi vào database bằng quyền người dùng, RLS giữ nguyên
  async function addAll(i: number) {
    const items = msgs[i]?.proposals ?? [];
    if (!items.length || adding !== null) return;
    setAdding(i);
    const sb = getSupabase();
    const [cs, ps] = await Promise.all([
      sb.from("courses").select("id,name"),
      sb.from("projects").select("id,name").eq("workspace_id", ws.id),
    ]);
    const courses = (cs.data ?? []) as { id: string; name: string }[];
    const projects = (ps.data ?? []) as { id: string; name: string }[];
    let unmatched = 0;
    const find = (list: { id: string; name: string }[], name: string | null) => {
      if (!name) return null;
      const k = name.trim().toLowerCase();
      const id = list.find((x) => x.name.trim().toLowerCase() === k)?.id ?? null;
      if (!id) unmatched++;
      return id;
    };

    const rows: Record<"events" | "tasks" | "assignments" | "exams" | "notes", Row[]> = { events: [], tasks: [], assignments: [], exams: [], notes: [] };
    for (const p of items) {
      if (p.type === "event") rows.events.push({ owner_id: userId, title: p.title, kind: p.kind, starts_at: p.starts_at, ends_at: p.ends_at });
      else if (p.type === "task") rows.tasks.push({ workspace_id: ws.id, project_id: find(projects, p.project), title: p.title, status: "todo", priority: p.priority, due_date: p.due_date });
      else if (p.type === "assignment") rows.assignments.push({ owner_id: userId, course_id: find(courses, p.course), title: p.title, due_date: p.due_date, done: false });
      else if (p.type === "exam") rows.exams.push({ owner_id: userId, course_id: find(courses, p.course), title: p.title, exam_date: p.exam_date, location: p.location });
      else rows.notes.push({ owner_id: userId, title: p.title, body: p.body, tag: p.tag });
    }

    const LABEL = { events: "sự kiện", tasks: "việc", assignments: "bài tập", exams: "lịch thi", notes: "ghi chú" } as const;
    let ok = 0;
    const fails: string[] = [];
    for (const t of Object.keys(rows) as (keyof typeof rows)[]) {
      if (!rows[t].length) continue;
      if (t === "tasks" && !canEdit) { fails.push("việc: bạn không có quyền thêm việc vào nhóm này"); continue; }
      const { error } = await sb.from(t).insert(rows[t]);
      if (error) fails.push(`${LABEL[t]}: ${error.message}`);
      else ok += rows[t].length;
    }

    let result = `Đã thêm ${ok} mục.`;
    if (unmatched) result += ` ${unmatched} mục không khớp môn/dự án có sẵn nên để trống.`;
    if (fails.length) result += ` Chưa thêm được: ${fails.join("; ")}.`;
    setMsgs((cur) => cur.map((m, k) => (k === i ? { ...m, status: "added", result } : m)));
    setAdding(null);
  }

  const planMode = mode === "plan";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">AI Assistant</h1>
          <p className="text-sm text-slate-400">Đọc dữ liệu workspace “{ws.name}” và học tập cá nhân của bạn để tư vấn.</p>
        </div>
        {providers.length > 0 && (
          <select className="input w-auto" value={provider} onChange={(e) => setProvider(e.target.value)} aria-label="Chọn AI">
            {providers.map((p) => <option key={p.id} value={p.id}>{p.label} · {p.model}</option>)}
          </select>
        )}
      </div>

      {loaded && providers.length === 0 && (
        <div className="card text-sm text-amber-400">
          Chưa có nhà cung cấp AI nào được cấu hình. Thêm API key vào file <code>.env.local</code> (và vào Vercel), xem file <code>.env.example</code>, rồi chạy lại web.
        </div>
      )}

      <div className="flex gap-2">
        <button type="button" className={planMode ? "btn-ghost" : "btn"} onClick={() => setMode("chat")}>Hỏi đáp</button>
        <button type="button" className={planMode ? "btn" : "btn-ghost"} onClick={() => setMode("plan")}>Lên lịch bằng AI</button>
      </div>

      {!planMode && (
        <div className="flex flex-wrap gap-2">
          {QUICK.map((q) => (
            <button key={q.label} className="rounded-lg bg-slate-800 px-3 py-1 text-sm text-slate-200 hover:bg-slate-700 disabled:opacity-50" disabled={busy || !provider}
              onClick={() => (q.send ? send(q.prompt) : setInput(q.prompt))}>{q.label}</button>
          ))}
        </div>
      )}

      {planMode && (
        <p className="text-sm text-slate-400">
          Mô tả việc cần xếp, hoặc đính kèm ảnh thời khoá biểu, đề bài, lịch thi. AI chỉ <b>đề xuất</b>, bạn xem rồi bấm “Thêm tất cả” thì mới ghi vào dữ liệu.
        </p>
      )}

      <div className="card h-[55vh] space-y-3 overflow-y-auto">
        {msgs.length === 0 && <p className="text-sm text-slate-400">{planMode ? "Ví dụ: “Xếp lịch ôn thi giữa kỳ tuần này, tối mình rảnh từ 19h”." : "Chọn một gợi ý ở trên hoặc hỏi bất kỳ điều gì về công việc, học tập và dự án của bạn."}</p>}
        {msgs.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
            <div className={`max-w-[90%] whitespace-pre-wrap rounded-xl px-3 py-2 text-sm ${m.role === "user" ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-100"}`}>
              {m.content}
              {m.proposals && m.proposals.length > 0 && m.status === "pending" && (
                <div className="mt-3 space-y-2 whitespace-normal">
                  {m.proposals.map((p, j) => (
                    <div key={j} className="flex items-start justify-between gap-2 rounded-lg bg-slate-900 px-3 py-2">
                      <div>
                        <span className="mr-2 rounded bg-emerald-500/20 px-1.5 py-0.5 text-xs text-emerald-400">{TYPE_LABEL[p.type]}</span>
                        <span className="font-medium">{p.title}</span>
                        <div className="text-xs text-slate-400">{detail(p)}</div>
                      </div>
                      <button type="button" className="text-slate-400 hover:text-red-400" aria-label="Bỏ mục này" onClick={() => removeItem(i, j)}>×</button>
                    </div>
                  ))}
                  <div className="flex gap-2 pt-1">
                    <button type="button" className="btn" disabled={adding !== null} onClick={() => addAll(i)}>{adding === i ? "Đang thêm…" : `Thêm tất cả (${m.proposals.length})`}</button>
                    <button type="button" className="btn-ghost" disabled={adding !== null} onClick={() => skip(i)}>Bỏ qua</button>
                  </div>
                </div>
              )}
              {m.result && <div className="mt-2 text-xs text-emerald-400">{m.result}</div>}
            </div>
          </div>
        ))}
        {busy && <div className="text-sm text-slate-400">{planMode ? "AI đang đọc và lên lịch…" : "AI đang suy nghĩ…"}</div>}
        <div ref={endRef} />
      </div>
      {err && <p className="text-sm text-red-400">{err}</p>}

      {planMode && images.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {images.map((im, k) => (
            <div key={k} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={im.preview} alt={im.name} className="h-16 w-16 rounded-lg object-cover" />
              <button type="button" aria-label="Bỏ ảnh" className="absolute -right-1 -top-1 rounded-full bg-slate-900 px-1.5 text-xs text-slate-200 hover:text-red-400"
                onClick={() => setImages((cur) => cur.filter((_, x) => x !== k))}>×</button>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2">
        {planMode && provider !== "ollama" && (
          <>
            <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
            <button type="button" className="btn-ghost whitespace-nowrap" disabled={busy || images.length >= MAX_IMAGES} onClick={() => fileRef.current?.click()}>Đính kèm ảnh</button>
          </>
        )}
        <input className="input" placeholder={planMode ? "Mô tả việc cần xếp lịch…" : "Hỏi AI…"} value={input} onChange={(e) => setInput(e.target.value)} disabled={!provider} />
        <button className="btn whitespace-nowrap" disabled={busy || !provider}>Gửi</button>
        {msgs.length > 0 && <button type="button" className="btn-ghost" onClick={() => { setMsgs([]); setImages([]); setErr(""); }}>Xoá chat</button>}
      </form>
    </div>
  );
}