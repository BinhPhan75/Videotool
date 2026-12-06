"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { basePrompts, sceneSeconds, isBrief } from "@/src/prompts.js";
import { uploadFile } from "./upload";

async function post(url, body) {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body || {}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Lỗi ${r.status}`);
  return j;
}
const copy = (t) => navigator.clipboard?.writeText(t);

export default function AiPanel({ videoId, script, ratio, setPrompt, setPrompts, applyClip, removeClip, setFinal, defaultOpen, defaultMethod }) {
  const [method, setMethod] = useState(defaultMethod);
  const [models, setModels] = useState(null);
  const [model, setModel] = useState("");
  const [jobs, setJobs] = useState({}); // khóa: lời đọc của cảnh -> { jobId, model, state, error }
  const [prog, setProg] = useState({});
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const polling = useRef(false);
  const storeKey = `owl-jobs-${videoId}`;
  const base = useMemo(() => basePrompts(script), [script]);
  const brief = isBrief(script);
  const m = brief ? "external" : method;
  const pv = (i) => script.scenes[i].prompt ?? base.scenes[i];

  useEffect(() => {
    fetch("/api/video-models").then((r) => r.json()).then((j) => { setModels(j.models || []); setModel(j.models?.[0]?.id || ""); }).catch(() => setModels([]));
    try { setJobs(JSON.parse(localStorage.getItem(storeKey) || "{}")); } catch {}
  }, []);
  useEffect(() => { try { localStorage.setItem(storeKey, JSON.stringify(jobs)); } catch {} }, [jobs]);

  const running = Object.entries(jobs).filter(([, j]) => j.state === "running");
  const runKey = running.map(([, j]) => j.jobId).join(",");
  useEffect(() => {
    if (!runKey) return;
    const t = setInterval(async () => {
      if (polling.current) return;
      polling.current = true;
      for (const [key, j] of running) {
        try {
          const r = await post(`/api/videos/${videoId}/clips`, { action: "poll", model: j.model, jobId: j.jobId });
          if (r.status === "done") { applyClip(key, r.url); setJobs((p) => { const n = { ...p }; delete n[key]; return n; }); }
          else if (r.status === "failed") setJobs((p) => ({ ...p, [key]: { ...j, state: "failed", error: r.error } }));
        } catch { /* lỗi mạng tạm thời, thử lại ở lần sau */ }
      }
      polling.current = false;
    }, 10000);
    return () => clearInterval(t);
  }, [runKey]);

  const missing = script.scenes.map((_, i) => i).filter((i) => !script.scenes[i].clip && jobs[script.scenes[i].narration]?.state !== "running");

  async function gen(indexes) {
    const label = models.find((m) => m.id === model)?.label;
    if (!window.confirm(`Tạo ${indexes.length} clip bằng ${label}? Mỗi clip bị tính phí theo bảng giá của nhà cung cấp.`)) return;
    setMsg("");
    for (const i of indexes) {
      const s = script.scenes[i];
      try {
        const j = await post(`/api/videos/${videoId}/clips`, { action: "start", model, ratio, prompt: pv(i) });
        setJobs((p) => ({ ...p, [s.narration]: { jobId: j.jobId, model, state: "running" } }));
      } catch (e) { setJobs((p) => ({ ...p, [s.narration]: { state: "failed", error: e.message } })); }
    }
  }
  async function enhance() {
    setBusy(true); setMsg("");
    try {
      const j = await post("/api/prompts", { title: script.meta.title, ratio, scenes: script.scenes.map(({ narration, on_screen_text }) => ({ narration, on_screen_text })) });
      setPrompts(j.scenes);
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  }
  async function importFile(file, key, done) {
    setMsg(""); setProg((p) => ({ ...p, [key]: 0 }));
    try { done(await uploadFile(file, `${key === "final" ? "final" : "clips"}/${videoId}`, (pct) => setProg((p) => ({ ...p, [key]: pct })))); }
    catch (e) { setMsg(`Không tải lên được: ${e.message}`); }
    setProg((p) => { const n = { ...p }; delete n[key]; return n; });
  }

  return (
    <details className="card" open={defaultOpen}>
      <summary><b>Tạo video bằng AI (prompt tự động)</b></summary>
      <p className="mut">Prompt được sinh từ kịch bản và khung hình {ratio}. Bạn sửa tùy ý, thay đổi được lưu cùng kịch bản.</p>
      <label className="f" htmlFor="mp">Prompt tổng thể (cho công cụ tạo cả video một lần, có cú kể chuyện)</label>
      <textarea id="mp" className="ptxt" readOnly value={base.master} />
      <div className="row" style={{ marginTop: 8 }}><button onClick={() => copy(base.master)}>Sao chép prompt tổng thể</button></div>

      {brief && <p className="mut">Chế độ chỉ tạo prompt: không gọi AI. Muốn có prompt từng cảnh, hãy viết lời dẫn ở "Cảnh 1" hoặc tạo kịch bản bằng AI.</p>}
      {!brief && <>
      <h2>Prompt từng cảnh (clip minh họa)</h2>
      <p className="mut">Cú Khoa Học được ghép lên trên clip bằng phần mềm, nên prompt cảnh chỉ mô tả hình minh họa.</p>
      <div className="row"><button onClick={enhance} disabled={busy}>{busy ? "Đang viết..." : "Nhờ AI viết lại prompt hay hơn"}</button><button onClick={() => setPrompts(null)}>Đặt lại prompt mặc định</button></div>
      </>}

      <fieldset style={{ marginTop: 14 }}>
        <legend>Cách tạo video</legend>
        <div className="opts">
          {!brief && <label className="opt"><input type="radio" name="method" checked={method === "api"} onChange={() => setMethod("api")} /><span><b>Tự động qua API</b><small>Dùng mô hình đã khai báo trong biến môi trường</small></span></label>}
          <label className="opt"><input type="radio" name="method" checked={m === "external"} onChange={() => setMethod("external")} /><span><b>Dùng công cụ AI khác</b><small>Sao chép prompt, tạo xong nhập video lại</small></span></label>
        </div>
      </fieldset>

      {m === "api" && (
        <div style={{ marginBottom: 12 }}>
          {models === null && <p className="mut">Đang kiểm tra mô hình...</p>}
          {models?.length === 0 && <p className="err">Chưa có mô hình tạo video nào được khai báo. Thêm biến <code>GEMINI_API_KEY</code> (tùy chọn <code>VEO_MODELS</code>) trong Vercel rồi Redeploy. Claude và Meta Muse chỉ viết nội dung, không tạo video.</p>}
          {models?.length > 0 && (
            <>
              <label className="f" htmlFor="vm">Mô hình</label>
              <select id="vm" value={model} onChange={(e) => setModel(e.target.value)}>{models.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}</select>
              <div className="row" style={{ marginTop: 10 }}><button className="pri" disabled={!missing.length} onClick={() => gen(missing)}>Tạo clip cho {missing.length} cảnh chưa có</button></div>
              <p className="mut">Mỗi clip dài tối đa khoảng {models.find((m) => m.id === model)?.maxSeconds || 8} giây và mất vài phút. Bạn có thể rời trang, tiến độ được giữ lại trên trình duyệt này.</p>
            </>
          )}
        </div>
      )}
      {m === "external" && (
        <div style={{ marginBottom: 12 }}>
          <ol>
            <li>Sao chép prompt tổng thể (hoặc từng cảnh) và dán vào công cụ AI bạn chọn.</li>
            <li>Tạo xong, tải video về máy.</li>
            <li>Nhập lại tại đây: cả video hoàn chỉnh, hoặc từng clip cho từng cảnh.</li>
          </ol>
          <div className="row">
            <label className="btnlike">{prog.final != null ? `Đang tải ${prog.final}%` : "Nhập video hoàn chỉnh"}<input type="file" accept="video/*" hidden onChange={(e) => e.target.files[0] && importFile(e.target.files[0], "final", (url) => setFinal({ url, name: e.target.files?.[0]?.name || "video", size: 0 }))} /></label>
            {script.final_video && <span>Đã nhập: {script.final_video.name} <button className="bad" onClick={() => setFinal(null)}>Gỡ</button></span>}
          </div>
        </div>
      )}
      {msg && <p className="err">{msg}</p>}

      {!brief && script.scenes.map((s, i) => {
        const job = jobs[s.narration];
        return (
          <div className="card" key={i} style={{ marginBottom: 8 }}>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <b>Cảnh {i + 1} (khoảng {sceneSeconds(s)} giây)</b>
              <span className={job?.state === "failed" ? "tag err" : "tag"}>{s.clip ? "Đã có clip" : job?.state === "running" ? "Đang tạo..." : job?.state === "failed" ? "Lỗi" : "Chưa có clip"}</span>
            </div>
            <textarea className="ptxt" value={pv(i)} onChange={(e) => setPrompt(i, e.target.value)} aria-label={`Prompt cảnh ${i + 1}`} />
            {job?.state === "failed" && <p className="err">{job.error}</p>}
            <div className="tools">
              <button onClick={() => copy(pv(i))}>Sao chép</button>
              {m === "api" && model && <button disabled={job?.state === "running"} onClick={() => gen([i])}>{s.clip ? "Tạo lại clip" : "Tạo clip"}</button>}
              <label className="btnlike">{prog[i] != null ? `Đang tải ${prog[i]}%` : "Nhập clip"}<input type="file" accept="video/*" hidden onChange={(e) => e.target.files[0] && importFile(e.target.files[0], i, (url) => applyClip(s.narration, url))} /></label>
              {s.clip && <><a className="btnlike" href={s.clip} target="_blank" rel="noreferrer">Xem clip</a><button className="bad" onClick={() => removeClip(i)}>Xóa clip</button></>}
            </div>
          </div>
        );
      })}
    </details>
  );
}
