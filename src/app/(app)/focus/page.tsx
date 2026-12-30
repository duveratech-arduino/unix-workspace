export default function FocusPage() {
  return (
    <div className="space-y-3">
      <iframe
        src="/focus-log/index.html"
        title="Nhật ký 1 giờ"
        className="h-[calc(100vh-6rem)] min-h-[680px] w-full rounded-xl border border-slate-800 bg-slate-950"
      />
    </div>
  );
}
