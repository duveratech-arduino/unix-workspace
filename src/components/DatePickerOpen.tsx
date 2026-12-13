"use client";
import { useEffect } from "react";

type Pickable = HTMLInputElement & { showPicker?: () => void };

// Bấm vào bất kỳ ô chọn ngày nào là bật khung lịch lên, không cần bấm đúng cái biểu tượng lịch.
export default function DatePickerOpen() {
  useEffect(() => {
    function onClick(e: MouseEvent) {
      const t = e.target;
      if (!(t instanceof HTMLInputElement)) return;
      if (t.type !== "date" && t.type !== "datetime-local") return;
      if (t.disabled || t.readOnly) return;
      // Bấm đúng biểu tượng lịch ở mép phải thì trình duyệt tự mở rồi, không gọi thêm
      const r = t.getBoundingClientRect();
      if (e.clientX > r.right - 40) return;
      try { (t as Pickable).showPicker?.(); } catch { /* bỏ qua */ }
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}