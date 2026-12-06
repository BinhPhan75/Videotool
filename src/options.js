// Tùy chọn dùng chung cho form tạo video, kịch bản và dựng hình.
export const FIELDS = ["lịch sử", "khoa học tự nhiên", "vũ trụ", "cơ thể con người", "kinh tế - tài chính", "công nghệ", "tâm lý học", "môi trường", "địa lý", "văn hóa", "toán học trong đời sống", "sức khỏe phổ thông"];

export const FORMATS = {
  "9:16": { width: 1080, height: 1920, label: "Dọc 9:16", hint: "Shorts, TikTok, Reels" },
  "16:9": { width: 1920, height: 1080, label: "Ngang 16:9", hint: "YouTube, Facebook" },
  "1:1": { width: 1080, height: 1080, label: "Vuông 1:1", hint: "Facebook, Instagram" },
  "4:5": { width: 1080, height: 1350, label: "Dọc 4:5", hint: "Bài đăng Facebook, Instagram" },
};
export const DURATIONS = [[8, "8 giây"], [10, "10 giây"], [15, "15 giây"], [30, "30 giây"], [60, "1 phút"]];

// Số âm tiết (tiếng) đọc được mỗi giây. Đây là ước lượng, hiệu chỉnh lại sau khi nghe video thật.
export const WPS = 3.6;

export function targets(seconds) {
  const sec = Math.min(120, Math.max(5, Number(seconds) || 60));
  const short = sec < 30; // video ngắn: ít cảnh, mỗi cảnh khoảng 7 giây
  const n = short ? Math.max(1, Math.round(sec / 7)) : Math.max(4, Math.round(sec / 8));
  const W = Math.round((sec - 0.5 * n) * WPS);
  return { seconds: sec, short, sceneHint: n, scenesMin: short ? 1 : Math.max(4, n - 2), scenesMax: n + (short ? 1 : 4), wordsHint: W, wordsMin: Math.round(W * 0.75), wordsMax: Math.round(W * 1.25) };
}
