const metaKey = () => process.env.META_API_KEY || process.env.MODEL_API_KEY;
// AI_PROVIDER=claude|meta để chọn thủ công. Không đặt thì có META_API_KEY là dùng Meta Muse.
export const provider = () => process.env.AI_PROVIDER || (metaKey() ? "meta" : "claude");

// Meta Model API (Muse Spark) theo kiểu Responses, tương thích OpenAI.
async function askMeta({ system, user }) {
  if (!metaKey()) throw new Error("Thiếu META_API_KEY");
  const res = await fetch("https://api.meta.ai/v1/responses", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${metaKey()}` },
    body: JSON.stringify({ model: process.env.META_MODEL || "muse-spark-1.1", input: `${system}\n\n=== YÊU CẦU ===\n${user}` }),
  });
  if (!res.ok) throw new Error(`Meta API ${res.status}: ${await res.text()}`);
  const d = await res.json();
  const text = d.output_text ?? (d.output || []).flatMap((o) => o.content || []).filter((c) => c.type === "output_text").map((c) => c.text).join("");
  if (!text) throw new Error("Meta API không trả nội dung");
  return text;
}

export async function askClaude({ system, user, maxTokens = 4000 }) {
  if (provider() === "meta") return askMeta({ system, user });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("Thiếu ANTHROPIC_API_KEY (xem .env.example)");
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: process.env.CLAUDE_MODEL || "claude-sonnet-5-5", max_tokens: maxTokens, system, messages: [{ role: "user", content: user }] }),
  });
  if (!res.ok) throw new Error(`Claude API ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.content.filter((b) => b.type === "text").map((b) => b.text).join("");
}

export function parseJson(text) {
  const t = text.replace(/```json|```/g, "");
  const a = t.search(/[\[{]/);
  if (a < 0) throw new Error("Claude không trả JSON");
  const b = t.lastIndexOf(t[a] === "[" ? "]" : "}");
  if (b < a) throw new Error("JSON bị cắt dở");
  return JSON.parse(t.slice(a, b + 1));
}
