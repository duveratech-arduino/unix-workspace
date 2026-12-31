"use client";
import { useEffect, useRef, useState } from "react";

// Đếm ngược tối 31/12, pháo hoa lúc 0 giờ. Tự ẩn sau ngày 3/1.
const MIDNIGHT = new Date(2027, 0, 1).getTime();
const FROM = new Date(2026, 11, 31).getTime();
const UNTIL = new Date(2027, 0, 4).getTime();

export default function NewYear() {
  const [now, setNow] = useState(0);
  const [show, setShow] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window !== window.parent) return; // không lặp lại trong khung nhúng
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  const arrived = now >= MIDNIGHT && now < UNTIL;

  useEffect(() => {
    if (!arrived) return;
    try {
      if (sessionStorage.getItem("ny2027")) return;
      sessionStorage.setItem("ny2027", "1");
    } catch {}
    setShow(true);
  }, [arrived]);

  useEffect(() => {
    const c = canvas.current, x = c?.getContext("2d");
    if (!show || !c || !x || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    c.width = innerWidth; c.height = innerHeight;
    let parts: { x: number; y: number; vx: number; vy: number; life: number; hue: number }[] = [];
    let frame = 0, raf = 0;
    const draw = () => {
      x.globalCompositeOperation = "destination-out"; // làm mờ vệt cũ
      x.fillStyle = "rgba(0,0,0,.22)"; x.fillRect(0, 0, c.width, c.height);
      x.globalCompositeOperation = "lighter";
      if (frame++ % 28 === 0) {
        const cx = c.width * (0.15 + Math.random() * 0.7), cy = c.height * (0.12 + Math.random() * 0.4), hue = Math.random() * 360;
        for (let i = 0; i < 70; i++) {
          const a = (i / 70) * Math.PI * 2, v = 1.5 + Math.random() * 4;
          parts.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, hue });
        }
      }
      for (const p of parts) {
        p.x += p.vx; p.y += p.vy; p.vx *= 0.98; p.vy = p.vy * 0.98 + 0.05; p.life -= 0.013;
        x.fillStyle = `hsla(${p.hue},95%,65%,${Math.max(0, p.life)})`;
        x.beginPath(); x.arc(p.x, p.y, 2.4, 0, 7); x.fill();
      }
      parts = parts.filter((p) => p.life > 0);
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [show]);

  if (now < FROM || now >= UNTIL) return null;

  if (show)
    return (
      <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#070a18]/90 p-6 text-center text-white" role="dialog" aria-label="Chúc mừng năm mới">
        <canvas ref={canvas} className="pointer-events-none absolute inset-0" />
        <div className="relative">
          <div className="text-7xl font-bold md:text-9xl">2027</div>
          <p className="mt-3 text-2xl font-semibold">Chúc mừng năm mới!</p>
          <p className="mt-1 opacity-80">Năm nay học đều, làm chất, ít xao nhãng nha.</p>
          <button className="btn mt-6" onClick={() => setShow(false)} autoFocus>Vào làm việc thôi</button>
        </div>
      </div>
    );

  const s = Math.max(0, Math.ceil((MIDNIGHT - now) / 1000));
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <button
      className="btn fixed bottom-20 left-4 z-50 tabular-nums shadow-lg md:bottom-4"
      onClick={() => { if (arrived) setShow(true); }}
    >
      {arrived ? "🎆 Bắn pháo hoa" : `🎆 ${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`}
    </button>
  );
}
