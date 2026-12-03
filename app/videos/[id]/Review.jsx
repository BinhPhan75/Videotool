"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Player } from "@remotion/player";
import { Story } from "@/src/video/Story.jsx";

const LABEL = { scripted: "Có kịch bản", audio_ready: "Chờ duyệt", approved: "Đã duyệt", rejected: "Từ chối" };

export default function Review({ video }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(video.error || "");
  const { script, props } = video;

  async function post(url, body) {
    setBusy(true); setErr("");
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body || {}) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setErr(j.error || `Lỗi ${r.status}`);
    router.refresh();
  }

  return (
    <>
      <div className="row"><h1 style={{ margin: 0 }}>{script.meta.title}</h1><span className="tag">{LABEL[video.status] || video.status}</span></div>
      <p className="mut">{script.meta.description} {script.meta.hashtags.join(" ")}</p>
      <div className="grid">
        <div>
          {props ? (
            <Player component={Story} inputProps={{ scenes: props.scenes, totalFrames: props.totalFrames }} durationInFrames={props.totalFrames} fps={props.fps} compositionWidth={1080} compositionHeight={1920} controls style={{ width: "100%", aspectRatio: "9 / 16", borderRadius: 12 }} />
          ) : (
            <div className="card"><p>Chưa có giọng đọc nên chưa xem trước được.</p><button className="pri" disabled={busy} onClick={() => post(`/api/videos/${video.id}/audio`)}>{busy ? "Đang tạo..." : "Tạo giọng đọc"}</button></div>
          )}
        </div>
        <div>
          <h2>Cần kiểm chứng trước khi duyệt</h2>
          <ul>{(script.claims || []).map((c, i) => <li key={i}>{c}</li>)}</ul>
          <h2>Lời đọc</h2>
          <ol>{script.scenes.map((s, i) => <li key={i}>{s.narration}</li>)}</ol>
          <div className="row" style={{ marginTop: 20 }}>
            <button className="pri" disabled={busy || !props || video.status === "approved"} onClick={() => post(`/api/videos/${video.id}/status`, { status: "approved" })}>Duyệt</button>
            <button className="bad" disabled={busy || video.status === "rejected"} onClick={() => post(`/api/videos/${video.id}/status`, { status: "rejected" })}>Từ chối</button>
          </div>
          {err && <p className="err">{err}</p>}
          <p className="mut">Xuất file MP4 và đăng bài sẽ được thêm ở giai đoạn sau.</p>
        </div>
      </div>
    </>
  );
}
