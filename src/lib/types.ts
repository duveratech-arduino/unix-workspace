export type Status = "todo" | "doing" | "done";
export type Priority = "low" | "medium" | "high";

export type Project = { id: string; name: string; goal: string | null };

export type Task = {
  id: string;
  project_id: string | null;
  title: string;
  status: Status;
  priority: Priority;
  due_date: string | null;
  assignee: string | null;
  assignee_id: string | null;
};

export const STATUS_LABEL: Record<Status, string> = { todo: "Cần làm", doing: "Đang làm", done: "Xong" };
export const PRIORITY_LABEL: Record<Priority, string> = { low: "Thấp", medium: "Vừa", high: "Cao" };

export type Course = { id: string; name: string; goal: string | null };
export type Assignment = { id: string; course_id: string | null; title: string; due_date: string | null; done: boolean };
export type Exam = { id: string; course_id: string | null; title: string; exam_date: string; location: string | null };
export type EventRow = { id: string; title: string; kind: "personal" | "class" | "meeting"; starts_at: string; ends_at: string };
export type Note = { id: string; title: string; body: string; tag: string | null; updated_at: string };
