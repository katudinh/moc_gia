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
- **Thanh toán VNPAY Sandbox (kèm chế độ Demo), Chuyển khoản & COD**:
  - Hỗ trợ VNPAY Sandbox ký `HMAC-SHA512` (khi điền `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`) và Cổng thanh toán VNPAY Demo để test cả thành công lẫn thất bại.
  - Phí vận chuyển **25.000 ₫**, miễn phí từ **500.000 ₫** sau giảm giá; tự động kiểm tra mã giảm giá & gửi hóa đơn HTML về Gmail.
  - Hỗ trợ **Đặt lại đơn hàng (Reorder)** tự kiểm tra giá và tồn kho hiện tại.
- **Đánh giá xác thực mua hàng & Hủy / Trả hàng (7 ngày)**:
  - Chỉ cho phép đánh giá sản phẩm sau khi đã mua và **đã nhận hàng**; Admin có thể phản hồi, ẩn/hiện hoặc xóa.
  - Khách hàng hủy trực tiếp đơn chưa thanh toán, gửi yêu cầu hủy đơn đã trả tiền (chưa gửi hàng) hoặc **trả hàng trong 7 ngày sau khi giao** (hỗ trợ đính kèm ảnh lưu cục bộ, không dùng cloud).
- **Trang quản trị Admin (`/admin` — truy cập trực tiếp bằng đường dẫn)**:
  - **Sản phẩm & Kho**: CRUD SKU, tồn kho, **Ngừng bán / Mở bán lại** (ẩn khỏi cửa hàng nhưng giữ nguyên lịch sử đơn).
  - **Trả hàng & Hoàn tiền**: duyệt/từ chối yêu cầu, **nhập lại kho tách biệt** theo số lượng còn bán được, **ghi nhận hoàn tiền thủ công** và gửi email thông báo hoàn tiền.
  - **Giao dịch thanh toán**, **Đánh giá theo từng sản phẩm**, **Mã giảm giá & ngày hết hạn**, **Khách hàng (Khóa/Mở khóa)**, **Hộp thư Email** và **Nhật ký kiểm toán (Audit Log)**.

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
