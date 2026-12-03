// Cú Khoa Học: nhân vật vẽ bằng SVG thuần, dùng chung cho Remotion và bản xem trước.
// owlSvg({ pose, mouthOpen, blink }) -> chuỗi SVG (viewBox 0 0 400 400)
export const PALETTE = { body: "#7A5230", belly: "#F1DDBB", glasses: "#24344D", beak: "#F0A23B", feet: "#E48A2B", badge: "#2BA6A0" };

// lw/rw: góc cánh (độ, quanh vai). lw dương = hất ra ngoài; rw âm = hất ra ngoài.
const POSES = {
  idle:      { lw: 10,  rw: -10,  ex: 0,  ey: 0,  r: 14, brow: 0 },
  thinking:  { lw: 10,  rw: 125,  ex: -7, ey: -9, r: 13, brow: -5 },
  pointing:  { lw: 10,  rw: -140, ex: 8,  ey: -3, r: 14, brow: 0 },
  excited:   { lw: 150, rw: -150, ex: 0,  ey: -2, r: 18, brow: -6 },
  surprised: { lw: 40,  rw: -40,  ex: 0,  ey: 0,  r: 8,  brow: -9 },
};

export function owlSvg({ pose = "idle", mouthOpen = false, blink = false } = {}) {
  const P = POSES[pose] || POSES.idle, C = PALETTE;
  const wing = (x, deg) => `<g transform="translate(${x} 235) rotate(${deg})"><ellipse cx="0" cy="48" rx="21" ry="52" fill="#5E3E22"/></g>`;
  const eye = (cx) => blink
    ? `<path d="M${cx - 30} 172 Q${cx} 186 ${cx + 30} 172" stroke="${C.glasses}" stroke-width="6" fill="none" stroke-linecap="round"/>`
    : `<circle cx="${cx}" cy="170" r="38" fill="#fff"/><circle cx="${cx + P.ex}" cy="${170 + P.ey}" r="${P.r}" fill="#1B1B1B"/><circle cx="${cx + P.ex + 5}" cy="${165 + P.ey}" r="4" fill="#fff"/>`;
  const ring = (cx) => `<circle cx="${cx}" cy="170" r="44" fill="none" stroke="${C.glasses}" stroke-width="7"/>`;
  const brow = (x1, x2, s) => `<path d="M${x1} ${118 + P.brow} L${x2} ${118 + P.brow + s}" stroke="${C.body}" stroke-width="7" stroke-linecap="round"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" role="img" aria-label="Cú Khoa Học">
  ${wing(100, P.lw)}${wing(300, P.rw)}
  <ellipse cx="160" cy="368" rx="30" ry="12" fill="${C.feet}"/><ellipse cx="240" cy="368" rx="30" ry="12" fill="${C.feet}"/>
  <path d="M104 150 L112 78 L160 118 Z M296 150 L288 78 L240 118 Z" fill="${C.body}"/>
  <ellipse cx="200" cy="235" rx="112" ry="132" fill="${C.body}"/>
  <ellipse cx="200" cy="278" rx="72" ry="86" fill="${C.belly}"/>
  <g transform="translate(200 300)" fill="none" stroke="${C.badge}" stroke-width="5">
    <ellipse rx="26" ry="10"/><ellipse rx="26" ry="10" transform="rotate(60)"/><ellipse rx="26" ry="10" transform="rotate(-60)"/>
    <circle r="4" fill="${C.badge}" stroke="none"/></g>
  ${eye(150)}${eye(250)}${ring(150)}${ring(250)}
  <path d="M194 170 L206 170" stroke="${C.glasses}" stroke-width="7"/>
  ${brow(120, 176, 4)}${brow(224, 280, -4).replace(/L(\d+) (\d+)/, "L$1 $2")}
  <path d="M184 196 L216 196 L200 228 Z" fill="${C.beak}"/>
  ${mouthOpen ? `<path d="M188 222 Q200 250 212 222 Z" fill="#B5651D"/>` : ""}
  ${pose === "thinking" || pose === "pointing" ? "" : ""}
</svg>`;
}
