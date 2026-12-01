const PHASE: Record<string, string> = {
  study: "Giai đoạn 2", calendar: "Giai đoạn 2", notes: "Giai đoạn 2", team: "Giai đoạn 3", ai: "Giai đoạn 4",
};

export default function ComingSoon({ params }: { params: { section: string } }) {
  return (
    <div className="card max-w-lg">
      <h1 className="text-xl font-bold capitalize">{params.section}</h1>
      <p className="mt-2 text-sm text-slate-400">Mục này sẽ được xây ở {PHASE[params.section] ?? "giai đoạn sau"}.</p>
    </div>
  );
}
