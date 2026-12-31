import ICAL from "ical.js";

export type Block = { title: string; start: number; end: number; note: string };

// Lấy các sự kiện (kể cả lặp lại) nằm trong khoảng [from, to). Bỏ sự kiện cả ngày và đã huỷ.
export function blocksBetween(ics: string, from: number, to: number): Block[] {
  const root = new ICAL.Component(ICAL.parse(ics));
  root.getAllSubcomponents("vtimezone").forEach((z) => ICAL.TimezoneService.register(z));
  const all = root.getAllSubcomponents("vevent").map((c) => new ICAL.Event(c));
  const masters = new Map(all.filter((e) => !e.isRecurrenceException()).map((e) => [e.uid, e]));
  all.filter((e) => e.isRecurrenceException()).forEach((e) => masters.get(e.uid)?.relateException(e));

  const out = new Map<string, Block>();
  const add = (e: ICAL.Event, s: ICAL.Time, f: ICAL.Time) => {
    if (s.isDate || e.component.getFirstPropertyValue("status") === "CANCELLED") return;
    const start = s.toJSDate().getTime(), end = f.toJSDate().getTime();
    if (end > from && start < to && end > start) {
      const title = (e.summary || "(không tên)").slice(0, 140);
      const note = (e.description || "").replace(/<br\s*\/?>|<\/(p|li|div)>/gi, "\n").replace(/<[^>]*>/g, "").trim().slice(0, 1500);
      out.set(`${e.uid}|${start}`, { title, start, end, note });
    }
  };

  for (const e of all) {
    if (e.isRecurrenceException() || !e.isRecurring()) {
      add(e, e.startDate, e.endDate); // sự kiện đơn, hoặc một buổi đã bị dời/sửa riêng
      continue;
    }
    const it = e.iterator();
    for (let i = 0, t = it.next(); t && i < 5000; i++, t = it.next()) {
      if (t.toJSDate().getTime() >= to) break;
      const d = e.getOccurrenceDetails(t);
      if (d.item === e) add(e, d.startDate, d.endDate); // buổi bị sửa riêng đã xử lý ở trên
    }
  }
  return Array.from(out.values()).sort((a, b) => a.start - b.start);
}
