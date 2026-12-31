import type { Metadata } from "next";
import NewYear from "@/components/NewYear";
import "./globals.css";
import "./motion.css";

export const metadata: Metadata = { title: "UNIX Workspace", description: "Quản lý công việc, học tập và dự án" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className="dark" suppressHydrationWarning>
      <head>
        {/* đặt chủ đề trước khi vẽ trang để không bị chớp màu */}
        <script dangerouslySetInnerHTML={{ __html: "try{document.documentElement.dataset.theme=localStorage.getItem('hourly_focus_theme')||'dark'}catch(e){}" }} />
      </head>
      <body>{children}
        <NewYear /></body>
    </html>
  );
}
