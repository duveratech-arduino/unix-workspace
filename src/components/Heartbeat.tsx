"use client";
import { useEffect } from "react";
import { getSupabase } from "@/lib/supabase";
import Celebration from "./Celebration";

// Gửi tín hiệu "đang online" mỗi phút khi tab đang mở và đang được xem.
// Đồng thời gắn hiệu ứng kỷ niệm (chỉ hiện đúng người, đúng giờ).
export default function Heartbeat() {
  useEffect(() => {
    const sb = getSupabase();
    const beat = () => {
      if (document.visibilityState === "visible") sb.rpc("touch_presence").then(() => undefined);
    };
    beat();
    const t = setInterval(beat, 60000);
    document.addEventListener("visibilitychange", beat);
    window.addEventListener("focus", beat);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", beat);
      window.removeEventListener("focus", beat);
    };
  }, []);
  return <Celebration />;
}
