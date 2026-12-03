import { NextResponse } from "next/server";
import { db, ensureSchema } from "@/lib/db";
import { pickTopic } from "@/src/pipeline/topics.js";
import { writeScript } from "@/src/pipeline/writeScript.js";

export const maxDuration = 300;

const blank = (title) => ({
  meta: { title: title || "Video mới", description: "", hashtags: ["#khoahoc", "#kienthuc"] },
  claims: [],
  scenes: [{ narration: "Chào các bạn, mình là Cú Khoa Học!", pose: "excited", on_screen_text: "Xin chào!", theme: "sky", owl_side: "left", visual: { type: "icons", items: ["🦉", "🔬"] } }],
});

// Bước 1: chọn chủ đề + viết kịch bản.
export async function POST(req) {
  try {
    const { mode = "evergreen", topic: manual } = await req.json().catch(() => ({}));
    await ensureSchema();
    const sql = db();
    if (mode === "blank") { // bản nháp trống để tự nhập, không dùng AI
      const t = manual?.trim();
      const [r] = await sql`insert into videos (mode, topic, script) values ('blank', ${JSON.stringify({ topic: t || "Video tự nhập", field: "tùy chọn" })}::jsonb, ${JSON.stringify(blank(t))}::jsonb) returning id`;
      return NextResponse.json({ id: r.id });
    }
    const used = (await sql`select topic->>'topic' as t from videos`).map((r) => r.t);
    const topic = manual?.trim() ? { topic: manual.trim(), field: "tùy chọn" } : await pickTopic(mode, used);
    const script = await writeScript(topic);
    const [row] = await sql`insert into videos (mode, topic, script) values (${mode}, ${JSON.stringify(topic)}::jsonb, ${JSON.stringify(script)}::jsonb) returning id`;
    return NextResponse.json({ id: row.id });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
