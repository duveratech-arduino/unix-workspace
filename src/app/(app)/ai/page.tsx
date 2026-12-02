"use client";
import { useEffect, useRef, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { useWorkspace } from "@/lib/workspace";

type Msg = { role: "user" | "assistant"; content: string };
type Prov = { id: string; label: string; model: string };

const QUICK: { label: string; prompt: string; send: boolean }[] = [
  { label: "Phân tích tiến độ dự án", send: true, prompt: "Phân tích tiến độ các dự án trong workspace: dự án nào đang tốt, dự án nào có rủi ro, và vì sao. Kết thúc bằng các việc cần xử lý ngay." },
  { label: "Lập kế hoạch học tập", send: true, prompt: "Dựa vào môn học, bài tập và lịch thi của tôi, lập kế hoạch học tập cho 7 ngày tới, chia theo từng ngày và ưu tiên việc gần hạn." },
  { label: "Chia nhỏ mục tiêu", send: false, prompt: "Hãy chia nhỏ mục tiêu này thành các nhiệm vụ cụ thể, có thứ tự và thời gian ước tính: " },
  { label: "Phân tích hiệu suất thành viên", send: true, prompt: "Phân tích hiệu suất của từng thành viên: ai đang quá tải, ai còn rảnh, ai hay trễ hạn. Đề xuất cách phân việc lại cho cân bằng." },
  { label: "Bước tiếp theo", send: true, prompt: "Tôi nên làm gì tiếp theo? Đề xuất 3 việc ưu tiên nhất hôm nay và giải thích ngắn gọn lý do." },
];

export default function AiPage() {
  const { ws } = useWorkspace();
  const [providers, setProviders] = useState<Prov[]>([]);
  const [provider, setProvider] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [loaded, setLoaded] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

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

  async function send(text: string) {
    const q = text.trim();
    if (!q || busy || !provider) return;
    const next: Msg[] = [...msgs, { role: "user", content: q }];
    setMsgs(next); setInput(""); setBusy(true); setErr("");
    try {
      const r = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${await token()}` },
        body: JSON.stringify({ provider, workspace_id: ws.id, messages: next }),
      });
      const d = (await r.json()) as { reply?: string; error?: string };
      if (!r.ok || !d.reply) setErr(d.error ?? "Có lỗi xảy ra.");
      else setMsgs([...next, { role: "assistant", content: d.reply }]);
    } catch {
      setErr("Không kết nối được tới máy chủ.");
    }
    setBusy(false);
  }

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

      <div className="flex flex-wrap gap-2">
        {QUICK.map((q) => (
          <button key={q.label} className="rounded-lg bg-slate-800 px-3 py-1 text-sm text-slate-200 hover:bg-slate-700 disabled:opacity-50" disabled={busy || !provider}
            onClick={() => (q.send ? send(q.prompt) : setInput(q.prompt))}>{q.label}</button>
        ))}
      </div>

      <div className="card h-[55vh] space-y-3 overflow-y-auto">
        {msgs.length === 0 && <p className="text-sm text-slate-400">Chọn một gợi ý ở trên hoặc hỏi bất kỳ điều gì về công việc, học tập và dự án của bạn.</p>}
        {msgs.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
            <div className={`max-w-[90%] whitespace-pre-wrap rounded-xl px-3 py-2 text-sm ${m.role === "user" ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-100"}`}>{m.content}</div>
          </div>
        ))}
        {busy && <div className="text-sm text-slate-400">AI đang suy nghĩ…</div>}
        <div ref={endRef} />
      </div>
      {err && <p className="text-sm text-red-400">{err}</p>}

      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2">
        <input className="input" placeholder="Hỏi AI…" value={input} onChange={(e) => setInput(e.target.value)} disabled={!provider} />
        <button className="btn whitespace-nowrap" disabled={busy || !provider}>Gửi</button>
        {msgs.length > 0 && <button type="button" className="btn-ghost" onClick={() => { setMsgs([]); setErr(""); }}>Xoá chat</button>}
      </form>
    </div>
  );
}
