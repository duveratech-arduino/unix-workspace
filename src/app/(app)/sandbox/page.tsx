"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { loadMembers, memberName, useWorkspace, type Member } from "@/lib/workspace";

type FileRow = {
  id: string; workspace_id: string; name: string; content: string; version: number;
  created_by: string | null; updated_by: string | null; updated_at: string;
};
type Status = "saved" | "saving" | "conflict" | "error";

const ALLOWED = [".ino", ".cpp", ".c", ".h", ".py", ".js", ".ts", ".html", ".css", ".json", ".txt", ".md", ".csv"];
const MAX = 200000;
const hhmmss = (s: string) => new Date(s).toLocaleTimeString("vi-VN");

export default function SandboxPage() {
  const { ws, userId, canEdit, canManage } = useWorkspace();
  const [files, setFiles] = useState<FileRow[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [selId, setSelId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [base, setBase] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState<Status>("saved");
  const [remote, setRemote] = useState<FileRow | null>(null);
  const [preview, setPreview] = useState(false);
  const [msg, setMsg] = useState("");

  const selRef = useRef<string | null>(null);
  const dirtyRef = useRef(false);
  const draftRef = useRef("");
  selRef.current = selId;
  dirtyRef.current = dirty;
  draftRef.current = draft;

  const selected = useMemo(() => files.find((f) => f.id === selId) ?? null, [files, selId]);
  const who = (id: string | null) => {
    const m = members.find((x) => x.user_id === id);
    return m ? memberName(m) : "Ai đó";
  };

  const load = useCallback(async () => {
    const { data, error } = await getSupabase()
      .from("sandbox_files").select("*").eq("workspace_id", ws.id).order("name");
    if (error) return setMsg(error.message);
    setFiles((data ?? []) as FileRow[]);
  }, [ws.id]);

  useEffect(() => {
    setSelId(null); setDraft(""); setDirty(false); setRemote(null); setStatus("saved"); setMsg("");
    load();
    loadMembers(ws.id).then(setMembers);
  }, [ws.id, load]);

  // Đồng bộ trực tiếp
  useEffect(() => {
    const sb = getSupabase();
    const ch = sb
      .channel("sandbox-" + ws.id)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "sandbox_files", filter: `workspace_id=eq.${ws.id}` },
        (p) => {
          if (p.eventType === "DELETE") {
            const id = (p.old as { id?: string }).id;
            setFiles((fs) => fs.filter((f) => f.id !== id));
            if (id && id === selRef.current) { setSelId(null); setMsg("File đang mở đã bị xoá."); }
            return;
          }
          const row = p.new as FileRow;
          setFiles((fs) => {
            const i = fs.findIndex((f) => f.id === row.id);
            if (i < 0) return [...fs, row].sort((a, b) => a.name.localeCompare(b.name));
            const c = [...fs]; c[i] = row; return c;
          });
          if (p.eventType === "UPDATE" && row.id === selRef.current && row.updated_by !== userId) {
            if (!dirtyRef.current) { setDraft(row.content); setBase(row.version); setStatus("saved"); }
            else { setRemote(row); setStatus("conflict"); }
          }
        }
      )
      .subscribe();
    return () => { sb.removeChannel(ch); };
  }, [ws.id, userId]);

  const save = useCallback(async () => {
    if (!selId) return;
    setStatus("saving");
    const sb = getSupabase();
    const sent = draft;
    const { data, error } = await sb
      .from("sandbox_files").update({ content: sent }).eq("id", selId).eq("version", base).select();
    if (error) { setStatus("error"); setMsg(error.message); return; }
    if (!data || data.length === 0) {
      const { data: cur } = await sb.from("sandbox_files").select("*").eq("id", selId).maybeSingle();
      if (cur) setRemote(cur as FileRow);
      setStatus("conflict");
      return;
    }
    const row = data[0] as FileRow;
    setBase(row.version);
    if (draftRef.current === sent) { setDirty(false); setStatus("saved"); }
    else setStatus("saved");
  }, [selId, draft, base]);

  // Tự lưu khi ngừng gõ
  useEffect(() => {
    if (!dirty || !canEdit || !selId || remote) return;
    const t = setTimeout(save, 1200);
    return () => clearTimeout(t);
  }, [dirty, draft, canEdit, selId, remote, save]);

  async function openFile(f: FileRow) {
    if (f.id === selId) return;
    if (dirtyRef.current && !remote) await save();
    setSelId(f.id);
    setDraft(f.content);
    setBase(f.version);
    setDirty(false);
    setRemote(null);
    setStatus("saved");
    setPreview(false);
    setMsg("");
  }

  function onEdit(v: string) {
    if (!canEdit) return;
    setDraft(v);
    setDirty(true);
    if (status !== "conflict") setStatus("saved");
  }

  function takeRemote() {
    if (!remote) return;
    setDraft(remote.content); setBase(remote.version); setDirty(false); setRemote(null); setStatus("saved");
  }
  function keepMine() {
    if (!remote) return;
    setBase(remote.version); setRemote(null); setDirty(true); setStatus("saved");
  }

  async function createFile(name: string, content: string) {
    setMsg("");
    const { data, error } = await getSupabase()
      .from("sandbox_files")
      .insert({ workspace_id: ws.id, name, content, created_by: userId })
      .select().single();
    if (error) return setMsg(error.code === "23505" ? "Nhóm đã có file trùng tên này." : error.message);
    const row = data as FileRow;
    setFiles((fs) => (fs.some((f) => f.id === row.id) ? fs : [...fs, row].sort((a, b) => a.name.localeCompare(b.name))));
    await openFile(row);
  }

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const dot = f.name.lastIndexOf(".");
    const ext = dot >= 0 ? f.name.slice(dot).toLowerCase() : "";
    if (!ALLOWED.includes(ext)) return setMsg(`Chỉ nhận file văn bản: ${ALLOWED.join(" ")}`);
    if (f.size > MAX) return setMsg("File quá lớn (tối đa 200KB).");
    await createFile(f.name, await f.text());
  }

  async function newFile() {
    const name = prompt("Tên file mới (vd: den_led.ino):")?.trim();
    if (!name) return;
    await createFile(name, "");
  }

  async function removeFile(f: FileRow) {
    if (!confirm(`Xoá "${f.name}" khỏi sandbox? Cả nhóm sẽ mất file này.`)) return;
    const { error } = await getSupabase().from("sandbox_files").delete().eq("id", f.id);
    if (error) return setMsg(error.message);
    setFiles((fs) => fs.filter((x) => x.id !== f.id));
    if (f.id === selId) setSelId(null);
  }

  function download() {
    if (!selected) return;
    const url = URL.createObjectURL(new Blob([draft], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = selected.name; a.click();
    URL.revokeObjectURL(url);
  }

  const isHtml = !!selected && /\.html?$/i.test(selected.name);
  const statusLabel: Record<Status, string> = {
    saved: dirty ? "Chưa lưu…" : "Đã lưu",
    saving: "Đang lưu…",
    conflict: "Có xung đột",
    error: "Lỗi lưu",
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Sandbox</h1>
        <p className="text-sm text-slate-400">
          {ws.name} · file dùng chung, ai sửa thì cả nhóm thấy ngay.
          {!canEdit && " Bạn chỉ có quyền xem."}
        </p>
      </div>
      {msg && <p className="text-sm text-amber-400">{msg}</p>}

      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <div className="card space-y-2 self-start">
          {canEdit && (
            <div className="flex gap-2">
              <label className="btn flex-1 cursor-pointer text-center">
                Tải file lên
                <input type="file" className="hidden" accept={ALLOWED.join(",")} onChange={upload} />
              </label>
              <button className="btn-ghost" onClick={newFile}>+ Mới</button>
            </div>
          )}
          {files.length === 0 && <p className="text-sm text-slate-400">Chưa có file nào.</p>}
          {files.map((f) => (
            <div
              key={f.id}
              className={`flex items-center gap-2 rounded-lg border px-2 py-2 text-sm ${f.id === selId ? "border-emerald-600 bg-slate-800" : "border-slate-800"}`}
            >
              <button className="min-w-0 flex-1 text-left" onClick={() => openFile(f)}>
                <div className="truncate font-medium">{f.name}</div>
                <div className="truncate text-xs text-slate-400">{who(f.updated_by)} · {hhmmss(f.updated_at)}</div>
              </button>
              {(canManage || f.created_by === userId) && canEdit && (
                <button className="text-xs text-red-400 hover:text-red-300" onClick={() => removeFile(f)}>Xoá</button>
              )}
            </div>
          ))}
        </div>

        <div className="card space-y-3">
          {!selected ? (
            <p className="text-sm text-slate-400">Chọn một file ở bên trái để mở.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate font-semibold">{selected.name}</div>
                  <div className="text-xs text-slate-400">
                    Sửa lần cuối bởi {who(selected.updated_by)} lúc {hhmmss(selected.updated_at)} · bản {selected.version}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded px-2 py-0.5 text-xs ${status === "conflict" || status === "error" ? "bg-red-500/20 text-red-300" : "bg-slate-800 text-slate-300"}`}>
                    {statusLabel[status]}
                  </span>
                  {isHtml && <button className="btn-ghost" onClick={() => setPreview(!preview)}>{preview ? "Sửa code" : "Xem trước"}</button>}
                  <button className="btn-ghost" onClick={download}>Tải xuống</button>
                </div>
              </div>

              {remote && (
                <div className="rounded-lg border border-amber-700 bg-amber-500/10 p-3 text-sm">
                  <div className="font-medium text-amber-300">
                    {who(remote.updated_by)} vừa sửa file này khi bạn đang sửa.
                  </div>
                  <div className="mt-2 flex gap-2">
                    <button className="btn" onClick={takeRemote}>Lấy bản mới (bỏ phần của tôi)</button>
                    <button className="btn-ghost" onClick={keepMine}>Giữ bản của tôi</button>
                  </div>
                </div>
              )}

              {preview && isHtml ? (
                <iframe
                  title="Xem trước"
                  sandbox="allow-scripts"
                  srcDoc={draft}
                  className="h-[60vh] w-full rounded-lg border border-slate-800 bg-white"
                />
              ) : (
                <textarea
                  className="input h-[60vh] w-full resize-none font-mono text-sm leading-relaxed"
                  spellCheck={false}
                  value={draft}
                  readOnly={!canEdit}
                  onChange={(e) => onEdit(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Tab" && canEdit) {
                      e.preventDefault();
                      const t = e.currentTarget;
                      const s = t.selectionStart;
                      onEdit(draft.slice(0, s) + "  " + draft.slice(t.selectionEnd));
                      requestAnimationFrame(() => { t.selectionStart = t.selectionEnd = s + 2; });
                    }
                  }}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}