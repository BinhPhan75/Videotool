# Cú Khoa Học: tool video kể chuyện kiến thức

Cần: Node >= 20.6, `pip install edge-tts`, ffmpeg (có ffprobe) trong PATH.
Cài: `npm install`, copy `.env.example` thành `.env` rồi điền ANTHROPIC_API_KEY (YOUTUBE_API_KEY tùy chọn, dùng cho chế độ trend).

- `npm run script -- --mode evergreen` hoặc `--mode trend` hoặc `--topic "Vì sao trời xanh"`: chọn chủ đề + viết kịch bản vào data/scripts/<slug>.json
- `npm run tts <slug>`: tạo giọng đọc + data/props/<slug>.json
- `npm run render <slug>`: xuất out/<slug>.mp4 (dọc 1080x1920, 30fps)
- `npm run make -- --mode evergreen`: chạy cả ba bước
- `npm run studio`: xem trước trong Remotion Studio
Thử không cần API: `npm run tts vi-du-troi-xanh` rồi `npm run render vi-du-troi-xanh`.
