// Mô hình tạo video được khai báo bằng biến môi trường. Hiện hỗ trợ Google Veo (Gemini API):
//   GEMINI_API_KEY (hoặc GOOGLE_API_KEY), VEO_MODELS="veo-3.1-generate-preview,..." (tùy chọn, cách nhau bằng dấu phẩy)
const BASE = "https://generativelanguage.googleapis.com/v1beta";
const gKey = () => process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
const csv = (v, d) => (v || d).split(",").map((s) => s.trim()).filter(Boolean);
const ASPECT = { "9:16": "9:16", "4:5": "9:16", "16:9": "16:9", "1:1": "16:9" }; // Veo chỉ có 9:16 và 16:9, khung khác sẽ được cắt khi dựng

export function availableModels() {
  const out = [];
  if (gKey()) for (const m of csv(process.env.VEO_MODELS, "veo-3.1-generate-preview")) out.push({ id: `veo:${m}`, label: `Google Veo (${m})`, model: m, maxSeconds: 8 });
  return out;
}
const pick = (id) => { const m = availableModels().find((x) => x.id === id); if (!m) throw new Error("Mô hình chưa được khai báo trong biến môi trường"); return m; };

export async function startJob(id, { prompt, ratio }) {
  const m = pick(id);
  const r = await fetch(`${BASE}/models/${m.model}:predictLongRunning`, {
    method: "POST",
    headers: { "x-goog-api-key": gKey(), "content-type": "application/json" },
    body: JSON.stringify({ instances: [{ prompt }], parameters: { aspectRatio: ASPECT[ratio] || "9:16" } }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.name) throw new Error(`Veo ${r.status}: ${JSON.stringify(j.error || j).slice(0, 300)}`);
  return { jobId: j.name };
}

export async function checkJob(id, jobId) {
  pick(id);
  if (!jobId.startsWith("models/") || jobId.includes("..")) throw new Error("Mã công việc không hợp lệ");
  const r = await fetch(`${BASE}/${jobId}`, { headers: { "x-goog-api-key": gKey() } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Veo ${r.status}: ${JSON.stringify(j.error || j).slice(0, 300)}`);
  if (!j.done) return { status: "running" };
  if (j.error) return { status: "failed", error: j.error.message || "Mô hình báo lỗi" };
  const resp = j.response?.generateVideoResponse;
  const uri = resp?.generatedSamples?.[0]?.video?.uri;
  if (!uri) return { status: "failed", error: `Mô hình không trả video${resp?.raiMediaFilteredReasons ? ` (bị bộ lọc nội dung chặn: ${resp.raiMediaFilteredReasons.join("; ")})` : ""}` };
  if (!new URL(uri).hostname.endsWith("googleapis.com")) throw new Error("Địa chỉ tải video không hợp lệ");
  return { status: "done", download: { url: uri, headers: { "x-goog-api-key": gKey() } } };
}
