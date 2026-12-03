import { readFileSync } from "node:fs";
const bible = JSON.parse(readFileSync(new URL("../character/character.json", import.meta.url), "utf8"));
export const THEMES = ["sky", "night", "warm", "green"];
export const VISUALS = ["icons", "big_number", "list", "bars"];

export function validateScript(s) {
  const e = [];
  if (!s || typeof s !== "object") return ["Kết quả không phải object"];
  const m = s.meta || {};
  if (!m.title || m.title.length > 80) e.push("meta.title bắt buộc, tối đa 80 ký tự");
  if (!m.description) e.push("thiếu meta.description");
  if (!Array.isArray(m.hashtags) || m.hashtags.length < 3) e.push("meta.hashtags cần ít nhất 3");
  if (!Array.isArray(s.claims) || !s.claims.length) e.push("thiếu claims (các khẳng định cần kiểm chứng)");
  const sc = s.scenes;
  if (!Array.isArray(sc) || sc.length < 6 || sc.length > 14) return [...e, "scenes cần 6-14 cảnh"];
  let words = 0;
  sc.forEach((x, i) => {
    const w = `cảnh ${i + 1}`, v = x.visual || {};
    if (!x.narration || x.narration.length > 320) e.push(`${w}: narration rỗng hoặc quá dài`);
    else words += x.narration.trim().split(/\s+/).length;
    if (!bible.visual.poses.includes(x.pose)) e.push(`${w}: pose không hợp lệ`);
    if (!x.on_screen_text || x.on_screen_text.length > 60) e.push(`${w}: on_screen_text rỗng hoặc quá 60 ký tự`);
    if (!THEMES.includes(x.theme)) e.push(`${w}: theme không hợp lệ`);
    if (!["left", "right"].includes(x.owl_side)) e.push(`${w}: owl_side phải là left/right`);
    if (!VISUALS.includes(v.type)) e.push(`${w}: visual.type không hợp lệ`);
    else if (v.type === "icons" && !(v.items?.length >= 1 && v.items.length <= 4)) e.push(`${w}: icons cần 1-4 emoji`);
    else if (v.type === "big_number" && !(v.value && v.caption)) e.push(`${w}: big_number cần value và caption`);
    else if (v.type === "list" && !(v.items?.length >= 2 && v.items.length <= 4)) e.push(`${w}: list cần 2-4 mục`);
    else if (v.type === "bars" && !(v.items?.length >= 2 && v.items.length <= 5 && v.items.every((b) => b.label && typeof b.value === "number"))) e.push(`${w}: bars cần 2-5 mục {label, value:số}`);
  });
  if (words < 120 || words > 300) e.push(`tổng lời đọc ${words} từ, cần 120-300`);
  return e;
}
