"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import Collapsible from "@/components/Collapsible";
import { useWorkspace } from "@/lib/workspace";

type Cat = "bug" | "idea" | "other";
type St = "new" | "seen" | "done";
type Fb = {
  id: string; user_id: string; email: string | null; category: Cat; content: string;
  status: St; reply: string | null; replied_at: string | null; created_at: string;
};

const CAT: Record<Cat, { label: string; cls: string }> = {
  bug: { label: "Lỗi", cls: "bg-red-500/20 text-red-300" },
  idea: { label: "Ý tưởng", cls: "bg-sky-500/20 text-sky-300" },
  other: { label: "Khác", cls: "bg-slate-700 text-slate-300" },
};
const ST: Record<St, { label: string; cls: string }> = {
  new: { label: "Mới", cls: "bg-amber-500/20 text-amber-300" },
  seen: { label: "Đã xem", cls: "bg-sky-500/20 text-sky-300" },
  done: { label: "Đã xử lý", cls: "bg-emerald-500/20 text-emerald-300" },
};
const when = (s: string) => new Date(s).toLocaleString("vi-VN");

export default function FeedbackPage() {
  const { isSuper } = useWorkspace();
  const [list, setList] = useState<Fb[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<Cat>("idea");
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [ok, setOk] = useState(false);
  const [filter, setFilter] = useState<St | "all">("new");
  const [replies, setReplies] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await getSupabase()
      .from("feedback").select("*").order("created_at", { ascending: false }).limit(200);
    if (error) { setOk(false); setMsg(error.message); }
    else {
      const rows = (data ?? []) as Fb[];
      setList(rows);
      setReplies(Object.fromEntries(rows.map((r) => [r.id, r.reply ?? ""])));
    }
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = content.trim();
    if (!text) return;
    setBusy(true);
    setMsg("");
    const { error } = await getSupabase().from("feedback").insert({ category, content: text });
    setBusy(false);
    if (error) { setOk(false); return setMsg(error.message); }
    setOk(true);
    setMsg("Cảm ơn bạn! Góp ý đã được gửi tới chủ web.");
    setContent("");
    load();
  }

  async function setStatus(f: Fb, status: St) {
    const { error } = await getSupabase().from("feedback").update({ status }).eq("id", f.id);
    if (error) { setOk(false); return setMsg(error.message); }
    setList((l) => l.map((x) => (x.id === f.id ? { ...x, status } : x)));
  }

  async function saveReply(f: Fb) {
    const text = (replies[f.id] ?? "").trim();
    const patch = {
      reply: text || null,
      replied_at: text ? new Date().toISOString() : null,
      status: text && f.status === "new" ? ("seen" as St) : f.status,
    };
    const { error } = await getSupabase().from("feedback").update(patch).eq("id", f.id);
    if (error) { setOk(false); return setMsg(error.message); }
    setOk(true);
    setMsg("Đã lưu phản hồi.");
    setList((l) => l.map((x) => (x.id === f.id ? { ...x, ...patch } : x)));
  }

  async function remove(f: Fb) {
    if (!confirm("Xoá góp ý này?")) return;
    const { error } = await getSupabase().from("feedback").delete().eq("id", f.id);
    if (error) { setOk(false); return setMsg(error.message); }
    setList((l) => l.filter((x) => x.id !== f.id));
  }

  const counts = useMemo(() => ({
    all: list.length,
    new: list.filter((f) => f.status === "new").length,
    seen: list.filter((f) => f.status === "seen").length,
    done: list.filter((f) => f.status === "done").length,
  }), [list]);

  const shown = isSuper && filter !== "all" ? list.filter((f) => f.status === filter) : list;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Góp ý</h1>
        <p className="text-sm text-slate-400">Báo lỗi hoặc đề xuất tính năng cho chủ web.</p>
      </div>

      <form onSubmit={send} className="card space-y-3">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(CAT) as Cat[]).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`rounded-lg border px-3 py-1.5 text-sm ${category === c ? "border-emerald-500 bg-emerald-500/10 text-emerald-300" : "border-slate-700 text-slate-300 hover:bg-slate-800"}`}
            >
              {CAT[c].label}
            </button>
          ))}
        </div>
        <textarea
          className="input h-28 w-full resize-y"
          placeholder={category === "bug" ? "Bạn gặp lỗi gì? Đang ở trang nào, bấm nút nào thì bị?" : "Bạn muốn web có thêm hoặc sửa gì?"}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={2000}
          required
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-slate-500">{content.length}/2000</span>
          <button className="btn" disabled={busy || !content.trim()}>{busy ? "Đang gửi…" : "Gửi góp ý"}</button>
        </div>
        {msg && <p className={`text-sm ${ok ? "text-emerald-400" : "text-amber-400"}`}>{msg}</p>}
      </form>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">{isSuper ? "Hộp thư góp ý" : "Góp ý của bạn"}</h2>
          {isSuper && (
            <div className="flex flex-wrap gap-1">
              {([["new", "Mới"], ["seen", "Đã xem"], ["done", "Đã xử lý"], ["all", "Tất cả"]] as [St | "all", string][]).map(([k, label]) => (
                <button
                  key={k}
                  onClick={() => setFilter(k)}
                  className={`rounded-lg px-3 py-1 text-xs ${filter === k ? "bg-emerald-500 font-semibold text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}
                >
                  {label} ({counts[k]})
                </button>
              ))}
            </div>
          )}
        </div>

        {loading && <p className="text-sm text-slate-400">Đang tải…</p>}
        {!loading && shown.length === 0 && (
          <div className="card text-sm text-slate-400">{isSuper ? "Không có góp ý nào ở mục này." : "Bạn chưa gửi góp ý nào."}</div>
        )}

        <Collapsible maxHeight={900}>
        <div className="space-y-3">
        {shown.map((f) => (
          <div key={f.id} className="card space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className={`rounded px-2 py-0.5 ${CAT[f.category].cls}`}>{CAT[f.category].label}</span>
              <span className={`rounded px-2 py-0.5 ${ST[f.status].cls}`}>{ST[f.status].label}</span>
              {isSuper && <span className="truncate text-slate-300">{f.email ?? "Không rõ email"}</span>}
              <span className="ml-auto text-slate-500">{when(f.created_at)}</span>
            </div>
            <p className="whitespace-pre-wrap break-words text-sm">{f.content}</p>

            {!isSuper && f.reply && (
              <div className="rounded-lg border border-emerald-800 bg-emerald-500/10 p-3 text-sm">
                <div className="mb-1 text-xs font-medium text-emerald-300">Phản hồi từ chủ web{f.replied_at ? ` · ${when(f.replied_at)}` : ""}</div>
                <p className="whitespace-pre-wrap break-words">{f.reply}</p>
              </div>
            )}

            {isSuper && (
              <div className="space-y-2 border-t border-slate-800 pt-2">
                <textarea
                  className="input h-16 w-full resize-y text-sm"
                  placeholder="Phản hồi cho người gửi (không bắt buộc)"
                  value={replies[f.id] ?? ""}
                  onChange={(e) => setReplies((r) => ({ ...r, [f.id]: e.target.value }))}
                  maxLength={2000}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <select className="input w-36" value={f.status} onChange={(e) => setStatus(f, e.target.value as St)}>
                    <option value="new">Mới</option>
                    <option value="seen">Đã xem</option>
                    <option value="done">Đã xử lý</option>
                  </select>
                  <button className="btn" onClick={() => saveReply(f)}>Lưu phản hồi</button>
                  <button className="btn-ghost text-red-400" onClick={() => remove(f)}>Xoá</button>
                </div>
              </div>
            )}

            {!isSuper && f.status === "new" && (
              <button className="btn-ghost text-xs text-red-400" onClick={() => remove(f)}>Xoá góp ý này</button>
            )}
          </div>
        ))}
        </div>
        </Collapsible>
      </div>
    </div>
  );
}