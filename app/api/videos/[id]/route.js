import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { validateScript } from "@/src/pipeline/validate.js";

// Lưu kịch bản đã chỉnh sửa. Trả cảnh báo (không chặn) để người dùng tự cân nhắc.
export async function PUT(req, { params }) {
  const { id } = await params;
  const { script } = await req.json().catch(() => ({}));
  if (!script?.meta || !Array.isArray(script.scenes) || !script.scenes.length) return NextResponse.json({ error: "Kịch bản không hợp lệ" }, { status: 400 });
  await db()`update videos set script = ${JSON.stringify(script)}::jsonb, status = case when status = 'approved' then 'audio_ready' else status end where id = ${id}`;
  return NextResponse.json({ ok: true, warnings: script.brief ? [] : validateScript(script) });
}
