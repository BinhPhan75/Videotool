"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

async function call(url, body) {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body || {}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Lỗi ${r.status}`);
  return j;
}

export default function CreateForm() {
  const router = useRouter();
  const [mode, setMode] = useState("evergreen");
  const [topic, setTopic] = useState("");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");

  async function go() {
    setErr("");
    try {
      if (mode === "blank") {
        setBusy("Đang tạo bản nháp...");
        const { id } = await call("/api/videos", { mode, topic });
        router.push(`/videos/${id}`);
        return;
      }
      setBusy("Đang chọn chủ đề và viết kịch bản (30 đến 60 giây)...");
      const { id } = await call("/api/videos", { mode, topic });
      setBusy("Đang tạo giọng đọc...");
      await call(`/api/videos/${id}/audio`);
      router.push(`/videos/${id}`);
    } catch (e) { setErr(e.message); setBusy(""); }
  }

  return (
    <div className="card">
      <div className="row">
        <select value={mode} onChange={(e) => setMode(e.target.value)} disabled={!!busy} aria-label="Chế độ chọn chủ đề">
          <option value="evergreen">Kiến thức đa lĩnh vực</option>
          <option value="trend">Theo xu hướng</option>
          <option value="blank">Tự nhập (không dùng AI)</option>
        </select>
        <input value={topic} onChange={(e) => setTopic(e.target.value)} disabled={!!busy} placeholder="Nhập chủ đề cụ thể (để trống nếu muốn tự chọn). Chế độ tự nhập: đây là tiêu đề video" aria-label="Chủ đề" />
        <button className="pri" onClick={go} disabled={!!busy}>Tạo video</button>
      </div>
      {busy && <p className="mut">{busy}</p>}
      {err && <p className="err">{err}</p>}
    </div>
  );
}
