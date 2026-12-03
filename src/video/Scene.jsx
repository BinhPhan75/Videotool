import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig, spring } from "remotion";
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

export const Scene = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [c1, c2] = THEMES[scene.theme] || THEMES.sky;
  const ink = scene.theme === "night" ? "#F5F1E6" : NAVY;
  const speaking = frame < scene.frames - 15;
  const mouthOpen = speaking && Math.floor(frame / 4) % 2 === 0;
  const blink = frame % 110 < 4;
  const bob = Math.sin(frame / 12) * 6;
  const left = scene.owl_side === "left";
  const head = Math.min(1, spring({ frame, fps, config: { damping: 14 } }));
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${c1}, ${c2})`, fontFamily }}>
      {scene.audio && <Audio src={scene.audio.startsWith("http") ? scene.audio : staticFile(scene.audio)} />}
      <div style={{ position: "absolute", top: 150, left: 70, right: 70, textAlign: "center", fontSize: 88, fontWeight: 800, lineHeight: 1.12, color: ink, opacity: head, transform: `translateY(${(1 - head) * -40}px)` }}>{scene.on_screen_text}</div>
      <div style={{ position: "absolute", top: 440, left: 0, right: 0, height: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Visual v={scene.visual} frame={frame} fps={fps} ink={ink} />
      </div>
      <div style={{ position: "absolute", bottom: 250, left: 30, right: 30, height: 470, display: "flex", flexDirection: left ? "row" : "row-reverse", alignItems: "center", gap: 20 }}>
        <div style={{ transform: `translateY(${bob}px)` }}><Owl size={470} pose={scene.pose} mouthOpen={mouthOpen} blink={blink} /></div>
        <div style={{ flex: 1, background: "#fff", color: NAVY, borderRadius: 36, padding: "28px 34px", fontSize: 38, fontWeight: 600, lineHeight: 1.35 }}>{scene.narration}</div>
      </div>
    </AbsoluteFill>
  );
};
