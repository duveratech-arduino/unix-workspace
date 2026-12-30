"use client";
import { useEffect, useState } from "react";

type Flake = { ch: string; left: number; size: number; dur: number; delay: number; op: number; drift: number };

const MONEY = ["💵", "💰", "🪙", "💸"];

// Tuyết và tiền rơi nhẹ toàn web. Không chặn bấm chuột, tắt được bằng nút ❄ (nhớ lựa chọn trên máy).
export default function Snow() {
  const [flakes, setFlakes] = useState<Flake[]>([]);
  const [on, setOn] = useState(false);

  useEffect(() => {
    try { if (localStorage.getItem("snow-off") === "0") setOn(true); } catch { /* bỏ qua */ }
    // Tạo ngẫu nhiên sau khi trang đã hiện để không lệch giữa server và trình duyệt
    setFlakes(
      Array.from({ length: 50 }, () => {
        const money = Math.random() < 0.3;
        return {
          ch: money ? MONEY[Math.floor(Math.random() * MONEY.length)] : "❄",
          left: Math.random() * 100,
          size: money ? 16 + Math.random() * 12 : 8 + Math.random() * 14,
          dur: money ? 7 + Math.random() * 7 : 8 + Math.random() * 10,
          delay: -Math.random() * 16,
          op: money ? 0.7 + Math.random() * 0.3 : 0.35 + Math.random() * 0.5,
          drift: (Math.random() - 0.5) * 80,
        };
      })
    );
  }, []);

  function toggle() {
    const next = !on;
    setOn(next);
    try { localStorage.setItem("snow-off", next ? "0" : "1"); } catch { /* bỏ qua */ }
  }

  if (flakes.length === 0) return null;

  const css = `
    @keyframes snow-fall {
      from { transform: translate3d(0, -10vh, 0) rotate(0deg); }
      to { transform: translate3d(var(--drift), 110vh, 0) rotate(360deg); }
    }
    .snow-f { position: absolute; top: 0; color: #fff; animation: snow-fall linear infinite; will-change: transform; }
    @media (prefers-reduced-motion: reduce) { .snow-f { display: none; } }
  `;

  return (
    <>
      <style>{css}</style>
      {on && (
        <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-hidden="true">
          {flakes.map((f, i) => (
            <span
              key={i}
              className="snow-f"
              style={{
                left: f.left + "%",
                fontSize: f.size,
                opacity: f.op,
                animationDuration: f.dur + "s",
                animationDelay: f.delay + "s",
                ["--drift" as string]: f.drift + "px",
              } as React.CSSProperties}
            >
              {f.ch}
            </span>
          ))}
        </div>
      )}
      <button
        onClick={toggle}
        title={on ? "Tắt tuyết và tiền rơi" : "Bật tuyết và tiền rơi"}
        aria-label={on ? "Tắt tuyết và tiền rơi" : "Bật tuyết và tiền rơi"}
        className={`fixed bottom-20 right-20 md:bottom-4 z-40 h-10 w-10 rounded-full border border-slate-700 bg-slate-900 text-lg shadow-lg hover:bg-slate-800 ${on ? "" : "opacity-50"}`}
      >
        ❄
      </button>
    </>
  );
}