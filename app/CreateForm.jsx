"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FIELDS, FORMATS, DURATIONS } from "@/src/options.js";

const MODES = [
  ["manual", "Tôi nhập chủ đề", "AI viết kịch bản cho chủ đề của bạn"],
  ["evergreen", "AI chọn chủ đề", "Kiến thức đa lĩnh vực, không trùng video cũ"],
  ["trend", "Theo xu hướng", "Chủ đề đang được quan tâm ở Việt Nam"],
  ["prompt", "Chỉ tạo prompt", "Không gọi AI: dựng prompt từ chủ đề để dán vào công cụ khác"],
  ["blank", "Tự viết kịch bản", "Không dùng AI, bạn nhập từng cảnh"],
];

const PRODS = [
  ["owl", "Hoạt hình Cú Khoa Học", "Tự dựng, có giọng đọc, chỉnh sửa trong Studio"],
  ["ai", "Mô hình AI tạo clip (API)", "Prompt tự sinh, tạo clip cho từng cảnh"],
  ["external", "Công cụ AI khác", "Nhận prompt, tạo ngoài rồi nhập video lại"],
];

async function call(url, body) {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body || {}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Lỗi ${r.status}`);
  return j;
}

export default function CreateForm() {
  const router = useRouter();
  const [mode, setMode] = useState("manual");
  const [topic, setTopic] = useState("");
  const [field, setField] = useState("all");
  const [notes, setNotes] = useState("");
  const [seconds, setSeconds] = useState(60);
  const [ratio, setRatio] = useState("9:16");
  const [prod, setProd] = useState("owl");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const ai = mode !== "blank" && mode !== "prompt";
  const showDur = mode !== "blank";
  const f = FORMATS[ratio];
  const modeName = MODES.find((m) => m[0] === mode)[1];
  const summary = `${modeName} · ${f.label}${showDur ? ` · khoảng ${DURATIONS.find((d) => d[0] === seconds)[1]}` : ""}${mode === "manual" && topic.trim() ? ` · "${topic.trim()}"` : ""}`;

  async function go() {
    setErr("");
    if ((mode === "manual" || mode === "prompt") && !topic.trim()) return setErr("Hãy nhập chủ đề cho video.");
    try {
      const body = { mode, topic, field, notes, seconds, ratio };
      if (!ai) {
        setBusy("Đang tạo bản nháp...");
        const { id } = await call("/api/videos", body);
        router.push(`/videos/${id}${mode === "prompt" ? "?tab=external" : ""}`);
        return;
      }
      setBusy("Đang viết kịch bản (có thể mất 30 giây đến 1 phút)...");
      const { id } = await call("/api/videos", body);
      if (prod !== "external") { setBusy("Đang tạo giọng đọc..."); await call(`/api/videos/${id}/audio`); }
      router.push(`/videos/${id}?tab=${prod}`);
    } catch (e) { setErr(e.message); setBusy(""); }
  }

  const dis = !!busy;
  return (
    <div className="card">
      <fieldset disabled={dis}>
        <legend>1. Cách chọn chủ đề</legend>
        <div className="opts">
          {MODES.map(([k, n, d]) => (
            <label className="opt" key={k}><input type="radio" name="mode" checked={mode === k} onChange={() => setMode(k)} /><span><b>{n}</b><small>{d}</small></span></label>
          ))}
        </div>
      </fieldset>

      <fieldset disabled={dis}>
        <legend>2. Nội dung</legend>
        {mode !== "evergreen" && mode !== "trend" && (
          <>
            <label className="f" htmlFor="tp">{mode === "manual" || mode === "prompt" ? "Chủ đề của video" : "Tiêu đề video"}</label>
            <input id="tp" style={{ width: "100%" }} value={topic} onChange={(e) => setTopic(e.target.value)} placeholder={mode !== "blank" ? "Ví dụ: Vì sao bầu trời màu xanh?" : "Tiêu đề (có thể sửa sau)"} />
          </>
        )}
        {mode === "evergreen" && (
          <>
            <label className="f" htmlFor="fl">Lĩnh vực</label>
            <select id="fl" value={field} onChange={(e) => setField(e.target.value)}>
              <option value="all">Tất cả lĩnh vực</option>
              {FIELDS.map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </>
        )}
        {showDur && (
          <>
            <label className="f" htmlFor="nt">Ghi chú thêm cho AI (không bắt buộc): đối tượng người xem, giọng điệu, ý cần có</label>
            <textarea id="nt" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ví dụ: dành cho học sinh cấp 2, giọng vui, có ví dụ đời thường" />
          </>
        )}
      </fieldset>

      {showDur && (
        <fieldset disabled={dis}>
          <legend>3. Thời lượng</legend>
          <div className="opts sm">
            {DURATIONS.map(([s, n]) => <label className="opt" key={s}><input type="radio" name="dur" checked={seconds === s} onChange={() => setSeconds(s)} /><b>{n}</b></label>)}
          </div>
        </fieldset>
      )}

      <fieldset disabled={dis}>
        <legend>{showDur ? "4" : "3"}. Khung hình</legend>
        <div className="opts">
          {Object.entries(FORMATS).map(([k, x]) => {
            const m = 30 / Math.max(x.width, x.height);
            return (
              <label className="opt" key={k}>
                <input type="radio" name="ratio" checked={ratio === k} onChange={() => setRatio(k)} />
                <span className="shape" style={{ width: Math.round(x.width * m), height: Math.round(x.height * m) }} aria-hidden="true" />
                <span><b>{x.label}</b><small>{x.hint}</small></span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {ai && (
        <fieldset disabled={dis}>
          <legend>5. Cách dựng video</legend>
          <div className="opts">
            {PRODS.map(([k, n, d]) => <label className="opt" key={k}><input type="radio" name="prod" checked={prod === k} onChange={() => setProd(k)} /><span><b>{n}</b><small>{d}</small></span></label>)}
          </div>
        </fieldset>
      )}

      <p className="sum">{summary}</p>
      <div className="row">
        <button className="pri" onClick={go} disabled={dis}>Tạo video</button>
        {busy && <span className="mut">{busy}</span>}
      </div>
      {err && <p className="err">{err}</p>}
    </div>
  );
}
