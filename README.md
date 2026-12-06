# Cú Khoa Học: tool video kể chuyện kiến thức (Next.js + Vercel)

Biến môi trường (xem `.env.example`): ANTHROPIC_API_KEY hoặc META_API_KEY (có META_API_KEY thì mặc định dùng Meta Muse; AI_PROVIDER=claude để dùng Claude), ADMIN_PASSWORD (mật khẩu vào site), DATABASE_URL (Neon), BLOB_READ_WRITE_TOKEN (Vercel Blob), YOUTUBE_API_KEY (tùy chọn, cho chế độ xu hướng).

Chạy máy local: `npm install`, tạo `.env.local` từ `.env.example`, `npm run dev`. Vào site, đăng nhập bằng bất kỳ tên và mật khẩu ADMIN_PASSWORD.
Xem/sửa cảnh hoạt hình riêng: `npm run studio`.
Luồng: Tạo video, Claude viết kịch bản, tạo giọng đọc, xem trước ngay trên trang, Duyệt hoặc Từ chối.

Tạo video bằng AI: khai báo GEMINI_API_KEY (và tùy chọn VEO_MODELS, cách nhau bằng dấu phẩy) để dùng Google Veo qua API. Claude và Meta Muse chỉ viết nội dung, không tạo video. Công cụ khác: sao chép prompt rồi nhập video lại trong Studio.
