export type UpdateItem = {
  version: string; // yy.mm.x : 2 số cuối năm . tháng . số thứ tự bản trong tháng
  date: string;    // YYYY-MM-DD
  title: string;
  detail: string;
};

// Thêm bản mới lên ĐẦU danh sách.
// Qua tháng mới thì số thứ tự x quay lại 1 (vd: 26.12.5 -> 27.01.1).
export const UPDATES: UpdateItem[] = [
  {
    version: "26.12.v10",
    date: "2026-12-31",
    title: "Cập nhật lịch trong trang menu Nhật kí 1 giờ.",
    detail: "Tối ưu thời gian học theo AI, cá nhân hóa lịch và thời gian làm việc.",
  },
  {
    version: "26.12.9",
    date: "2026-12-30",
    title: "Cập nhật cả trang web",
    detail: "Tối ưu giao diện web.",
  },
  {
    version: "26.12.8",
    date: "2026-12-30",
    title: "Cập nhật mô hình tập trung",
    detail: "Tối ưu thời gian học tập trên website.",
  },
  {
    version: "26.12.7",
    date: "2026-12-21",
    title: "Cập nhật thêm Phòng lab học tập",
    detail: "Mô phỏng thiết kế mô hình 3D cho các môn học ứng dụng cao.",
  },
  {
    version: "26.12.6",
    date: "2026-12-13",
    title: "Cập nhật trạng thái đăng nhập web",
    detail: "Giao diện giới thiệu đẹp hơn.",
  },
  {
    version: "26.12.5",
    date: "2026-12-13",
    title: "Cập nhật giao diện mới",
    detail: "Tối ưu cho Calendar và các trang khác, dễ nhìn hơn. Thêm nút ❄ để tắt hiệu ứng tuyết rơi và tiền rơi. Thêm nút mở hình ảnh ở sandbox.",
  },
  {
    version: "26.12.4",
    date: "2026-12-03",
    title: "Góp ý từ người dùng",
    detail: "Gửi góp ý, báo lỗi ở mục Góp ý. Chủ web xem và phản hồi trực tiếp.",
  },
  {
    version: "26.12.3",
    date: "2026-12-03",
    title: "Sandbox làm việc chung",
    detail: "Cả nhóm cùng mở và sửa file (.ino, .py, .html...), ai sửa thì mọi người thấy ngay.",
  },
  {
    version: "26.12.2",
    date: "2026-12-02",
    title: "Đổi tên nhóm",
    detail: "Chủ nhóm và quản trị viên có thể đổi tên nhóm ở trang Team.",
  },
  {
    version: "26.12.1",
    date: "2026-12-02",
    title: "Thông báo trong nhóm",
    detail: "Chủ nhóm có thể gửi thông báo cho thành viên.",
  },
];