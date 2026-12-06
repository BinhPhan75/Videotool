"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Player } from "@remotion/player";
import { Story } from "@/src/video/Story.jsx";
import { FORMATS, WPS } from "@/src/options.js";
import AiPanel from "./AiPanel";

const FPS = 30;
const POSES = [["idle", "Đứng nghe"], ["thinking", "Suy nghĩ"], ["pointing", "Chỉ ý chính"], ["excited", "Hào hứng"], ["surprised", "Ngạc nhiên"]];
const THEMES = [["sky", "Trời xanh"], ["warm", "Ấm"], ["green", "Xanh lá"], ["night", "Đêm"]];
const VTYPES = [["icons", "Biểu tượng"], ["big_number", "Số lớn"], ["list", "Danh sách"], ["bars", "Biểu đồ cột"]];
const LABEL = { scripted: "Có kịch bản", audio_ready: "Chờ duyệt", approved: "Đã duyệt", rejected: "Từ chối" };
const DEFAULT_VISUAL = { icons: { type: "icons", items: ["🦉"] }, big_number: { type: "big_number", value: "100", caption: "mô tả" }, list: { type: "list", items: ["Ý 1", "Ý 2"] }, bars: { type: "bars", items: [{ label: "A", value: 2 }, { label: "B", value: 1 }] } };
const estFrames = (t) => Math.max(75, Math.ceil((t.trim().split(/\s+/).length / WPS) * FPS) + 15);
const newScene = () => ({ narration: "Nội dung cảnh mới.", pose: "idle", on_screen_text: "Tiêu đề", theme: "sky", owl_side: "left", visual: structuredClone(DEFAULT_VISUAL.icons) });
const tidy = (v) => (Array.isArray(v.items) && typeof v.items[0] !== "object" ? { ...v, items: v.items.filter((x) => x && x.trim()) } : v);

