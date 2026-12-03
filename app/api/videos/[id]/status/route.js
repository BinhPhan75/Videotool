import { NextResponse } from "next/server";
import { db } from "@/lib/db";

const ALLOWED = ["approved", "rejected", "audio_ready"];

export async function POST(req, { params }) {
  const { id } = await params;
  const { status } = await req.json().catch(() => ({}));
  if (!ALLOWED.includes(status)) return NextResponse.json({ error: "Trạng thái không hợp lệ" }, { status: 400 });
  await db()`update videos set status = ${status} where id = ${id}`;
  return NextResponse.json({ ok: true });
}
