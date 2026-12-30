// 2D cut-out cartoon people, drawn fresh for every frame. Design space: feet at (0,0), about 700 tall.
// All angles and positions arrive ready-made and already smooth from motion.js.
import { canvas, clamp, lerp, shade, rr } from "./util.js";
const INK = "#17111c", CREAM = "#fff1d6", W = 760, H = 1000, R = Math.PI / 180;
export const PLANE = { w: W / 400, h: H / 400, foot: 60 / 400 };

export class Person {
  constructor(look, res = 1.6) {
    this.k = { skin: "#c98a55", hair: "short", hairColor: "#2a2130", top: "shirt", topColor: "#2fa7df", trim: "#ffffff", inner: "#ffffff", bottom: "pants", bottomColor: "#23253f", shoes: "#8a4b22", ...look };
    this.S = res; this.raw = canvas(W * res, H * res); this.out = canvas(W * res, H * res); this.sil = canvas(W * res / 2, H * res / 2);
  }
  draw(st) {
    const c = this.raw.getContext("2d"), k = this.k, S = this.S, f = st.flip ? -1 : 1, m = { ...st, look: st.look * f, lean: st.lean * f, sway: st.sway * f, tilt: st.tilt * f, hair: st.hair * f, dir: st.dir * f };
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W * S, H * S);
    c.setTransform(S * f * (2 - st.sq), 0, 0, S * st.sq, W * S / 2, (H - 60) * S); c.translate(0, -st.hop); c.lineCap = c.lineJoin = "round";
    this.legs(c, k, m);
    c.save(); c.translate(m.sway, st.dip - Math.sin(st.t * 2.4) * 2.2); c.translate(0, -270); c.rotate(m.lean * R); c.translate(0, 270);
    if (k.hair === "long") { c.save(); this.headPose(c, m); this.longBack(c, k, m.hair); c.restore(); }
    this.torso(c, k);
    c.save(); this.headPose(c, m); this.head(c, k, m); c.restore();
    c.translate(0, -st.lift); this.arm(c, k, -1, st.l, st.hl, st.gl); this.arm(c, k, 1, st.r, st.hr, st.gr);
    c.restore(); return this.sticker();
  }
  headPose(c, m) { c.translate(m.look * 5, m.nod - m.lift * 0.3); c.translate(0, -490); c.rotate(m.tilt * R); c.translate(0, 490); }
  sticker() { // cream die-cut border around the whole figure
    const s = this.sil.getContext("2d"), o = this.out.getContext("2d"), w = W * this.S, h = H * this.S, r = 6.9 * this.S;
    s.globalCompositeOperation = "source-over"; s.clearRect(0, 0, w, h); s.drawImage(this.raw, 0, 0, w / 2, h / 2);
    s.globalCompositeOperation = "source-in"; s.fillStyle = CREAM; s.fillRect(0, 0, w, h);
    o.clearRect(0, 0, w, h); for (let i = 0; i < 16; i++) o.drawImage(this.sil, Math.cos(i * Math.PI / 8) * r, Math.sin(i * Math.PI / 8) * r, w, h);
    o.drawImage(this.raw, 0, 0); return this.out;
  }
  legs(c, k, m) {
    const skirt = k.bottom === "skirt", hy = -272 + m.dip, swing = 54 * m.walk, feet = [-1, 1].map((s) => { const p = m.phase + (s > 0 ? Math.PI : 0); return { s, x: s * lerp(44, 20, m.walk) + m.dir * swing * Math.cos(p), y: -Math.max(0, -Math.sin(p)) * 34 * m.walk, toe: lerp(s, m.dir || s, m.walk) }; });
    for (const f of feet) {
      const ax = f.x, ay = f.y - 42, hx = f.s * 42 + m.sway;
      c.save(); c.translate(ax, f.y); c.rotate(m.dir * f.y * 0.006); c.scale(f.toe, 1); c.fillStyle = k.shoes; c.strokeStyle = INK; c.lineWidth = 9;
      c.beginPath(); c.moveTo(-27, 0); c.lineTo(56, 0); c.quadraticCurveTo(58, -36, 16, -41); c.lineTo(-27, -41); c.closePath(); c.fill(); c.stroke(); c.restore();
      if (skirt) continue;
      const [kx, ky] = knee(hx, hy, ax, ay, 118, 118, m.walk > 0.25 ? -Math.sign(m.dir) : -f.s), leg = (w, col, d = 0) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(hx + d, hy); c.quadraticCurveTo(kx * 1.04 + d, ky, ax + d, ay); c.stroke(); };
      leg(74, INK); leg(57, k.bottomColor); leg(8, shade(k.bottomColor, -0.18), 15);
    }
    if (skirt) {
      const q = m.hair * 0.5, wob = Math.cos(m.phase) * 9 * m.walk, top = -285 + m.dip, x = m.sway, p = () => { c.beginPath(); c.moveTo(-84 + x, top); c.quadraticCurveTo(-112 + x, -140, -104 + q + wob, -26); c.quadraticCurveTo(q, -8, 104 + q + wob, -26); c.quadraticCurveTo(112 + x, -140, 84 + x, top); c.closePath(); };
      p(); c.fillStyle = k.bottomColor; c.fill(); c.save(); c.clip(); c.strokeStyle = shade(k.bottomColor, -0.2); c.lineWidth = 6;
      for (const v of [-46, -8, 30, 66]) { c.beginPath(); c.moveTo(v * 0.6 + x, top); c.quadraticCurveTo(v + x, -150, v * 1.15 + q + wob, -20); c.stroke(); }
      c.strokeStyle = k.trim; c.lineWidth = 20; c.beginPath(); c.moveTo(-124 + q, -48); c.quadraticCurveTo(q, -28, 124 + q, -48); c.stroke();
      c.fillStyle = k.trim; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(-80 + (i % 5) * 40 + q * 0.6, -110 - (i > 4 ? 70 : 0), 5, 0, 7); c.fill(); }
      c.restore(); p(); c.strokeStyle = INK; c.lineWidth = 9; c.stroke();
    }
  }
  torso(c, k) {
    line(c, [[0, -505], [0, -470]], 66, INK); line(c, [[0, -505], [0, -465]], 50, shade(k.skin, -0.12));
    const long = k.top === "kurta" ? 60 : k.top === "coat" ? 74 : 0;
    const p = () => { c.beginPath(); c.moveTo(-62, -492); c.quadraticCurveTo(-104, -486, -104, -440); c.lineTo(-100 - long * 0.15, -258 + long); c.quadraticCurveTo(0, -240 + long, 100 + long * 0.15, -258 + long); c.lineTo(104, -440); c.quadraticCurveTo(104, -486, 62, -492); c.quadraticCurveTo(0, -470, -62, -492); c.closePath(); };
    p(); c.fillStyle = k.topColor; c.fill(); c.save(); c.clip();
    this.pattern(c, k);
    const T = k.top;
    if (T === "shirt" || T === "kurta") {
      c.strokeStyle = shade(k.topColor, -0.28); c.lineWidth = 5; c.beginPath(); c.moveTo(0, -480); c.lineTo(0, -200 + long); c.stroke();
      c.fillStyle = k.trim; for (let y = -450; y < -270; y += 42) { c.beginPath(); c.arc(0, y, 5.5, 0, 7); c.fill(); }
      if (T === "shirt") { c.fillStyle = shade(k.topColor, -0.1); c.strokeStyle = INK; c.lineWidth = 5; rr(c, 30, -420, 44, 46, 6); c.fill(); c.stroke(); }
      if (T === "kurta") { c.strokeStyle = k.trim; c.lineWidth = 12; c.beginPath(); c.moveTo(-120, -262 + long); c.quadraticCurveTo(0, -244 + long, 120, -262 + long); c.stroke(); }
    }
    if (T === "jacket" || T === "vest") {
      c.fillStyle = k.inner; c.beginPath(); c.moveTo(-34, -500); c.lineTo(0, -395); c.lineTo(34, -500); c.fill();
      c.strokeStyle = shade(k.topColor, -0.25); c.lineWidth = 5;
      if (T === "jacket") for (let y = -430; y < -260; y += 44) { c.beginPath(); c.moveTo(-110, y); c.quadraticCurveTo(0, y + 12, 110, y); c.stroke(); }
      c.strokeStyle = k.trim; c.lineWidth = 9; c.beginPath(); c.moveTo(-36, -500); c.lineTo(0, -395); c.lineTo(36, -500); c.moveTo(0, -395); c.lineTo(0, -230); c.stroke();
    }
    if (T === "coat") { // doctor: shirt, tie, open white coat, stethoscope
      c.fillStyle = k.inner; c.beginPath(); c.moveTo(-46, -505); c.lineTo(-26, -200); c.lineTo(26, -200); c.lineTo(46, -505); c.closePath(); c.fill(); c.fillStyle = k.trim; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(-12, -476); c.lineTo(12, -476); c.lineTo(8, -452); c.lineTo(17, -340); c.lineTo(0, -312); c.lineTo(-17, -340); c.lineTo(-8, -452); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = shade(k.topColor, -0.3); c.lineWidth = 6; for (const s of [-1, 1]) { c.fillStyle = shade(k.topColor, -0.07); c.beginPath(); c.moveTo(s * 40, -505); c.lineTo(s * 76, -430); c.lineTo(s * 50, -404); c.lineTo(s * 27, -300); c.lineTo(s * 30, -505); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(s * 27, -300); c.lineTo(s * 25, -200); c.stroke(); }
      rr(c, 44, -392, 44, 46, 6); c.fillStyle = k.topColor; c.fill(); c.stroke(); line(c, [[56, -404], [56, -372]], 6, "#1d4fd8"); line(c, [[70, -402], [70, -372]], 6, "#e3183f"); for (const s of [-1, 1]) { rr(c, s < 0 ? -90 : 38, -312, 52, 44, 6); c.stroke(); }
      c.strokeStyle = "#26304f"; c.lineWidth = 9; c.beginPath(); c.moveTo(-42, -494); c.bezierCurveTo(-58, -430, -46, -396, -18, -388); c.moveTo(42, -494); c.bezierCurveTo(58, -430, 30, -396, -18, -388); c.stroke(); c.beginPath(); c.moveTo(-18, -388); c.quadraticCurveTo(-22, -356, -34, -344); c.stroke(); dot(c, -38, -336, 15, "#c3ccd6", 5);
    }
    if (T === "hoodie") {
      c.fillStyle = shade(k.topColor, -0.15); rr(c, -52, -345, 104, 62, 20); c.fill();
      c.strokeStyle = k.trim; c.lineWidth = 6; c.beginPath(); c.moveTo(-18, -480); c.lineTo(-20, -420); c.moveTo(18, -480); c.lineTo(20, -428); c.stroke();
    }
    if (T === "overalls") {
      c.fillStyle = k.inner; c.fillRect(-120, -500, 240, 110); c.fillStyle = k.topColor; rr(c, -58, -430, 116, 90, 10); c.fill();
      line(c, [[-52, -495], [-46, -415]], 22, k.topColor); line(c, [[52, -495], [46, -415]], 22, k.topColor);
      c.fillStyle = k.trim; for (const x of [-46, 46]) { c.beginPath(); c.arc(x, -412, 9, 0, 7); c.fill(); }
    }
    if (T === "saree") {
      c.fillStyle = k.inner; c.beginPath(); c.moveTo(-110, -500); c.lineTo(20, -500); c.lineTo(-110, -330); c.fill();
      c.strokeStyle = shade(k.topColor, -0.2); c.lineWidth = 6; for (const d of [26, 58, 90]) { c.beginPath(); c.moveTo(20 + d, -500); c.quadraticCurveTo(-20 + d, -400, -110 + d * 1.2, -290 + d * 0.3); c.stroke(); }
      c.strokeStyle = k.trim; c.lineWidth = 15; c.beginPath(); c.moveTo(24, -505); c.quadraticCurveTo(-14, -410, -116, -322); c.stroke();
    }
    c.fillStyle = "rgba(20,8,30,.13)"; c.beginPath(); c.moveTo(62, -500); c.lineTo(120, -500); c.lineTo(120, -190); c.lineTo(72, -190); c.closePath(); c.fill();
    c.restore(); p(); c.strokeStyle = INK; c.lineWidth = 9; c.stroke();
  }
  pattern(c, k) {
    c.strokeStyle = c.fillStyle = k.trim; c.globalAlpha = 0.55;
    if (k.pattern === "check") { for (let i = -110; i < 110; i += 34) { c.lineWidth = 4; c.beginPath(); c.moveTo(i, -500); c.lineTo(i, -190); c.stroke(); } for (let y = -480; y < -190; y += 34) { c.beginPath(); c.moveTo(-120, y); c.lineTo(120, y); c.stroke(); } }
    if (k.pattern === "stripes") for (let y = -470; y < -190; y += 40) c.fillRect(-120, y, 240, 17);
    if (k.pattern === "dots") for (let y = -470, r = 0; y < -190; y += 30, r++) for (let x = -100; x < 110; x += 40) { c.beginPath(); c.arc(x + (r % 2) * 20, y, 5, 0, 7); c.fill(); }
    if (k.pattern === "zigzag") { c.globalAlpha = 1; c.lineWidth = 9; for (const y of [-420, -330]) { c.beginPath(); for (let i = 0; i <= 12; i++) c.lineTo(-120 + i * 20, y + (i % 2) * 20); c.stroke(); } }
    c.globalAlpha = 1;
  }
  arm(c, k, s, [a1, a2], hand, open) {
    const x0 = s * 92, y0 = -456, x1 = x0 + s * Math.sin(a1 * R) * 102, y1 = y0 + Math.cos(a1 * R) * 102, x2 = x1 + s * Math.sin(a2 * R) * 98, y2 = y1 + Math.cos(a2 * R) * 98;
    const full = k.top === "jacket" || k.top === "hoodie" || k.top === "kurta" || k.top === "coat", sleeve = k.top === "vest" || k.top === "saree" || k.top === "overalls" ? k.inner : k.topColor;
    const whole = (w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(lerp(x0, x1, 0.7), lerp(y0, y1, 0.7)); c.quadraticCurveTo(x1, y1, lerp(x1, x2, 0.34), lerp(y1, y2, 0.34)); c.lineTo(x2, y2); c.stroke(); };
    this.hand(c, k, x2, y2, Math.atan2(y2 - y1, x2 - x1), hand, s, open);
    whole(57, INK); whole(40, full ? sleeve : k.skin);
    if (full) line(c, [[lerp(x1, x2, 0.9), lerp(y1, y2, 0.9)], [x2, y2]], 40, k.top === "coat" ? k.inner : k.trim);
    else { const e = 0.66, xe = lerp(x0, x1, e), ye = lerp(y0, y1, e); line(c, [[x0, y0], [xe, ye]], 66, INK); line(c, [[x0, y0], [xe, ye]], 49, sleeve); }
    if (k.earrings) line(c, [[lerp(x1, x2, 0.8), lerp(y1, y2, 0.8)], [lerp(x1, x2, 0.86), lerp(y1, y2, 0.86)]], 46, k.trim, "butt");
  }
  hand(c, k, x, y, ang, type, s, open = 1) { // open: 0 = fingers curled in, 1 = stretched out
    c.save(); c.translate(x, y); c.rotate(ang); if (s < 0) c.scale(1, -1); c.translate(20, 0);
    const blob = (g) => { const f = ([a, b], w) => g([a, [lerp(a[0], b[0], open), lerp(a[1], b[1], open)]], w); g([[0, 0], [6, 0]], 52);
      if (type === "open") { f([[10, -13], [34, -17]], 17); f([[14, 0], [40, 0]], 17); f([[10, 13], [34, 16]], 17); f([[-4, -20], [6, -36]], 17); }
      if (type === "point") f([[10, -12], [50, -14]], 17);
      if (type === "thumb") f([[6, -14], [14, -46]], 20);
      if (type === "fist" || type === "phone") f([[0, -18], [16, -22]], 17); };
    if (type === "phone" && open > 0.05) { c.save(); c.scale(open, open); c.fillStyle = "#1b2140"; c.strokeStyle = INK; c.lineWidth = 7; rr(c, 0, -34, 92, 60, 10); c.fill(); c.stroke(); c.fillStyle = "#bfe6ff"; rr(c, 8, -26, 76, 44, 5); c.fill(); c.restore(); }
    blob((p, w) => line(c, p, w + 16, INK)); blob((p, w) => line(c, p, w, k.skin));
    if (type === "fist") { c.strokeStyle = shade(k.skin, -0.35); c.lineWidth = 4; for (const v of [-6, 6]) { c.beginPath(); c.moveTo(14, v); c.lineTo(27, v); c.stroke(); } }
    c.restore();
  }
  longBack(c, k, h) { c.fillStyle = k.hairColor; c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.moveTo(-104, -610); c.quadraticCurveTo(-138 + h * 0.4, -450, -112 + h, -388 - Math.abs(h) * 0.2); c.quadraticCurveTo(h, -366, 112 + h, -388 - Math.abs(h) * 0.2); c.quadraticCurveTo(138 + h * 0.4, -450, 104, -610); c.closePath(); c.fill(); c.stroke(); }
  head(c, k, m) {
    const L = m.look * 1.45, hc = k.hairColor, [by, bt, er, sq, cu, op, mw, sw, pu] = m.face, t = m.t, h = m.hair;
    if (k.hair === "bun") { const bx = 62 - L * 5 + h * 0.25; dot(c, bx, -742, 44, hc, 9); if (k.flowers) for (let i = 0; i < 8; i++) dot(c, bx + Math.cos(i * 0.785) * 46, -742 + Math.sin(i * 0.785) * 46, 13, "#fff6e6", 4); }
    if (["side", "short", "bun", "long"].includes(k.hair)) { c.beginPath(); c.moveTo(-104, -606); c.bezierCurveTo(-122 - L * 4, -776, 122 - L * 4, -776, 104, -606); c.closePath(); c.fillStyle = hc; c.fill(); c.strokeStyle = INK; c.lineWidth = 9; c.stroke(); }
    if (k.hair === "curly") for (const [x, y, r] of [[-92, -646, 36], [-78, -700, 40], [-30, -734, 42], [26, -736, 42], [76, -704, 40], [94, -648, 36]]) dot(c, x - L * 4 + h * 0.22 * (-y - 600) / 130, y + Math.sin(t * 3 + x) * 0.8, r, hc, 9);
    for (const s of [-1, 1]) { const ex = s * 97 - L * 5; dot(c, ex, -588, 22, k.skin, 9); dot(c, ex, -588, 8, shade(k.skin, -0.25), 0); if (k.earrings) dot(c, ex + s * 4 + h * 0.35, -554, 10, k.trim, 5); }
    const face = () => { c.beginPath(); c.moveTo(-97, -620); c.bezierCurveTo(-97, -748, 97, -748, 97, -620); c.bezierCurveTo(100, -530, 62, -487 + m.mouth * 5, 0, -487 + m.mouth * 5); c.bezierCurveTo(-62, -487 + m.mouth * 5, -100, -530, -97, -620); c.closePath(); };
    face(); c.fillStyle = k.skin; c.fill(); c.save(); c.clip();
    c.fillStyle = "rgba(60,20,20,.12)"; c.beginPath(); c.ellipse(118 + L * 8, -580, 52, 130, 0, 0, 7); c.fill();
    c.fillStyle = "rgba(255,80,70,.28)"; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 62 + L * 9, -550 - sq * 4, 20, 13, 0, 0, 7); c.fill(); }
    if (k.beard) { c.fillStyle = hc; c.beginPath(); c.moveTo(-104, -580); c.quadraticCurveTo(-60, -556, -44 + L * 6, -560); c.quadraticCurveTo(L * 6, -576, 44 + L * 6, -560); c.quadraticCurveTo(60, -556, 104, -580); c.lineTo(104, -470); c.lineTo(-104, -470); c.fill(); }
    else if (k.stubble) { c.fillStyle = "rgba(40,22,20,.4)"; for (let i = 0; i < 26; i++) { const a = 0.35 + (i % 13) / 13 * 2.45, r = 62 + (i > 12 ? 12 : 0); c.beginPath(); c.arc(Math.cos(a) * r + L * 5, -566 + Math.sin(a) * r * 0.98, 2.4, 0, 7); c.fill(); } }
    c.save(); c.translate(L * 6, 0); this.hairFront(c, k); c.restore(); c.restore(); face(); c.strokeStyle = INK; c.lineWidth = 9; c.stroke();
    this.hat(c, k);
    for (const s of [-1, 1]) { // eyes
      const x = s * 36 + L * 12, y = -602, open = clamp(1 - Math.max(m.blink, sq > 0.55 ? (sq - 0.55) / 0.3 : 0));
      if (open < 0.12) { c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); if (sq > 0.55) c.arc(x, y + 8, 21, Math.PI * 1.12, Math.PI * 1.88); else { c.moveTo(x - 20, y + 3); c.quadraticCurveTo(x, y + 9, x + 20, y + 3); } c.stroke(); }
      else {
        c.save(); c.translate(x, y); c.scale(1, open); dot(c, 0, 0, er, "#fff", 7); const px = L * 11 + Math.sin(t * 0.8) * 2, py = 2 + Math.sin(t * 1.3) * 1.5; dot(c, px, py, pu, INK, 0); dot(c, px + 5, py - 6, pu * 0.36, "#fff", 0);
        if (sq > 0.02) { c.save(); c.beginPath(); c.arc(0, 0, er, 0, 7); c.clip(); c.fillStyle = k.skin; c.strokeStyle = INK; c.lineWidth = 6; const ly = er - sq * 34; c.beginPath(); c.moveTo(-40, ly + 6); c.quadraticCurveTo(0, ly - 8, 40, ly + 6); c.lineTo(40, 50); c.lineTo(-40, 50); c.closePath(); c.fill(); c.stroke(); c.restore(); }
        if (k.earrings) { c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(s * 24, -18); c.lineTo(s * 37, -27); c.stroke(); } c.restore();
      }
      const b = -648 + by - m.mouth * 5; c.strokeStyle = k.hair === "bald" || k.hair === "topi" ? "#3a3030" : hc; c.lineWidth = 10; c.beginPath(); c.moveTo(x - 22, b + (s < 0 ? -bt : bt)); c.quadraticCurveTo(x, b - 9, x + 22, b + (s < 0 ? bt : -bt)); c.stroke();
      if (k.glasses) { c.strokeStyle = "#26304f"; c.lineWidth = 7; c.beginPath(); c.arc(x, y, 39, 0, 7); c.stroke(); }
    }
    if (k.glasses) { c.beginPath(); c.moveTo(-3 + L * 12, -604); c.lineTo(3 + L * 12, -604); c.stroke(); }
    if (k.bindi) dot(c, L * 12, -642, 7, "#d3122f", 0);
    c.strokeStyle = shade(k.skin, -0.42); c.lineWidth = 7; c.beginPath(); c.arc(L * 17, -572, 11, 0.15, Math.PI - 0.15); c.stroke();
    const o = clamp(op + m.mouth * (1 - op * 0.5)), mx = L * 14, my = -532;
    if (k.moustache) { c.save(); c.translate(mx, -o * 5); c.fillStyle = hc; c.beginPath(); c.moveTo(0, -560); c.bezierCurveTo(16, -570, 38, -556, 50, -540 + sq * -5); c.bezierCurveTo(26, -540, 10, -544, 0, -548); c.bezierCurveTo(-10, -544, -26, -540, -50, -540 + sq * -5); c.bezierCurveTo(-38, -556, -16, -570, 0, -560); c.fill(); c.restore(); }
    // mouth: one shape that bends and opens continuously
    const w = mw * (1 - o * 0.12 + (m.wide - 0.4) * 0.34 * clamp(m.mouth * 2)), cy = my - cu * 8; c.lineWidth = 7; c.strokeStyle = o < 0.09 && k.beard ? "#f0b09a" : INK;
    if (o < 0.09) { c.beginPath(); c.moveTo(mx - w, cy); c.quadraticCurveTo(mx, my + cu * 15, mx + w, cy); c.stroke(); }
    else {
      const up = my - o * 7 + cu * 4 - (cu < 0.3 ? o * 9 : 0), lo = my + 5 + cu * 7 + o * 35, mp = () => { c.beginPath(); c.moveTo(mx - w, cy); c.quadraticCurveTo(mx, up, mx + w, cy); c.bezierCurveTo(mx + w * 0.86, lo, mx + w * 0.4, lo, mx, lo); c.bezierCurveTo(mx - w * 0.4, lo, mx - w * 0.86, lo, mx - w, cy); c.closePath(); };
      mp(); c.fillStyle = "#5e1220"; c.fill(); c.save(); c.clip(); if (cu > -0.2 && mw > 20) { c.fillStyle = "#fff"; c.fillRect(mx - 44, up - 14, 88, 17 + o * 4); } c.fillStyle = "#ff7a80"; c.beginPath(); c.ellipse(mx, lo + 3, w * 0.66, 5 + o * 13, 0, 0, 7); c.fill(); c.restore(); mp(); c.stroke();
    }
    if (sw > 0.04) { const cyc = (t * 0.9) % 1, y = -660 + cyc * 60; c.save(); c.globalAlpha = clamp(sw) * (1 - cyc * cyc); c.fillStyle = "#8fdcff"; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(88, y - 20); c.quadraticCurveTo(104, y + 8, 88, y + 10); c.quadraticCurveTo(72, y + 8, 88, y - 20); c.fill(); c.stroke(); c.restore(); }
  }
  hairFront(c, k) {
    c.fillStyle = k.hairColor; const h = k.hair; c.beginPath();
    if (h === "curly") { for (const x of [-80, -42, 0, 42, 80]) { c.moveTo(x + 34, -700); c.arc(x, -700, 34, 0, 7); } }
    else if (h === "side") { c.moveTo(-110, -600); c.lineTo(-110, -730); c.lineTo(110, -730); c.lineTo(110, -600); c.quadraticCurveTo(92, -640, 70, -668); c.quadraticCurveTo(0, -652, -46, -694); c.quadraticCurveTo(-78, -660, -110, -600); }
    else if (h === "short" || h === "cap" || h === "beanie") { c.moveTo(-110, -590); c.lineTo(-110, -730); c.lineTo(110, -730); c.lineTo(110, -590); c.quadraticCurveTo(90, -660, 60, -668); c.lineTo(-60, -668); c.quadraticCurveTo(-90, -660, -110, -590); }
    else if (h === "bun" || h === "long") { c.moveTo(-110, -560); c.lineTo(-110, -730); c.lineTo(110, -730); c.lineTo(110, -560); c.quadraticCurveTo(84, -640, 0, -690); c.quadraticCurveTo(-84, -640, -110, -560); }
    else if (h === "topi" || h === "bald") { c.fillStyle = shade(k.hairColor, 0.25); c.rect(-110, -640, 20, 50); c.rect(90, -640, 20, 50); }
    c.fill();
    if (k.streak) { c.strokeStyle = k.streak; c.lineWidth = 17; c.beginPath(); c.moveTo(-6, -740); c.quadraticCurveTo(4, -690, 52, -666); c.stroke(); }
    if (h === "curly") { c.strokeStyle = shade(k.hairColor, 0.3); c.lineWidth = 5; for (const [x, y] of [[-60, -682], [-18, -694], [28, -690], [66, -678]]) { c.beginPath(); c.arc(x, y, 12, 3.4, 5.9); c.stroke(); } }
  }
  hat(c, k) {
    c.strokeStyle = INK; c.lineWidth = 9; const a = k.hatColor || "#e23b2e", b = k.hatTrim || "#fff1d6";
    if (k.hair === "beanie") { dot(c, 0, -752, 22, b, 8); c.fillStyle = a; c.beginPath(); c.moveTo(-98, -664); c.bezierCurveTo(-92, -768, 92, -768, 98, -664); c.closePath(); c.fill(); c.stroke(); c.fillStyle = b; rr(c, -106, -682, 212, 34, 15); c.fill(); c.stroke(); }
    if (k.hair === "cap") { c.fillStyle = a; c.beginPath(); c.moveTo(-98, -656); c.bezierCurveTo(-92, -758, 92, -758, 98, -656); c.closePath(); c.fill(); c.stroke(); c.fillStyle = shade(a, -0.2); rr(c, 10, -672, 132, 24, 12); c.fill(); c.stroke(); }
    if (k.hair === "topi") { c.fillStyle = b; c.beginPath(); c.moveTo(-92, -660); c.lineTo(-74, -728); c.quadraticCurveTo(0, -744, 74, -728); c.lineTo(92, -660); c.quadraticCurveTo(0, -684, -92, -660); c.fill(); c.stroke(); }
    if (k.hair === "turban") { c.fillStyle = a; c.beginPath(); c.moveTo(-108, -640); c.bezierCurveTo(-140, -780, 140, -780, 108, -640); c.quadraticCurveTo(0, -716, -108, -640); c.fill(); c.stroke(); c.lineWidth = 6; c.strokeStyle = shade(a, -0.3); for (const d of [0, 26, 50]) { c.beginPath(); c.moveTo(-104 + d * 0.3, -662 - d * 0.6); c.quadraticCurveTo(10, -748 - d * 0.1, 100 - d * 0.2, -672 - d * 0.8); c.stroke(); } }
  }
}
function line(c, pts, w, col, cap = "round") { c.lineCap = cap; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); c.lineCap = "round"; }
function dot(c, x, y, r, fill, lw) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); } }
function knee(hx, hy, fx, fy, a, b, bend) { const dx = fx - hx, dy = fy - hy, d = Math.min(Math.hypot(dx, dy), a + b - 0.01), q = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), g = Math.atan2(dy, dx) + q * bend; return [hx + Math.cos(g) * a, hy + Math.sin(g) * a]; }
