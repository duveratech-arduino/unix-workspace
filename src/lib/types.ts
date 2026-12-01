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
};

export const STATUS_LABEL: Record<Status, string> = { todo: "Cần làm", doing: "Đang làm", done: "Xong" };
export const PRIORITY_LABEL: Record<Priority, string> = { low: "Thấp", medium: "Vừa", high: "Cao" };
