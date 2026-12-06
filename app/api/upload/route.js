import { NextResponse } from "next/server";
import { handleUpload } from "@vercel/blob/client";

// Cấp token để trình duyệt tải video lớn thẳng lên Vercel Blob (không qua giới hạn dung lượng của function).
export async function POST(req) {
  try {
    const body = await req.json();
    const json = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async () => ({ allowedContentTypes: ["video/mp4", "video/webm", "video/quicktime"], maximumSizeInBytes: 500 * 1024 * 1024, addRandomSuffix: true }),
    });
    return NextResponse.json(json);
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
