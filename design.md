# TÀI LIỆU THIẾT KẾ GIAO DIỆN HỆ THỐNG (DESIGN SPECIFICATIONS)
# HỆ THỐNG QUẢN LÝ SÂN BÓNG ĐÁ NHÂN TẠO HẢI CHÂU, ĐÀ NẴNG

---

## MỤC LỤC
1. [TỔNG QUAN HỆ THỐNG & TRIẾT LÝ THIẾT KẾ](#1-tổng-quan-hệ-thống--triết-lý-thiết-kế)
2. [HỆ THỐNG NỀN TẢNG THIẾT KẾ (DESIGN SYSTEM FOUNDATIONS)](#2-hệ-thống-nền-tảng-thiết-kế-design-system-foundations)
   - 2.1 Bảng màu chủ đạo (Color Palette)
   - 2.2 Hệ thống Typography (Kiểu chữ & Phân cấp)
   - 2.3 Hệ thống Khoảng cách & Lưới (Spacing & Layout Grid)
   - 2.4 Đổ bóng, Bo góc & Hiệu ứng viền (Elevation, Radii & Borders)
   - 2.5 Hệ thống Icon & Huy hiệu (Iconography & Badges)
3. [GIAO DIỆN NGƯỜI DÙNG DÀNH CHO KHÁCH HÀNG (CUSTOMER PORTAL)](#3-giao-diện-người-dùng-dành-cho-khách-hàng-customer-portal)
   - 3.1 Thanh điều hướng & Header toàn trang (Navbar)
   - 3.2 Trang chủ (Home Page - `/`)
   - 3.3 Danh sách sân bóng (Fields Listing - `/fields`)
   - 3.4 Chi tiết sân bóng & Bản đồ tương tác (Field Detail - `/fields/:id`)
   - 3.5 Quy trình Đặt sân & Chọn khung giờ (Booking Flow - `/booking`)
   - 3.6 Màn hình Thanh toán & Vé điện tử VietQR (Payment & Booking Success - `/booking/success`)
   - 3.7 Tra cứu thông tin đặt sân (Booking Lookup - `/lookup`)
   - 3.8 Lịch sử đặt sân của tôi (My Bookings - `/my-bookings`)
   - 3.9 Đăng ký tổ chức giải đấu thể thao (Tournament Request - `/tournaments`)
   - 3.10 Liên hệ & Hỗ trợ cứu hộ sân 24/7 (Contact & Support - `/contact`)
   - 3.11 Xác thực người dùng (Login & Register - `/login`, `/register`)
   - 3.12 Hồ sơ cá nhân (User Profile - `/profile`)
4. [GIAO DIỆN QUẢN TRỊ & ĐIỀU HÀNH SÂN (ADMIN & OPERATIONS CONSOLE)](#4-giao-diện-quản-trị--điều-hành-sân-admin--operations-console)
   - 4.1 Thanh điều hướng Admin (Enterprise Sidebar) & Phân quyền RBAC
   - 4.2 Bảng điều khiển tổng quan (Admin Dashboard - `/admin/dashboard`)
   - 4.3 Quản lý đặt sân & Lịch thi đấu trực quan (Bookings & Calendar - `/admin/bookings`)
   - 4.4 Quản lý đồ thất lạc của khách (Lost & Found Panel)
   - 4.5 Quản lý sân bóng & Thư viện ảnh (Fields Management - `/admin/fields`)
   - 4.6 Quản lý khung giờ & Giờ vàng Prime (Timeslots Management - `/admin/timeslots`)
   - 4.7 Quản lý dịch vụ & Xuất kho đồ uống/trang phục (Services & Inventory - `/admin/services`)
   - 4.8 Quản lý chiến dịch Voucher khuyến mãi (Vouchers Management - `/admin/vouchers`)
   - 4.9 Báo cáo & Phân tích doanh thu tài chính (Revenue Analytics - `/admin/revenue`)
   - 4.10 Điều phối & Duyệt yêu cầu giải đấu (Tournaments Management - `/admin/tournaments`)
   - 4.11 Quy trình giám sát vệ sinh sân bãi (Cleaning Operations - `/admin/cleaning`)
   - 4.12 Quản lý bảo trì sự cố thiết bị & mặt sân (Maintenance - `/admin/maintenance`)
   - 4.13 Quản lý người dùng, khách vãng lai & Phân quyền (Users & Roles - `/admin/users`)
   - 4.14 Cài đặt hệ thống động (System Settings - `/admin/settings`)
   - 4.15 Nhật ký hoạt động hệ thống (Audit Logs - `/admin/logs`)
5. [CÁC COMPONENT NỀN TẢNG DÙNG CHUNG (REUSABLE UI COMPONENTS)](#5-các-component-nền-tảng-dùng-chung-reusable-ui-components)
6. [TƯƠNG TÁC THỜI GIAN THỰC & VI HÀNH ĐỘNG (INTERACTIONS & REALTIME)](#6-tương-tác-thời-gian-thực--vi-hành-động-interactions--realtime)
7. [ỨNG DỤNG DI ĐỘNG QUẢN TRỊ & VẬN HÀNH (MOBILE OPERATIONS CONSOLE)](#7-ứng-dụng-di-động-quản-trị--vận-hành-mobile-operations-console)

---

## 1. TỔNG QUAN HỆ THỐNG & TRIẾT LÝ THIẾT KẾ

**Sân Bóng Đá Hải Châu, Đà Nẵng** là hệ thống quản lý và đặt sân bóng đá nhân tạo toàn diện. Giao diện của hệ thống được kiến tạo dựa trên triết lý **"Clean Emerald Modernism"** — kết hợp hài hòa giữa sắc xanh cỏ bóng đá tự nhiên (Emerald Forest Green), nền sáng hiện đại, độ tương phản cao, bố cục thẻ card thông minh và luồng thao tác trực quan nhanh chóng.

### Nguyên tắc cốt lõi:
1. **Clarity (Minh bạch thông tin):** Giá cả theo từng khung giờ, số lượng sân trống, điều kiện cọc 50%, chính sách hủy đều được trực quan hóa, tránh gây hiểu lầm cho cầu thủ.
2. **Speed & Efficiency (Tối ưu tốc độ thao tác):** Quy trình đặt sân chỉ qua 3 bước (Chọn ngày & giờ -> Chọn dịch vụ & Voucher -> Quét mã VietQR). Phía Admin hỗ trợ check-in mã QR tại quầy trong 1 chạm.
3. **Consistency (Tính nhất quán đa nền tảng):** Ngôn ngữ thiết kế được chuẩn hóa đồng bộ giữa Bản Web (Customer Portal & Admin Console trên Desktop / Tablet / Mobile Browser) và Ứng dụng Di động nội bộ (Mobile Operations App iOS & Android dành riêng cho 8 vai trò Quản trị & Nhân viên vận hành).
4. **Resilience (Thời gian thực & Không gián đoạn):** Cập nhật trạng thái sân tức thời giữa các tab, tự động nhận diện thanh toán ngân hàng qua Webhook SePay mà không cần tải lại trang.

---

## 2. HỆ THỐNG NỀN TẢNG THIẾT KẾ (DESIGN SYSTEM FOUNDATIONS)

### 2.1 Bảng màu chủ đạo (Color Palette)

#### A. Nhóm màu Thương hiệu (Brand & Primary Green)
*Lấy cảm hứng từ màu xanh mặt cỏ đạt chuẩn FIFA và hệ thống đèn cao áp hiện đại:*
- **Primary Green (Chủ đạo):** `#16a34a` (Green 600) — Dùng cho nút kêu gọi hành động chính (CTA), tab đang kích hoạt, trạng thái hoàn tất.
- **Primary Dark (Xanh đậm / Nhấn mạnh):** `#15803d` (Green 700) / `#055b35` (Emerald Deep) — Dùng cho header vé, tiêu đề đặc biệt, thanh điều hướng active.
- **Primary Light (Xanh sáng):** `#22c55e` (Green 500) — Dùng cho hover, viền focus, điểm sáng trạng thái.
- **Primary Soft Tint (Nền mềm):** `#f0fdf4` (Green 50) / `#dcfce7` (Green 100) — Nền của các badge xác nhận, thông báo thành công, tag giờ trống.

#### B. Nhóm màu Nền & Bề mặt (Surfaces & Backgrounds)
- **Base Background:** `#f8fafc` (Slate 50) — Nền tổng thể sạch sẽ, giảm mỏi mắt cho người dùng.
- **Card Surface (Bề mặt thẻ):** `#ffffff` (Pure White) — Nền các khối thẻ nội dung, danh sách sân, form nhập liệu.
- **Subtle Surface (Nền phụ):** `#f1f5f9` (Slate 100) — Nền các trường input, ô tìm kiếm, bảng lịch phụ.
- **Dark Surface (Nền Sidebar Admin):** `#0f172a` (Slate 900) kết hợp `#1e293b` (Slate 800) — Tạo sự chuyên nghiệp, tách biệt rõ ràng khu vực điều hành.

#### C. Nhóm màu Văn bản (Typography Colors)
- **Text Headings (Tiêu đề chính):** `#111827` (Gray 900) — Độ tương phản WCAG AAA cao nhất.
- **Text Body (Nội dung chính):** `#374151` (Gray 700) — Dễ đọc, êm mắt khi đọc thông số dài.
- **Text Muted (Thông tin phụ / Meta):** `#6b7280` (Gray 500) / `#94a3b8` (Slate 400) — Dành cho ngày giờ tạo, chú thích, placeholder.
- **Text Inverse (Chữ tương phản):** `#ffffff` — Dùng trên nền xanh đậm hoặc nền tối.

#### D. Nhóm màu Trạng thái & Nghiệp vụ (Semantic & Status Colors)
- **Thành công / Đã check-in / Sân trống:**
  - Text: `#15803d` | Nền: `#dcfce7` | Viền: `#86efac`
- **Chờ cọc / Khung giờ cao điểm (Prime) / Cảnh báo:**
  - Text: `#b45309` | Nền: `#fef3c7` | Viền: `#fde68a`
- **Khẩn cấp / Đã hủy / Đã khóa sân:**
  - Text: `#b91c1c` | Nền: `#fee2e2` | Viền: `#fca5a5`
- **Đang xử lý / Giải đấu / Dịch vụ:**
  - Text: `#1d4ed8` | Nền: `#dbeafe` | Viền: `#93c5fd`
- **Bảo dưỡng kỹ thuật (Maintenance):**
  - Text: `#c2410c` | Nền: `#ffedd5` | Viền: `#fdba74`
- **Vệ sinh sân bãi (Cleaning):**
  - Text: `#0f766e` | Nền: `#ccfbf1` | Viền: `#5eead4`

---

### 2.2 Hệ thống Typography (Kiểu chữ & Phân cấp)

- **Phông chữ chủ đạo:** `'Be Vietnam Pro', sans-serif` (import trong `frontend/src/styles/global.css`), kết hợp `'Lexend'` & Tailwind CDN trong `frontend/public/index.html` — tối ưu chuẩn hiển thị tiếng Việt có dấu, nét chữ tròn trịa, hiện đại.
- **Phân cấp cỡ chữ (Type Scale):**
  - **Display / Hero Title:** `36px - 44px` | Font weight: `800` (ExtraBold) | Line-height: `1.2`
  - **Heading 1 (Tiêu đề trang):** `28px - 32px` | Font weight: `700` (Bold) | Line-height: `1.3`
  - **Heading 2 (Tiêu đề phân mục):** `20px - 24px` | Font weight: `600` (SemiBold) | Line-height: `1.4`
  - **Heading 3 (Tiêu đề thẻ Card):** `16px - 18px` | Font weight: `600` (SemiBold) | Line-height: `1.4`
  - **Body Large (Đoạn mô tả nổi bật):** `16px` | Font weight: `400` / `500` | Line-height: `1.6`
  - **Body Regular (Văn bản chuẩn):** `14px` | Font weight: `400` | Line-height: `1.5`
  - **Caption / Meta / Badge:** `12px - 13px` | Font weight: `500` / `600` | Line-height: `1.4`
  - **Mã đơn / Mã hóa đơn / Đồng hồ đếm ngược:** Monospace font hoặc Tabular numbers (`font-variant-numeric: tabular-nums`).

---

### 2.3 Hệ thống Khoảng cách & Lưới (Spacing & Layout Grid)

- **Đơn vị nền tảng:** Hệ số nhân 4px / 8px:
  - `4px` (xs) | `8px` (sm) | `12px` (md) | `16px` (lg) | `24px` (xl) | `32px` (2xl) | `48px` (3xl) | `64px` (4xl).
- **Container Max-Width:**
  - Trang khách hàng: `1200px` (căn giữa với lề an toàn 16px trên mobile).
  - Khung Đặt sân & Chi tiết: `1080px` để tập trung sự chú ý.
  - Bảng điều khiển Admin: `100%` với padding nội bộ `24px - 32px` trên màn hình lớn.
- **Breakpoints chuẩn:**
  - Mobile: `< 768px` (chuyển đổi layout 1 cột, thanh bottom bar hoặc drawer).
  - Tablet: `768px - 1024px` (layout 2 cột, menu thu gọn).
  - Desktop / Monitor: `> 1024px` (layout đa cột, cố định sidebar bên trái).

---

### 2.4 Đổ bóng, Bo góc & Hiệu ứng viền (Elevation, Radii & Borders)

- **Bo góc (Border Radius):**
  - Tag / Pill / Button tròn: `9999px` (Full round)
  - Nút bấm (Button) & Ô nhập liệu (Input): `8px - 10px`
  - Thẻ card nội dung: `14px - 16px`
  - Khung lớn / Hộp thoại Modal: `20px - 24px`
- **Đổ bóng (Box Shadow & Elevation):**
  - **Level 1 (Card tiêu chuẩn):** `0 1px 3px rgba(0, 0, 0, 0.05), 0 1px 2px rgba(0, 0, 0, 0.03)`
  - **Level 2 (Thẻ sân / Nổi bật):** `0 4px 16px rgba(0, 0, 0, 0.08)`
  - **Level 3 (Hover Card / Nút CTA):** `0 10px 25px -5px rgba(22, 163, 74, 0.25), 0 8px 10px -6px rgba(22, 163, 74, 0.2)`
  - **Level 4 (Modal Dialog / Popover):** `0 20px 40px -10px rgba(0, 0, 0, 0.18)`
- **Đường viền (Borders):**
  - Viền phân cách tiêu chuẩn: `1px solid #e2e8f0` (Slate 200).
  - Viền thẻ được chọn (Selected Slot / Active Card): `2px solid #16a34a`.

---

### 2.5 Hệ thống Icon & Huy hiệu (Iconography & Badges)

- **Thư viện Icon:** Google Material Symbols Outlined (`material-symbols-outlined`), cấu hình chuẩn `opsz 24`, `wght 400`.
- **Huy hiệu bảo chứng (Quality Badges):**
  - Huy hiệu *"FIFA Quality Pro"*: Nền vàng hổ phách nhẹ `#fef3c7`, chữ cam cháy `#b45309`, viền `#fde68a`.
  - Huy hiệu *"Khuyên dùng / Phổ biến"*: Nền xanh mint `#ecfdf5`, chữ xanh ngọc `#047857`.
  - Huy hiệu *"Giờ vàng Prime"*: Biểu tượng ngọn lửa `local_fire_department`, viền cam phát sáng.

---

## 3. GIAO DIỆN NGƯỜI DÙNG DÀNH CHO KHÁCH HÀNG (CUSTOMER PORTAL)

### 3.1 Thanh điều hướng & Header toàn trang (Navbar)
- **Vị trí & Cơ chế:** Cố định trên cùng màn hình (`sticky top-0`, `z-index: 50`), nền kính mờ nhẹ (`backdrop-filter: blur(14px)` trên nền trắng `rgba(255, 255, 255, 0.97)`).
- **Banner thông báo & Chế độ bảo trì (`App.js`):** Tự động đồng bộ cấu hình từ `useSystemSettings()`. Khi Quản trị viên bật `announcement`, thanh thông báo nền xanh đậm (`#065f46`) hiển thị trên đầu các trang khách hàng; khi bật `maintenance_mode`, toàn bộ cổng khách hàng hiển thị màn hình bảo trì kèm tên trung tâm, thông báo và hotline (riêng `/admin`, `/login`, `/register` vẫn hoạt động bình thường).
- **Cấu trúc thành phần:**
  1. **Logo thương hiệu bên trái:** Biểu tượng sân bóng SVG kèm tên trung tâm động theo `site_name` (mặc định `"SÂN BÓNG HẢI CHÂU"`) và dòng phụ `"HỆ THỐNG ĐẶT SÂN THÔNG MINH"`.
  2. **Thanh menu chính giữa:**
     - *Trang chủ* (`/`)
     - *Sân bóng* (`/fields`)
     - *Đặt giải đấu* (`/tournaments`)
     - *Lịch sử* (`/my-bookings`) — Hiển thị khi người dùng đã đăng nhập.
     - *Liên hệ* (`/contact`)
     *(Cổng tra cứu vé điện tử không cần đăng nhập `/lookup` được liên kết tại Footer và màn hình `BookingSuccess`).*
  3. **Khu vực tiện ích bên phải:**
     - Chuông thông báo động thời gian thực (`notifications`) kèm badge số lượng tin chưa đọc và danh sách dropdown tương tác.
     - Nút **Ví voucher** (`Ví voucher`) mở modal danh sách voucher đang sở hữu kèm liên kết nhanh đến mục **Đổi điểm lấy Voucher** (`/profile#loyalty`).
     - Nếu chưa đăng nhập: Nút "Đăng ký" và nút "Đăng nhập" (Primary Green Button).
     - Nếu đã đăng nhập: Lời chào kèm huy hiệu vai trò (Role badge). Dropdown menu:
       - *Thông tin của tôi* (`/profile`)
       - *Trang quản trị (Admin Console)* (`/admin/dashboard`) — Hiển thị cho các tài khoản quản trị và nhân viên vận hành.
       - *Đăng xuất* (màu đỏ cảnh báo).

---

### 3.2 Trang chủ (Home Page - `/`)
- **Phần Hero nổi bật:**
  - Tiêu đề chào đón mạnh mẽ *"Đặt sân bóng nhanh chóng — Nâng tầm trải nghiệm thể thao"*, kèm hình ảnh sân bóng rực rỡ và khẩu hiệu hành động.
  - Các nút CTA chính: *"Đặt sân ngay"* (`/booking`) và *"Xem danh sách sân"* (`/fields`).
  - Hàng chỉ số thống kê ấn tượng: 500+ Sân bóng, 50.000+ Lượt đặt/tháng, 30s Thời gian đặt, 4.9/5.0 Đánh giá uy tín.
- **Thanh tìm kiếm thông minh (Home Search Bar):**
  - Tìm kiếm sân bóng / địa chỉ theo từ khóa.
  - Chọn khu vực quận huyện tại Đà Nẵng: *Ngũ Hành Sơn, Hải Châu, Thanh Khê, Liên Chiểu, Cẩm Lệ*.
  - Chọn thời gian đá linh hoạt: *Hôm nay (Khung giờ vàng), Buổi sáng (6:00–12:00), Buổi chiều (12:00–17:00), Buổi tối (17:00–22:00)*.
- **Khối "Tại sao chọn chúng tôi" (Why Choose Us):**
  - Trực quan hóa 4 giá trị vượt trội: *Đặt sân nhanh chóng*, *Cập nhật khung giờ thời gian thực*, *Quản lý lịch đặt linh hoạt*, *Thanh toán nhanh đa phương thức*.
- **Danh sách sân bóng tiêu biểu (Featured Fields Grid):**
  - Bộ lọc loại sân dạng tab: *"Tất cả"*, *"Sân 5 người"*, *"Sân 7 người"*, *"Sân 11 người"*.
  - Lưới hiển thị các thẻ `FieldCard` gồm: ảnh đại diện, phân loại sân, tên sân, vị trí địa lý, giá cơ bản, giá thấp nhất (`min_price`), số lượt đặt và sao đánh giá.
  - Thanh phân trang điều hướng thuận tiện khi danh sách có nhiều sân.
- **Khối Giới thiệu quy trình 4 bước:**
  - Trực quan hóa 4 bước đơn giản: 1. Chọn sân $\rightarrow$ 2. Chọn ngày & giờ $\rightarrow$ 3. Nhập thông tin $\rightarrow$ 4. Xác nhận.
- **Khối kêu gọi hành động (Call to Action):**
  - Card Cộng đồng bóng đá phủi: Giao lưu, kết nối bắt đối, chia sẻ sân đấu.
  - Khối đối tác dành riêng cho chủ sân: Thông tin liên kết quản lý và tối ưu doanh thu sân bóng.
- **Chân trang Footer:** Đầy đủ thông tin thương hiệu, mạng xã hội, danh mục khu vực phục vụ tại Đà Nẵng, hotline hỗ trợ 24/7 và chính sách điều khoản.

---

### 3.3 Danh sách sân bóng (Fields Listing - `/fields`)
- **Bộ lọc đa tiêu chí (Side Filter hoặc Top Filter):**
  - Lọc theo từ khóa tên sân hoặc địa chỉ.
  - Lọc theo loại hình sân: Sân 5 người, 7 người, 11 người.
  - Lọc theo mức giá theo giờ (Slider kéo từ 100.000đ - 600.000đ).
  - Lọc theo tiện ích (Có dàn đèn cao áp, có phòng thay đồ, miễn phí gửi xe, có bảo vệ).
- **Khu vực hiển thị danh sách sân:**
  - Thẻ thông tin hiển thị rõ ràng giá sàn từ `...đ/giờ`.
  - Nút xem chi tiết và nút Đặt sân nhanh.
  - Xử lý trạng thái rỗng (Empty State) với hình minh họa dễ thương và gợi ý chuyển bộ lọc.

---

### 3.4 Chi tiết sân bóng & Bản đồ tương tác (Field Detail - `/fields/:id`)
- **Thư viện ảnh sân (Multi-angle Image Gallery):**
  - Gồm 1 ảnh lớn chất lượng cao ở trung tâm và 3 ảnh thu nhỏ góc cạnh khác nhau (khán đài, bề mặt cỏ cận cảnh, dàn đèn chiếu đêm).
  - Cho phép bấm phóng to toàn màn hình.
- **Khối thông số kỹ thuật sân:**
  - Kích thước chiều dài x chiều rộng, chất lượng sợi cỏ cao cấp, hệ thống thoát nước không đọng vũng khi mưa lớn.
  - Số điện thoại quản lý sân trực tiếp.
- **Bản đồ tương tác (`FieldMap`):**
  - Mặc định hiển thị bản đồ **Google Maps Embed**, kèm nút chuyển đổi sang chế độ **Leaflet + CARTO Voyager** (có fallback geocoding Nominatim).
  - Nút `"Chỉ đường ↗"` dẫn trực tiếp đến vị trí thực tế của sân trên Google Maps.
- **Bảng giá niêm yết theo ca (60 phút/ca):**
  - Phân chia trực quan theo 2 nhóm: *Ca Sáng & Chiều (Khung giờ phổ thông)* và *Buổi Tối (Giờ vàng thi đấu)* với đơn giá động từng khung giờ từ API (tự động bỏ khung giờ trưa `11:00 – 15:00` khi sinh hàng loạt).
  - Hỗ trợ chọn trực tiếp dịch vụ kèm size giày, xem giới hạn chống spam (tối đa 3 ca/ngày/sân) và gửi đánh giá thực tế (chỉ dành cho đơn đã `Completed`).
- **Thanh Bottom Bar cố định (Mobile / Tablet):**
  - Hiển thị giá và nút *"Chọn giờ & Đặt sân ngay"*.

---

### 3.5 Quy trình Đặt sân & Chọn khung giờ (Booking Flow - `/booking`)
- **Bộ chọn ngày nằm ngang (Horizontal Date Picker):**
  - Thanh trượt hiển thị 7 ngày trong tuần với Thứ, Ngày/Tháng.
  - Nút "Hôm nay", "Ngày mai" có nhãn phân biệt nhanh. Ngày được chọn sáng nổi bật với nền xanh ngọc.
- **Bảng khung giờ thi đấu (Timeslots Grid):**
  - **Ca trống:** Nền trắng, viền xám mỏng, hiển thị giờ bắt đầu - kết thúc và giá tiền.
  - **Ca đang chọn:** Nền xanh ngọc đậm `#16a34a`, chữ trắng, có icon tích chọn và biểu tượng ngọn lửa giờ vàng (nếu là giờ Prime).
  - **Ca đã có người đặt:** Nền xám nhạt `#f1f5f9`, chữ xám mờ, icon ổ khóa `lock`, không thể bấm chọn để chống xung đột đơn.
- **Khối dịch vụ gia tăng tùy chọn (Add-on Services):**
  - Dạng danh sách kèm số lượng & tùy chọn **size giày** (đối với dịch vụ thuê giày): Nước khoáng, nước bù điện giải, áo bib phân đội, bóng thi đấu, giày đá bóng...
  - Tự động cộng dồn tiền tức thời vào bảng tổng kết.
- **Khối áp dụng mã giảm giá (Voucher Input & Ví Voucher):**
  - Ô nhập mã khuyến mãi hoặc chọn nhanh từ Ví Voucher cá nhân / voucher đổi điểm thưởng, kiểm tra tính hợp lệ qua API và hiển thị ngay số tiền được giảm trừ.
- **Thanh tóm tắt chi phí (Sticky Order Summary) & Phương thức thanh toán:**
  - Bộ đếm giữ chỗ **15 phút** trên trang đặt sân.
  - Hỗ trợ 3 tùy chọn thanh toán: **Chuyển khoản VietQR 100%**, **Đặt cọc 50% qua VietQR**, hoặc **Thanh toán tiền mặt tại quầy**.
  - Hiển thị rõ tiền thuê sân, tiền dịch vụ, giảm giá voucher, tổng tiền và số tiền cần thanh toán ngay.

---

### 3.6 Màn hình Thanh toán & Vé điện tử VietQR (Payment & Booking Success - `/booking/success`)
- **Thẻ vé trận đấu điện tử (Digital Match Pass):**
  - Thiết kế dạng vé bóng đá chuyên nghiệp với đường viền đục lỗ (perforation cutout dots) phân cách hai phần.
  - **Đầu vé:** Tên sân bóng/trận đấu, mã đơn đặt sân in hoa (`#BKxxxxxxxx`), trạng thái thanh toán.
  - **Mã QR VietQR Napas (qua `qr.sepay.vn`):**
    - Sinh mã QR động tích hợp sẵn thông tin tài khoản thụ hưởng, số tiền chính xác đến từng đồng và nội dung chuyển khoản tự động (`BKxxxxxxxx` hoặc `TRxxxxxxxx`).
    - Bộ đếm thời gian giữ mã QR trong modal: **10 phút** (`600s`) đếm ngược.
    - Nút "Sao chép số tài khoản", "Sao chép nội dung chuyển khoản" 1 chạm và nút **Simulate Payment** phục vụ kiểm thử nhanh.
  - **Cơ chế xác nhận tự động:**
    - Hệ thống nhận Webhook ngân hàng SePay tại Backend, đồng thời Frontend thực hiện **Smart Polling mỗi 2 giây** (`checkPaymentStatus`). Khi giao dịch được xác nhận thành công, màn hình lập tức chuyển sang trang vé điện tử `/booking/success`.
  - **Các nút hành động trên Vé điện tử (`BookingSuccess.jsx`):**
    - `"Tải vé (PNG)"` (tải mã QR Check-in dạng ảnh PNG)
    - `"In vé"` (`window.print()`)
    - `"Chia sẻ mã"` (`navigator.share` / sao chép vào clipboard)

---

### 3.7 Tra cứu thông tin đặt sân (Booking Lookup - `/lookup`)
- **Mục đích:** Giúp khách hàng (kể cả khách vãng lai không đăng nhập) kiểm tra nhanh tình trạng sân đã đặt.
- **Giao diện:**
  - Ô nhập Mã đơn hàng (định dạng `#BKxxxxxxxx`, VD: `BK123456`) hoặc Số điện thoại người đặt.
  - Kết quả hiển thị thẻ vé điện tử hoàn chỉnh: Tên sân, giờ đá, ngày đá, số tiền đã thanh toán/cọc, số tiền còn lại và trạng thái đơn.
  - Mã QR Check-in điện tử (`api.qrserver.com`) kèm nút tải QR để đưa cho nhân viên lễ tân quét xác nhận vào sân, và modal gửi đánh giá 1–5 sao cho các đơn đã hoàn thành.

---

### 3.8 Lịch sử đặt sân của tôi (My Bookings - `/my-bookings`)
- **Dành cho:** Khách hàng thành viên đã đăng nhập.
- **Bố cục:**
  - Tabs phân loại trạng thái đơn: *Tất cả*, *Chờ thanh toán cọc*, *Đã xác nhận*, *Đã hoàn thành*, *Đã hủy*.
  - Thẻ thông tin từng đơn đặt sân hiển thị trực quan: Ngày giờ, tên sân, vị trí, tổng tiền, nút "Xem chi tiết vé".
  - Cho phép người dùng bấm **Hủy sân** nếu trước thời gian quy định (có cảnh báo hoàn tiền cọc theo chính sách).
  - Đối với các trận đấu đã hoàn thành: Hiển thị bộ chọn 1 - 5 sao và ô nhập nhận xét để đánh giá chất lượng mặt sân.

---

### 3.9 Đăng ký tổ chức giải đấu thể thao (Tournament Request - `/tournaments`)
- **Mục tiêu:** Cung cấp giải pháp tổ chức giải đấu bóng đá phong trào, giải doanh nghiệp, giải học sinh sinh viên trọn gói.
- **Form đăng ký chuẩn doanh nghiệp:**
  - Thông tin đơn vị tổ chức: Tên công ty / Câu lạc bộ, người đại diện, số điện thoại, email.
  - Quy mô giải: Thể thức (Vòng tròn tính điểm, Loại trực tiếp, Chia bảng đấu cúp), số lượng đội tham gia (4, 8, 16 đội).
  - Chọn cụm sân thi đấu và thời gian dự kiến (ngày bắt đầu, ngày bế mạc).
  - Gói dịch vụ tổ chức chuyên nghiệp:
    - [x] Tổ trọng tài được cấp chứng chỉ VFF
    - [x] Đội ngũ Livestream 2 máy quay + Bình luận viên tiếng Việt sôi nổi
    - [x] Bộ Cúp vàng, Huy chương Vàng/Bạc/Đồng, Băng rôn, Cờ lưu niệm
    - [x] Bàn y tế, bình xịt lạnh chấn thương và nước uống vận động viên
  - Ước tính chi phí sơ bộ và nút gửi yêu cầu để Ban quản lý sân liên hệ tư vấn hợp đồng trong 2 giờ.

---

### 3.10 Liên hệ & Hỗ trợ cứu hộ sân 24/7 (Contact & Support - `/contact`)
- **Kênh hỗ trợ trực tiếp:**
  - Tổng đài Hotline cứu hộ sân 24/7 (hỗ trợ đổi ca khẩn cấp, tìm đồ thất lạc, sơ cứu chấn thương).
  - Đường dây Zalo OA chính thức hỗ trợ khách hàng nhanh.
  - Địa chỉ văn phòng điều hành và bản đồ định vị cụm sân.
- **Biểu mẫu gửi phản hồi:** Họ tên, email, nội dung góp ý hoặc đề xuất hợp tác kinh doanh.

---

### 3.11 Xác thực người dùng (Login & Register - `/login`, `/register`)
- **Bố cục AuthLayout thanh lịch:**
  - Khung chia 2 cột: Cột trái là hình ảnh sân bóng thi đấu ban đêm kèm trích dẫn truyền cảm hứng thể thao; Cột phải là form nhập liệu tinh gọn.
  - Form Đăng nhập: Email (Gmail) / SĐT, Mật khẩu, nút **Đăng nhập bằng Google** (`social-auth`), và modal **Quên mật khẩu bằng OTP Email** (mã OTP 6 chữ số hiệu lực 10 phút, cooldown 45 giây).
  - Form Đăng ký: Họ và tên, Số điện thoại, Email (`@gmail.com`), Mật khẩu và Xác nhận mật khẩu; kiểm tra trùng lặp thời gian thực (`onBlur` gọi `checkUserExists`).

---

### 3.12 Hồ sơ cá nhân, Tích điểm & Hạng thành viên (User Profile - `/profile`)
- **Các khối chức năng:**
  - **Thông tin cá nhân:** Biểu tượng hồ sơ chuẩn Material, chỉnh sửa họ tên, email, số điện thoại.
  - **Đổi mật khẩu bảo mật bằng OTP Email:** Xác thực mã OTP 6 chữ số gửi về Gmail (cooldown 45 giây) trước khi cập nhật mật khẩu mới.
  - **Tích điểm & Hạng thành viên (`#loyalty`):** Hiển thị điểm thưởng khả dụng, tổng điểm tích lũy, thanh tiến độ thăng 4 hạng thành viên (**Thành viên Đồng** 0+đ • **Thành viên Bạc** 100+đ / giảm 3% • **Thành viên Vàng** 300+đ / giảm 5% • **Thành viên Kim Cương** 700+đ / giảm 10%), lịch sử giao dịch điểm và khu vực **Đổi điểm lấy Voucher** cùng Ví Voucher cá nhân.

---

## 4. GIAO DIỆN QUẢN TRỊ & ĐIỀU HÀNH SÂN (ADMIN & OPERATIONS CONSOLE)

Khu vực Quản trị được thiết kế riêng biệt theo tiêu chuẩn **SaaS Enterprise Dashboard**, tối ưu cho màn hình Desktop và Tablet của nhân viên vận hành tại quầy.

### 4.1 Thanh điều hướng Admin (Enterprise Sidebar) & Phân quyền RBAC
- **Phong cách:** Nền tối màu Slate 900 (`#0f172a`), viền phân cách mỏng `#1e293b`.
- **Header Sidebar:** Logo Sân Bóng Hải Châu với nhãn "HẢI CHÂU • ĐÀ NẴNG".
- **Hồ sơ nhân viên trực ca:** Avatar, Tên nhân viên, Huy hiệu Role cụ thể (VD: *Quản trị viên*, *Chủ sân*, *Lễ tân*, *Thu ngân*, *Kỹ thuật bảo trì*, *Nhân viên vệ sinh*).
- **Hệ thống Menu động theo Phân quyền 9 vai trò (RBAC):**
  Hệ thống tự động lọc các mục điều hướng dựa trên quyền hạn của tài khoản thông qua tiện ích `filterNavLinksByPermission`:
  1. `Tổng quan`: `/admin/dashboard` (Quyền: `dashboard`)
  2. `Quản lý sân bóng`: `/admin/fields` (Quyền: `fields`)
  3. `Quản lý đặt sân`: `/admin/bookings` (Quyền: `bookings`)
  4. `Yêu cầu giải đấu`: `/admin/tournaments` (Quyền: `bookings`)
  5. `Người dùng`: `/admin/users` (Quyền: `users`) — Submenu: *Tài khoản người dùng* (`/admin/users`), *Tài khoản hệ thống* (`?tab=staff`), *Khách vãng lai* (`?tab=guests`), *Phân quyền* (`/admin/users/roles` — chỉ `admin`).
  6. `Doanh thu`: `/admin/revenue` (Quyền: `revenue`)
  7. `Khung giờ`: `/admin/timeslots` (Quyền: `timeslots`)
  8. `Dịch vụ`: `/admin/services` (Quyền: `services`)
  9. `Quản lý voucher`: `/admin/vouchers` (Quyền: `vouchers`) — Submenu: *Chính sách voucher*, *Lịch sử phát voucher* (`?tab=history`).
  10. `Vệ sinh sân`: `/admin/cleaning` (Quyền: `cleaning`)
  11. `Bảo trì sân & thiết bị`: `/admin/maintenance` (Quyền: `maintenance`)
  12. `Hệ thống`: `/admin/settings` (Quyền: `settings` — chỉ `admin` & `field_owner`) — Submenu: *Cài đặt hệ thống* (`/admin/settings`), *Nhật ký hoạt động* (`/admin/logs`).
- **Nút Đăng xuất riêng biệt:** Đăng xuất tài khoản quản trị `admin_user` mà không làm ảnh hưởng phiên đăng nhập của trang khách hàng.

---

### 4.2 Bảng điều khiển tổng quan (Admin Dashboard - `/admin/dashboard`)
- **TopHeader & Page Heading:**
  - Ô tìm kiếm nhanh thông số, giao dịch và chuông thông báo.
  - Lời chào mừng nhân viên trực ca kèm huy hiệu vai trò hiện tại (Admin, Chủ sân, Quản lý, Lễ tân...).
- **Thẻ cảnh báo đơn chờ duyệt (Pending Approvals Card):**
  - Hiển thị danh sách các đơn đặt sân đang ở trạng thái `pending` cần xác nhận kèm thông tin khách, sân, khung giờ và nút xử lý nhanh sang màn hình đặt sân.
- **Hàng 4 thẻ số liệu KPI tổng quan:**
  - **Tổng số sân:** Tổng số sân bóng kèm badge số lượng đang hoạt động.
  - **Sân khả dụng:** Số lượng sân sẵn sàng đón khách thi đấu.
  - **Lượt đặt sân:** Tổng số lượt đặt tương ứng theo mốc thời gian đang lọc.
  - **Sân bảo trì / tạm dừng:** Số lượng sân đang trong quá trình bảo dưỡng kỹ thuật.
- **Thanh công cụ lọc mốc thời gian (Dashboard Filter Bar):**
  - Các mốc chọn nhanh: *Hôm nay, Tuần này, Tháng này, Năm nay, Tất cả*.
  - Bộ chọn lịch sử những ngày đã qua dropdown + Input chọn ngày tự do từ lịch.
- **Thẻ doanh thu kép (Revenue Card):**
  - Hiển thị *Doanh thu thực tế* theo khoảng thời gian đã chọn và *Doanh thu tháng này* (được bảo vệ theo quyền `revenue_view`).
- **Biểu đồ đường trực quan hóa (Line Chart SVG):**
  - Đồ thị đường cong số lượt đặt sân trong 7 ngày gần nhất, tích hợp hiệu ứng gradient mượt mà, đường gióng và tooltip chi tiết khi di chuột.
- **Biểu đồ tròn phân loại sân (Donut Chart SVG):**
  - Phân bổ cơ cấu danh mục sân bóng (Sân 5 người, Sân 7 người, Sân 11 người) kèm số lượng và tỷ lệ phần trăm trực quan.
- **Bảng lượt đặt gần nhất (Bookings Table):**
  - Danh sách đơn đặt mới nhất gồm: Mã đặt sân (#BKxxxxxxxx), avatar viết tắt kèm tên khách hàng, tên sân bóng, khung giờ thi đấu và huy hiệu trạng thái chuẩn màu nghiệp vụ.

---

### 4.3 Quản lý đặt sân & Lịch thi đấu trực quan (Bookings & Calendar - `/admin/bookings`, `/admin/bookings/calendar`)
- **Trang Quản lý đặt sân (`/admin/bookings` — `bookings.jsx`):**
  - Tích hợp widget `AdminScheduleOverview` hiển thị tổng quan lịch sân trong ngày.
  - Chế độ danh sách bảng với tìm kiếm theo mã đơn, tên khách, số điện thoại và bộ lọc trạng thái (*Tất cả, Chờ duyệt, Đã xác nhận, Đã nhận sân, Đã hoàn thành, Đã hủy, Khách vãng lai*).
  - Tạo đơn trực tiếp tại quầy (Walk-in booking), mở modal chi tiết đơn để *Check-in*, chỉnh sửa giờ/dịch vụ, xác nhận thanh toán, in hóa đơn hoặc hủy đơn.
- **Chế độ Lịch biểu (`/admin/bookings/calendar` — `BookingCalendar.jsx`):**
  - Route chuyên biệt hiển thị lưới lịch trực quan theo sân bóng và khung giờ với màu sắc trạng thái rõ ràng.

---

### 4.4 Quản lý đồ thất lạc của khách (Lost & Found Panel)
- **Mục đích:** Hỗ trợ người chơi để quên giày, áo đấu, đồng hồ, điện thoại, bình nước sau khi đá bóng xong.
- **Chức năng:**
  - Ghi nhận món đồ nhặt được: Tên món đồ, sân nhặt được, khung giờ nhặt, hình ảnh đính kèm, vị trí đang cất giữ tại quầy lễ tân.
  - Trạng thái: *Đang giữ tại kho* -> *Đã liên hệ khách* -> *Đã trao trả thành công*.

---

### 4.5 Quản lý sân bóng & Thư viện ảnh (Fields Management - `/admin/fields`)
- **Danh sách sân bóng:** Hiển thị dạng bảng hoặc card lưới kèm hình ảnh đại diện, loại sân (5, 7, 11), vị trí cụm sân, giá cơ sở, trạng thái hoạt động.
- **Modal Thêm mới / Cập nhật sân bóng:**
  - Tên sân, loại sân, kích thước, địa chỉ chi tiết, tọa độ vĩ độ/kinh độ GPS (Latitude/Longitude).
  - Tải lên ảnh đại diện chính và bộ sưu tập 3 ảnh phụ chất lượng cao.
  - Tùy chọn chuyển trạng thái: *Hoạt động bình thường*, *Tạm dừng bảo trì*.

---

### 4.6 Quản lý khung giờ & Giờ vàng Prime (Timeslots Management - `/admin/timeslots`)
- **Cấu hình ca đá tiêu chuẩn:**
  - Thiết lập giờ bắt đầu, giờ kết thúc (VD: 17:00 - 18:30).
  - Đánh dấu ca *Giờ vàng cao điểm (Prime Time)* để áp dụng phụ thu đèn hoặc chính sách ưu đãi riêng.
  - Khóa khung giờ khẩn cấp (khi sân có lịch bảo dưỡng mặt cỏ đột xuất).

---

### 4.7 Quản lý dịch vụ & Xuất kho đồ uống/trang phục (Services & Inventory - `/admin/services`)
- **Danh mục mặt hàng dịch vụ:**
  - Đồ uống giải khát (Nước khoáng, nước chanh muối, nước tăng lực, bia).
  - Thuê trang phục & Dụng cụ thi đấu (Găng tay thủ môn, giày thi đấu, bóng thi đấu số 4/số 5, áo pitch).
  - Dịch vụ trọng tài và ghi hình trận đấu.
- **Theo dõi kho:**
  - Giá nhập, giá bán lẻ, số lượng tồn kho thực tế, cảnh báo khi lượng tồn kho dưới ngưỡng an toàn (sắp hết hàng).
  - Tính năng xuất kho nhanh cho từng đơn đặt sân.

---

### 4.8 Quản lý chiến dịch Voucher khuyến mãi (Vouchers Management - `/admin/vouchers`)
- **Tạo mã giảm giá:**
  - Nhập mã (Code): VD: `VIETQR20`, `VODICH2026`.
  - Hình thức giảm: Theo phần trăm (VD: 20%) hoặc Số tiền cố định (VD: 50.000đ).
  - Giá trị đơn hàng tối thiểu và số tiền giảm tối đa.
  - Giới hạn số lượt sử dụng tối đa và thời hạn hiệu lực của mã.
- **Báo cáo hiệu quả:** Thống kê số lượng khách đã áp dụng mã và tổng số tiền đã khuyến mãi.

---

### 4.9 Báo cáo & Phân tích doanh thu tài chính (Revenue Analytics - `/admin/revenue`)
- **Bộ lọc thời gian linh hoạt:** Hôm nay, 7 ngày qua, Tháng này, Quý này, Tùy chọn khoảng ngày.
- **Các khối chỉ số tài chính chủ chốt:**
  - Tổng doanh thu thực tế.
  - Doanh thu từ tiền thuê sân.
  - Doanh thu từ bán dịch vụ & nước giải khát.
  - Số tiền đã hoàn cọc cho khách.
- **Biểu đồ phân tích:**
  - Biểu đồ phân bổ doanh thu theo từng sân bóng (sân nào sinh lời tốt nhất).
  - Biểu đồ hình thức thanh toán (Tỷ lệ chuyển khoản VietQR Napas vs Tiền mặt tại quầy).
- **Bảng lịch sử giao dịch & Hóa đơn + Chi phí bảo trì:** Liệt kê chi tiết các đơn đã thanh toán kèm badge phương thức thanh toán (`VietQR` / Tiền mặt), thời gian, số tiền và bảng chi phí sửa chữa thiết bị. Hỗ trợ xuất dữ liệu định dạng CSV (`Xuất Excel (.csv)`).

---

### 4.10 Điều phối & Duyệt yêu cầu giải đấu (Tournaments Management - `/admin/tournaments`)
- **Danh sách hồ sơ đăng ký giải đấu:**
  - Tên cơ quan / đội bóng đăng ký, quy mô, ngày thi đấu dự kiến.
  - Trạng thái hồ sơ: *Mới tiếp nhận*, *Đang liên hệ tư vấn*, *Đã chốt hợp đồng & Cọc*, *Đã hoàn thành giải*.
  - Khung ghi chú trao đổi nội bộ giữa quản lý sân và ban tổ chức giải.

---

### 4.11 Quy trình giám sát vệ sinh sân bãi (Cleaning Operations - `/admin/cleaning`)
- **Đặc thù ngành sân bóng:** Sau mỗi ca đá (nhất là ca tối), sân cỏ thường có chai nhựa, vỏ băng keo, rác thải.
- **Giao diện bảng phân công:**
  - Danh sách các sân vừa kết thúc trận đấu.
  - Phân công nhân viên phụ trách ca vệ sinh.
  - Danh mục kiểm tra (Checklist): 1. Thu dọn chai lọ vỏ bóng -> 2. Quét dọn băng ghế khán đài -> 3. Kiểm tra thùng rác cụm sân -> 4. Lau dọn phòng thay đồ / WC.
  - Nút bấm xác nhận "Đã hoàn thành vệ sinh" để mở khóa sân cho ca đá tiếp theo và nút chuyển nhanh báo cáo sự cố / đồ thất lạc.
  - **Bảng thống kê vệ sinh (`CleaningStatsPanel.jsx`):** Tổng hợp số lượt dọn theo sân, hiệu suất từng nhân viên vệ sinh và hỗ trợ xuất báo cáo CSV.

---

### 4.12 Quản lý bảo trì sự cố thiết bị & mặt sân (Maintenance - `/admin/maintenance`)
- **Tiếp nhận & Tạo phiếu sự cố:**
  - Loại hạng mục: Dàn đèn chiếu sáng (cháy bóng LED), Rách lưới khung thành, Lún sụt mặt cỏ nhân tạo, Hỏng vòi tắm nóng lạnh, Hỏng camera an ninh.
  - Mức độ ưu tiên: *Khẩn cấp*, *Cao*, *Bình thường / Trung bình*, *Thấp*.
  - Phân công kỹ thuật viên phụ trách, khóa sân khi cần thiết, ghi nhận chi phí sửa chữa và ngày hoàn tất.
  - **Bảng thống kê bảo trì (`MaintenanceStatsPanel.jsx`):** Thống kê tổng số sự cố, tỷ lệ xử lý, tổng chi phí vật tư và hỗ trợ xuất CSV.

---

### 4.13 Quản lý người dùng, khách vãng lai & Phân quyền (Users & Roles - `/admin/users`)
- **Tab Tài khoản hệ thống:** Danh sách người dùng, email, số điện thoại, vai trò hiện tại, ngày tạo. Cho phép khóa tài khoản hoặc reset mật khẩu.
- **Tab Khách vãng lai (Guest Customers):** Danh sách khách đặt sân qua hotline hoặc tại quầy chưa có tài khoản, lưu lịch sử đặt để chăm sóc khách hàng quen.
- **Tab Ma trận phân quyền (Role-Based Access Control):**
  - Bảng ma trận trực quan cấp quyền theo 9 vai trò:
    - `admin`: Toàn quyền hệ thống.
    - `field_owner`: Xem doanh thu, quản lý sân, giá cả và nhân viên.
    - `field_manager`: Quản lý vận hành hàng ngày, duyệt giải đấu, phân công ca trực.
    - `receptionist`: Check-in khách, tạo đơn tại quầy, quản lý lịch đặt.
    - `cashier`: Thu tiền cọc, thu tiền dịch vụ, xem đơn thanh toán.
    - `cleaner`: Xem và cập nhật checklist vệ sinh sau mỗi ca.
    - `service_staff`: Quản lý kho nước, giao đồ uống ra sân cho khách.
    - `maintenance`: Tiếp nhận và xử lý phiếu báo hỏng thiết bị.
    - `customer`: Đặt sân, hủy sân, tra cứu và đánh giá.

---

### 4.14 Cài đặt hệ thống động (System Settings - `/admin/settings`)
- Dành riêng cho `admin` và `field_owner` (`SystemSettings.jsx`), lưu cấu hình trực tiếp vào bảng `system_settings` theo **4 tab chức năng**:
  1. **Thông tin chung (`general`):** Tên trung tâm (`site_name`), hotline, email, địa chỉ, giờ mở/đóng cửa và **Banner thông báo toàn trang (`announcement`)**.
  2. **Quy định đặt sân (`booking`):** Thời gian giữ mã QR (mặc định 10 phút), tỷ lệ đặt cọc mặc định (50%), thời hạn cho phép khách tự hủy đơn, bật/tắt tự động tạo phiếu vệ sinh sau trận.
  3. **Thanh toán (`payment`):** Thông tin ngân hàng thụ hưởng, số tài khoản, chủ tài khoản, tiền tố chuyển khoản (`SBHC`), bật/tắt thanh toán QR & Tiền mặt *(lưu ý: cổng sinh QR SePay tại `apps/payments/views.py` hiện đọc trực tiếp `BANK_CODE`, `BANK_ACCOUNT_NO`, `BANK_ACCOUNT_NAME`, `SEPAY_API_KEY` từ biến môi trường `.env` phía Backend)*.
  4. **Bảo mật & Hệ thống (`security`):** Bật/tắt **Chế độ bảo trì (`maintenance_mode`)** kèm nội dung thông báo tùy chỉnh, thời hạn OTP (10 phút), cooldown OTP (45 giây) và số ngày lưu trữ nhật ký Audit Logs (mặc định 90 ngày).
- Hỗ trợ nút **Khôi phục cấu hình mặc định** (`POST /api/system/settings/reset/`).

---

### 4.15 Nhật ký hoạt động hệ thống (Audit Logs - `/admin/logs`)
- Dành riêng cho `admin` và `field_owner` (`AuditLogs.jsx`), hiển thị toàn bộ thao tác thay đổi dữ liệu (`POST/PUT/PATCH/DELETE`) do `AuditLogMiddleware` ghi nhận tự động:
  - Thẻ thống kê tổng quan, thanh tìm kiếm và bộ lọc theo phân hệ, hành động, trạng thái kết quả.
  - Bảng chi tiết người thực hiện, vai trò, đối tượng tác động, nội dung thay đổi đã tiếng Việt hóa (tự động ẩn trường nhạy cảm như mật khẩu/token/OTP), địa chỉ IP và thời gian.
  - Hỗ trợ phân trang, xuất file CSV và nút **Dọn dẹp nhật ký cũ** (>90 ngày) qua `POST /api/system/logs/cleanup/`.

---

## 5. CÁC COMPONENT NỀN TẢNG DÙNG CHUNG (REUSABLE UI COMPONENTS)

| Component | Vị trí file | Mục đích sử dụng |
|---|---|---|
| `Navbar` | `frontend/src/components/Navbar/` | Thanh điều hướng đầu trang cho khách hàng kèm chuông thông báo & Ví voucher |
| `Footer` | `frontend/src/components/Footer/` | Chân trang chứa thông tin liên hệ, tra cứu đơn và hotline 24/7 |
| `AdminSidebar` | `frontend/src/components/AdminSidebar/` | Thanh menu điều hướng bên trái màn hình quản trị (12 mục lọc theo RBAC) |
| `AuthLayout` | `frontend/src/components/AuthLayout/` | Bố cục 2 cột cho trang Đăng nhập và Đăng ký |
| `ConfirmModal` | `frontend/src/components/ConfirmModal/` | Hộp thoại xác nhận thao tác an toàn dùng chung |
| `PageHero` | `frontend/src/components/PageHero/` | Banner tiêu đề đầu trang dùng chung cho các trang khách hàng |
| `FieldCard` | `frontend/src/components/FieldCard/` | Thẻ hiển thị thông tin sân bóng, `min_price`, sao đánh giá và nút đặt nhanh |
| `FieldMap` | `frontend/src/components/FieldMap/` | Bản đồ Google Maps Embed & Leaflet/CARTO tương tác định vị sân bóng |
| `BookingForm` | `frontend/src/components/BookingForm/` | Biểu mẫu nhập thông tin người đặt và chọn dịch vụ |
| `Toast` | `frontend/src/components/Toast/` | Thông báo nổi góc màn hình (Thành công, Thất bại, Cảnh báo) |
| `ProtectedRoute` | `frontend/src/components/ProtectedRoute/` | Bảo vệ các route yêu cầu đăng nhập và kiểm tra phân quyền RBAC |
| `AdminScheduleOverview` | `frontend/src/components/AdminScheduleOverview/` | Widget lịch tóm tắt nhanh tích hợp trong trang quản lý đặt sân (`bookings.jsx`) |
| `LostFoundPanel` | `frontend/src/pages/admin/bookings/` | Khung quản lý đồ thất lạc của cầu thủ |
| `CleaningStatsPanel` | `frontend/src/pages/admin/cleaning/` | Bảng thống kê hiệu suất vệ sinh sân bãi và xuất CSV |
| `MaintenanceStatsPanel` | `frontend/src/pages/admin/maintenance/` | Bảng thống kê sự cố, chi phí bảo trì và xuất CSV |
| `SystemSettings` & `AuditLogs` | `frontend/src/pages/admin/system/` | Màn hình cài đặt hệ thống động 4 nhóm và tra cứu nhật ký kiểm toán |

---

## 6. TƯƠNG TÁC THỜI GIAN THỰC & VI HÀNH ĐỘNG (INTERACTIONS & REALTIME)

1. **Cơ chế Cross-tab Event Synchronization (`realtimeSync.js`):**
   - Ứng dụng tích hợp HTML5 `StorageEvent` (`football_booking_sync_event`) và `CustomEvent` (`football_sync`) nội bộ. Khi một nhân viên lễ tân check-in hoặc khách đặt sân thành công trên một tab, các tab khác đang mở trên cùng trình duyệt tự động đồng bộ lại dữ liệu mà không cần bấm F5.
2. **Xác nhận thanh toán tự động qua Webhook SePay & Smart Polling:**
   - Khi khách hàng quét mã VietQR (`qr.sepay.vn`) bằng ứng dụng ngân hàng, SePay gửi HTTP POST Webhook về Backend Django (`/api/payments/webhook/sepay/`).
   - Backend cập nhật trạng thái đơn sang `Confirmed`, khóa timeslot và cộng điểm Loyalty; phía Frontend tự động kiểm tra trạng thái qua **Smart Polling mỗi 2 giây** (`checkPaymentStatus`) và lập tức chuyển sang màn hình vé điện tử `/booking/success`.
3. **Hiệu ứng vi tương tác (Micro-interactions):**
   - Nút bấm khi di chuột vào (Hover) nâng nhẹ độ cao (`transform: translateY(-2px)`), tăng bóng đổ xanh ngọc.
   - Bảng khung giờ khi được chọn có hiệu ứng chuyển đổi mượt mà (`transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1)`).
   - Huy hiệu trạng thái có chấm tròn phát sáng nhấp nháy (Pulse effect) biểu thị các ca đang diễn ra trực tiếp trên sân cỏ.

---

## 7. ỨNG DỤNG DI ĐỘNG QUẢN TRỊ & VẬN HÀNH (MOBILE OPERATIONS CONSOLE)

Bên cạnh giao diện Web, dự án phát triển riêng ứng dụng di động **`mobile/`** (React Native `0.88.1`, Expo SDK `~58.0.26`, React Navigation v7) dành riêng cho **8 vai trò Quản trị & Nhân viên vận hành nội bộ** (chặn đăng nhập tài khoản `customer`):
- **Điều hướng thích ứng theo vai trò (`AppNavigator.js` & `rbac.js`):** Tự động thay đổi bố cục Bottom Tabs (`AdminBottomNav` / `StaffBottomTabBar`) cho từng nhóm chức năng (`admin`/`field_owner`/`field_manager`, `receptionist`/`cashier`, `service_staff`, `cleaner`, `maintenance`).
- **17 màn hình chuyên trách:** Bao phủ toàn bộ luồng vận hành từ `AdminDashboardScreen`, `StaffBookingsScreen` (kèm modal check-in thủ công theo mã `#BK...`/SĐT), `BookingDetailScreen`, `AdminFieldsScreen`, `AdminTimeslotsScreen`, `AdminServicesScreen`, `AdminVouchersScreen`, `AdminRevenueScreen`, `AdminTournamentsScreen`, `AdminUsersScreen`, `CleaningScreen`, `MaintenanceScreen`, `StaffOperationsScreen`, `SystemSettingsScreen`, `AuditLogsScreen` đến `ProfileScreen` và `LoginScreen`.
- **Đồng bộ tối ưu pin & hiệu năng:** Sử dụng `useFocusPolling.js` (chỉ làm mới dữ liệu khi màn hình đang mở và ứng dụng ở foreground) kết hợp bộ nhớ đệm RAM `apiCache.js` (TTL 30 giây). Chi tiết xem tại [mobile/README.md](mobile/README.md).

---
*Tài liệu được trích xuất và tổng hợp hoàn chỉnh từ mã nguồn đề tài Xây dựng hệ thống quản lý sân bóng đá nhân tạo Hải Châu, Đà Nẵng.*

