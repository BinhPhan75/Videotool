import { FORMATS, WPS } from "./options.js";

const CHARACTER = "a friendly cartoon science owl with round navy-blue glasses and a small teal atom badge on its cream belly";
const STYLE = "Simple flat 2D educational explainer animation, clean shapes, soft pastel colors, smooth gentle motion, not photorealistic.";
const POSE = { idle: "listens attentively", thinking: "ponders with a wing on its chin", pointing: "points a wing at the key idea", excited: "raises both wings excitedly", surprised: "looks surprised with wide eyes" };
const vis = (v) => ({
  icons: () => `illustrated objects: ${v.items.join(" ")}`,
  big_number: () => `a large number "${v.value}" with the caption "${v.caption}"`,
  list: () => `a short list of ideas: ${v.items.join("; ")}`,
  bars: () => `a simple bar chart comparing ${v.items.map((b) => `${b.label} (${b.value})`).join(" and ")}`,
}[v.type]?.() || "simple illustrations");

export const PLACEHOLDER = "(Nhập lời dẫn của video tại đây)";
// Chế độ "chỉ tạo prompt": chưa có kịch bản, prompt được dựng thẳng từ chủ đề, không gọi AI.
export const isBrief = (s) => !!s.brief && s.scenes.length === 1 && s.scenes[0].narration === PLACEHOLDER;

// Thời lượng ước tính của cảnh (giây), giới hạn 4-8 giây vì mô hình tạo video thường cho clip ngắn.
export const sceneSeconds = (s) => Math.min(8, Math.max(4, Math.round(s.narration.trim().split(/\s+/).length / WPS + 0.5)));

export function basePrompts(script) {
  const ratio = script.format?.ratio || "9:16", f = FORMATS[ratio] || FORMATS["9:16"];
  const title = script.meta.title;
  if (isBrief(script)) {
    const b = script.brief, words = Math.round((b.seconds - 0.5) * WPS);
    const master = `Create a ${b.seconds}-second ${ratio} (${f.width}x${f.height}) animated educational video about: "${b.topic}".\nStyle: ${STYLE}\nNarrator mascot, present throughout with the same design: ${CHARACTER}.\nStructure: open with a curiosity hook question, explain the key idea simply with clear visuals, end with a short closing line.${b.notes ? `\nExtra notes: ${b.notes}` : ""}\nVoiceover: Vietnamese, friendly natural tone, about ${words} words.`;
    return { master, scenes: [], seconds: b.seconds };
  }
  // Prompt từng cảnh: chỉ hình minh họa, cú Khoa Học được ghép lên sau bằng phần mềm.
  const scenes = script.scenes.map((s) => `${STYLE} Frame ${ratio}. Illustrate this idea for an educational video titled "${title}": ${s.on_screen_text}. Voiceover context in Vietnamese (do not show or speak it): "${s.narration}". Visual hint: ${vis(s.visual)}. Keep the lower third of the frame calm and uncluttered. No subtitles, no captions, no logos, no watermark.`);
  // Prompt tổng thể: dùng cho công cụ tạo cả video một lần, có nhân vật cú kể chuyện.
  let t = 0;
  const shots = script.scenes.map((s, i) => { const d = sceneSeconds(s); const line = `${i + 1}. (${t}-${t + d}s) The owl ${POSE[s.pose] || POSE.idle}. On screen: ${s.on_screen_text}; ${vis(s.visual)}.`; t += d; return line; }).join("\n");
  const master = `Create a ${t}-second ${ratio} (${f.width}x${f.height}) animated educational video titled "${title}".\nStyle: ${STYLE}\nNarrator mascot, present in every shot with the same design: ${CHARACTER}.\nShots:\n${shots}\n\nVoiceover script (Vietnamese, friendly natural tone):\n${script.scenes.map((s) => s.narration).join(" ")}`;
  return { master, scenes, seconds: t };
}
