export async function askClaude({ system, user, maxTokens = 4000 }) {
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
