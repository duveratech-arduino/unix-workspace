# UNIX Workspace

Next.js 14 (App Router) + TypeScript + Tailwind + Supabase.

## Chạy thử (Giai đoạn 1)
1. Tạo project tại supabase.com. Vào SQL Editor, dán và chạy `supabase/schema.sql`.
2. Copy `.env.example` thành `.env.local`, điền URL và anon key (Project Settings > API).
3. (Tuỳ chọn) Authentication > Providers > Email: tắt "Confirm email" để đăng ký xong dùng được ngay.
4. `npm install` rồi `npm run dev`, mở http://localhost:3000.
5. Deploy: đẩy lên GitHub, import vào Vercel, đặt 2 biến môi trường như trên.

## Lộ trình
- GĐ1 (xong): đăng nhập, Dashboard, Projects, Tasks, dữ liệu thật, đồng bộ nhiều thiết bị, dark mode, responsive.
- GĐ2 (xong): Study (môn học, bài tập, lịch thi), Calendar (lịch tháng + tự xếp giờ), Notes. Chạy `supabase/phase2.sql` trước.
- GĐ3 (xong): Team (workspace, vai trò chủ/quản trị/thành viên/chỉ xem, thêm thành viên bằng email, tiến độ từng người). Chạy `supabase/phase3.sql` trước. Study, Calendar, Notes vẫn là dữ liệu cá nhân.
- GĐ4 (xong): AI Assistant (route handler phía server `src/app/api/ai`, OpenAI / Gemini / Claude / Ollama, đọc dữ liệu workspace theo quyền người dùng). Điền key trong `.env.local`.

## Cấu trúc
- `src/app/(app)/*`: các trang sau đăng nhập · `src/app/login`: đăng nhập/đăng ký
- `src/lib/supabase.ts`: client · `src/lib/types.ts`: kiểu dữ liệu · `supabase/schema.sql`: database + RLS
