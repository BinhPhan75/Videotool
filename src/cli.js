import { writeFileSync, mkdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { pickTopic, saveHistory, slugify } from "./pipeline/topics.js";
import { writeScript } from "./pipeline/writeScript.js";
import { buildAudioAndProps } from "./pipeline/tts.js";

const [cmd, ...rest] = process.argv.slice(2);
const arg = (k, d) => { const i = rest.indexOf("--" + k); return i >= 0 ? rest[i + 1] : d; };

async function makeScript() {
  const manual = arg("topic");
  const topic = manual ? { topic: manual, field: "tùy chọn" } : await pickTopic(arg("mode", "evergreen"));
  console.log("Chủ đề:", topic.topic, topic.angle ? `| ${topic.angle}` : "");
  const script = await writeScript(topic);
  const slug = slugify(topic.topic);
  mkdirSync("data/scripts", { recursive: true });
  writeFileSync(`data/scripts/${slug}.json`, JSON.stringify({ topic, ...script }, null, 2));
  saveHistory(topic);
  console.log(`Đã lưu data/scripts/${slug}.json`);
  return slug;
}

function render(slug) {
  mkdirSync("out", { recursive: true });
  const r = spawnSync("npx", ["remotion", "render", "src/video/index.js", "Story", `out/${slug}.mp4`, `--props=data/props/${slug}.json`], { stdio: "inherit", shell: true });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

if (cmd === "script") await makeScript();
else if (cmd === "tts") buildAudioAndProps(rest[0]);
else if (cmd === "render") render(rest[0]);
else if (cmd === "make") { const slug = await makeScript(); buildAudioAndProps(slug); render(slug); }
else console.log('Dùng: script [--mode trend|evergreen | --topic "..."] | tts <slug> | render <slug> | make [...]');
