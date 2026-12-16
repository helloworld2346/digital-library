# HANDOFF - CỔNG THƯ VIỆN SỐ ĐIỆN TỬ (SƯ ĐOÀN 5 - QUÂN KHU 7)

Cập nhật lần cuối: **2026-12-16** | Nhánh: `main` | Commit gần nhất đã push: `2fd3aae` (Phase 2)

---

## 1. Kiến trúc hiện tại

### 1.1. Monorepo & Môi trường vận hành
- **Backend (`backend/`)**: Golang + Gin + `pgx/v5` + PostgreSQL, lưu trữ tệp cục bộ (bìa sách, PDF/EPUB, MP3/M4A, MP4) hỗ trợ HTTP Range Requests để tua audio/video trong mạng LAN nội bộ.
- **Frontend (`frontend/`)**: React 18 + TypeScript + Vite (`build.target: 'chrome109'`) + Tailwind CSS v3.4 + TanStack Query + Zustand + `react-hook-form` + `zod` + `lucide-react` + `qrcode` + `page-flip@2.0.7` + `pdfjs-dist@3.11.174` + `recharts`.
- **Ràng buộc Offline LAN 100%**:
  - Toàn bộ font (`Be Vietnam Pro`, `Newsreader` `.woff2`/`.woff`), icon (`lucide-react`), ảnh biểu trưng/trống đồng và worker PDF (`pdfjs-dist/build/pdf.worker.min.js?url`) đều được bundle nội bộ trong `frontend/dist/`.
  - Không dùng CDN ngoài, không Google Fonts CDN, không API tạo QR online, không dùng `<select>` mặc định của trình duyệt (dùng `CustomSelect`), không dùng ký tự `•` (dùng `-`).

### 1.2. Luồng trang & phân quyền chính
- **Trang công khai**:
  - `/` (`HomePage`): Hero Banner đỏ kết hợp Trống đồng Đông Sơn, câu nói của Chủ tịch Hồ Chí Minh, băng chuyền Sách đọc nhiều & Sách mới kéo thả, Văn bản điều hành (lọc nhanh), Banner đơn vị, Phòng Audio, Thư viện Video, Tin tức Phong trào tối giản, Footer mới.
  - `/library/:section` (`CatalogPage`): Kho tài nguyên có phân trang, tìm kiếm, sắp xếp (`CustomSelect`).
  - `/resource/:id` (`ResourcePreviewPage`): Trang giới thiệu chi tiết trước khi đọc (Bìa 3D, QR định danh tải PNG, Mục lục chương, Sách cùng thể loại, Gợi ý sách; Văn bản hiển thị tóm tắt + trình xem PDF trực tiếp + nút nghe đọc tự động; Video tự động tạm dừng sách nói nền).
  - `/read/:id` (`BookReaderPage`): Trình đọc lật trang 3D (`FlipBook3D`) với 3 chế độ nền (**Trắng tinh**, **Sepia**, **Ban đêm**), Mục lục trượt, và nút nghe Sách nói / Giọng đọc tự động Offline.
- **Cổng Quản trị CMS tách riêng**:
  - `/admin/*` (`AdminPage`): Tách hoàn toàn khỏi giao diện công khai; tích hợp `CmsDashboard` (4 biểu đồ `recharts` nhiều màu), quản lý Tài nguyên (`ResourceFormModal`), quản lý Chuyên mục (`CategoryFormModal`), quản lý Banner Hero (`CmsBannerManager`).
- **Trình phát nền toàn cục**: `GlobalAudioPlayer` (`audioStore`) hỗ trợ cả tệp Audio thật (`.mp3/.m4a/.wav`) và chế độ Giọng đọc tự động Offline (Web Speech API chia đoạn 210 ký tự tránh lỗi ngắt 15s của Chrome).

---

## 2. Các file đã sửa & tạo mới (chưa commit sau `2fd3aae`)

