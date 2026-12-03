import type { RealtimeChannel } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase";

// Một kênh dùng chung cho cả web: Sidebar báo danh, trang Admin đọc danh sách.
let channel: RealtimeChannel | null = null;
let currentUser: string | null = null;
let online = new Set<string>();
const listeners = new Set<(ids: Set<string>) => void>();

function emit() {
  listeners.forEach((l) => l(online));
}

export function startPresence(userId: string) {
  if (channel && currentUser === userId) return;
  stopPresence();
  currentUser = userId;
  const ch = getSupabase().channel("online-users", {
    config: { presence: { key: userId } },
  });
  ch.on("presence", { event: "sync" }, () => {
    online = new Set(Object.keys(ch.presenceState()));
    emit();
  });
  ch.subscribe(async (status) => {
    if (status === "SUBSCRIBED") {
      await ch.track({ at: new Date().toISOString() });
    }
  });
  channel = ch;
}

export function stopPresence() {
  if (channel) {
    getSupabase().removeChannel(channel);
    channel = null;
  }
  currentUser = null;
  online = new Set();
  emit();
}

export function onOnlineChange(fn: (ids: Set<string>) => void) {
  listeners.add(fn);
  fn(online);
  return () => {
    listeners.delete(fn);
  };
}