import { AbsoluteFill, Audio, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig, spring } from "remotion";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { Owl } from "../character/Owl.jsx";

const { fontFamily } = loadFont("normal", { weights: ["600", "800"], subsets: ["vietnamese", "latin"] });
const THEMES = { sky: ["#CBEBF8", "#7CC4E8"], night: ["#27396B", "#0F1830"], warm: ["#FDE8C2", "#F4B976"], green: ["#D6EFD2", "#8FCB93"] };
const NAVY = "#24344D";

const Visual = ({ v, frame, fps, ink }) => {
  const pop = (d) => spring({ frame: frame - d, fps, config: { damping: 12, stiffness: 120 } });
  const col = { display: "flex", flexDirection: "column", gap: 26, width: 900 };
  if (v.type === "icons") {
    const big = v.items.length <= 2;
    return <div style={{ display: "flex", gap: 40, justifyContent: "center", flexWrap: "wrap", width: 900 }}>
      {v.items.map((e, i) => <div key={i} style={{ fontSize: big ? 300 : 200, transform: `scale(${pop(6 + i * 6)})` }}>{e}</div>)}
    </div>;
  }
  if (v.type === "big_number") {
    return <div style={{ textAlign: "center", width: 900, transform: `scale(${pop(6)})`, color: ink }}>
      <div style={{ fontSize: 190, fontWeight: 800, lineHeight: 1.05 }}>{v.value}</div>
      <div style={{ fontSize: 54, fontWeight: 600, marginTop: 24 }}>{v.caption}</div>
    </div>;
  }
  if (v.type === "list") {
    return <div style={col}>{v.items.map((t, i) => {
      const p = pop(8 + i * 10);
      return <div key={i} style={{ fontSize: 54, fontWeight: 600, background: "rgba(255,255,255,.85)", color: NAVY, borderRadius: 28, padding: "24px 36px", opacity: Math.min(1, p), transform: `translateX(${(1 - Math.min(1, p)) * -90}px)` }}>{t}</div>;
    })}</div>;
  }
  if (v.type === "bars") {
    const max = Math.max(...v.items.map((b) => b.value), 1);
    return <div style={col}>{v.items.map((b, i) => (
      <div key={i} style={{ color: ink }}>
        <div style={{ fontSize: 46, fontWeight: 600, marginBottom: 8 }}>{b.label}</div>
        <div style={{ height: 64, width: `${Math.max(4, (b.value / max) * 100 * Math.min(1, pop(8 + i * 8)))}%`, background: i === 0 ? "#2BA6A0" : "#E48A2B", borderRadius: 18 }} />
      </div>
    ))}</div>;
  }
  return null;
};

// Bố cục theo khung hình: dọc xếp chồng, ngang chia hai cột (nội dung một bên, cú và lời thoại một bên).
function layout(w, h, left) {
  if (w > h * 1.2) {
    const col = 600, gap = 60, tw = w - col - gap * 3;
    const tx = left ? col + gap * 2 : gap, ox = left ? gap : tw + gap * 2;
    return { wide: true, head: { x: tx, y: 60, w: tw, fs: 76 }, vis: { x: tx, y: 250, w: tw, h: h - 310 }, owl: { x: ox, y: 50, w: col, h: h - 100, size: 420, fs: 34 } };
  }
  const tall = h / w > 1.6, small = h <= w * 1.1, bot = tall ? 250 : 50;
  const ow = tall ? 470 : small ? 300 : 340;
  return {
    wide: false,
    head: { x: 70, y: tall ? 150 : small ? 70 : 100, w: w - 140, fs: small ? 64 : 88 },
    vis: { x: 0, y: tall ? 440 : small ? 240 : 300, w, h: tall ? 800 : small ? 440 : 560 },
    owl: { x: 30, y: h - bot - ow, w: w - 60, h: ow, size: ow, fs: small ? 32 : tall ? 38 : 36 },
  };
}

export const Scene = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps, width: w, height: h } = useVideoConfig();
  const [c1, c2] = THEMES[scene.theme] || THEMES.sky;
  const ink = scene.theme === "night" ? "#F5F1E6" : NAVY;
  const speaking = frame < scene.frames - 15;
  const mouthOpen = speaking && Math.floor(frame / 4) % 2 === 0;
  const blink = frame % 110 < 4;
  const bob = Math.sin(frame / 12) * 6;
  const left = scene.owl_side === "left";
  const L = layout(w, h, left);
  const k = Math.min(1, L.vis.h / 760, L.vis.w / 900);
  const head = Math.min(1, spring({ frame, fps, config: { damping: 14 } }));
  return (
    <AbsoluteFill style={{ background: scene.clip ? "#000" : `linear-gradient(180deg, ${c1}, ${c2})`, fontFamily }}>
      {scene.audio && <Audio src={scene.audio.startsWith("http") ? scene.audio : staticFile(scene.audio)} />}
      {scene.clip && <OffthreadVideo src={scene.clip} muted style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />}
      <div style={{ position: "absolute", top: L.head.y, left: L.head.x, width: L.head.w, textAlign: "center", fontSize: L.head.fs, fontWeight: 800, lineHeight: 1.12, color: scene.clip ? "#fff" : ink, textShadow: scene.clip ? "0 4px 24px rgba(0,0,0,.65)" : "none", opacity: head, transform: `translateY(${(1 - head) * -40}px)` }}>{scene.on_screen_text}</div>
      {!scene.clip && <div style={{ position: "absolute", top: L.vis.y, left: L.vis.x, width: L.vis.w, height: L.vis.h, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ transform: `scale(${k})` }}><Visual v={scene.visual} frame={frame} fps={fps} ink={ink} /></div>
      </div>}
      <div style={{ position: "absolute", top: L.owl.y, left: L.owl.x, width: L.owl.w, height: L.owl.h, display: "flex", flexDirection: L.wide ? "column" : left ? "row" : "row-reverse", alignItems: "center", gap: 20 }}>
        <div style={{ transform: `translateY(${bob}px)`, flex: "none" }}><Owl size={L.owl.size} pose={scene.pose} mouthOpen={mouthOpen} blink={blink} /></div>
        <div style={{ flex: 1, alignSelf: L.wide ? "stretch" : "auto", background: "#fff", color: NAVY, borderRadius: 36, padding: "28px 34px", fontSize: L.owl.fs, fontWeight: 600, lineHeight: 1.35 }}>{scene.narration}</div>
      </div>
    </AbsoluteFill>
  );
};
