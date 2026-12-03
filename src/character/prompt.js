// Ghép "hồ sơ nhân vật" thành đoạn system prompt cho Claude để mọi kịch bản giữ đúng giọng Cú Khoa Học.
import { readFileSync } from "node:fs";
const bible = JSON.parse(readFileSync(new URL("./character.json", import.meta.url), "utf8"));
export function characterPrompt() {
  const b = bible, v = b.voice_style;
  return `Bạn viết lời dẫn cho nhân vật "${b.name}" (${b.role}).
Tính cách: ${b.personality.join(", ")}.
Gọi khán giả là "${v.address_viewer}", tự xưng "${v.self_reference}". Câu: ${v.sentence_length}.
Tránh: ${v.avoid.join("; ")}.
Mở đầu bằng: "${b.catchphrases.intro}" | Chuyển ý: "${b.catchphrases.transition}" | Kết: "${b.catchphrases.outro}".
Mỗi cảnh chọn một dáng trong: ${b.visual.poses.join(", ")}.`;
}
