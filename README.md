# ⚽ Xây dựng hệ thống quản lý sân bóng đá nhân tạo Hải Châu, Đà Nẵng
> **Hệ thống đặt sân bóng đá nhân tạo và quản lý vận hành cơ sở thể thao đa nền tảng toàn diện**  
> *Được phát triển với kiến trúc RESTful API đa ứng dụng (Django REST Framework), Web SPA (React 18), Ứng dụng Di động Quản trị & Vận hành (React Native / Expo SDK 58), CSDL PostgreSQL, Xác thực JWT (HS256), Cổng thanh toán VietQR tự động qua SePay Webhook, Hệ thống Tích điểm & Hạng thành viên (Loyalty), Nhật ký kiểm toán (Audit Logs) và Ma trận phân quyền động 9 vai trò (RBAC).*

---

## 🗂️ Mục lục

- [1. Giới thiệu tổng quan](#1-giới-thiệu-tổng-quan)
- [2. Điểm nổi bật & Công nghệ sử dụng](#2-điểm-nổi-bật--công-nghệ-sử-dụng)
- [3. Cấu trúc thư mục dự án](#3-cấu-trúc-thư-mục-dự-án)
- [4. Hệ thống phân quyền đa cấp 9 vai trò (RBAC)](#4-hệ-thống-phân-quyền-đa-cấp-9-vai-trò-rbac)
- [5. Chi tiết chức năng Cổng Khách hàng (Customer Portal)](#5-chi-tiết-chức-năng-cổng-khách-hàng-customer-portal)
- [6. Chi tiết chức năng Quản trị & Vận hành (Admin Console & Mobile App)](#6-chi-tiết-chức-năng-quản-trị--vận-hành-admin-console--mobile-app)
- [7. Quy trình thanh toán VietQR & Cơ chế Webhook SePay](#7-quy-trình-thanh-toán-vietqr--cơ-chế-webhook-sepay)
- [8. Cơ chế đồng bộ thời gian thực, Cache & Thông báo động](#8-cơ-chế-đồng-bộ-thời-gian-thực-cache--thông-báo-động)
- [9. Quy tắc nghiệp vụ cốt lõi](#9-quy-tắc-nghiệp-vụ-cốt-lõi)
- [10. Hướng dẫn cài đặt & Khởi chạy hệ thống](#10-hướng-dẫn-cài-đặt--khởi-chạy-hệ-thống)

---

## 1. Giới thiệu tổng quan

**Sân Bóng Đá Hải Châu, Đà Nẵng** là giải pháp công nghệ toàn diện giải quyết hai bài toán lớn trong ngành thể thao phong trào:
1. **Dành cho người chơi bóng đá (Khách hàng):** Tìm kiếm sân cỏ nhân tạo đạt chuẩn gần nhất trên bản đồ GIS, tra cứu lịch trống theo thời gian thực, đặt nhiều ca thi đấu cùng lúc (Group Booking), chọn dịch vụ kèm size giày, tích điểm thăng hạng thành viên (Đồng / Bạc / Vàng / Kim Cương) để đổi voucher ưu đãi, thanh toán cọc/toàn bộ qua mã **VietQR Napas 24/7** tự động, khôi phục mật khẩu qua **OTP Email** và tra cứu vé điện tử có mã **QR Check-in** tại quầy không cần đăng nhập.
2. **Dành cho ban quản lý & vận hành cơ sở thể thao (Web Admin Console & Mobile Operations App):** Cung cấp giao diện điều hành trên cả Web và Ứng dụng Di động nội bộ (React Native Expo dành riêng cho 8 vai trò quản trị/nhân viên) với **hệ thống phân quyền 9 vai trò xác thực JWT**, lịch biểu trực quan dạng Calendar, giám sát & thống kê vệ sinh sân sau từng ca đá, quản lý & thống kê sự cố bảo trì thiết bị, sổ đồ thất lạc (Lost & Found), tự động đối soát giao dịch ngân hàng qua Webhook, báo cáo phân tích doanh thu tài chính, **Cài đặt hệ thống động (kèm Chế độ bảo trì & Banner thông báo)** và **Nhật ký hoạt động (Audit Logs)** tự động.

---

## 2. Điểm nổi bật & Công nghệ sử dụng

### 🛠️ Ngăn xếp công nghệ (Technology Stack)

| Thành phần | Công nghệ / Thư viện | Phiên bản | Vai trò & Mục đích sử dụng |
|---|---|---|---|
| **Web Frontend** | ReactJS | 18.2.0 | Kiến trúc ứng dụng trang đơn (Single Page Application - SPA) |
| **Web Routing** | React Router DOM | 6.14.1 | Quản lý định tuyến và bảo vệ route theo vai trò & quyền (`ProtectedRoute`) |
| **Mobile App** | React Native / Expo | 0.88.1 / ~58.0.26 | Ứng dụng di động quản trị & vận hành nội bộ (iOS/Android/Web, React 19.3, React Navigation v7) |
| **HTTP Client & Cache** | Axios + `apiCache` | 1.13.6 (Web) / 1.21.0 (Mobile) | Gọi API, tự động đính kèm `Authorization: Bearer <JWT>` và SWR RAM Cache |
| **Bản đồ GIS** | Google Maps Embed, Leaflet & React-Leaflet | 1.9.4 / 4.2.1 | Hiển thị bản đồ Google Maps mặc định, chuyển đổi Leaflet/CARTO Voyager & geocoding Nominatim |
| **Backend** | Python / Django | 4.2.7 | Khung kiến trúc Backend hướng module đa ứng dụng (`apps/`) |
| **REST API** | Django REST Framework | 3.16.1 | Xây dựng chuẩn API RESTful, Serializers, ViewSets, API Decorators |
| **Xác thực bảo mật** | PyJWT | >=2.8.0 | Sinh và xác thực JWT Access Token (HS256, thời hạn 7 ngày) |
| **Database** | PostgreSQL | 14+ | CSDL quan hệ chuẩn ACID, quản lý khóa chính định danh UUIDv4 |
| **DB Connector** | psycopg2-binary & dj-database-url | 2.9.11 / 3.1.2 | Kết nối CSDL linh hoạt từ biến môi trường `DATABASE_URL` |
| **Thanh toán & QR** | SePay VietQR (`qr.sepay.vn`), SePay Webhook & `qrserver.com` | Napas 24/7 | Tạo mã VietQR động qua `qr.sepay.vn`, tự động khớp giao dịch Webhook & sinh QR Check-in (kèm gói `qrcode` 8.2 ở Backend) |
| **Xử lý ảnh** | Pillow (PIL) | 10.4.0 | Quản lý bộ sưu tập Hero Gallery 4 ảnh sân bóng và ảnh dịch vụ |
| **Triển khai & Static** | Gunicorn & WhiteNoise | 26.0.0 / 6.12.0 | Máy chủ WSGI production (`Procfile`) và phục vụ static files tối ưu |
| **Bảo mật CORS** | django-cors-headers | 4.9.0 | Kiểm soát chính sách CORS giữa Frontend SPA và Backend API |
| **Timezone** | `Asia/Ho_Chi_Minh` | GMT+7 | Đồng bộ toàn bộ khung giờ đặt sân, ca đá và thời gian thanh toán |

### 🌟 Tính năng kỹ thuật vượt trội

- **Xác thực JWT & Phân quyền động 9 vai trò (JWT + Granular RBAC):** Toàn bộ API quản trị và cá nhân được bảo vệ bằng chữ ký **JWT (`Authorization: Bearer <token>`)** kết hợp Decorator `@permission_required` / `@require_role`. Ma trận phân quyền động gồm 29 quyền trên 10 module (`MODULE_PREFIX_MAP`) lưu đồng bộ giữa PostgreSQL và `role_permissions.json`.
- **Tự động hóa thanh toán ngân hàng (VietQR + SePay):** Sinh mã VietQR động theo đơn hàng (`BKxxxxxxxx` cho đơn sân thường hoặc `TRxxxxxxxx` cho giải đấu), tự động xác nhận qua Webhook; tích hợp **Simulate Payment Test** phục vụ kiểm thử/demo tức thì.
- **Hệ thống Tích điểm & Hạng thành viên (Loyalty Program):** Tự động cộng 1 điểm / 10.000đ thanh toán (idempotent), phân 4 hạng (*Đồng, Bạc, Vàng, Kim Cương*) với ưu đãi giảm giá lên tới 10% và cho phép **đổi điểm lấy Voucher** trực tiếp.
- **Cài đặt hệ thống động & Nhật ký kiểm toán (System Settings & Audit Logs):** Quản trị viên cấu hình trực tiếp thông tin trung tâm, quy định đặt sân, tài khoản VietQR, bật **Chế độ bảo trì (`maintenance_mode`)** hoặc **Banner thông báo toàn trang** ngay trên giao diện; Middleware tự động ghi lại mọi thao tác thay đổi dữ liệu (`POST/PUT/PATCH/DELETE`), ẩn trường nhạy cảm và tiếng Việt hóa chi tiết thay đổi.
- **Cơ chế đặt nhiều khung giờ (Group Booking) & Chống giữ chỗ ảo (Anti-Spam):** Cho phép đặt nhiều ca cùng lúc gắn `[Mã nhóm: <UUID>]`, tự động giới hạn số ca đang giữ trong ngày để chống spam.
- **Vận hành cơ sở thể thao khép kín (Facility Operations):** Quản lý quy trình vệ sinh mặt sân (`PitchCleaning` + bảng thống kê), tiếp nhận & thống kê sự cố bảo trì (`MaintenanceIssue`), quản lý tài sản khách để quên (`LostFoundItem`).
- **Tối ưu hiệu năng & Đồng bộ thời gian thực:** Tích hợp **SWR RAM Cache** (`apiCache.js`), **Media Browser Caching** (`max-age=604800`), **Cross-tab Realtime Sync** (`realtimeSync.js`) và **Thông báo động theo vai trò** (`/api/notifications/`).

---

## 3. Cấu trúc thư mục dự án

```
football-booking-system/
├── backend/                                   # Nền tảng Backend Django REST Framework
│   ├── apps/
│   │   ├── bookings/                          # Quản lý đặt sân, lịch sử log & giải đấu thể thao
│   │   │   ├── models.py                      # Bookings, BookingLogs, TournamentRequests
│   │   │   ├── notification_views.py          # Hệ thống sinh thông báo động theo vai trò người dùng
│   │   │   ├── signals.py                     # Signals pre_save/post_save theo dõi đổi trạng thái đơn
│   │   │   ├── serializers.py                 # Chuyển đổi dữ liệu đơn hàng & giải đấu
│   │   │   ├── urls.py                        # Định tuyến API: create, lookup, limits, tournaments...
│   │   │   └── views.py                       # Xử lý đặt ca, chống spam, duyệt/hủy đơn
│   │   ├── facility/                          # Vận hành sân bãi, vệ sinh, bảo trì & đồ thất lạc
│   │   │   ├── models.py                      # PitchCleaning, MaintenanceIssue, LostFoundItem
│   │   │   ├── serializers.py                 # Serializers cho các module vận hành
│   │   │   ├── urls.py                        # DefaultRouter đăng ký cleaning, maintenance, lost-found
│   │   │   └── views.py                       # ViewSets xử lý CRUD & thống kê vận hành
│   │   ├── fields/                            # Quản lý cụm sân bóng & bộ sưu tập ảnh
│   │   │   ├── models.py                      # FootballFields (sub_image_1..3), FieldTypes, FieldSchedules
│   │   │   ├── serializers.py                 # Serializers sân bóng kèm min_price động
│   │   │   ├── urls.py                        # API danh sách sân, chi tiết, tạo sân, seed loại sân
│   │   │   └── views.py                       # Xử lý CRUD sân bóng & kiểm tra ràng buộc xóa sân
│   │   ├── payments/                          # Cổng thanh toán VietQR & SePay Webhook
│   │   │   ├── models.py                      # Payments (liên kết Booking/TournamentRequest)
│   │   │   ├── urls.py                        # /qr/create/, /webhook/sepay/, /status/, /simulate/
│   │   │   └── views.py                       # Sinh mã VietQR, xử lý webhook, giả lập test, doanh thu
│   │   ├── reviews/                           # Đánh giá & tính điểm uy tín sân bóng
│   │   │   ├── models.py                      # Reviews (rating 1-5 sao, bình luận)
│   │   │   ├── serializers.py                 # Serializers đánh giá sân
│   │   │   └── urls.py & views.py             # Chỉ cho phép đơn đã hoàn thành (Completed) đánh giá
│   │   ├── servicesadd/                       # Dịch vụ phụ trợ (nước giải khát, áo bib, thuê giày)
│   │   │   ├── models.py                      # ServicesAdd (quản lý kho, size giày), BookingServices
│   │   │   ├── serializers.py                 # Serializers dịch vụ phụ trợ
│   │   │   └── urls.py & views.py             # Kiểm tra tồn kho khi đặt, trừ kho khi Completed & hoàn kho khi hủy
│   │   ├── system/                            # Cài đặt hệ thống động & Nhật ký kiểm toán (Audit Logs)
│   │   │   ├── models.py                      # SystemSetting (JSONField), AuditLog (UUID)
│   │   │   ├── middleware.py                  # Tự động ghi nhận nhật ký thao tác & ẩn trường nhạy cảm
│   │   │   ├── utils.py                       # DEFAULT_SYSTEM_SETTINGS, get_merged_settings, log_activity
│   │   │   ├── urls.py                        # /settings/, /settings/reset/, /logs/, /logs/cleanup/
│   │   │   └── views.py                       # API quản trị cài đặt hệ thống và tra cứu/dọn dẹp AuditLog
│   │   ├── timeslots/                         # Khung giờ linh hoạt & sinh ca tự động
│   │   │   ├── models.py                      # TimeSlots (ngày, giờ bắt đầu/kết thúc, giá, trạng thái)
│   │   │   ├── serializers.py                 # Serializers khung giờ
│   │   │   └── urls.py & views.py             # Bulk generate tối đa 90 ngày, bỏ giờ trưa 11:00-15:00, xóa theo sân
│   │   ├── users/                             # Tài khoản, xác thực JWT, OTP, Loyalty & RBAC
│   │   │   ├── models.py                      # Customers (9 roles), RolePermission, PasswordOTP, LoyaltyPointTransaction
│   │   │   ├── loyalty.py                     # 4 hạng thành viên (Đồng/Bạc/Vàng/Kim Cương) & cộng điểm tự động
│   │   │   ├── permissions.py                 # Decorators @permission_required & @require_role xác thực JWT
│   │   │   ├── serializers.py                 # Serializers người dùng & lịch sử điểm thưởng
│   │   │   ├── urls.py                        # Login, register, social-auth, OTP, loyalty, roles/permissions
│   │   │   └── views.py                       # Xác thực mật khẩu hash, gửi/đổi mật khẩu OTP, ma trận RBAC
│   │   └── vouchers/                          # Quản lý mã giảm giá & đổi điểm thưởng lấy voucher
│   │       ├── models.py                      # Voucher (% hoặc cố định, chi tiêu tối thiểu), CustomerVoucher
│   │       ├── services.py                    # Dịch vụ tự động tặng voucher (THANKS10) sau mỗi đơn Completed
│   │       ├── serializers.py                 # Serializers voucher & lịch sử phát hành
│   │       └── urls.py & views.py             # Xác thực voucher, danh sách voucher đổi điểm & redeem
│   ├── config/
│   │   ├── asgi.py                            # Cổng giao tiếp ASGI
│   │   ├── settings.py                        # Cấu hình Django, CORS, Database URL, Middleware, Timezone
│   │   ├── urls.py                            # Định tuyến gốc /api/ và phục vụ media có Browser Cache
│   │   └── wsgi.py                            # Cổng giao tiếp WSGI server
│   ├── utils/
│   │   └── jwt_utils.py                       # Sinh/giải mã JWT (HS256) & DRF JWTAuthentication backend
│   ├── media/                                 # Thư mục lưu trữ hình ảnh tải lên (fields, services)
│   ├── static/                                # Tài nguyên tĩnh phục vụ cho Backend
│   ├── Procfile                               # Cấu hình triển khai Gunicorn lên cloud/PaaS
│   ├── role_permissions.json                  # Cấu hình quyền hạn mặc định của 9 vai trò
│   ├── requirements.txt                       # Danh mục thư viện Python phụ thuộc
│   └── manage.py
│
├── frontend/                                  # Ứng dụng giao diện người dùng React 18 SPA
│   ├── public/
│   │   └── index.html                         # Điểm neo HTML, Tailwind CDN, font 'Lexend' & Material Symbols
│   ├── src/
│   │   ├── api/                               # Tầng giao tiếp mạng qua Axios (13 files)
│   │   │   ├── authApi.js                     # Đăng nhập, đăng ký, social auth, OTP & tạo tài khoản khách
│   │   │   ├── axiosClient.js                 # Interceptor gắn JWT Bearer Token & SWR RAM Cache
│   │   │   ├── bookingsApi.js                 # Đặt sân, hủy đơn, kiểm tra slot trống & Anti-Spam
│   │   │   ├── facilityApi.js                 # API vệ sinh sân bãi, sự cố bảo trì & đồ thất lạc
│   │   │   ├── fieldsApi.js                   # API danh sách sân, bộ lọc, chi tiết sân & upload 4 ảnh
│   │   │   ├── notificationsApi.js            # API chuông thông báo động
│   │   │   ├── paymentsApi.js                 # API sinh VietQR, kiểm tra trạng thái & simulate test
│   │   │   ├── servicesApi.js                 # API danh mục dịch vụ & đồ uống
│   │   │   ├── systemApi.js                   # API cài đặt hệ thống động & nhật ký Audit Logs
│   │   │   ├── timeslotsApi.js                # API khung giờ & tự động sinh slot
│   │   │   ├── tournamentsApi.js              # API gửi yêu cầu & quản lý giải đấu thể thao
│   │   │   ├── usersApi.js                    # API quản lý tài khoản, điểm thưởng & ma trận phân quyền
│   │   │   └── vouchersApi.js                 # API xác thực voucher, đổi điểm thưởng & lịch sử phát hành
│   │   ├── components/                        # 12 nhóm component giao diện tái sử dụng
│   │   │   ├── AdminScheduleOverview/         # Bảng tổng quan lịch thi đấu (tích hợp trong trang quản lý đặt sân)
│   │   │   ├── AdminSidebar/                  # Sidebar quản trị tự động lọc menu theo quyền hạn
│   │   │   ├── AuthLayout/                    # Bố cục chuyên biệt cho trang Đăng nhập / Đăng ký
│   │   │   ├── BookingForm/                   # Biểu mẫu đặt sân dùng chung
│   │   │   ├── ConfirmModal/                  # Hộp thoại xác nhận thao tác an toàn
│   │   │   ├── FieldCard/                     # Thẻ sân bóng hiển thị min_price, badge FIFA, sao đánh giá
│   │   │   ├── FieldMap/                      # Bản đồ Google Maps Embed & Leaflet/CARTO kèm chỉ đường
│   │   │   ├── Footer/                        # Chân trang đầy đủ thông tin hỗ trợ 24/7
│   │   │   ├── Navbar/                        # Thanh điều hướng khách hàng kèm chuông thông báo & Ví voucher
│   │   │   ├── PageHero/                      # Banner tiêu đề đầu trang dùng chung
│   │   │   ├── ProtectedRoute/                # HOC bảo vệ route theo xác thực, vai trò & quyền
│   │   │   └── Toast/                         # Hệ thống thông báo nổi (Toast Notifications)
│   │   ├── pages/                             # Màn hình chức năng của hệ thống
│   │   │   ├── Home/                          # Trang chủ (Hero banner, Quick Search Pill, sân nổi bật)
│   │   │   ├── Fields/                        # Danh sách sân bóng kèm bộ lọc thông minh
│   │   │   ├── FieldDetail/                   # Chi tiết sân: Hero Gallery 4 ảnh, bản đồ tương tác
│   │   │   ├── Booking/                       # Đặt sân đa bước: chọn slot, dịch vụ kèm size, voucher
│   │   │   ├── BookingSuccess/                # Vé điện tử xác nhận đặt sân thành công (#BKxxxxxxxx)
│   │   │   ├── TournamentRequest/             # Cổng đăng ký giải đấu doanh nghiệp / cúp bóng đá giao hữu
│   │   │   ├── Lookup/                        # Tra cứu đơn bằng SĐT / Mã đơn + QR Code Check-in
│   │   │   ├── MyBookings/ & BookingDetail/   # Lịch sử ca đá cá nhân và chi tiết từng đơn
│   │   │   ├── Contact/                       # Liên hệ hỗ trợ & Hotline cứu hộ sân 24/7
│   │   │   ├── Login/ Register/ Profile/      # Đăng nhập (JWT/Google/OTP quên MK), Đăng ký, Hồ sơ & Loyalty
│   │   │   └── admin/                         # Sân Bóng Hải Châu Admin Console
│   │   │       ├── dashboard/                 # Bảng điều khiển KPI & biểu đồ phân tích lượt đặt
│   │   │       ├── fields/                    # Quản lý sân bóng & upload bộ sưu tập 4 ảnh sân
│   │   │       ├── bookings/                  # bookings.jsx, BookingCalendar.jsx, LostFoundPanel.jsx
│   │   │       ├── tournaments/               # Phê duyệt giải đấu, theo dõi cọc tiền và gán sân
│   │   │       ├── cleaning/                  # Cleaning.jsx & CleaningStatsPanel.jsx (thống kê vệ sinh)
│   │   │       ├── maintenance/               # Maintenance.jsx & MaintenanceStatsPanel.jsx (thống kê bảo trì)
│   │   │       ├── vouchers/                  # Chính sách voucher & tra cứu lịch sử phát hành
│   │   │       ├── timeslots/                 # Quản lý khung giờ & sinh ca tự động 90 ngày
│   │   │       ├── services/                  # Quản lý danh mục nước uống, áo bib, giày đá bóng
│   │   │       ├── users/                     # users.jsx & user-roles.jsx (Ma trận phân quyền động RBAC)
│   │   │       ├── revenue/                   # Báo cáo doanh thu tài chính & xuất dữ liệu CSV
│   │   │       └── system/                    # SystemSettings.jsx (Cài đặt hệ thống) & AuditLogs.jsx (Nhật ký)
│   │   ├── routes/
│   │   │   └── AppRoutes.js                   # Định tuyến toàn bộ ứng dụng và phân luồng quyền truy cập
│   │   ├── styles/
│   │   │   ├── global.css                     # Thiết lập CSS toàn cục & nhúng font 'Be Vietnam Pro'
│   │   │   └── navbar.css                     # Kiểu dáng thanh điều hướng
│   │   ├── utils/
│   │   │   ├── apiCache.js                    # Bộ nhớ đệm SWR in-memory & sessionStorage cho request GET
│   │   │   ├── formatDate.js                  # Tiện ích định dạng ngày giờ chuẩn Việt Nam
│   │   │   ├── loyaltyUtils.js                # Tiện ích hiển thị hạng thành viên & tiến độ tích điểm
│   │   │   ├── permissionUtils.js             # Tiện ích kiểm tra quyền Xem/Thêm/Sửa/Xóa phía Frontend
│   │   │   ├── realtimeSync.js                # Đồng bộ sự kiện liên tab qua StorageEvent & CustomEvent
│   │   │   ├── systemSettings.js              # Hook useSystemSettings đồng bộ cấu hình & chế độ bảo trì
│   │   │   └── timeslotUtils.js               # Tiện ích xử lý logic khung giờ và giá giờ cao điểm
│   │   ├── App.js                             # Điểm vào ứng dụng, xử lý Maintenance Mode & Banner thông báo
│   │   ├── config.js                          # Cấu hình BASE_URL kết nối Backend API
│   │   └── index.js
│   ├── vercel.json                            # Cấu hình SPA rewrite khi triển khai trên Vercel
│   └── package.json
│
├── mobile/                                    # Ứng dụng Di động Quản trị & Vận hành (React Native / Expo SDK 58)
│   ├── assets/                                # Icon, adaptive icon Android và splash screen
│   ├── src/
│   │   ├── api/                               # 13 module API kết nối Django Backend (gồm systemApi.js)
│   │   ├── components/                        # AdminBottomNav, StaffBottomTabBar, AppConfirmDialog, Modals...
│   │   ├── context/                           # AuthContext (JWT + 8 roles nội bộ), DialogContext
│   │   ├── hooks/                             # useFocusPolling.js (tự động đồng bộ khi màn hình đang focus)
│   │   ├── navigation/                        # AppNavigator.js (Bottom Tabs thích ứng theo Role + Stack RBAC)
│   │   ├── screens/                           # 17 màn hình quản trị & vận hành (Dashboard, Bookings, Cleaning, Maintenance, SystemSettings, AuditLogs...)
│   │   ├── utils/                             # apiCache.js (RAM cache 30s), rbac.js, loyaltyUtils.js
│   │   └── config.js                          # Cấu hình kết nối Render Cloud / Localhost LAN
│   ├── app.json & eas.json                    # Cấu hình Expo & EAS Build (APK preview / AAB production)
│   ├── package.json
│   └── README.md                              # Tài liệu kỹ thuật riêng của ứng dụng Mobile
├── DESIGN.md
├── README.md
└── requirements.txt
```

---

## 4. Hệ thống phân quyền đa cấp 9 vai trò (RBAC)

Hệ thống được thiết kế theo mô hình **Role-Based Access Control (RBAC)** với **9 vai trò người dùng chuyên biệt**, đáp ứng chính xác cơ cấu tổ chức của các tổ hợp thể thao hiện đại:

| Mã vai trò | Tên vai trò | Quyền hạn & Trách nhiệm trong hệ thống |
|---|---|---|
| `admin` | **Quản trị viên tối cao** | Toàn quyền kiểm soát hệ thống, thiết lập ma trận phân quyền, quản trị nhân sự, cấu hình hệ thống & xem nhật ký Audit Logs. |
| `field_owner` | **Chủ cơ sở sân** | Quản lý sân bãi, bảng giá, phê duyệt giải đấu, theo dõi báo cáo doanh thu tài chính, cấu hình hệ thống và xem Audit Logs. |
| `field_manager` | **Quản lý sân** | Điều hành hoạt động đặt sân hàng ngày, quản lý khung giờ, dịch vụ, voucher, phân công nhân viên vệ sinh và bảo trì. |
| `receptionist` | **Lễ tân** | Tiếp đón khách, tạo đơn tại quầy, check-in mã QR nhận sân, quản lý đồ thất lạc của khách (Lost & Found). |
| `cashier` | **Nhân viên thu ngân** | Thu tiền tại quầy, đối soát giao dịch chuyển khoản VietQR, theo dõi & xuất báo cáo doanh thu. |
| `cleaner` | **Nhân viên dọn dẹp** | Theo dõi trạng thái vệ sinh từng sân sau ca đá, cập nhật hoàn thành dọn dẹp, báo cáo đồ đạc khách để quên. |
| `service_staff` | **Nhân viên dịch vụ** | Quản lý kho nước uống, bóng thi đấu, áo bib, chuẩn bị giày theo size phục vụ các ca đá. |
| `maintenance` | **Kỹ thuật & Bảo trì** | Tiếp nhận sự cố hỏng hóc (đèn pha, lưới rách, mặt cỏ sụt lún), cập nhật tiến độ và chi phí sửa chữa. |
| `customer` | **Khách hàng** | Tìm kiếm sân, đặt sân theo khung giờ, đăng ký giải đấu, tích điểm & đổi voucher, thanh toán VietQR, theo dõi lịch sử. |

### Ma trận phân quyền động (Granular Dynamic RBAC Matrix)

Quản trị viên có thể bật/tắt trực quan **29 quyền chi tiết** (Xem, Thêm, Sửa, Xóa/Hủy/Vận hành) cho từng vai trò thông qua giao diện `/admin/users/roles` (tương ứng 10 module trong `MODULE_PREFIX_MAP` ở Backend; quyền truy cập Cài đặt hệ thống & Audit Logs dành riêng cho `admin` và `field_owner`):

1. **Đặt sân (Bookings):** `bookings_view`, `bookings_create`, `bookings_edit`, `bookings_cancel`
2. **Sân bóng (Fields):** `fields_view`, `fields_create`, `fields_edit`, `fields_delete`
3. **Khung giờ (Timeslots):** `timeslots_view`, `timeslots_create`, `timeslots_edit`, `timeslots_delete`
4. **Dịch vụ (Services):** `services_view`, `services_create`, `services_edit`, `services_delete`
5. **Voucher & Khuyến mãi (Vouchers):** `vouchers_view`, `vouchers_create`, `vouchers_edit`, `vouchers_delete`
6. **Người dùng (Users):** `users_view`, `users_create`, `users_edit`, `users_delete`
7. **Doanh thu (Revenue):** `revenue_view`, `revenue_export`
8. **Vận hành & Tổng quan (Operations & Dashboard):** `cleaning_manage`, `maintenance_manage`, `dashboard_view`

> **Cơ chế bảo mật kép (JWT + RBAC):**
> - **Client-side (Web & Mobile):** Web sử dụng `ProtectedRoute` và `permissionUtils.js` để bảo vệ route và ẩn/hiện menu trên `AdminSidebar`; Mobile sử dụng `rbac.js` và `AppNavigator.js` để khóa màn hình & lọc Bottom Tabs theo vai trò.
> - **Server-side:** `axiosClient.js` tự động đính kèm `Authorization: Bearer <JWT>` vào mọi request. Backend xác thực chữ ký JWT qua `utils/jwt_utils.py` kết hợp Decorator `@permission_required` và `@require_role`, chặn đứng mọi yêu cầu giả mạo API (trả mã `401` / `403`).

---

## 5. Chi tiết chức năng Cổng Khách hàng (Customer Portal)

### 🏠 1. Trang chủ (`/`)
- **Hero Banner:** Thiết kế ấn tượng theo ngôn ngữ *Clean Emerald Modernism*, khẩu hiệu kêu gọi hành động (CTA) đặt sân nhanh.
- **Banner thông báo & Chế độ bảo trì:** Tự động hiển thị thông báo nổi bật trên đầu trang hoặc màn hình bảo trì thân thiện khi Quản trị viên kích hoạt trong Cài đặt hệ thống.
- **Thanh tìm kiếm thông minh (Quick Search Pill):** Lọc sân theo quận/huyện, loại sân (5, 7, 11 người) và ngày thi đấu.
- **Danh sách sân nổi bật:** Thẻ sân `FieldCard` tự động tính toán giá thấp nhất (`min_price`), hiển thị huy hiệu FIFA, đánh giá sao trung bình và số lượng ca trống trong ngày.

### 🏟️ 2. Danh sách sân bóng (`/fields`)
- Danh mục toàn bộ các cụm sân cỏ nhân tạo kèm hình ảnh chất lượng cao.
- Bộ lọc kết hợp: Lọc theo kích thước sân (Sân 5, Sân 7, Sân 11), khoảng giá trên mỗi giờ và vị trí địa lý.

### 📋 3. Chi tiết sân bóng (`/fields/:id`)
- **Hero Gallery 4 ảnh tương tác:** 1 ảnh chính góc rộng toàn cảnh + 3 ảnh chi tiết tiện ích (khung thành & lưới, dàn đèn cao áp LED, khu vực khán đài/nhà chờ).
- **Bản đồ tương tác (`FieldMap`):** Mặc định hiển thị Google Maps Embed kèm nút chuyển đổi sang bản đồ Leaflet / CARTO Voyager và nút mở chỉ đường Google Maps.
- **Thông tin chi tiết:** Giờ mở/đóng cửa, hotline cứu hộ sân, chính sách nhận sân và danh sách đánh giá thực tế từ người chơi.

### 📅 4. Quy trình đặt sân đa bước (`/booking`)
- **Hiển thị lịch trống thời gian thực:** Loại bỏ ngay các khung giờ đã có người đặt trước.
- **Hỗ trợ đặt nhiều khung giờ (Multi-slot Group Booking):** Cho phép đặt nhiều ca liền kề hoặc nhiều ca trong ngày; các đơn tự động liên kết bằng mã nhóm `[Mã nhóm: <UUID>]`.
- **Cơ chế chống giữ chỗ ảo (Anti-Spam Limits):** Tự động kiểm tra số lượng ca đang đặt trong ngày của khách hàng.
- **Dịch vụ tiện ích kèm theo:** Tùy chọn nước giải khát, thuê áo bib, thuê giày thể thao (chọn size giày).
- **Kho Voucher ưu đãi:** Nhập mã giảm giá cá nhân, voucher đổi từ điểm thưởng hoặc voucher toàn hệ thống.
- **Thanh toán VietQR tiện lợi:** Sinh mã QR chuyển khoản chuẩn Napas 24/7 với đồng hồ đếm ngược, tự động nhận diện thanh toán thành công qua SePay Webhook.

### 🏆 5. Đăng ký giải đấu thể thao trọn gói (`/tournaments`)
- Dành cho doanh nghiệp, câu lạc bộ hoặc giải bóng đá phong trào (4, 8, 16, 32 đội).
- Tùy chọn thuê cụm sân và gói dịch vụ chuyên nghiệp: Tổ trọng tài chuẩn VFF, bình luận viên & Livestream HD, cúp & huy chương, túi y tế, áo bib & nước bù điện giải.
- Hỗ trợ thanh toán toàn bộ 100% hoặc **đặt cọc trước 50%** giữ sân.

### 🔍 6. Tra cứu đơn đặt sân (`/lookup`)
- Tra cứu nhanh không cần đăng nhập bằng **Số điện thoại** hoặc **Mã đặt sân (#BKxxxxxxxx)**.
- Hiển thị **Mã QR Check-in điện tử** để lễ tân quét mã xác thực nhận sân tại quầy.
- Gửi đánh giá và chấm điểm sao trực tiếp sau khi hoàn thành ca đá.

### 🔔 7. Chuông thông báo động thời gian thực
- Biểu tượng chuông thông báo trên thanh điều hướng `Navbar` hiển thị số thông báo chưa đọc, đồng bộ tức thì khi đơn được duyệt, hủy, hoàn thành hoặc nhận voucher thưởng.

### 🔐 8. Tài khoản, Tích điểm & Hạng thành viên (`/login`, `/register`, `/profile`, `/my-bookings`)
- Đăng nhập bằng Email/Số điện thoại (cấp JWT Token), đăng nhập nhanh bằng mạng xã hội (`social-auth`), hoặc tự động tạo tài khoản khách vãng lai (`create-guest`).
- **Quên mật khẩu bằng OTP Email:** Gửi mã OTP 6 chữ số có thời hạn và cooldown chống spam (`/api/users/send-otp/`, `/api/users/reset-password-otp/`).
- **Hồ sơ & Hạng thành viên (Loyalty):** Theo dõi điểm thưởng khả dụng, tổng điểm tích lũy, thanh tiến độ thăng hạng (*Đồng → Bạc → Vàng → Kim Cương*), lịch sử giao dịch điểm và **đổi điểm lấy Voucher ưu đãi**.
- **Lịch sử đặt sân (`/my-bookings`, `/my-bookings/:id`):** Theo dõi trạng thái đơn theo các tab *Chờ duyệt, Đã duyệt, Đã hoàn thành, Đã hủy*.

---

## 6. Chi tiết chức năng Quản trị & Vận hành (Admin Console & Mobile App)

Giao diện quản trị Web hoạt động độc lập tại đường dẫn `/admin/*`, tích hợp `AdminSidebar` tự động ẩn/hiện menu theo quyền hạn thực tế; đồng thời đội ngũ nhân sự có thể điều hành trực tiếp tại sân bằng **Ứng dụng Di động (`mobile/`)**:

### 📊 1. Bảng điều khiển tổng quan (`/admin/dashboard`)
- Thẻ chỉ số KPI thời gian thực: Tổng số sân, Sân khả dụng, Lượt đặt sân, Sân bảo trì và Doanh thu.
- Cảnh báo đơn chờ duyệt nhanh, biểu đồ đường xu hướng 7 ngày, biểu đồ tròn phân bổ theo loại sân và bảng lượt đặt gần nhất.

### 🏟️ 2. Quản lý sân bóng (`/admin/fields`)
- Thêm/sửa/khóa sân bóng, cấu hình giá cơ bản, giá giờ vàng/thấp điểm, tải lên bộ sưu tập 4 ảnh và tự động bắt tọa độ qua Nominatim kèm bản đồ xem trước.

### 📅 3. Quản lý đặt sân & Đồ thất lạc (`/admin/bookings`)
- Tích hợp widget `AdminScheduleOverview` (tổng quan lịch sân trong ngày) và bộ lọc đa năng: *Tất cả, Chờ duyệt, Đã xác nhận, Đã nhận sân (Checked-in), Đã hoàn thành, Đã hủy, Khách vãng lai*.
- Check-in nhanh tại quầy, chỉnh sửa giờ đá, thêm/bớt dịch vụ, in hóa đơn hoặc hủy đơn.
- **Tab Đồ khách bỏ quên (`LostFoundPanel.jsx`):** Ghi nhận đồ thất lạc theo vị trí/ca đá, số điện thoại khách và trạng thái bàn giao (`Đang giữ tại quầy`, `Đã liên hệ`, `Đã bàn giao lại`).

### 📆 4. Lịch đặt sân dạng Calendar (`/admin/bookings/calendar`)
- Route chuyên biệt (`BookingCalendar.jsx`) hiển thị lịch biểu trực quan theo từng sân và khung giờ với dải màu trạng thái rõ ràng.

### 🏆 5. Quản lý giải đấu & Sự kiện (`/admin/tournaments`)
- Xem dự toán chi phí, danh sách cụm sân yêu cầu, theo dõi trạng thái cọc (*Chưa thanh toán, Đã cọc 50%, Đã thanh toán 100%*), duyệt giải và phân bổ sân chính thức.

### 🧹 6. Giám sát & Thống kê vệ sinh sân bãi (`/admin/cleaning`)
- Giám sát trạng thái vệ sinh từng sân sau ca đá (`clean`, `in_progress`, `needs_clean`), phân công nhân viên, ghi nhận thời gian hoàn tất, chuyển nhanh báo cáo sự cố hoặc đồ thất lạc.
- **Bảng thống kê vệ sinh (`CleaningStatsPanel.jsx`):** Thống kê khối lượng dọn dẹp theo sân và hiệu suất nhân viên (hỗ trợ xuất CSV).

### 🔧 7. Kỹ thuật & Bảo trì thiết bị (`/admin/maintenance`)
- Quản lý sự cố kỹ thuật (đèn LED, mặt cỏ, lưới, thoát nước) phân loại theo mức độ khẩn cấp (*Khẩn cấp, Cao, Bình thường, Thấp*) và trạng thái xử lý.
- **Bảng thống kê bảo trì (`MaintenanceStatsPanel.jsx`):** Thống kê tổng số sự cố, tỷ lệ xử lý và chi phí sửa chữa vật tư (hỗ trợ xuất CSV).

### 🎟️ 8. Quản lý Voucher & Khuyến mãi (`/admin/vouchers`)
- Thiết lập voucher giảm % hoặc số tiền cố định, phạm vi áp dụng, giá trị đơn tối thiểu, hạn sử dụng, voucher thưởng hệ thống và voucher quy đổi từ điểm thưởng.
- Tra cứu & xuất CSV **Lịch sử phát hành voucher** (`?tab=history`).

### ⏰ 9. Quản lý khung giờ & Bảng giá (`/admin/timeslots`)
- Quản lý khung giờ từng sân và **Tự động sinh khung giờ hàng loạt (Bulk Generation)** tối đa 90 ngày, tự động bỏ khung giờ trưa (`11:00 – 15:00`) và áp giá giờ cao điểm buổi tối.

### 🛎️ 10. Quản lý dịch vụ & Đồ uống (`/admin/services`)
- Quản lý nước giải khát, áo bib, giày thể thao (theo size), bóng thi đấu, tồn kho, gắn dịch vụ theo sân; kiểm tra tồn kho khi đặt, trừ kho khi đơn hoàn thành (`Completed`) và tự động hoàn kho khi hủy/đổi trạng thái đơn.

### 👥 11. Quản lý người dùng & Ma trận phân quyền (`/admin/users`, `/admin/users/roles`)
- Quản lý tài khoản khách hàng, nhân viên (`?tab=staff`) và khách vãng lai (`?tab=guests`): tạo mới, phân vai trò, chỉnh sửa, khóa/mở khóa tài khoản.
- **Ma trận phân quyền (`/admin/users/roles` — chỉ `admin`):** Bật/tắt quyền chi tiết cho 9 vai trò, hỗ trợ khôi phục cấu hình mặc định (Reset to Default).

### 💰 12. Báo cáo & Thống kê doanh thu (`/admin/revenue`)
- Báo cáo tổng doanh thu (tiền sân & dịch vụ), chi phí bảo trì, so sánh tăng trưởng, biểu đồ theo sân và phương thức thanh toán (Tiền mặt, VietQR), lọc theo khoảng ngày và xuất dữ liệu CSV (`Xuất Excel (.csv)`).

### ⚙️ 13. Cài đặt hệ thống động (`/admin/settings` — `admin` & `field_owner`)
- Cấu hình trực tiếp và lưu vào bảng `system_settings` theo **4 nhóm thiết lập**:
  1. **Thông tin chung (`general`):** Tên trung tâm, hotline, email, địa chỉ, giờ mở/đóng cửa, **Banner thông báo toàn trang (`announcement`)**.
  2. **Quy định đặt sân (`booking`):** Thời gian giữ mã QR thanh toán (mặc định 10 phút), tỷ lệ đặt cọc mặc định (50%), thời hạn cho phép khách tự hủy đơn, tự động tạo phiếu vệ sinh sau trận.
  3. **Thanh toán (`payment`):** Cấu hình hiển thị thông tin ngân hàng thụ hưởng, số tài khoản, tên chủ tài khoản, tiền tố chuyển khoản (`SBHC`), bật/tắt thanh toán QR & Tiền mặt *(lưu ý: cổng sinh QR SePay trong `apps/payments/views.py` hiện đọc thông số tài khoản thụ hưởng trực tiếp từ biến môi trường `.env`)*.
  4. **Bảo mật & Hệ thống (`security`):** Bật/tắt **Chế độ bảo trì (`maintenance_mode`)** kèm thông báo tùy chỉnh, thời hạn & cooldown mã OTP, số ngày lưu trữ Audit Logs.
- Hỗ trợ nút **Khôi phục cấu hình mặc định** (`POST /api/system/settings/reset/`).

### 📜 14. Nhật ký hoạt động hệ thống — Audit Logs (`/admin/logs` — `admin` & `field_owner`)
- Tự động ghi nhận toàn bộ thao tác thay đổi dữ liệu (`POST`, `PUT`, `PATCH`, `DELETE`) trên mọi phân hệ thông qua `apps/system/middleware.py`.
- Hiển thị chi tiết người thực hiện, vai trò, phân hệ, hành động, đối tượng tác động, dữ liệu thay đổi (đã tiếng Việt hóa và tự động lọc bỏ trường nhạy cảm như mật khẩu/token/OTP), địa chỉ IP và thời gian.
- Hỗ trợ tìm kiếm, lọc theo phân hệ/hành động/trạng thái, xuất CSV và **dọn dẹp nhật ký cũ** (`POST /api/system/logs/cleanup/`).

### 📱 15. Ứng dụng Di động Quản trị & Vận hành (`mobile/`)
- Xây dựng bằng **React Native `0.88.1` + Expo SDK 58** (iOS, Android & Web), hỗ trợ build APK/AAB qua EAS Build (`mobile/eas.json`).
- **Phạm vi truy cập:** Chỉ dành cho **8 vai trò quản trị & nhân viên nội bộ** (chặn đăng nhập tài khoản `customer`).
- **17 màn hình chuyên trách:** `AdminDashboardScreen`, `StaffBookingsScreen` (kèm tra cứu check-in thủ công theo mã `#BK...`/SĐT), `BookingDetailScreen`, `AdminFieldsScreen`, `AdminTimeslotsScreen`, `AdminServicesScreen`, `AdminVouchersScreen`, `AdminRevenueScreen`, `AdminTournamentsScreen`, `AdminUsersScreen`, `CleaningScreen`, `MaintenanceScreen`, `StaffOperationsScreen`, `SystemSettingsScreen`, `AuditLogsScreen`, `ProfileScreen`, `LoginScreen`.
- **Tối ưu di động:** Bottom Tabs tự động thích ứng theo Role, đồng bộ thông minh theo trạng thái focus (`useFocusPolling.js`) và bộ đệm RAM Cache 30 giây (`apiCache.js`). Xem chi tiết tại [mobile/README.md](mobile/README.md).

---

## 7. Quy trình thanh toán VietQR & Cơ chế Webhook SePay

### 🔄 Luồng xử lý giao dịch tự động

```
[Khách hàng]
     │ 1. Bấm "Xác nhận đặt sân" / "Đặt cọc giải đấu"
     ▼
[Frontend React]
     │ 2. POST /api/payments/qr/create/ (kèm booking_id hoặc tournament_id)
     ▼
[Backend Django]
     │ 3. Sinh mã thanh toán:
     │    - Đơn đặt sân: BK + 8 ký tự đầu UUID (VD: BK9F8A1201)
     │    - Đơn giải đấu: TR + 8 ký tự đầu UUID (VD: TR3C5B8802)
     │ 4. Sinh URL ảnh VietQR qua qr.sepay.vn chuẩn Napas 24/7 & tạo bản ghi Payments ('Pending')
     ▼
[Frontend React]
     │ 5. Hiển thị mã QR VietQR kèm đồng hồ đếm ngược 10 phút & Smart Polling (2s/lần)
     ▼
[Khách hàng] ──► Quét QR chuyển khoản qua App Ngân hàng (Napas 24/7)
     ▼
[SePay Gateway] ──► HTTP POST Webhook: /api/payments/webhook/sepay/
     ▼
[Backend Django Webhook Receiver]
     │ 6. Trích xuất mã đơn bằng Regex (BK... hoặc TR...)
     │ 7. Cập nhật Payments → 'Completed', Bookings → 'Confirmed', Timeslot → 'booked'
     │    (Tự động xác nhận toàn bộ các ca trong [Mã nhóm] nếu đặt nhiều ca)
     │ 8. Tự động cộng điểm thưởng Loyalty (10.000đ = 1 điểm) & gửi thông báo động
     ▼
[Frontend React Polling] ──► Phát hiện is_paid = true ──► Chuyển sang /booking/success (Vé + QR Check-in)
```

### ⚡ Công cụ Giả lập Thanh toán (Simulate Payment Test)

Phục vụ chấm đồ án, bảo vệ tốt nghiệp hoặc kiểm thử không cần chuyển tiền thật:
- **Endpoint:** `POST /api/payments/simulate/`
- **Body:** `{ "booking_id": "<UUID>" }` hoặc `{ "tournament_id": "<UUID>" }`
- **Cơ chế:** Xác nhận giao dịch tức thì, khóa timeslot, cộng điểm Loyalty và sinh mã giao dịch kiểm thử `TEST-xxxxxxxx`.

---

## 8. Cơ chế đồng bộ thời gian thực, Cache & Thông báo động

1. **Đồng bộ liên tab (Cross-tab Realtime Sync):** Module `realtimeSync.js` kết hợp `StorageEvent` và `CustomEvent` phát sự kiện `football_sync` khi có biến động đặt sân, vệ sinh hoặc trạng thái sân, giúp các tab đang mở tự cập nhật tức thì không cần F5.
2. **SWR RAM Cache (`apiCache.js`) & Media Cache:** `axiosClient.js` lưu cache trong RAM cho các endpoint GET thường dùng (`/football-fields/`, `/bookings/`, `/services/`, `/vouchers/`, `/users/`, `/tournament-requests/`, `/cleaning/`, `/maintenance/`) để chuyển trang tức thì và tự động xóa cache liên quan khi có thao tác `POST/PUT/PATCH/DELETE`. Backend phục vụ ảnh media kèm header `Cache-Control: public, max-age=604800, immutable`.
3. **Thông báo động theo vai trò (`/api/notifications/`):** Tổng hợp trực tiếp từ trạng thái thực tế của `Bookings` và `Vouchers`, phân luồng riêng cho Khách hàng (duyệt/hủy/hoàn thành/voucher thưởng) và Quản trị/Lễ tân (đơn mới chờ duyệt, đơn hủy gần đây, yêu cầu giải đấu mới).

---

## 9. Quy tắc nghiệp vụ cốt lõi

1. **Khung giờ trưa ngoài trời (11:00 – 15:00):** Mỗi ca đá chuẩn dài 60 phút; khi sinh khung giờ hàng loạt (Bulk Generation), hệ thống mặc định sinh ca sáng `06:00 – 11:00` (slot cuối `10:00`), tự động bỏ qua khung giờ trưa **`11:00 – 15:00`** (các giờ 11, 12, 13, 14) và tiếp tục từ `15:00 – 22:00`; quản trị viên vẫn có thể thêm thủ công nếu sân có mái che.
2. **Khung giờ tối cao điểm (Prime Hours):** Các khung giờ buổi tối **`18:00 – 22:00`** áp dụng đơn giá cao điểm riêng (mặc định 250.000đ – 270.000đ, đỉnh 270.000đ vào `19:00` & `20:00`) theo cấu hình từng sân.
3. **Mã đơn đặt sân thân thiện:** Sử dụng 8 ký tự đầu của UUID viết hoa (VD: `#BK3F8A2D19`) trên vé điện tử và QR Check-in.
4. **Mở lại slot khi hủy đơn (Timeslot Reclaiming):** Khi hủy/xóa đơn, khung giờ tương ứng tự động trả về trạng thái `available`.
5. **Đánh giá xác thực (Verified Reviews):** Chỉ đơn ở trạng thái `Completed` mới được gửi đánh giá sao; `rating_avg` của sân tự động tính lại tức thì.
6. **Bảo toàn kho dịch vụ:** Tồn kho dịch vụ được kiểm tra khi đặt, trừ kho thực tế khi đơn chuyển sang trạng thái `Completed` và tự động hoàn trả nếu đơn bị hủy, xóa hoặc chuyển khỏi trạng thái `Completed`.
7. **Tích điểm thành viên (Loyalty):** Mỗi 10.000đ thanh toán hợp lệ cộng 1 điểm (chỉ áp dụng cho tài khoản đã đăng ký, chống cộng trùng idempotent); thăng hạng tự động tại mốc 100 (Bạc - 3%), 300 (Vàng - 5%) và 700 điểm (Kim Cương - 10%).
8. **Tự động thưởng Voucher sau trận:** Mỗi đơn đạt trạng thái `Completed` được tự động tặng 1 voucher thưởng hệ thống đang kích hoạt (mặc định `THANKS10` giảm 10%, tối đa 50.000đ, chống tặng trùng theo từng đơn).

---

## 10. Hướng dẫn cài đặt & Khởi chạy hệ thống

### Yêu cầu môi trường
- **Python:** 3.10 trở lên
- **Node.js:** 18 trở lên & npm
- **Cơ sở dữ liệu:** PostgreSQL 14 trở lên (đã tạo sẵn database)

---

### Bước 1: Cấu hình và Khởi chạy Backend (Django)

```bash
# 1. Di chuyển vào thư mục backend
cd backend

# 2. Tạo và kích hoạt môi trường ảo Python
python -m venv venv
# Trên Windows (PowerShell / CMD):
venv\Scripts\activate
# Trên Linux / macOS:
source venv/bin/activate

# 3. Cài đặt các gói phụ thuộc
pip install -r requirements.txt
```

Tạo file `backend/.env` với nội dung mẫu:

```env
# File: backend/.env
DEBUG=True
SECRET_KEY=django-insecure-pitch-pulse-secret-key-production-2026
DATABASE_URL=postgresql://postgres:12345@localhost:5432/football_booking_db

# Cấu hình thanh toán VietQR / SePay
BANK_CODE=VCB
BANK_ACCOUNT_NO=9974090779
BANK_ACCOUNT_NAME=TRUONG DINH BAC
SEPAY_API_KEY=
```

```bash
# 4. Khởi tạo và đồng bộ Cơ sở dữ liệu
python manage.py makemigrations
python manage.py migrate

# 5. Khởi chạy server và seed dữ liệu loại sân mẫu (Sân 5, Sân 7, Sân 11)
python manage.py runserver
# Mở trình duyệt truy cập 1 lần: http://localhost:8000/api/seed-field-types/
```

Backend API hoạt động tại: `http://localhost:8000/api/`

---

### Bước 2: Cài đặt và Khởi chạy Frontend (React)

Mở một cửa sổ dòng lệnh (Terminal) mới:

```bash
# 1. Di chuyển vào thư mục frontend
cd frontend

# 2. Cài đặt các gói thư viện npm
npm install

# 3. Khởi chạy máy chủ phát triển
npm start
```

Ứng dụng web sẽ mở tại: `http://localhost:3000`

---

### Bước 3: Cài đặt và Khởi chạy Mobile App Quản trị (Expo / React Native — Tùy chọn)

```bash
# 1. Di chuyển vào thư mục mobile
cd mobile

# 2. Cài đặt dependencies
npm install

# 3. Khởi chạy Expo Metro Bundler (quét QR bằng Expo Go, hoặc nhấn 'a'/'w')
npm start
```

> Lưu ý: Mặc định `mobile/src/config.js` đặt `IS_PRODUCTION = true` (kết nối server Render Cloud). Đổi sang `false` nếu muốn kết nối Backend chạy local.

---

### Bước 4: Thử nghiệm Webhook SePay từ Internet (Tùy chọn khi Demo)

```bash
# Sử dụng LocalTunnel:
npx localtunnel --port 8000 --subdomain football-dinhbac

# Hoặc sử dụng Ngrok:
ngrok http 8000
```

Dán URL Webhook (ví dụ `https://football-dinhbac.loca.lt/api/payments/webhook/sepay/`) vào cấu hình Webhook trên bảng điều khiển SePay.

---

### 🔑 Tài khoản mẫu phục vụ thử nghiệm và chấm đồ án

| Vai trò | Số điện thoại / Tài khoản | Mật khẩu mẫu | Chức năng kiểm thử nổi bật |
|---|---|---|---|
| **Admin tối cao** | `04858758475` hoặc `admin` | `123456` | Ma trận phân quyền 9 vai trò, Cài đặt hệ thống, Nhật ký Audit Logs, quản trị người dùng |
| **Quản lý / Nhân viên** | `0923456767` | `123456` | Điều hành lịch đặt sân, giám sát & thống kê vệ sinh, bảo trì sự cố, đồ thất lạc |
| **Khách hàng** | `0123456789` | `123456` | Đặt sân trực tuyến, tích điểm & đổi voucher, thanh toán VietQR, tra cứu vé QR |

---

*© 2026 Sân Bóng Đá Hải Châu, Đà Nẵng — Đề tài Xây dựng hệ thống quản lý sân bóng đá nhân tạo Hải Châu, Đà Nẵng.*
