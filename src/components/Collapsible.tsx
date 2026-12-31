"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

// Danh sách dài tự thu gọn: nội dung cao hơn `maxHeight` (px) thì chỉ hiện phần đầu, mờ dần ở đáy
// và có nút "Xem thêm / Thu gọn". Nội dung ngắn thì không hiện gì thêm.
// flush: bỏ phần đệm dành cho bóng khi thẻ nổi lên (dùng khi bọc ngay trong thẻ không có lề).
export default function Collapsible({
  children,
  maxHeight = 280,
  flush = false,
}: {
  children: ReactNode;
  maxHeight?: number;
  flush?: boolean;
}) {
  const inner = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = inner.current;
    if (!el) return;
    const measure = () => setFull(el.scrollHeight);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const overflowing = full > maxHeight + 24; // dư ít thì không cần thu gọn
  const pad = flush ? 0 : 8;

  return (
    <div>
      <div
        className={`relative ${flush ? "" : "-m-2 p-2"} ${overflowing ? "overflow-hidden" : ""}`}
        style={overflowing ? { maxHeight: (open ? full : maxHeight) + pad * 2, transition: "max-height .3s ease" } : undefined}
      >
        <div ref={inner}>{children}</div>
        {overflowing && !open && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-900 to-transparent" aria-hidden="true" />
        )}
      </div>
      {overflowing && (
        <button
          type="button"
          className="btn-ghost mt-2 w-full py-1.5"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? "Thu gọn ▲" : "Xem thêm ▼"}
        </button>
      )}
    </div>
  );
}
