import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { askClaude, parseJson } from "./claude.js";

const HIST = "data/topics-history.json";
export const FIELDS = ["lịch sử", "khoa học tự nhiên", "vũ trụ", "cơ thể con người", "kinh tế - tài chính", "công nghệ", "tâm lý học", "môi trường", "địa lý", "văn hóa", "toán học trong đời sống", "sức khỏe phổ thông"];

export const norm = (s) => s.toLowerCase().replace(/đ/g, "d").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
export const slugify = (s) => norm(s).replace(/ /g, "-").slice(0, 50);
export const loadHistory = () => (existsSync(HIST) ? JSON.parse(readFileSync(HIST, "utf8")) : []);
export function saveHistory(t) {
  const h = loadHistory();
  h.push({ topic: t.topic, field: t.field, date: new Date().toISOString().slice(0, 10) });
  mkdirSync("data", { recursive: true });
  writeFileSync(HIST, JSON.stringify(h, null, 2));
}

// Tín hiệu xu hướng: chỉ lấy TIÊU ĐỀ/TỪ KHÓA làm gợi ý chủ đề, không dùng nội dung của ai.
async function googleTrends() {
  try {
    const x = await (await fetch("https://trends.google.com/trending/rss?geo=VN")).text();
    return [...x.matchAll(/<item>[\s\S]*?<title>(.*?)<\/title>/g)].map((m) => m[1]).slice(0, 25);
  } catch { return []; }
}
async function youtubeTrending() {
  const k = process.env.YOUTUBE_API_KEY;
  if (!k) return [];
  try {
    const j = await (await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet&chart=mostPopular&regionCode=VN&maxResults=30&key=${k}`)).json();
    return (j.items || []).map((i) => i.snippet.title);
  } catch { return []; }
}
// TODO: TikTok Creative Center / Facebook: thêm hàm lấy tín hiệu ở đây khi đã có nguồn dữ liệu hợp lệ.

export async function pickTopic(mode = "evergreen") {
  const used = loadHistory().map((h) => h.topic);
  let ctx;
  if (mode === "trend") {
    const signals = [...(await googleTrends()), ...(await youtubeTrending())];
    if (!signals.length) throw new Error("Không lấy được tín hiệu xu hướng. Dùng --mode evergreen hoặc đặt YOUTUBE_API_KEY.");
    ctx = `Tín hiệu đang hot ở Việt Nam (chỉ dùng để rút CHỦ ĐỀ, không sao chép nội dung của ai):\n- ${signals.join("\n- ")}`;
  } else ctx = `Các lĩnh vực: ${FIELDS.join(", ")}.`;
  const text = await askClaude({
    system: "Bạn là biên tập viên kênh kể chuyện kiến thức bằng hoạt hình đơn giản cho khán giả Việt Nam.",
    user: `${ctx}\n\nĐã làm (tránh trùng): ${used.slice(-60).join("; ") || "chưa có"}\n\nĐề xuất 8 chủ đề kiến thức có thể kể thành video 60-90 giây, dễ minh họa bằng icon/biểu đồ đơn giản. ${mode === "trend" ? "Mỗi chủ đề phải liên quan một tín hiệu hot, nhưng viết như một câu chuyện kiến thức nền, không đưa tin." : ""}\nLoại bỏ: chính trị, tai nạn/thảm họa gây sốc, đời tư người nổi tiếng, lời khuyên chữa bệnh, tin chưa kiểm chứng.\nChỉ trả JSON: [{"topic":"","angle":"góc kể hấp dẫn","field":"","appeal":1-10,"visualizable":1-10,"safety":1-10}]`,
  });
  const usedSet = new Set(used.map(norm));
  const ranked = parseJson(text)
    .filter((t) => t.safety >= 7 && !usedSet.has(norm(t.topic)))
    .sort((a, b) => b.appeal + b.visualizable + b.safety - (a.appeal + a.visualizable + a.safety));
  if (!ranked.length) throw new Error("Không có chủ đề phù hợp, chạy lại.");
  return ranked[0];
}
