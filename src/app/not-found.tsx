import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md p-6">
      <div className="card">
        <h1 className="text-xl font-bold">Không tìm thấy trang</h1>
        <p className="mb-4 mt-2 text-sm text-slate-400">Đường dẫn này không tồn tại hoặc đã được đổi.</p>
        <Link href="/" className="btn inline-block">Về trang Hôm nay</Link>
      </div>
    </main>
  );
}
