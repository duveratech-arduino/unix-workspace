import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "UNIX Workspace", description: "Quản lý công việc, học tập và dự án" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className="dark">
      <body>{children}</body>
    </html>
  );
}
