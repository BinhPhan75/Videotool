import { NextResponse } from "next/server";
import { db, ensureSchema } from "@/lib/db";
import { pickTopic } from "@/src/pipeline/topics.js";
import { writeScript } from "@/src/pipeline/writeScript.js";
import { FORMATS, targets } from "@/src/options.js";
import { PLACEHOLDER } from "@/src/prompts.js";

export const maxDuration = 300;

const blank = (title) => ({
  meta: { title: title || "Video mới", description: "", hashtags: ["#khoahoc", "#kienthuc"] },
  claims: [],
  scenes: [{ narration: "Chào các bạn, mình là Cú Khoa Học!", pose: "excited", on_screen_text: "Xin chào!", theme: "sky", owl_side: "left", visual: { type: "icons", items: ["🦉", "🔬"] } }],
});

const promptOnly = (topic, notes, seconds) => ({
  meta: { title: topic, description: "", hashtags: ["#khoahoc", "#kienthuc"] },
  claims: [],
  brief: { topic, notes: notes || "", seconds },
  scenes: [{ narration: PLACEHOLDER, pose: "idle", on_screen_text: topic.slice(0, 40), theme: "sky", owl_side: "left", visual: { type: "icons", items: ["🦉"] } }],
});

// Bước 1: tạo kịch bản theo lựa chọn ở form (chế độ, chủ đề, lĩnh vực, ghi chú, thời lượng, khung hình).
export async function POST(req) {
  try {
    const b = await req.json().catch(() => ({}));
    const mode = b.mode || "evergreen";
    const text = (b.topic || "").trim();
    const ratio = FORMATS[b.ratio] ? b.ratio : "9:16";
    const T = targets(b.seconds);
    const extra = { format: { ratio, width: FORMATS[ratio].width, height: FORMATS[ratio].height }, target_seconds: T.seconds };
    await ensureSchema();
    const sql = db();
    let topic, script;
    if (mode === "prompt") { // chỉ tạo prompt từ chủ đề, không gọi AI
      if (!text) return NextResponse.json({ error: "Hãy nhập chủ đề" }, { status: 400 });
      topic = { topic: text, field: "tùy chọn" };
      script = promptOnly(text, b.notes?.trim(), T.seconds);
    } else if (mode === "blank") {
      topic = { topic: text || "Video tự nhập", field: "tùy chọn" };
      script = blank(text);
    } else {
      const manual = mode === "manual" || !!text;
      if (mode === "manual" && !text) return NextResponse.json({ error: "Hãy nhập chủ đề" }, { status: 400 });
      const used = (await sql`select topic->>'topic' as t from videos`).map((r) => r.t);
      const field = b.field && b.field !== "all" ? b.field : undefined;
      topic = manual ? { topic: text, field: field || "tùy chọn" } : await pickTopic(mode, used, { field, notes: b.notes });
      script = await writeScript(topic, { seconds: T.seconds, notes: b.notes });
    }
    script = { ...script, ...extra };
    const [row] = await sql`insert into videos (mode, topic, script) values (${mode}, ${JSON.stringify(topic)}::jsonb, ${JSON.stringify(script)}::jsonb) returning id`;
    return NextResponse.json({ id: row.id });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