### Đã sửa (`git status` M)
- `frontend/package.json`, `frontend/package-lock.json` (thêm `page-flip@2.0.7`, `pdfjs-dist@3.11.174`, `recharts`)
- `frontend/src/App.tsx`, `frontend/src/index.css`, `frontend/src/types/api.ts`, `frontend/src/api/library.ts`
- `frontend/src/components/common/CustomSelect.tsx` (sửa lỗi dropdown bị hẹp/chèn ngang, chuẩn hóa `w-full`, `z-[80]`, `size="sm" | "md"`)
- `frontend/src/components/home/HeroBanner.tsx`, `MovementsSection.tsx`, `UnitBanner.tsx`
- `frontend/src/components/layout/AdminNoticeModal.tsx`, `Footer.tsx`, `Navbar.tsx`, `SidebarDrawer.tsx`
- `frontend/src/components/layout/GlobalAudioPlayer.tsx` (lọc bỏ giọng novelty macOS, tách nhóm giọng Tiếng Việt vs Ngôn ngữ khác, thêm cảnh báo hướng dẫn bật giọng Tiếng Việt Offline khi máy thiếu voice, fix lỗi GC/cancel Chrome bằng delay 60ms + `activeUtteranceRef`)
- `frontend/src/pages/CatalogPage.tsx`, `ResourcePreviewPage.tsx`
- `frontend/src/store/audioStore.ts`

### Đã tạo mới (`git status` ??)
- `frontend/src/api/admin.ts`
- `frontend/src/components/admin/CategoryFormModal.tsx`
- `frontend/src/components/admin/CmsBannerManager.tsx`
- `frontend/src/components/admin/CmsDashboard.tsx`
- `frontend/src/components/admin/ResourceFormModal.tsx`
- `frontend/src/components/book/BookQrCard.tsx`
- `frontend/src/components/reader/FlipBook3D.tsx`
- `frontend/src/data/demoStore.ts`
- `frontend/src/pages/AdminPage.tsx`
- `frontend/src/pages/BookReaderPage.tsx`
- `frontend/src/store/authStore.ts`
- `frontend/src/store/siteSettingsStore.ts`
- `frontend/src/types/page-flip.d.ts`
- `frontend/src/utils/pdfBookExtractor.ts`
- `frontend/src/utils/ttsEngine.ts`
- `frontend/src/vite-env.d.ts`

---

## 3. Quyết định kỹ thuật quan trọng

1. **Giữ nguyên trang PDF gốc trong Trình đọc lật trang 3D (`FlipBook3D` + `BookReaderPage`)**:
   - Vì `page-flip` clone DOM template bằng `cloneNode(true)`, `<canvas>` không giữ được pixel khi clone. Giải pháp: render từng trang PDF bằng `pdfjs-dist` ra JPEG Blob URL (`renderPdfPageToBlobUrl`) theo thứ tự ưu tiên quanh trang đang mở, sau đó gắn trực tiếp vào `<img data-pdf-page>` trong DOM của `PageFlip` (không cần remount lại sách).
   - Giữ nguyên 100% chữ, font, hình ảnh, bố cục của PDF gốc; bỏ nút `A-/A+` khi đang đọc PDF gốc và thay bằng nhãn tải `PDF gốc`. Sách không có tệp PDF vẫn dùng phân trang văn bản như cũ.
   - Hỗ trợ 2 trường hợp bìa PDF:
     - **Case 1** (Trang 1 PDF là bìa, hậu tố `-p1cover.jpg`): đọc thẳng từ Trang 1 PDF, không chèn thêm bìa giả.
     - **Case 2** (Trang 1 PDF là nội dung): tự ghép trang bìa riêng (tải lên hoặc tạo bìa tự động) làm trang đầu trước Trang 1 PDF.

2. **Sửa triệt để lỗi tách chữ có dấu Tiếng Việt khi đọc PDF (`pdfBookExtractor.ts`)**:
   - Lỗi cũ (`"N ộ i dung..."`) do cộng `' '` giữa mọi `TextItem` trên cùng dòng `y`.
   - Đã viết lại `assembleLineText()` dựa trên khoảng cách hình học ngang `gap = cur.x - (prev.x + prev.width)` so với ngưỡng `Math.max(1.4, fontSize * 0.22)` và chuẩn hóa `.normalize('NFC')`, đồng thời lọc số trang đơn lẻ ở mép trên/dưới trang.
   - Lưu mốc trang PDF của chương qua tiền tố `[[PDF_PAGE:N]]` trong `chapter.content` (`encodeChapterWithPdfPage` / `parseChapterPdfMeta`) để không phải sửa schema database PostgreSQL mà vẫn nhảy đúng trang PDF khi bấm Mục lục.