async function api(url, method, body) {
  const r = await fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body || {}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Lỗi ${r.status}`);
  return j;
}

export default function Studio({ video, tab }) {
  const router = useRouter();
  const player = useRef(null);
  const [script, setScript] = useState(video.script);
  const [props, setProps] = useState(video.props);
  const [sel, setSel] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState(video.error || "");
  const [warn, setWarn] = useState([]);
  const [ticked, setTicked] = useState({});
  const [view, setView] = useState(video.script.final_video ? "final" : "scenes");
  const [auto, setAuto] = useState(false);
  useEffect(() => setProps(video.props), [video.props]);

  const audio = useMemo(() => new Map((props?.scenes || []).map((s) => [s.narration, s])), [props]);
  const scenes = useMemo(() => script.scenes.map((s) => { const a = audio.get(s.narration); return { ...s, visual: tidy(s.visual), audio: a?.audio, frames: a?.frames || estFrames(s.narration) }; }), [script, audio]);
  const starts = useMemo(() => { let t = 0; return scenes.map((s) => { const x = t; t += s.frames; return x; }); }, [scenes]);
  const total = scenes.reduce((n, s) => n + s.frames, 0) || 30;
  const stale = scenes.filter((s) => !s.audio).length;
  const i = Math.min(sel, script.scenes.length - 1);
  const cur = script.scenes[i], v = cur.visual, meta = script.meta;
  const ratio = script.format?.ratio || "9:16", fmt = FORMATS[ratio] || FORMATS["9:16"];
  const setFormat = (r) => mutate((n) => { n.format = { ratio: r, width: FORMATS[r].width, height: FORMATS[r].height }; });
  const claims = script.claims || [];
  const allTicked = claims.every((_, k) => ticked[k]);

  const mutate = (fn) => { setScript((s) => { const n = structuredClone(s); fn(n); return n; }); setDirty(true); };
  const setScene = (p) => mutate((n) => Object.assign(n.scenes[i], p));
  const setVisual = (p) => mutate((n) => Object.assign(n.scenes[i].visual, p));
  const setMeta = (p) => mutate((n) => Object.assign(n.meta, p));
  const setPrompt = (k, t) => mutate((n) => { n.scenes[k].prompt = t; });
  const setPrompts = (arr) => mutate((n) => n.scenes.forEach((s, k) => { if (arr && arr[k]) s.prompt = arr[k]; else delete s.prompt; }));
  const applyClip = (key, url) => { mutate((n) => n.scenes.forEach((s) => { if (s.narration === key) s.clip = url; })); setAuto(true); };
  const removeClip = (k) => { mutate((n) => { delete n.scenes[k].clip; }); setAuto(true); };
  const setFinal = (f) => { mutate((n) => { if (f) n.final_video = f; else delete n.final_video; }); setAuto(true); setView(f ? "final" : "scenes"); };
  const select = (k) => { setSel(k); player.current?.seekTo(starts[k]); };
  const move = (d) => { const j = i + d; if (j < 0 || j >= script.scenes.length) return; mutate((n) => { [n.scenes[i], n.scenes[j]] = [n.scenes[j], n.scenes[i]]; }); setSel(j); };
  const dup = () => { mutate((n) => n.scenes.splice(i + 1, 0, structuredClone(n.scenes[i]))); setSel(i + 1); };
  const add = () => { mutate((n) => n.scenes.splice(i + 1, 0, newScene())); setSel(i + 1); };
  const del = () => { if (script.scenes.length <= 1) return; mutate((n) => n.scenes.splice(i, 1)); setSel(Math.max(0, i - 1)); };

  async function persist() {
    const clean = structuredClone(script);
    clean.scenes.forEach((s) => { s.visual = tidy(s.visual); });
    const j = await api(`/api/videos/${video.id}`, "PUT", { script: clean });
    setWarn(j.warnings || []); setDirty(false);
  }
  async function run(label, fn) { setBusy(label); setErr(""); try { await fn(); router.refresh(); } catch (e) { setErr(e.message); } setBusy(""); }
  const save = () => run("Đang lưu...", persist);
  const voice = () => run("Đang tạo giọng đọc cho các cảnh mới...", async () => { if (dirty) await persist(); await api(`/api/videos/${video.id}/audio`, "POST"); });
  const setStatus = (s) => run("Đang cập nhật...", () => api(`/api/videos/${video.id}/status`, "POST", { status: s }));
  useEffect(() => { if (auto) { setAuto(false); run("Đang lưu...", persist); } }, [auto]); // eslint-disable-line react-hooks/exhaustive-deps
  const copy = (t) => navigator.clipboard?.writeText(t);
  const caption = `${meta.title}\n\n${meta.description}\n\n${meta.hashtags.join(" ")}`;
  function download() {
    const out = { slug: `video-${video.id}`, fps: FPS, scenes, totalFrames: total, meta, width: fmt.width, height: fmt.height };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: "application/json" }));
    a.download = `video-${video.id}.json`; a.click();
  }

  return (
    <>
      <div className="row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
        <div className="row"><h1 style={{ margin: 0 }}>Studio #{video.id}</h1><span className="tag">{LABEL[video.status] || video.status}</span>{dirty && <span className="tag">Chưa lưu</span>}</div>
        <div className="row">
          <button onClick={save} disabled={!!busy || !dirty}>Lưu</button>
          <button className="pri" onClick={voice} disabled={!!busy || (!dirty && !stale)}>{stale ? `Tạo giọng đọc (${stale} cảnh)` : "Tạo giọng đọc"}</button>
        </div>
      </div>
      {busy && <p className="mut">{busy}</p>}
      {err && <p className="err">{err}</p>}
      {warn.length > 0 && <div className="card"><b>Lưu ý về kịch bản:</b><ul>{warn.map((w, k) => <li key={k}>{w}</li>)}</ul></div>}

      <div className={`studio${fmt.width > fmt.height ? " wide" : ""}`}>
        <div>
          <h2 style={{ marginTop: 0 }}>Các cảnh</h2>
          <div className="scenes">
            {scenes.map((s, k) => (
              <button key={k} className="scn" aria-current={k === i} onClick={() => select(k)}>
                {k + 1}. {s.on_screen_text}
                <small>{s.narration.slice(0, 44)}{s.narration.length > 44 ? "…" : ""}</small>
                {!s.audio && <small className="stale">chưa có giọng đọc</small>}
              </button>
            ))}
          </div>
          <div className="tools">
            <button onClick={add}>+ Thêm</button><button onClick={dup}>Nhân bản</button>
            <button onClick={() => move(-1)} aria-label="Đưa lên">↑</button><button onClick={() => move(1)} aria-label="Đưa xuống">↓</button>
            <button className="bad" onClick={del}>Xóa</button>
          </div>
        </div>

        <div className="sticky">
          {script.final_video && <div className="row" style={{ marginBottom: 8 }}><button onClick={() => setView("scenes")} disabled={view === "scenes"}>Dựng từ cảnh</button><button onClick={() => setView("final")} disabled={view === "final"}>Video đã nhập</button></div>}
          {script.final_video && view === "final" ? <video src={script.final_video.url} controls playsInline style={{ width: "100%", borderRadius: 12, background: "#000" }} /> : <Player ref={player} component={Story} inputProps={{ scenes, totalFrames: total }} durationInFrames={total} fps={FPS} compositionWidth={fmt.width} compositionHeight={fmt.height} controls style={{ width: "100%", aspectRatio: `${fmt.width} / ${fmt.height}`, borderRadius: 12 }} />}
          <label className="f" htmlFor="fm">Khung hình</label>
          <select id="fm" value={ratio} onChange={(e) => setFormat(e.target.value)}>{Object.entries(FORMATS).map(([k, f]) => <option key={k} value={k}>{f.label} ({f.hint})</option>)}</select>
          <p className="mut">Tổng khoảng {Math.round(total / FPS)} giây{script.target_seconds ? ` (mục tiêu ${script.target_seconds} giây)` : ""}. Chỉnh sửa hiện ngay ở đây, giọng đọc cần bấm "Tạo giọng đọc" khi đổi lời.</p>
        </div>

        <div>
          <div className="card">
            <h2 style={{ marginTop: 0 }}>Cảnh {i + 1}</h2>
            <label className="f" htmlFor="nar">Lời đọc {!scenes[i].audio && <span className="stale">(chưa có giọng đọc)</span>}</label>
            <textarea id="nar" value={cur.narration} onChange={(e) => setScene({ narration: e.target.value })} />
            <label className="f" htmlFor="ost">Chữ trên màn hình</label>
            <input id="ost" style={{ width: "100%" }} value={cur.on_screen_text} onChange={(e) => setScene({ on_screen_text: e.target.value })} />
            <div className="row" style={{ marginTop: 12 }}>
              <select aria-label="Dáng cú" value={cur.pose} onChange={(e) => setScene({ pose: e.target.value })}>{POSES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
              <select aria-label="Nền" value={cur.theme} onChange={(e) => setScene({ theme: e.target.value })}>{THEMES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
              <select aria-label="Vị trí cú" value={cur.owl_side} onChange={(e) => setScene({ owl_side: e.target.value })}><option value="left">Cú bên trái</option><option value="right">Cú bên phải</option></select>
            </div>
            <label className="f" htmlFor="vt">Hình minh họa</label>
            <select id="vt" value={v.type} onChange={(e) => mutate((n) => { n.scenes[i].visual = structuredClone(DEFAULT_VISUAL[e.target.value]); })}>{VTYPES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
            {v.type === "icons" && <><label className="f" htmlFor="ic">Emoji, cách nhau bằng dấu cách (tối đa 4)</label><input id="ic" style={{ width: "100%" }} value={v.items.join(" ")} onChange={(e) => setVisual({ items: e.target.value.split(/\s+/).slice(0, 4) })} /></>}
            {v.type === "big_number" && <div className="row" style={{ marginTop: 10 }}><input aria-label="Số" value={v.value} onChange={(e) => setVisual({ value: e.target.value })} /><input aria-label="Chú thích" value={v.caption} onChange={(e) => setVisual({ caption: e.target.value })} /></div>}
            {v.type === "list" && <><label className="f" htmlFor="ls">Mỗi dòng một mục (2 đến 4 mục)</label><textarea id="ls" value={v.items.join("\n")} onChange={(e) => setVisual({ items: e.target.value.split("\n").slice(0, 4) })} /></>}
            {v.type === "bars" && <div style={{ marginTop: 10 }}>
              {v.items.map((b, k) => (
                <div className="row" key={k} style={{ marginBottom: 6 }}>
                  <input aria-label="Nhãn" value={b.label} onChange={(e) => mutate((n) => { n.scenes[i].visual.items[k].label = e.target.value; })} />
                  <input aria-label="Giá trị" type="number" step="any" style={{ maxWidth: 110, minWidth: 80 }} value={b.value} onChange={(e) => mutate((n) => { n.scenes[i].visual.items[k].value = parseFloat(e.target.value) || 0; })} />
                  <button className="bad" aria-label="Xóa cột" onClick={() => v.items.length > 2 && mutate((n) => { n.scenes[i].visual.items.splice(k, 1); })}>×</button>
                </div>
              ))}
              {v.items.length < 5 && <button onClick={() => mutate((n) => { n.scenes[i].visual.items.push({ label: "Mới", value: 1 }); })}>+ Thêm cột</button>}
            </div>}
          </div>

          <div className="card">
            <h2 style={{ marginTop: 0 }}>Thông tin đăng</h2>
            <label className="f" htmlFor="mt">Tiêu đề</label>
            <input id="mt" style={{ width: "100%" }} value={meta.title} onChange={(e) => setMeta({ title: e.target.value })} />
            <label className="f" htmlFor="md">Mô tả</label>
            <textarea id="md" value={meta.description} onChange={(e) => setMeta({ description: e.target.value })} />
            <label className="f" htmlFor="mh">Hashtag, cách nhau bằng dấu cách</label>
            <input id="mh" style={{ width: "100%" }} value={meta.hashtags.join(" ")} onChange={(e) => setMeta({ hashtags: e.target.value.split(/\s+/) })} />
          </div>

          <AiPanel videoId={video.id} script={script} ratio={ratio} setPrompt={setPrompt} setPrompts={setPrompts} applyClip={applyClip} removeClip={removeClip} setFinal={setFinal} defaultOpen={tab === "ai" || tab === "external"} defaultMethod={tab === "external" ? "external" : "api"} />

          <div className="card">
            <h2 style={{ marginTop: 0 }}>Xuất bản</h2>
            <p className="mut" style={{ marginTop: 0 }}>1. Kiểm chứng nội dung trước khi duyệt:</p>
            {claims.map((c, k) => <label key={k} style={{ display: "block", marginBottom: 6 }}><input type="checkbox" style={{ minWidth: 0, flex: "none" }} checked={!!ticked[k]} onChange={(e) => setTicked({ ...ticked, [k]: e.target.checked })} /> {c}</label>)}
            <div className="row" style={{ margin: "12px 0" }}>
              <button className="pri" disabled={!!busy || dirty || (stale > 0 && !script.final_video) || !allTicked || video.status === "approved"} onClick={() => setStatus("approved")}>Duyệt</button>
              <button className="bad" disabled={!!busy || video.status === "rejected"} onClick={() => setStatus("rejected")}>Từ chối</button>
              {(dirty || (stale > 0 && !script.final_video)) && <span className="mut">Cần lưu và tạo giọng đọc trước khi duyệt.</span>}
            </div>
            {script.final_video && <p><a href={script.final_video.url} download target="_blank" rel="noreferrer">Tải video đã nhập ({script.final_video.name})</a></p>}
            <p className="mut">2. Xuất video: tải gói dựng rồi chạy trên máy của bạn (cần Chrome):</p>
            <button disabled={stale > 0} onClick={download}>Tải gói dựng (.json)</button>
            <p className="mut"><code>npx remotion render src/video/index.js Story video-{video.id}.mp4 --props=video-{video.id}.json</code></p>
            <p className="mut">3. Nội dung đăng (dán lên YouTube, Facebook, TikTok):</p>
            <div className="row"><button onClick={() => copy(caption)}>Sao chép tiêu đề + mô tả + hashtag</button><button onClick={() => copy(meta.hashtags.join(" "))}>Chỉ hashtag</button></div>
            <p className="mut">Xuất MP4 ngay trên web và đăng tự động sẽ làm ở giai đoạn sau.</p>
          </div>
        </div>
      </div>
    </>
  );
}
