import { NextResponse } from "next/server";
import { askClaude, parseJson } from "@/src/pipeline/claude.js";

export const maxDuration = 120;

// Nhờ AI viết lại prompt từng cảnh bằng tiếng Anh (mô hình video hiểu tiếng Anh tốt nhất).
export async function POST(req) {
  try {
    const { title, ratio, scenes } = await req.json();
    if (!Array.isArray(scenes) || !scenes.length) return NextResponse.json({ error: "Thiếu danh sách cảnh" }, { status: 400 });
    const user = `Video: "${title}", frame ${ratio}.\nScenes (Vietnamese voiceover):\n${scenes.map((s, i) => `${i + 1}. ${s.narration} [headline: ${s.on_screen_text}]`).join("\n")}\n\nWrite exactly ${scenes.length} English prompts, one per scene. Each describes ONE shot that visually illustrates that voiceover: simple flat 2D educational animation, soft pastel colors, gentle motion, lower third of the frame calm and uncluttered, no subtitles, no captions, no logos, no watermark. Return only JSON: {"scenes":["...", ...]}`;
    const out = parseJson(await askClaude({ system: "You write concise, vivid prompts for AI video generators.", user }));
    if (!Array.isArray(out.scenes) || out.scenes.length !== scenes.length) throw new Error("AI trả sai số lượng prompt, hãy thử lại");
    return NextResponse.json({ scenes: out.scenes });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
