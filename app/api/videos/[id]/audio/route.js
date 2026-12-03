import { NextResponse } from "next/server";
import { db, ensureSchema } from "@/lib/db";
import { buildAudioAndProps } from "@/src/pipeline/tts.js";

export const maxDuration = 300;

// Bước 2: tạo giọng đọc cho từng cảnh, lưu props cho trình xem trước.
export async function POST(_req, { params }) {
  const { id } = await params;
  try {
    await ensureSchema();
    const sql = db();
    const [row] = await sql`select script, props from videos where id = ${id}`;
    if (!row) return NextResponse.json({ error: "Không tìm thấy video" }, { status: 404 });
    const props = await buildAudioAndProps(id, row.script, row.props);
    await sql`update videos set props = ${JSON.stringify(props)}::jsonb, status = 'audio_ready', error = null where id = ${id}`;
    return NextResponse.json({ ok: true });
  } catch (e) {
    await db()`update videos set error = ${e.message} where id = ${id}`.catch(() => {});
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
