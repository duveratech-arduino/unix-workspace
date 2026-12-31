"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import "./AutoMenu.css";

// Menu thụt vào: máy tính rê chuột vào mép trái thì mở, điện thoại bấm nút ba gạch.
// Không sửa Sidebar.tsx: phần ẩn/hiện do AutoMenu.css điều khiển.
export default function AutoMenu() {
  const [open, setOpen] = useState(false);
  const path = usePathname();

  useEffect(() => { setOpen(false); }, [path]); // chuyển trang thì tự đóng

  useEffect(() => {
    document.body.classList.toggle("ux-menu-open", open);
    return () => document.body.classList.remove("ux-menu-open");
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button className="ux-burger" aria-label={open ? "Đóng menu" : "Mở menu"} aria-expanded={open} onClick={() => setOpen(!open)}>
        <span /><span /><span />
      </button>
      <div className="ux-backdrop" onClick={() => setOpen(false)} aria-hidden="true" />
    </>
  );
}
