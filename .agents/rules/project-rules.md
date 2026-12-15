# PROJECT RULES: CỔNG THƯ VIỆN SỐ ĐIỆN TỬ (`digital-library`)

## 0. BẮT BUỘC ĐỌC SKILLS & RULES TRƯỚC KHI LÀM VIỆC

Trước khi viết code, thiết kế UI, sửa lỗi hoặc build release, AI Agent **PHẢI** kiểm tra và tuân thủ:

- **Local Rules & Skills**: `.agents/rules/` và `.agents/skills/` (nếu có trong workspace).
- **Global Antigravity Skills**:
  - `brainstorming` / `writing-plans`: Bắt buộc trước khi thiết kế tính năng mới hoặc thay đổi kiến trúc.
  - `karpathy-guidelines`: Giữ thay đổi tối giản, đúng trọng tâm, không over-engineer.
  - `test-driven-development` / `systematic-debugging`: Khi viết logic mới hoặc xử lý lỗi.
  - `verification-before-completion`: Luôn chạy build/test thực tế trước khi báo hoàn thành.

---

## 1. KIẾN TRÚC & TECH STACK CỐT LÕI (SELF-HOSTED / LAN-READY)

- **Mô hình**: Monorepo (`backend/`, `frontend/`, `deploy/`, `docs/`).
- **Backend**:
  - **Golang** (`Gin` hoặc `Fiber`): RESTful API quản lý danh mục động, sách điện tử, văn bản điều hành, video, sách nói và phân quyền Quản trị viên (JWT / Session).
  - **PostgreSQL** (`pgx/v5`): Lưu trữ `categories` (cây chuyên mục con động theo từng nhóm Navbar), `resources` (Sách, Văn bản, Video, Audio, Phong trào), `book_pages` / `chapters`, `users` (Admin / Độc giả).
  - **File Storage cục bộ**: Lưu trữ file bìa sách, file PDF/EPUB, file âm thanh `.mp3/.m4a` và video `.mp4` ngay trên ổ đĩa máy chủ (hỗ trợ HTTP Range Requests để tua nhanh Audio/Video).
- **Frontend**:
  - **React + TypeScript + Vite + Tailwind CSS v3.4**:
    - Quản lý trạng thái & dữ liệu: `@tanstack/react-query`, `zustand`, `axios`, `react-hook-form`, `zod`.
    - Icon & Đồ họa: `lucide-react` (bundle nội bộ).
    - Tạo mã QR offline: Thư viện `qrcode` (render trực tiếp ra Canvas/DataURL không phụ thuộc API bên ngoài).
- **Triển khai**:
  - **Môi trường Dev (macOS)**: Dùng Docker (`deploy/docker-compose.yml`) cho PostgreSQL hoặc chạy local native.
  - **Môi trường Production (Ubuntu Server hoặc Windows Server – Offline LAN)**: Cross-compile Backend Go (`go-library-server` / `go-library-server.exe`), phục vụ static file Frontend đã build (`frontend/dist`) qua Caddy / Nginx hoặc embed trực tiếp vào binary Go để triển khai gọn nhẹ, không phụ thuộc Internet.

---

## 2. RÀNG BUỘC MÔI TRƯỜNG OFFLINE LAN & TƯƠNG THÍCH TRÌNH DUYỆT

1. **Độc lập hoàn toàn (Offline 100%)**:
   - Tuyệt đối **KHÔNG** dùng CDN ngoài (Google Fonts CDN, icon CDN, script CDN, API tạo QR online, ảnh placeholder ngoài).
   - Toàn bộ font chữ (`Be Vietnam Pro`, `Newsreader` định dạng `.woff2`), icon (`lucide-react`), họa tiết SVG (Trống đồng, vi mạch công nghệ) và file mẫu phải được bundle nội bộ trong `frontend/public/` hoặc `src/assets/`.
2. **Tương thích trình duyệt (Chrome 109+ & Safari/Edge)**:
   - `vite.config.ts` cấu hình `build.target: 'chrome109'`.
   - Tránh dùng CSS quá mới chưa ổn định trên Chrome 109 (như CSS nesting native không qua PostCSS, `@starting-style`, `subgrid`).

---

## 3. QUY CHUẨN THIẾT KẾ UI/UX (APPLE DESIGN SYSTEM)

1. **Bảng màu & Thẩm mỹ**:
   - **Phong cách**: Minimalist, sang trọng, thoáng đãng chuẩn Apple Design kết hợp Glassmorphism (`backdrop-filter: blur(20px) saturate(180%)`).
   - **Nền chủ đạo**: Trắng tinh khiết (`#FFFFFF`) xen kẽ xám sáng Apple (`#F5F5F7`), viền siêu mảnh (`1px solid rgba(0,0,0,0.08)`), đổ bóng mềm đa tầng.
   - **Màu Primary**: Đỏ Ruby / Crimson hiện đại (`#B91C1C` / `#C81E1E`, hover `#991B1B`) kết hợp điểm nhấn vàng đồng ánh kim mờ cho hoa văn di sản. Không dùng đỏ tươi chói gắt hoặc đỏ đô quá tối.
   - **Hình khối**: Bo góc tinh tế (`6px–12px` cho card/modal), **KHÔNG** dùng bo góc quá tròn kiểu viên thuốc cho khung lớn và **KHÔNG** dùng style thanh viền màu dày ở cạnh trái hoặc cạnh trên thẻ.
