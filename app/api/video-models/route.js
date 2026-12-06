import { NextResponse } from "next/server";
import { availableModels } from "@/src/pipeline/videoModels.js";

export async function GET() {
  return NextResponse.json({ models: availableModels().map(({ id, label, maxSeconds }) => ({ id, label, maxSeconds })) });
}
