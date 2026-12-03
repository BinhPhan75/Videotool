import { EdgeTTS } from "edge-tts-universal";
import { parseBuffer } from "music-metadata";
import { put } from "@vercel/blob";
import bible from "../character/character.json";

const FPS = 30;

// Mỗi cảnh: giọng đọc mp3 -> đo thời lượng -> đưa lên Vercel Blob -> số khung hình.
export async function buildAudioAndProps(id, script, prev) {
  const reuse = new Map((prev?.scenes || []).map((s) => [s.narration, s]));
  const t = bible.tts;
  let total = 0;
  const scenes = [];
  for (const [i, s] of script.scenes.entries()) {
    const old = reuse.get(s.narration); // cảnh không đổi lời đọc thì dùng lại giọng cũ
    if (old?.audio) { scenes.push({ ...s, audio: old.audio, frames: old.frames }); total += old.frames; continue; }
    const res = await new EdgeTTS(s.narration, t.voice, { rate: t.rate, pitch: t.pitch }).synthesize();
    const buf = Buffer.from(await res.audio.arrayBuffer());
    let dur = (await parseBuffer(buf, { mimeType: "audio/mpeg" }).catch(() => null))?.format?.duration;
    if (!dur) { const last = res.subtitle.at(-1); dur = last ? (last.offset + last.duration) / 1e7 : 5; }
    const blob = await put(`audio/${id}/s${String(i + 1).padStart(2, "0")}.mp3`, buf, { access: "public", contentType: "audio/mpeg", addRandomSuffix: true });
    const frames = Math.ceil((dur + 0.5) * FPS);
    total += frames;
    scenes.push({ ...s, audio: blob.url, frames });
  }
  const f = script.format || {};
  return { fps: FPS, scenes, totalFrames: total, meta: script.meta, width: f.width || 1080, height: f.height || 1920 };
}
