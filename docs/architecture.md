# Kiến trúc Chặng 1 — Monorepo, Database & Backend Core

## Cấu trúc thư mục
- `backend/`: Go API (`Gin` + `pgx/v5`), SQL migrations (`backend/migrations/`), Local storage streaming.
- `frontend/`: React + Vite + Tailwind (khởi tạo ở Chặng 2).
- `deploy/`: `docker-compose.yml` cho PostgreSQL (dev macOS).
- `docs/`: Tài liệu kiến trúc & API.

## Danh mục API (`/api/v1`)
- `GET /health` — Kiểm tra trạng thái dịch vụ.
- `POST /auth/login` — Đăng nhập JWT (`username`, `password`).
- `GET /auth/me` — Thông tin tài khoản hiện tại (cần Bearer token).
- `GET /categories?section=books|documents|videos|audio|movements&tree=true` — Lấy danh mục động (phẳng hoặc dạng cây).
- `POST|PUT|DELETE /categories` *(Admin)* — Thêm/sửa/xóa chuyên mục con động.
- `GET /resources?section=&category_id=&q=&featured=&limit=&offset=` — Danh sách tài nguyên có lọc & tìm kiếm.
- `GET /resources/:id` — Chi tiết tài nguyên kèm mục lục `chapters`, `page_count` và 3 nhóm gợi ý (`same_category`, `suggested`, `newest`).
- `GET /resources/:id/pages` — Danh sách trang sách cho trình đọc lật trang 3D.
- `POST|PUT|DELETE /resources`, `PUT /resources/:id/chapters`, `PUT /resources/:id/pages` *(Admin)* — Quản trị xuất bản tài nguyên.
- `POST /media/upload` *(Admin)* — Upload file cục bộ (`covers`, `books`, `documents`, `audio`, `videos`).
- `GET /media/*filepath` — Phát/tải file hỗ trợ HTTP `Range` Requests (tua nhanh Audio/Video).
