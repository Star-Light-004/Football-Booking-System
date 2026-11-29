# ⚽ Ứng dụng Di Động Quản Trị & Vận Hành Sân Bóng Hải Châu, Đà Nẵng
> **Cổng Điều Hành Di Động Nội Bộ (Management & Staff Mobile Console)** dành riêng cho Ban Quản Lý Cụm Sân, Chủ Sân & Nhân Viên Vận Hành Ca Trực, xây dựng trên nền tảng **React Native (Expo SDK 58)** kết nối trực tiếp với **Django REST Framework Backend**.

---

## 📑 Mục lục
1. [Định vị & Kiến trúc hệ thống](#1-định-vị--kiến-trúc-hệ-thống)
2. [Đánh giá cấu trúc cây thư mục dự án](#2-đánh-giá-cấu-trúc-cây-thư-mục-dự-án)
3. [Cấu trúc mã nguồn chi tiết (100% khớp thực tế)](#3-cấu-trúc-mã-nguồn-chi-tiết-100-khớp-thực-tế)
4. [Tech Stack & Thư viện sử dụng](#4-tech-stack--thư-viện-sử-dụng)
5. [Hệ thống Ma trận Phân quyền RBAC (8 Vai trò Quản lý)](#5-hệ-thống-ma-trận-phân-quyền-rbac-8-vai-trò-quản-lý)
6. [Hệ thống 15 Màn hình Chức năng Quản trị & Vận hành](#6-hệ-thống-15-màn-hình-chức-năng-quản-trị--vận-hành)
7. [Hệ thống Module API Backend kết nối](#7-hệ-thống-module-api-backend-kết-nối)
8. [Cấu hình Máy chủ & Mạng (src/config.js)](#8-cấu-hình-máy-chủ--mạng-srcconfigjs)
9. [Hướng dẫn Cài đặt & Chạy ứng dụng](#9-hướng-dẫn-cài-đặt--chạy-ứng-dụng)
10. [Hướng dẫn Đóng gói Xuất bản App (Build APK / AAB)](#10-hướng-dẫn-đóng-gói-xuất-bản-app-build-apk--aab)

---

## 1. Định vị & Kiến trúc hệ thống

Ứng dụng di động **Sân Bóng Hải Châu • Console** là phân hệ di động độc lập được thiết kế **dành riêng cho đội ngũ quản lý và nhân sự vận hành tại cụm sân**, không dành cho khách hàng đặt sân đại trà (khách hàng sử dụng giao diện Web Client):

```text
               ┌────────────────────────────────────────────────────────┐
               │        Django REST API Backend (Python 4.2.7)          │
               │   10 Apps - PostgreSQL - VietQR - Signals - Geocoding   │
               │        Host Live: Render Cloud / Localhost:8000        │
               └───────────────────────┬────────────────────────────────┘
                                       │
                      ▲                │                ▲
                      │ (HTTP/JSON)    │ (HTTP/JSON)    │ (Webhook)
                      │                │                │
       ┌──────────────┴────────┐       │       ┌────────┴────────┐
       │     Web Frontend      │       │       │  SePay Webhook  │
       │   (React 18.2 SPA)    │       │       │ (Napas 24/7 QR) │
       │  Khách hàng đặt sân   │       │       └─────────────────┘
       └───────────────────────┘       │
                                       ▼
                       ┌───────────────────────────────┐
                       │      Mobile Application       │
                       │   (React Native Expo SDK 58)  │
                       │ 🏢 Management & Staff Console  │
                       │   8 Vai trò vận hành nội bộ   │
                       └───────────────────────────────┘
```

- **Web Frontend**: Phục vụ người chơi thể thao tìm sân, đặt lịch và thanh toán trực tuyến.
- **Mobile App**: Phục vụ ban quản lý, lễ tân, thu ngân, kho dịch vụ, lao công vệ sinh và kỹ thuật bảo trì điều phối vận hành trực tiếp ngay tại sân bóng.

---

## 2. Cấu trúc cây thư mục tối ưu của dự án

Cấu trúc dự án đã được dọn dẹp và tinh gọn tối đa, loại bỏ hoàn toàn các file rác và mockup thừa thãi, chỉ giữ lại các thư mục và tệp tin thực sự phục vụ quá trình phát triển và build ứng dụng (**Production-Ready Mobile App**):

```text
football-mobile-app
├── assets/                # [Tài nguyên] Đầy đủ icon, adaptive icon, splash screen
├── node_modules/          # [Thư viện] Dependencies đã cài đặt
├── src/                   # [Mã nguồn chính] Tổ chức chuẩn modular theo Best Practices
│   ├── api/               # Tầng giao tiếp REST API Backend (12 modules)
│   ├── components/        # UI Components tái sử dụng (BottomNav, ConfirmDialog)
│   ├── context/           # Quản lý State toàn cục (AuthContext, DialogContext)
│   ├── navigation/        # Bộ điều hướng React Navigation v7 theo Role
│   ├── screens/           # 15 Màn hình chuyên trách cho 8 vai trò quản trị
│   ├── utils/             # Bộ đệm SWR RAM Cache & tiện ích (apiCache)
│   └── config.js          # Cấu hình máy chủ Live Render & Localhost
├── .gitignore             # Khai báo loại trừ node_modules, cache build
├── App.js                 # Root Component (SafeAreaProvider, Context Providers)
├── app.json               # Cấu hình dự án Expo, Package ID, Splash & Plugins
├── eas.json               # Cấu hình build file APK / AAB bằng EAS Build
├── index.js               # Điểm khởi chạy của ứng dụng (registerRootComponent)
├── LICENSE                # Giấy phép mã nguồn mở MIT
├── package-lock.json      # Khóa phiên bản dependencies
├── package.json           # Khai báo dependencies & build scripts
└── README.md              # Tài liệu kỹ thuật chi tiết của dự án
```

---

## 3. Cấu trúc mã nguồn chi tiết (100% khớp thực tế)

Toàn bộ `src/` hiện có **34 file JavaScript** tinh gọn, chuẩn mực:

```text
src/
├── api/
│   ├── authApi.js                # Đăng nhập nội bộ, xác thực tài khoản
│   ├── axiosClient.js            # Axios client, timeout 60s, JWT Bearer, RBAC Headers, SWR Cache
│   ├── bookingsApi.js            # Danh sách ca đấu, check-in, hủy đơn, thu ngân
│   ├── facilityApi.js            # Vệ sinh sân bãi, sự cố bảo trì, đồ thất lạc
│   ├── fieldsApi.js              # Quản lý cụm sân, loại sân, bảng giá giờ vàng (FormData)
│   ├── paymentsApi.js            # Báo cáo doanh thu tài chính, thu tiền mặt, đối soát SePay
│   ├── reviewsApi.js             # Theo dõi đánh giá và phản hồi của người chơi
│   ├── servicesApi.js            # Quản lý kho hàng & F&B (Revive, nước, áo bib, giày)
│   ├── timeslotsApi.js           # Quản lý khung giờ thi đấu, tạo slot hàng loạt, khóa slot
│   ├── tournamentsApi.js         # Tiếp nhận, phê duyệt & điều phối giải đấu phong trào
│   ├── usersApi.js               # Quản trị nhân sự, gán quyền ma trận RBAC, đặt lại mật khẩu
│   └── vouchersApi.js            # Quản lý mã giảm giá và chiến dịch khuyến mãi
├── components/
│   ├── AdminBottomNav.js         # Thanh điều hướng Bottom Bar chân trang dành cho Ban Quản Lý
│   └── AppConfirmDialog.js       # Modal xác nhận thao tác tùy biến đẹp mắt thay thế Alert native
├── context/
│   ├── AuthContext.js            # Phiên làm việc, AsyncStorage, RBAC 8 roles, Demo Fast-Login
│   └── DialogContext.js          # Hệ thống Alert & Confirm Dialog toàn app
├── navigation/
│   └── AppNavigator.js           # Điều hướng động Bottom Tabs theo Role + Stack Screens
├── screens/                      # 15 Màn hình chuyên trách cho 8 vai trò quản trị
│   ├── AdminDashboardScreen.js   # Tổng quan KPI, doanh thu hôm nay, tỷ lệ lấp đầy sân, ca trực
│   ├── AdminFieldsScreen.js      # Quản trị danh mục sân bãi, thêm/sửa/xóa sân, bảng giá
│   ├── AdminRevenueScreen.js     # Báo cáo tài chính chuyên sâu, doanh thu theo sân/dịch vụ
│   ├── AdminServicesScreen.js    # Quản lý kho hàng & F&B (Revive, nước suối, áo bib, giày)
│   ├── AdminTimeslotsScreen.js   # Thiết lập khung giờ, tạo slot tự động, khóa slot khẩn cấp
│   ├── AdminTournamentsScreen.js # Tiếp nhận & duyệt hồ sơ giải đấu, điều phối lịch đấu cúp
│   ├── AdminUsersScreen.js       # Quản trị nhân sự & phân quyền ma trận 8 vai trò RBAC
│   ├── AdminVouchersScreen.js    # Quản lý chiến dịch khuyến mãi & phát hành mã voucher
│   ├── BookingDetailScreen.js    # Chi tiết đơn đặt sân, thông tin khách, dịch vụ đi kèm & hóa đơn
│   ├── CleaningScreen.js         # [Cleaner] Giám sát vệ sinh sân bãi, nhận ca dọn, báo sạch
│   ├── LoginScreen.js            # Cổng đăng nhập quản trị (kèm bàn phím chọn nhanh 8 Demo Role)
│   ├── MaintenanceScreen.js      # [Maintenance] Quản lý sự cố kỹ thuật (mặt cỏ, đèn, lưới)
│   ├── ProfileScreen.js          # Hồ sơ cá nhân, chức danh, đổi mật khẩu, đăng xuất an toàn
│   ├── StaffBookingsScreen.js    # [Lễ tân/Thu ngân] Bàn điều phối ca thi đấu, tiếp đón nhận sân
│   └── StaffOperationsScreen.js  # [Staff Hub] Trung tâm điều phối tác vụ chuyên trách theo Role
├── utils/
│   └── apiCache.js               # Bộ nhớ đệm SWR RAM Cache & tự động xóa cache khi có mutation
└── config.js                     # Cấu hình máy chủ Live Render & Localhost LAN
```

---

## 4. Tech Stack & Thư viện sử dụng

- **Core Framework**: React Native `0.88.1`, React `19.3.0`.
- **Nền tảng & Tooling**: Expo SDK `58.0.26` (Hermes Bytecode Engine, EAS Build).
- **Hệ thống Điều hướng**: React Navigation v7:
  - `@react-navigation/native`: `^7.5.1`
  - `@react-navigation/bottom-tabs`: `^7.21.0`
  - `@react-navigation/native-stack`: `^7.21.0`
- **Giao tiếp Dữ liệu**:
  - `axios`: `^1.21.0` (kèm Interceptor tự động chèn JWT Token, `X-User-Role`, `X-User-Id`).
  - Timeout: 60,000ms (chống hiện tượng Cold Start của server Cloud Render).
  - SWR RAM Cache (`apiCache.js`) tối ưu tốc độ phản hồi 0ms cho dữ liệu tĩnh.
- **Lưu trữ Cục bộ**: `@react-native-async-storage/async-storage`: `~2.2.0`.
- **Giao diện & UI Native**:
  - `@expo/vector-icons`: `^15.1.1` (Bộ Ionicons).
  - `react-native-safe-area-context`: `^5.11.1`.
  - `react-native-screens`: `^4.30.1`.
  - `expo-status-bar`: `~58.0.5`.
  - `expo-font`: `~58.0.12`.

---

## 5. Hệ thống Ma trận Phân quyền RBAC (8 Vai trò Quản lý)

Ứng dụng **từ chối đăng nhập với tài khoản khách hàng thông thường** và chỉ cấp quyền truy cập cho 8 vai trò nội bộ:

```javascript
export const ADMIN_ROLES = [
    'admin',          // Quản trị viên tối cao (Super Admin)
    'field_owner',    // Chủ sân bóng đối tác
    'field_manager',  // Quản lý cụm sân
    'receptionist',   // Lễ tân tiếp đón & check-in
    'cashier',        // Thu ngân quầy thanh toán
    'service_staff',  // Nhân viên kho & F&B
    'cleaner',        // Nhân viên dọn dẹp vệ sinh sân
    'maintenance'     // Nhân viên kỹ thuật & bảo trì
];
```

### Điều hướng Bottom Tabs tự động theo Role:
1. **`cleaner`**: `Vệ sinh sân` | `Báo hỏng` | `Cá nhân`.
2. **`maintenance`**: `Bảo trì sự cố` | `Vệ sinh` | `Cá nhân`.
3. **`service_staff`**: `Kho & Dịch vụ` | `Lịch ca đấu` | `Cá nhân`.
4. **`receptionist` / `cashier`**: `Lịch đặt sân` | `Vận hành quầy` | `Cá nhân`.
5. **`admin` / `field_owner` / `field_manager`**: `Tổng quan Dashboard` | `Lịch ca` | `Sân bãi` | `Doanh thu` | `Trung tâm Vận hành`.

> [!TIP]
> **Demo Fast-Login tiện lợi**: Ngay tại màn hình `LoginScreen.js`, ứng dụng tích hợp sẵn thanh phím tắt truy cập nhanh cho cả 8 vai trò, cho phép chuyển đổi vai trò ngay lập tức để kiểm thử giao diện và quyền hạn mà không cần gõ mật khẩu.

---

## 6. Hệ thống 15 Màn hình Chức năng Quản trị & Vận hành

1. **`LoginScreen.js` (Cổng Quản trị)**: Đăng nhập nội bộ dành riêng cho Ban Quản Lý & Nhân Viên, hỗ trợ đăng nhập nhanh 8 vai trò Demo.
2. **`AdminDashboardScreen.js` (Tổng quan KPI)**: Doanh thu trong ngày, số ca thi đấu đang diễn ra, tỷ lệ lấp đầy sân, biểu đồ nhanh và cảnh báo sự cố khẩn cấp.
3. **`StaffBookingsScreen.js` (Bàn Điều phối Lịch đấu)**: Tìm kiếm đơn theo tên/SĐT/mã đơn, tiếp đón nhận sân khi khách đến, xác nhận thu tiền mặt và hoàn tất ca thi đấu.
4. **`BookingDetailScreen.js` (Chi tiết Đơn đặt sân)**: Thông tin chi tiết khách hàng, khung giờ thi đấu, chi tiết các món nước uống/áo bib/giày đi kèm và hóa đơn thanh toán.
5. **`AdminFieldsScreen.js` (Quản lý Sân bãi)**: Danh sách cụm sân (sân 5, 7, 11), thêm mới sân kèm tải ảnh, cấu hình bảng giá giờ cao điểm/thấp điểm và bật/tắt sân.
6. **`AdminTimeslotsScreen.js` (Quản lý Khung giờ thi đấu)**: Thiết lập slot giờ, tạo slot tự động hàng loạt theo tuần/tháng, điều chỉnh giá từng khung giờ, khóa slot khẩn cấp.
7. **`AdminServicesScreen.js` (Quản lý Kho F&B & Phụ kiện)**: Quản lý danh mục nước Revive, nước suối, áo bib, giày đá bóng; cập nhật giá bán và điều chỉnh tồn kho tức thì.
8. **`AdminRevenueScreen.js` (Báo cáo Doanh thu & Tài chính)**: Biểu đồ doanh thu trực quan, thống kê tỷ trọng nguồn thu (Tiền sân vs Dịch vụ), đối soát SePay VietQR và tiền mặt.
9. **`AdminTournamentsScreen.js` (Quản lý & Duyệt Giải đấu)**: Tiếp nhận hồ sơ giải đấu phong trào, phê duyệt ngân sách, sắp xếp lịch thi đấu cúp bóng đá.
10. **`AdminUsersScreen.js` (Quản trị Nhân sự & Phân quyền)**: Danh sách tài khoản nhân viên, gán quyền vai trò RBAC, kích hoạt/khóa tài khoản, đặt lại mật khẩu.
11. **`CleaningScreen.js` (Giám sát Vệ sinh sân bãi)**: Danh sách các ca dọn dẹp sau trận đấu (`needs_clean`, `in_progress`, `clean`), nút bấm nhận ca dọn và xác nhận sân đã sạch.
12. **`MaintenanceScreen.js` (Quản lý Bảo trì Sự cố)**: Theo dõi hỏng hóc mặt cỏ, dàn đèn LED, lưới khung thành; phân cấp độ ưu tiên; cập nhật tiến độ sửa chữa và nghiệm thu.
13. **`StaffOperationsScreen.js` (Trung tâm Vận hành Tác vụ)**: Hub điều phối tổng hợp, tự động lọc các phím tắt truy cập chức năng phù hợp nhất với vai trò của nhân viên đang đăng nhập.
14. **`ProfileScreen.js` (Hồ sơ Nhân sự)**: Xem chức danh, email, số điện thoại, đổi mật khẩu bảo mật và đăng xuất an toàn.

---

## 7. Hệ thống Module API Backend kết nối

Mã nguồn tại `src/api/` được chuẩn hóa thành 12 module kết nối trực tiếp với Django Backend:
- `authApi.js`: Xác thực tài khoản quản trị.
- `fieldsApi.js`: Quản lý danh mục sân, loại sân, tải ảnh qua FormData.
- `timeslotsApi.js`: Tạo khung giờ hàng loạt, khóa slot.
- `bookingsApi.js`: Lịch đặt sân điều phối, check-in ca đấu.
- `paymentsApi.js`: Báo cáo tài chính, doanh thu theo ngày/tháng, thu tiền mặt.
- `servicesApi.js`: Quản lý kho hàng F&B, kiểm kê tồn kho.
- `vouchersApi.js`: Quản lý voucher và mã giảm giá.
- `facilityApi.js`: Vệ sinh sân bãi, sự cố thiết bị và đồ thất lạc.
- `tournamentsApi.js`: Quản lý và duyệt giải đấu.
- `usersApi.js`: Phân quyền RBAC nhân sự, quản trị người dùng.
- `reviewsApi.js`: Theo dõi phản hồi đánh giá của người chơi.
- `axiosClient.js`: Core HTTP client, đính kèm Token và Headers RBAC.

---

## 8. Cấu hình Máy chủ & Mạng (src/config.js)

```javascript
// src/config.js
import { Platform } from 'react-native';

export const IS_PRODUCTION = true; // 👉 true: Live Cloud Render; false: Chạy Local

const PRODUCTION_SERVER = 'https://football-booking-system-8m77.onrender.com';
const LOCAL_HOST = Platform.OS === 'web' ? '127.0.0.1:8000' : '192.168.89.235:8000';

export const SERVER_URL = IS_PRODUCTION ? PRODUCTION_SERVER : `http://${LOCAL_HOST}`;
export const BASE_URL = `${SERVER_URL}/api`;
export const MEDIA_URL = SERVER_URL;
```

- **Mặc định**: `IS_PRODUCTION = true` kết nối trực tiếp live server Render `https://football-booking-system-8m77.onrender.com`. Ứng dụng chạy ngay trên điện thoại thật ở bất kỳ mạng Wi-Fi/4G nào mà không cần mở server local.
- **Phát triển Local**: Đổi `IS_PRODUCTION = false` khi muốn test backend chạy trên máy tính.

---

## 9. Hướng dẫn Cài đặt & Chạy ứng dụng

```bash
# 1. Cài đặt các gói phụ thuộc
npm install

# 2. Khởi chạy Expo Metro Bundler
npm start

# 3. Mở ứng dụng trên thiết bị
# - Quét mã QR bằng Expo Go (Android) hoặc Camera mặc định (iOS)
# - Nhấn phím 'a' để mở trên Máy ảo Android Studio
# - Nhấn phím 'w' để mở trên Trình duyệt Web
```

---

## 10. Hướng dẫn Đóng gói Xuất bản App (Build APK / AAB)

Dự án đã tích hợp sẵn các lệnh đóng gói chuẩn trong `package.json`:

```bash
# 1. Kiểm tra tính toàn vẹn của bundle Hermes bytecode:
npm run export:android

# 2. Đóng gói file APK cài đặt trực tiếp trên Android:
npm run build:apk
# (Sử dụng EAS Cloud: eas build -p android --profile preview)

# 3. Đóng gói file AAB xuất bản lên Google Play Store:
npm run build:prod
# (Sử dụng EAS Cloud: eas build -p android --profile production)

# 4. Chẩn đoán kiểm tra dependencies của dự án:
npm run doctor
```

---

**⚽ Sân Bóng Hải Châu • Console — Nền tảng điều hành và quản trị cụm sân bóng đá chuyên nghiệp!**