3. **Tương tác Trình đọc 3D (`FlipBook3D.tsx`)**:
   - Tắt hiệu ứng gấp góc khi hover (`showPageCorners: false`) và tắt lật trang chỉ bằng click đơn (`disableFlipByClick: true` + override `userStop`), chỉ cho phép nhấn giữ kéo để lật hoặc dùng nút mũi tên / phím `←` `→`.
   - Thu gọn kích thước sách (`max-w-[880px]`, tỷ lệ bám theo trang PDF gốc) và đổi nền bàn đọc theo 3 chế độ (`DESK_THEME`).

4. **Giọng đọc tự động Offline (`ttsEngine.ts` + `GlobalAudioPlayer.tsx`)**:
   - Loại bỏ toàn bộ giọng hiệu ứng/novelty của macOS (`Albert`, `Bad News`, `Bahh`, `Bells`, `Bubbles`, `Cellos`...).
   - Chờ sự kiện `voiceschanged` (`ensureVoicesLoaded`) trước khi chọn giọng; chuẩn hóa `vi_VN` thành `vi-VN`.
   - **Không tự động rơi về giọng tiếng Anh** khi máy chưa có giọng Tiếng Việt: hiển thị banner hướng dẫn người dùng bật gói giọng miễn phí có sẵn trên macOS (`Linh - vi_VN`) hoặc Windows (`Microsoft An - vi-VN`).

5. **Component `CustomSelect`**:
   - Chuyển wrapper từ `inline-block` sang `block` với mặc định `w-full`, menu `min-w-full w-max max-w-[min(360px,88vw)] z-[80] max-h-64 overflow-y-auto`, đã cập nhật ở `ResourceFormModal`, `CategoryFormModal`, `SidebarDrawer`, `CatalogPage`.

---

## 4. Trạng thái kiểm chứng & Các bước còn dang dở

### Đã kiểm chứng
- `grep -rn "•\|<select\|fonts\.googleapis\|cdn\.\|unpkg\|jsdelivr" frontend/src frontend/index.html` -> **sạch (`CLEAN_OK`)**.
- `npm --prefix frontend run build` (`tsc --noEmit && vite build`, chạy với `BypassSandbox: true` do sandbox macOS chặn `npm` với lỗi `SecItemCopyMatching -50`) -> **Pass (exit 0)**.

### Còn dang dở / Cần làm tiếp
1. **Kiểm thử giao diện thực tế (QA trên trình duyệt)**:
   - Mở `ResourceFormModal` kiểm tra lại hai `CustomSelect` (*Phân khu hiển thị*, *Chuyên mục con*) và dropdown dài không còn bị bóp hẹp hay đè chữ.
   - Tải lên 1 tệp sách PDF Tiếng Việt (thử cả Case 1 có bìa ở Trang 1 và Case 2 không bìa) -> kiểm tra Trang đọc 3D hiển thị nguyên bản PDF sắc nét, lật trang mượt khi nhấn giữ kéo, và Mục lục (`Mục lục chương` ở `ResourcePreviewPage` + Drawer ở `BookReaderPage`) không còn lỗi dấu cách, bấm chương nhảy đúng trang PDF.
   - Bấm **Nghe sách nói (Giọng đọc tự động)** kiểm tra giọng `Linh (vi_VN)` trên macOS đọc đúng tiếng Việt, không bị ngắt giữa chừng.
2. **Kiểm thử tích hợp Full-stack (Backend Go + PostgreSQL + Frontend)**:
   - Chạy `go test ./...` và `go build ./...` trong `backend/`, bật PostgreSQL qua `deploy/docker-compose.yml` và test luồng upload PDF/Cover thật + lưu `chapters` xuống DB.
3. **Commit & Push Phase 3**:
   - Toàn bộ thay đổi Phase 3 và các bản sửa lỗi hiện đang nằm ở working tree (chưa commit). Sau khi QA ổn định, commit và push lên `origin/main`.
4. **Tùy chọn nâng cao cho mạng LAN (nếu các máy trạm Windows không cài sẵn giọng Tiếng Việt)**:
   - Hiện tại TTS chạy 100% trên trình duyệt từng máy trạm. Nếu muốn mọi máy trong mạng LAN đều có giọng đọc Tiếng Việt chuẩn mà không cần bật trên từng máy, có thể tích hợp thêm **Piper TTS** (binary offline + model `vi_VN`) ở backend Go qua endpoint `/api/v1/tts`.
