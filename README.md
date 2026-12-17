# Mộc Gia — Website Nội Thất Full-Stack (Frontend & Backend tách biệt)

Dự án được xây dựng từ template Furniro, tách biệt hoàn toàn **Backend API** (Express + TypeScript) và **Frontend** (Next.js App Router + Tailwind CSS + Hummingbird React).

## Cấu trúc thư mục

```
furniro-v1.0.0/
├── backend/     # Express REST API (cổng 4000) — Auth, OTP Email, Gmail OAuth, Đơn hàng, Admin
└── furniro/     # Next.js Frontend (cổng 3000) — Cửa hàng, Đăng nhập/Đăng ký, Tài khoản, Admin Dashboard
```

## Tính năng chính

- **Tách biệt Backend & Frontend**: Frontend giao tiếp hoàn toàn qua REST API tới `http://localhost:4000` (`credentials: 'include'`).
- **Khách hàng bắt buộc đăng nhập mới được mua**:
  - Thêm vào giỏ hàng & Thanh toán yêu cầu phiên đăng nhập khách hàng (`JWT HttpOnly Cookie`).
  - API `POST /api/orders` trả về `401` nếu chưa đăng nhập.
- **Tài khoản khách hàng đầy đủ** (không hiển thị mục Quản trị trên giao diện khách):
  - **Đăng ký gửi mã OTP 6 chữ số** qua email (hiệu lực 10 phút) & hỗ trợ gửi lại mã.
  - **Quên mật khẩu gửi mã OTP** qua email để đặt lại mật khẩu mới.
  - **Đăng nhập bằng Gmail (Google OAuth 2.0)** hoặc chế độ Gmail thử nghiệm khi chưa cấu hình `GOOGLE_CLIENT_ID`.
  - **Sửa thông tin cá nhân, Đổi mật khẩu & xem Lịch sử đơn hàng** tại `/account`.
- **Gửi email xác nhận đơn hàng tự động & áp dụng Mã giảm giá**:
  - Hỗ trợ nhập/chọn mã giảm giá tại trang Thanh toán (tự động kiểm tra ngày hết hạn, giá trị đơn tối thiểu, giới hạn lượt dùng).
  - Ngay khi khách hàng đặt hàng thành công, Backend gửi hóa đơn HTML chi tiết về email của khách hàng.
- **Trang quản trị Admin (`/admin` — truy cập trực tiếp bằng đường dẫn)**:
  - Quản lý **Sản phẩm** (CRUD), **Đơn hàng**, **Đánh giá theo từng sản phẩm** (phản hồi, ẩn/hiện, xóa), **Mã giảm giá & ngày hết hạn** (tạo/sửa/xóa/bật-tắt), **Khách hàng**, **Tin nhắn liên hệ**, **Bản tin** và **Hộp thư Email đã gửi**.

## Hướng dẫn chạy (chỉ cần 1 lệnh / 1 terminal)

### Cách 1: Deploy & chạy bằng Docker Compose (Khuyên dùng)
Chỉ cần **1 lệnh duy nhất** tại thư mục gốc `furniro-v1.0.0`:
```powershell
docker compose up --build -d
```
Xem log cả Backend & Frontend trong 1 terminal:
```powershell
docker compose logs -f
```
Dừng container:
```powershell
docker compose down
```
*(Dữ liệu sản phẩm, đơn hàng, tài khoản, mã giảm giá được lưu bền vững trong Docker volume `mocgia_data`).*

### Cách 2: Chạy trực tiếp trên máy (1 terminal duy nhất)
Tại thư mục gốc `furniro-v1.0.0`:
```powershell
npm run dev
```
Lệnh này tự động khởi động đồng thời `[BACKEND]` (cổng 4000) và `[FRONTEND]` (cổng 3000) trong cùng 1 cửa sổ terminal. Nhấn `Ctrl+C` để dừng cả hai.

Truy cập:
- Cửa hàng: http://localhost:3000
- Đăng nhập / Đăng ký: http://localhost:3000/login
- Tài khoản & Đơn hàng của tôi: http://localhost:3000/account
- Trang quản trị Admin: http://localhost:3000/admin (`admin@mocgia.vn` / `admin123`)

## Cấu hình gửi Email Gmail thật & Google OAuth thật

### 1. Gửi Email thật qua Gmail SMTP
Mở `backend/.env` và điền:
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-email@gmail.com
SMTP_PASS=xxxx-xxxx-xxxx-xxxx   # Mật khẩu ứng dụng (App Password) 16 ký tự của Google
MAIL_FROM="Mộc Gia Nội Thất <your-email@gmail.com>"
```
*(Tạo App Password tại https://myaccount.google.com/apppasswords sau khi bật Xác minh 2 bước).*

### 2. Đăng nhập bằng Google (Gmail) thật
1. Tạo **OAuth 2.0 Client ID (Web application)** tại https://console.cloud.google.com/apis/credentials.
2. Thêm `http://localhost:3000` vào mục **Authorized JavaScript origins**.
3. Dán Client ID vào cả 2 file:
   - `backend/.env`: `GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com`
   - `furniro/.env.local`: `NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com`
4. Khởi động lại cả Backend và Frontend.
