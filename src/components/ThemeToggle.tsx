"use client";
import { useEffect, useState } from "react";

// Dùng chung khoá với trang Nhật ký 1 giờ nên hai bên luôn cùng chế độ
const KEY = "hourly_focus_theme";

export default function ThemeToggle() {
  const [theme, setTheme] = useState("dark");
  useEffect(() => {
    const apply = () => {
      const t = localStorage.getItem(KEY) === "light" ? "light" : "dark";
      document.documentElement.dataset.theme = t;
      setTheme(t);
    };
    apply();
    window.addEventListener("storage", apply); // đổi ở tab hoặc khung khác
    return () => window.removeEventListener("storage", apply);
  }, []);

  function toggle() {
    const t = theme === "dark" ? "light" : "dark";
    try { localStorage.setItem(KEY, t); } catch {}
    document.documentElement.dataset.theme = t;
    setTheme(t);
    // báo cho trang Nhật ký đang nhúng trong khung
    document.querySelectorAll("iframe").forEach((f) => f.contentWindow?.postMessage({ uwTheme: t }, location.origin));
  }

  return (
    <button type="button" onClick={toggle} className="nav-link w-full">
      {theme === "dark" ? "☀️ Chế độ sáng" : "🌙 Chế độ tối"}
    </button>
  );
}