2. **Bố cục & Điều hướng**:
   - **Navbar**: Hiển thị các phân khu chính: **Sách**, **Tài liệu**, **Videos**, **Phòng Audio**, **Phong trào**, ô **Tìm kiếm** nhanh và nút bật/tắt **Quản trị**. Không dùng icon GIF xoay tròn trên Navbar.
   - **Sidebar Drawer động (Không chuyển trang)**: Khi click vào từng mục trên Navbar, mở ngăn kéo trượt (Slide-over Drawer) ngay trên trang hiện tại hiển thị cây chuyên mục con bên trái và danh sách tài nguyên tương ứng bên phải.
   - **Trang chủ đầy đặn**:
     - *Hero Banner*: Trưng bày sách mới nổi bật trên nền trắng/xám tinh tế kết hợp họa tiết **Trống đồng Đông Sơn** và lưới điểm công nghệ có hiệu ứng **Parallax**, kèm animation chuyển đổi sách 3D mượt mà (`cubic-bezier(0.22, 1, 0.36, 1)`).
     - *Băng chuyền Sách Mới*: Tự động trôi nhẹ từ phải qua trái, hỗ trợ nắm kéo bằng chuột (Mouse Drag) và vuốt cảm ứng (Touch Swipe) để lướt nhanh.
     - *Các phân khu trang chủ*: Văn bản điều hành mới cập nhật (lọc nhanh Nghị quyết, Chỉ thị, Công văn), Tủ sách điện tử, Phòng Audio, Thư viện Videos và Tin tức Phong trào.

---

## 4. QUY TẮC NGHIỆP VỤ BẮT BUỘC

1. **Quản trị viên (Admin) thêm động**:
   - Cho phép thêm/sửa/xóa động các **chuyên mục con** ngay trên Sidebar của từng mục Navbar (ví dụ trong *Tài liệu* thêm *Nghị quyết, Chỉ thị, Công văn, Kế hoạch...*; trong *Sách* thêm *Văn học, Lịch sử, Kỹ năng...*).
   - Cho phép xuất bản mới Sách, Văn bản (kèm Số ký hiệu, Ngày ban hành, Cơ quan ban hành), Video, Sách nói và bài viết Phong trào.
2. **Luồng trải nghiệm Sách**:
   - **Trang Giới Thiệu Sách (Bắt buộc trước khi đọc)**: Khi click vào bất kỳ cuốn sách nào phải mở trang chi tiết trước, hiển thị: bìa sách 3D, thông tin xuất bản, tóm tắt, mục lục chương, **Mã QR định danh riêng** (render trực tiếp + nút tải ảnh PNG có nhãn thư viện để in dán), nút **Đọc sách ngay**, nút **Nghe sách nói**, cùng 3 khu vực gợi ý bên dưới: **Sách cùng thể loại**, **Gợi ý sách**, và **Sách mới**.
   - **Trình đọc sách lật trang 3D**: Mở sách dạng 2 trang đối xứng có gáy đổ bóng ở giữa, hỗ trợ click trực tiếp vào trang hoặc phím mũi tên `←` / `→` để kích hoạt hiệu ứng lật trang 3D (`rotateY`). Hỗ trợ tùy chỉnh cỡ chữ (`A-`/`A+`) và 3 chế độ nền đọc (**Trắng tinh**, **Giấy dịu mắt Sepia**, **Chế độ ban đêm**).
   - **Trình phát Sách nói (Audio Player)**: Thanh phát nổi chuẩn Apple Media Player ở cạnh dưới màn hình, cho phép vừa nghe sách nói vừa duyệt trang hoặc đọc sách, hỗ trợ tua `±15s` và chỉnh tốc độ (`1.0x – 2.0x`).

---

## 5. QUY TẮC CODE & KIỂM CHỨNG

- **Frontend**: Luôn chạy `npm run build` (`tsc --noEmit && vite build`) sau khi sửa code để đảm bảo sạch lỗi TypeScript và bundle.
- **Backend**: Luôn chạy `go test ./...` và `go build ./...` sau khi sửa code Go.
- **Bảo mật**: Kiểm tra phân quyền Admin ở cả Frontend lẫn middleware Backend cho các route thêm/sửa/xóa danh mục và tài nguyên; không hardcode mật khẩu/JWT secret trong mã nguồn (dùng biến môi trường `.env`).
