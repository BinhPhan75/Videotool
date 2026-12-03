import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const bible = JSON.parse(readFileSync(new URL("../character/character.json", import.meta.url), "utf8"));
const FPS = 30;

function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`${cmd} lỗi: ${r.stderr || r.error}. Đã cài edge-tts và ffmpeg chưa?`);
  return r.stdout;
}

// Mỗi cảnh: giọng đọc mp3 -> đo thời lượng -> số khung hình. Ghi data/props/<slug>.json cho Remotion.
export function buildAudioAndProps(slug) {
  const script = JSON.parse(readFileSync(`data/scripts/${slug}.json`, "utf8"));
  const dir = `public/audio/${slug}`;
  mkdirSync(dir, { recursive: true });
  const t = bible.tts;
  let total = 0;
  const scenes = script.scenes.map((s, i) => {
    const file = `${dir}/s${String(i + 1).padStart(2, "0")}.mp3`;
    run("edge-tts", ["--voice", t.voice, `--rate=${t.rate}`, `--pitch=${t.pitch}`, "--text", s.narration, "--write-media", file]);
    const dur = parseFloat(run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", file]));
    const frames = Math.ceil((dur + 0.5) * FPS);
    total += frames;
    return { ...s, audio: file.replace(/^public\//, ""), frames };
  });
  const props = { slug, fps: FPS, scenes, totalFrames: total, meta: script.meta };
  mkdirSync("data/props", { recursive: true });
  writeFileSync(`data/props/${slug}.json`, JSON.stringify(props, null, 2));
  console.log(`Đã tạo giọng đọc: ${scenes.length} cảnh, ${(total / FPS).toFixed(1)} giây`);
  return props;
}
