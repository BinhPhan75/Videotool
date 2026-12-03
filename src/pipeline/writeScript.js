import { askClaude, parseJson } from "./claude.js";
import { validateScript } from "./validate.js";
import { characterPrompt } from "../character/prompt.js";

const SCHEMA = `Trả về DUY NHẤT một JSON hợp lệ, không giải thích:
{"meta":{"title":"<=70 ký tự, gây tò mò","description":"2-3 câu","hashtags":["#...", 5-8 cái]},
 "claims":["các khẳng định thực tế chính, để người duyệt kiểm chứng"],
 "scenes":[{"narration":"lời đọc 1-3 câu ngắn","pose":"idle|thinking|pointing|excited|surprised","on_screen_text":"<=40 ký tự","theme":"sky|night|warm|green","owl_side":"left|right","visual":{...}}]}
visual là MỘT trong:
 {"type":"icons","items":["emoji", ...]} (1-4 emoji)
 {"type":"big_number","value":"8 phút","caption":"..."}
 {"type":"list","items":["...", ...]} (2-4 mục ngắn)
 {"type":"bars","items":[{"label":"...","value":số}]} (2-5 mục)
Quy tắc: 8-12 cảnh; tổng lời đọc 150-230 từ (khoảng 60-90 giây); cảnh đầu có câu hỏi gây tò mò và câu chào; cảnh cuối có kết và lời tạm biệt; nội dung hoàn toàn gốc; số liệu chỉ dùng loại phổ biến, kiểm chứng được, không bịa; xen kẽ owl_side và đa dạng visual.`;

export async function writeScript(t) {
  const system = `${characterPrompt()}\n\n${SCHEMA}`;
  let user = `Chủ đề: ${t.topic}\nGóc kể: ${t.angle || "tự chọn góc kể hấp dẫn"}\nLĩnh vực: ${t.field || "tổng hợp"}`;
  for (let i = 0; i < 3; i++) {
    const raw = await askClaude({ system, user, maxTokens: 5000 });
    try {
      const s = parseJson(raw), errs = validateScript(s);
      if (!errs.length) return s;
      user += `\n\nBản trước bị lỗi, sửa và trả lại JSON đầy đủ:\n- ${errs.join("\n- ")}`;
    } catch (e) { user += `\n\nBản trước không phải JSON hợp lệ (${e.message}). Chỉ trả JSON.`; }
  }
  throw new Error("Không tạo được kịch bản hợp lệ sau 3 lần thử");
}
