# Đăng ký và xác minh email

Đối chiếu với `AccountSecurityController`, `AccountSecurityService` và `LocalAuthService` trong backend ngày19/12/2026.

1. `RegisterModal` → `useRegister` → `authApi.register({ displayName, email, password })`: backend trả user `PENDING_VERIFICATION` và gửi mã. Frontend chuyển sang `/verify-email`, giữ query điều hướng như `template`.
2. `VerifyEmailModal` dùng `OtpInput` nhập/dán6 chữ số, gọi `useVerifyEmail` → `authApi.verifyEmail({ email, code })`. Email được trim/chuyển chữ thường; code luôn là chuỗi để giữ số0 đầu.
3. Mã đúng kích hoạt tài khoản. Màn hình thành công dẫn tới `/login` với email điền sẵn. Chỉ đăng nhập thành công mới lưu access/refresh token.
4. Nếu login trả `403 EMAIL_NOT_VERIFIED`, liên kết **Tiếp tục xác minh email** mở cùng màn hình cho đúng email vừa gửi đăng nhập.

`useResendVerification` gửi `{ email }` tới `/auth/resend-verification`. Nút gửi lại đếm ngược60 giây và giữ thời gian chờ qua reload. Response backend là thông báo chung; UI không suy luận trạng thái tài khoản hoặc khẳng định SMTP đã giao thư. Yêu cầu gửi lại thành công xóa mã cũ khỏi form.

Mã có hiệu lực10 phút; backend quản lý tối đa5 lần sai. Lỗi `INVALID_OR_EXPIRED_CODE` có thể là mã sai, hết hạn, đã dùng hoặc vượt số lần thử. UI hiển thị lỗi và cho yêu cầu mã mới, không tự đếm số lần còn lại hoặc giả lập kích hoạt thành công.

`emailVerificationStore` lưu **email và requestedAt** trong session storage của tab. Mật khẩu và OTP chỉ dùng trong form/request, không lưu ở đây. Backend vẫn quyết định thời hạn, cooldown và trạng thái xác minh; thời gian chờ trên UI hỗ trợ trải nghiệm.

Google dùng luồng OAuth hiện có và không đi qua màn hình OTP. Quên mật khẩu vẫn dùng liên kết `#token=...`; chỉ xác minh đăng ký đã đổi sang `{ email, code }`.

Chế độ `VITE_ENABLE_MOCK=true` có mã xem trước123456, ghi rõ không kích hoạt tài khoản thật. Chế độ thật luôn gọi API backend.
