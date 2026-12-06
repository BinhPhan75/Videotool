import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { startJob, checkJob } from "@/src/pipeline/videoModels.js";

export const maxDuration = 300;

// start: gửi prompt cho mô hình, trả mã công việc. poll: hỏi tiến độ; xong thì tải clip về Blob.
export async function POST(req, { params }) {
  const { id } = await params;
  try {
    const b = await req.json();
    if (b.action === "start") {
      if (!b.prompt?.trim()) return NextResponse.json({ error: "Prompt trống" }, { status: 400 });
      return NextResponse.json(await startJob(b.model, { prompt: b.prompt, ratio: b.ratio }));
    }
    if (b.action === "poll") {
      const r = await checkJob(b.model, b.jobId);
      if (r.status !== "done") return NextResponse.json(r);
      const res = await fetch(r.download.url, { headers: r.download.headers, redirect: "follow" });
      if (!res.ok) throw new Error(`Không tải được clip (${res.status})`);
      const blob = await put(`clips/${id}/clip.mp4`, Buffer.from(await res.arrayBuffer()), { access: "public", contentType: "video/mp4", addRandomSuffix: true });
      return NextResponse.json({ status: "done", url: blob.url });
    }
    return NextResponse.json({ error: "Hành động không hợp lệ" }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
