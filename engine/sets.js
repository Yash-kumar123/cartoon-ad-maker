// 3D places. Everything is built from code: no downloaded models or textures.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { canvas, rng, shade, fit, rr, FONT } from "./util.js";
const tex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; };

function paint(base, seed, kind) { // hand-painted looking surfaces
  const c = canvas(512, 512), g = c.getContext("2d"), r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  if (kind === "planks") for (let i = 0; i < 6; i++) { const y = i * 85.33; g.fillStyle = shade(base, r() * 0.3 - 0.18); g.fillRect(0, y, 512, 85); g.strokeStyle = shade(base, -0.35); for (let j = 0; j < 5; j++) { g.globalAlpha = 0.35; g.lineWidth = 1 + r() * 3; const yy = y + 10 + r() * 65; g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(170, yy + r() * 14 - 7, 340, yy + r() * 14 - 7, 512, yy); g.stroke(); } g.globalAlpha = 1; g.fillStyle = shade(base, -0.62); g.fillRect(0, y, 512, 5); g.fillRect(((i * 197) % 512), y, 5, 85); }
  if (kind === "tiles") for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = shade(base, -0.22); g.fillRect(x * 128, y * 128, 128, 128); g.fillStyle = shade(base, ((x * 5 + y * 3) % 4) * 0.07 - 0.05); rr(g, x * 128 + 3, y * 128 + 3, 122, 122, 7); g.fill(); g.fillStyle = "rgba(255,255,255,.22)"; g.fillRect(x * 128 + 10, y * 128 + 8, 104, 6); }
  if (kind === "bricks") for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { const o = (y % 2) * 64; g.fillStyle = shade(base, -0.55); g.fillRect(x * 128 + o, y * 64, 128, 64); g.fillStyle = shade(base, ((x * 7 + y * 13 + 70) % 11) / 11 * 0.36 - 0.2); rr(g, x * 128 + o + 4, y * 64 + 4, 120, 56, 9); g.fill(); g.fillStyle = "rgba(255,255,255,.10)"; g.fillRect(x * 128 + o + 10, y * 64 + 8, 106, 5); }
  for (let i = 0; i < 260; i++) { const x = r() * 512, y = r() * 512, q = 14 + r() * 60; g.fillStyle = r() > 0.5 ? "rgba(255,255,255,.045)" : "rgba(10,0,30,.06)"; g.beginPath(); g.ellipse(x, y, q, q * 0.5, r() * 3, 0, 7); g.fill(); }
  return c;
}
const M = (color, kind, rx, ry, seed = 3) => new THREE.MeshStandardMaterial({ roughness: 0.86, map: tex(paint(color, seed, kind), rx, ry) });
const flat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
const glow = (color, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });
function add(g, geo, mat, x, y, z, o = {}) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (o.r) m.rotation.set(...o.r); m.castShadow = o.cast !== false; m.receiveShadow = true; g.add(m); return m; }
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), ball = (r) => new THREE.SphereGeometry(r, 18, 14), cyl = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 20);
let TICKS = []; const live = (fn) => TICKS.push(fn); // everything that moves by itself: fn(time, dayness)
const hang = (g, x, y, z) => { const p = new THREE.Group(); p.position.set(x, y, z); g.add(p); return p; };
const mats = {}, C = (c) => (mats[c] ||= flat(c));
const PAL = ["#e8432e", "#ffc42e", "#2f7de0", "#25a567", "#f2792b", "#d43f8d", "#7a4bd0", "#f6ead2", "#1fb5b0"];

// ---------- small products for the shelves ----------
const PRODUCTS = {
  sweets(g, r, x, y, z) { const k = r();
    if (k < 0.5) { const col = C(["#ffb01f", "#f08a1c", "#f5d9a8", "#d9531e"][Math.floor(r() * 4)]); add(g, cyl(0.17, 0.13, 0.04), C("#d9dde6"), x, y + 0.02, z); for (const [n, h, s] of [[6, 0.085, 0.1], [3, 0.17, 0.055], [1, 0.25, 0]]) for (let i = 0; i < n; i++) add(g, ball(0.058), col, x + Math.cos(i / n * 6.28) * s, y + h, z + Math.sin(i / n * 6.28) * s); }
    else if (k < 0.75) { const c = PAL[Math.floor(r() * 9)]; for (let i = 0; i < 3; i++) { add(g, box(0.3, 0.085, 0.22), C(c), x, y + 0.045 + i * 0.09, z, { r: [0, r() * 0.2 - 0.1, 0] }); add(g, box(0.05, 0.088, 0.225), C("#ffe08a"), x, y + 0.046 + i * 0.09, z); } }
    else { add(g, box(0.34, 0.03, 0.24), C("#d9dde6"), x, y + 0.015, z); for (let i = 0; i < 9; i++) add(g, box(0.075, 0.06, 0.055), C(["#f7f0e0", "#8fd07a", "#ff9db5"][i % 3]), x - 0.1 + (i % 3) * 0.1, y + 0.06, z - 0.07 + Math.floor(i / 3) * 0.07); } },
  clothes(g, r, x, y, z) { for (let i = 0; i < 4; i++) add(g, new RoundedBoxGeometry(0.32, 0.075, 0.24, 2, 0.03), C(PAL[Math.floor(r() * 9)]), x, y + 0.04 + i * 0.078, z); },
  toys(g, r, x, y, z) { const k = r(), c = C(PAL[Math.floor(r() * 9)]), d = C(PAL[Math.floor(r() * 9)]);
    if (k < 0.3) { add(g, ball(0.12), c, x, y + 0.12, z); add(g, new THREE.TorusGeometry(0.121, 0.022, 8, 24), d, x, y + 0.12, z, { r: [0.4, 0, 0] }); }
    else if (k < 0.65) { const b = C("#a9672f"); add(g, ball(0.1), b, x, y + 0.1, z); add(g, ball(0.078), b, x, y + 0.24, z + 0.01); for (const s of [-1, 1]) { add(g, ball(0.032), b, x + s * 0.06, y + 0.31, z); add(g, ball(0.045), C("#c98a4a"), x + s * 0.08, y + 0.05, z + 0.08); } }
    else { add(g, box(0.28, 0.1, 0.14), c, x, y + 0.09, z); add(g, box(0.1, 0.1, 0.13), d, x + 0.08, y + 0.18, z); for (const s of [-1, 1]) add(g, cyl(0.042, 0.042, 0.17), C("#26222e"), x + s * 0.09, y + 0.042, z, { r: [Math.PI / 2, 0, 0] }); } },
  grocery(g, r, x, y, z) { const k = r(), c = C(PAL[Math.floor(r() * 9)]);
    if (k < 0.4) { add(g, cyl(0.08, 0.08, 0.2), c, x - 0.08, y + 0.1, z); add(g, cyl(0.082, 0.082, 0.03), C("#e9e2d0"), x - 0.08, y + 0.21, z); add(g, cyl(0.075, 0.075, 0.17), C(PAL[Math.floor(r() * 9)]), x + 0.1, y + 0.085, z); }
    else if (k < 0.75) for (let i = 0; i < 3; i++) add(g, box(0.1, 0.26 + (i % 2) * 0.05, 0.13), C(PAL[Math.floor(r() * 9)]), x - 0.115 + i * 0.115, y + 0.14, z);
    else { add(g, new RoundedBoxGeometry(0.28, 0.27, 0.18, 3, 0.06), C("#d8b27a"), x, y + 0.135, z); add(g, box(0.16, 0.1, 0.19), c, x, y + 0.13, z); } },
  crockery(g, r, x, y, z) { const k = r(), c = C(["#2f66d0", "#1fa89a", "#ffc42e", "#f6f1e6", "#d9453a"][Math.floor(r() * 5)]);
    if (k < 0.4) { add(g, cyl(0.15, 0.15, 0.02), C("#f6f1e6"), x, y + 0.16, z - 0.05, { r: [1.35, 0, 0] }); add(g, cyl(0.1, 0.1, 0.025), c, x, y + 0.16, z - 0.045, { r: [1.35, 0, 0] }); }
    else if (k < 0.7) { add(g, ball(0.11), c, x, y + 0.11, z); add(g, ball(0.025), C("#ffe08a"), x, y + 0.235, z); add(g, cyl(0.016, 0.026, 0.14), c, x + 0.13, y + 0.15, z, { r: [0, 0, -0.8] }); }
    else for (let i = 0; i < 4; i++) add(g, cyl(0.13, 0.09, 0.045), i % 2 ? c : C("#f6f1e6"), x, y + 0.03 + i * 0.045, z); },
  furniture(g, r, x, y, z) { const k = r(), w = C(["#a9672f", "#8a4a24", "#c98a4a"][Math.floor(r() * 3)]), c = C(PAL[Math.floor(r() * 9)]);
    if (k < 0.45) { add(g, box(0.2, 0.03, 0.18), c, x, y + 0.14, z); add(g, box(0.2, 0.2, 0.025), w, x, y + 0.25, z - 0.08); for (const a of [-1, 1]) for (const b of [-1, 1]) add(g, box(0.025, 0.14, 0.025), w, x + a * 0.085, y + 0.07, z + b * 0.075); }
    else if (k < 0.7) { add(g, cyl(0.16, 0.16, 0.03), w, x, y + 0.2, z); add(g, cyl(0.025, 0.07, 0.19), w, x, y + 0.095, z); add(g, ball(0.045), c, x, y + 0.255, z); }
    else if (k < 0.85) { add(g, cyl(0.02, 0.06, 0.18), w, x, y + 0.09, z); add(g, cyl(0.06, 0.12, 0.13), glow("#ffd08a", 1.2), x, y + 0.24, z); }
    else { add(g, new RoundedBoxGeometry(0.32, 0.11, 0.18, 2, 0.03), c, x, y + 0.08, z); add(g, new RoundedBoxGeometry(0.32, 0.17, 0.06, 2, 0.03), c, x, y + 0.17, z - 0.08); } },
  gadgets(g, r, x, y, z) { const k = r(), c = C(PAL[Math.floor(r() * 9)]);
    if (k < 0.5) for (let i = 0; i < 2; i++) { add(g, new RoundedBoxGeometry(0.12, 0.24, 0.02, 2, 0.01), C("#20233a"), x - 0.08 + i * 0.16, y + 0.12, z, { r: [-0.15, 0, 0] }); add(g, box(0.1, 0.2, 0.022), glow(PAL[Math.floor(r() * 9)], 0.9), x - 0.08 + i * 0.16, y + 0.12, z + 0.002, { r: [-0.15, 0, 0] }); }
    else if (k < 0.8) { add(g, box(0.26, 0.16, 0.16), c, x, y + 0.08, z); add(g, cyl(0.05, 0.05, 0.02), C("#26222e"), x, y + 0.08, z + 0.085, { r: [Math.PI / 2, 0, 0] }); }
    else { add(g, new THREE.TorusGeometry(0.095, 0.02, 8, 24, Math.PI), c, x, y + 0.13, z); for (const s of [-1, 1]) add(g, cyl(0.05, 0.05, 0.04), c, x + s * 0.095, y + 0.09, z, { r: [0, 0, Math.PI / 2] }); } },
};

function signTex(s) {
  const c = canvas(1536, 352), g = c.getContext("2d"); g.drawImage(paint(s.signColor, 5), 0, 0, 1536, 352);
  g.strokeStyle = s.signText; g.lineWidth = 7; rr(g, 20, 20, 1496, 312, 12); g.stroke(); g.lineWidth = 3; rr(g, 34, 34, 1468, 284, 8); g.stroke();
  g.textAlign = "center"; g.textBaseline = "middle"; fit(g, s.name, 900, 176, 1130);
  const y = s.line ? 148 : 180; g.lineJoin = "round"; g.fillStyle = "rgba(0,0,0,.45)"; g.fillText(s.name, 776, y + 9); g.fillStyle = s.signText; g.fillText(s.name, 768, y);
  if (s.line) { fit(g, s.line, 700, 60, 1080); g.fillStyle = "#fff6e0"; g.fillText(s.line, 768, 272); }
  return tex(c);
}
function awning(g, cols, w, y, z) { // scalloped striped cloth
  const n = 11, sw = w / n;
  for (let i = 0; i < n; i++) { const m = M(cols[i % 2], "", 0.3, 0.5, i), x = -w / 2 + sw * (i + 0.5); m.side = THREE.DoubleSide;
    add(g, box(sw, 0.03, 0.95), m, x, y, z, { r: [0.5, 0, 0] });
    const sh = new THREE.Shape(); sh.moveTo(-sw / 2, 0); sh.lineTo(-sw / 2, -0.12); sh.absarc(0, -0.12, sw / 2, Math.PI, 0, false); sh.lineTo(sw / 2, 0);
    const fl = add(g, new THREE.ExtrudeGeometry(sh, { depth: 0.025, bevelEnabled: false }), flat(cols[i % 2]), x, y - 0.22, z + 0.41); live((t) => { fl.rotation.x = 0.1 * Math.sin(t * 2.6 - i * 0.65) + 0.05 * Math.sin(t * 5.3 + i); }); }
}
function bulbs(g, x0, x1, y, z, n, sag = 0.18) { const w = glow("#ffd9a0", 2.6), cols = ["#ffd38a", "#ff9d7a", "#9ff0c0", "#ffd38a"];
  for (let i = 0; i <= n; i++) { const u = i / n, by = y - Math.sin(u * Math.PI) * sag; const b = add(g, ball(0.035), i % 2 ? w : glow(cols[i % 4], 2), x0 + (x1 - x0) * u, by, z, { cast: false }); live((t) => { b.scale.setScalar(1 + 0.32 * Math.sin(t * 3.6 + i * 1.9)); b.position.y = by + 0.02 * Math.sin(t * 1.7 + u * 5); }); } }
function bunting(g, x0, x1, y, z, n) { for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, s = new THREE.Shape(); s.moveTo(-0.11, 0); s.lineTo(0.11, 0); s.lineTo(0, -0.24); const m = flat(PAL[i % 7]); m.side = THREE.DoubleSide; const f = add(g, new THREE.ShapeGeometry(s), m, x0 + (x1 - x0) * u, y - Math.sin(u * Math.PI) * 0.28, z); live((t) => { f.rotation.x = 0.35 * Math.sin(t * 3.1 - i * 0.7); f.rotation.z = 0.12 * Math.sin(t * 2.2 - i * 0.5); }); } }
function tree(g, x, z, h, seed) { const r = rng(seed); add(g, cyl(0.07, 0.13, h), M("#6b4028", "", 1, 1), x, h / 2, z); const p = hang(g, x, h * 0.8, z); live((t) => { p.rotation.z = 0.035 * Math.sin(t * 1.25 + seed) + 0.015 * Math.sin(t * 3.1 + seed * 2); p.rotation.x = 0.02 * Math.sin(t * 1.6 + seed); });
  const ms = ["#2f8f45", "#3aa552", "#247a3c"].map((c) => flat(c, { flatShading: true })); for (let i = 0; i < 52; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 0.78; add(p, new THREE.IcosahedronGeometry(0.17 + r() * 0.17, 0), ms[i % 3], Math.cos(a) * q, h * 0.2 + r() * 1.05, Math.sin(a) * q * 0.7, { r: [r() * 3, r() * 3, 0] }); } }
function windowBox(g, x, y, z, lit) { add(g, box(0.72, 0.95, 0.08), M("#5a2f22", "planks", 0.5, 0.5), x, y, z); const p = add(g, box(0.56, 0.78, 0.09), lit ? glow("#ffca5e", 1.35) : flat("#33415f"), x, y, z + 0.005, { cast: false }); p.userData.window = true; add(g, box(0.04, 0.78, 0.1), C("#4a271d"), x, y, z + 0.01); add(g, box(0.56, 0.04, 0.1), C("#4a271d"), x, y, z + 0.01); }
function skyline(g, z, seed) { const r = rng(seed); for (let i = 0; i < 9; i++) { const w = 1.3 + r() * 1.2, h = 3.2 + r() * 3.4, x = -8 + i * 2, zz = z - r(); add(g, box(w, h, 1), M(["#d98fa0", "#7fb0d8", "#e8b27a", "#86c7b4"][i % 4], "", 1, 1, i), x, h / 2, zz); for (let j = 0; j < 10; j++) if (r() > 0.3) add(g, box(0.26, 0.36, 0.05), r() > 0.5 ? glow("#ffc766", 1.1) : C("#3b4260"), x - w / 4 + (j % 2) * w / 2, h - 0.5 - Math.floor(j / 2) * 0.62, zz + 0.52, { cast: false }); add(g, cyl(0.22, 0.22, 0.36), C("#2b2b38"), x + 0.2, h + 0.18, z); } }
const ground = (g, col) => { const m = add(g, new THREE.PlaneGeometry(26, 16), M(col, "bricks", 9, 7), 0, 0, 3, { r: [-Math.PI / 2, 0, 0] }); m.castShadow = false; };

function codeTex(seed) { const c = canvas(256, 512), g = c.getContext("2d"), r = rng(seed); g.fillStyle = "#0d2340"; g.fillRect(0, 0, 256, 512); for (let y = 10; y < 510; y += 22) { let x = 14 + Math.floor(r() * 3) * 20; while (x < 210) { const w = 14 + r() * 50; g.fillStyle = ["#5fd0f0", "#7be495", "#ffd166", "#f78fb3"][Math.floor(r() * 4)]; g.fillRect(x, y, w, 10); x += w + 10; if (r() > 0.6) break; } } const t = tex(c); t.repeat.set(1, 0.4); return t; }
let round; const dot = () => { if (round) return round; const c = canvas(64, 64), g = c.getContext("2d"), l = g.createRadialGradient(32, 32, 14, 32, 32, 31); l.addColorStop(0, "#fff"); l.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = l; g.fillRect(0, 0, 64, 64); return (round = tex(c)); }; // stars and dust are round
function skyLife(g) { // clouds and birds by day, stars by night
  const c = canvas(256, 128), k = c.getContext("2d"); k.fillStyle = "#fff"; for (const [x, y, r] of [[70, 78, 34], [112, 58, 44], [160, 70, 38], [196, 84, 26]]) { k.beginPath(); k.arc(x, y, r, 0, 7); k.fill(); } k.fillRect(60, 84, 150, 28); const map = tex(c);
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })); m.position.set(0, 6.4 + (i % 3) * 1.25, -13); m.scale.setScalar(0.7 + (i % 2) * 0.45); g.add(m); live((t, d) => { m.position.x = ((i * 4.1 + t * (0.28 + (i % 3) * 0.1)) % 20) - 10; m.material.opacity = 0.9 * d; m.visible = d > 0.02; }); }
  const bm = new THREE.MeshBasicMaterial({ color: "#3a3348", side: THREE.DoubleSide }); for (let i = 0; i < 4; i++) { const b = hang(g, 0, 6, -9), w = [-1, 1].map((s) => { const p = hang(b, 0, 0, 0), m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.09).translate(s * 0.17, 0, 0), bm); p.add(m); return [p, s]; }); live((t, d) => { b.visible = d > 0.6; b.position.set(((t * 0.9 + i * 0.7) % 13) - 6.5, 5.7 + (i % 2) * 0.42 + Math.sin(t * 1.3 + i) * 0.16, -8); for (const [p, s] of w) p.rotation.z = s * (0.25 + 0.55 * Math.sin(t * 11 + i)); }); }
  const r = rng(8), pos = new Float32Array(210); for (let i = 0; i < 70; i++) { pos[i * 3] = r() * 18 - 9; pos[i * 3 + 1] = 5.6 + r() * 5; pos[i * 3 + 2] = -13.5; } const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); const sm = new THREE.PointsMaterial({ map: dot(), color: "#fff3cf", size: 0.085, transparent: true, depthWrite: false }); g.add(new THREE.Points(sg, sm)); live((t, d) => { sm.opacity = (1 - d) * (0.8 + 0.2 * Math.sin(t * 3)); });
}
function rickshaw(g) { // an auto-rickshaw that keeps driving past
  const a = hang(g, 0, 0, -1.25), y = flat("#ffc42e"), n = flat("#1f8a4c"), k = C("#1d1a26"), wheels = [];
  add(a, new RoundedBoxGeometry(1.25, 0.42, 0.72, 3, 0.08), n, 0, 0.46, 0); add(a, new RoundedBoxGeometry(1.02, 0.16, 0.76, 3, 0.07), y, -0.06, 1.24, 0); for (const x of [-0.52, 0.38]) add(a, box(0.06, 0.6, 0.7), y, x, 0.94, 0); add(a, box(0.36, 0.5, 0.05), flat("#8a4a24"), -0.3, 0.82, -0.1); add(a, new RoundedBoxGeometry(0.34, 0.34, 0.5, 3, 0.1), y, 0.62, 0.58, 0); add(a, ball(0.07), glow("#fff2c0", 2), 0.8, 0.6, 0.12, { cast: false });
  add(a, ball(0.13), C("#b9774a"), 0.16, 1, 0.05); add(a, new RoundedBoxGeometry(0.24, 0.32, 0.26, 2, 0.06), C("#d8b27a"), 0.14, 0.74, 0.05);
  for (const [x, z] of [[-0.42, 0.36], [0.58, 0.3]]) { const w = hang(a, x, 0.2, z); add(w, cyl(0.2, 0.2, 0.09), k, 0, 0, 0, { r: [Math.PI / 2, 0, 0] }); add(w, box(0.3, 0.05, 0.1), C("#d9dde6"), 0, 0, 0.01); wheels.push(w); }
  live((t) => { const x = ((t * 1.55 + 3.2) % 15) - 7.5; a.position.x = x; a.position.y = 0.02 * Math.abs(Math.sin(t * 13)); a.rotation.z = 0.012 * Math.sin(t * 9); for (const w of wheels) w.rotation.z = -x / 0.2; });
}
function motes(g, n, z0, z1) { // floating dust in the warm light
  const r = rng(21), pos = new Float32Array(n * 3), s = Array.from({ length: n }, () => [r() * 5 - 2.5, r() * 4, z0 + r() * (z1 - z0), r() * 6]), b = new THREE.BufferGeometry(); b.setAttribute("position", new THREE.BufferAttribute(pos, 3)); const m = new THREE.PointsMaterial({ map: dot(), color: new THREE.Color("#ffd9a0").multiplyScalar(1.6), size: 0.036, transparent: true, depthWrite: false }); const p = new THREE.Points(b, m); p.frustumCulled = false; g.add(p);
  live((t, d) => { s.forEach(([x, y, z, q], i) => { pos[i * 3] = x + 0.3 * Math.sin(t * 0.5 + q); pos[i * 3 + 1] = (y + t * (0.09 + (i % 5) * 0.025)) % 4; pos[i * 3 + 2] = z + 0.2 * Math.cos(t * 0.4 + q); }); b.attributes.position.needsUpdate = true; m.opacity = 0.55 - 0.3 * d; });
}

// ---------- the four places ----------
function shop(s) {
  const g = new THREE.Group(), r = rng(11), wood = M("#a3401f", "planks", 1.4, 0.35), wall = M(s.wall, "", 2, 2);
  ground(g, "#a2563a"); add(g, box(7, 0.16, 1.1), M("#b59a86", "", 3, 0.6), 0, 0.08, 0.55);
  add(g, box(4.6, 2.9, 0.1), wall, 0, 1.45, -1.7); add(g, box(4.6, 0.12, 2), wood, 0, 0.16, -0.75); for (const x of [-2.2, 2.2]) { add(g, box(0.1, 2.9, 1.8), wall, x, 1.45, -0.8); add(g, box(0.2, 2.95, 0.2), M("#c8371f", "planks", 0.3, 1), x, 1.47, 0.1); }
  const make = PRODUCTS[s.sells] || PRODUCTS.sweets;
  for (let i = 0; i < 4; i++) { const y = 0.95 + i * 0.47; add(g, box(4.3, 0.055, 0.42), wood, 0, y, -1.42); for (let x = -1.95; x <= 1.96; x += 0.39) make(g, r, x, y + 0.03, -1.4 + r() * 0.05); for (const sx of [-1, 1]) { add(g, box(0.4, 0.055, 1.2), wood, sx * 1.95, y, -0.8); for (let z = -1.05; z < -0.2; z += 0.4) make(g, r, sx * 1.95, y + 0.03, z); } }
  add(g, box(2.7, 0.72, 0.5), M("#c62f22", "planks", 1.4, 0.6), 0, 0.56, -0.55); add(g, box(2.85, 0.07, 0.62), wood, 0, 0.95, -0.55); for (const x of [-0.88, 0, 0.88]) { add(g, box(0.68, 0.46, 0.03), C("#f0b740"), x, 0.55, -0.29); add(g, box(0.56, 0.35, 0.035), C("#8f1c18"), x, 0.55, -0.285); }
  for (const x of [-1.05, -0.55, 0.55, 1.05]) make(g, r, x, 0.99, -0.55);
  add(g, box(4.8, 0.14, 2.1), M("#e6cfa0", "planks", 1.5, 1), 0, 2.86, -0.75); awning(g, s.awning, 4.7, 2.72, 0.5);
  add(g, box(4.75, 1.06, 0.14), M("#5d2a1a", "planks", 1.4, 0.4), 0, 3.4, 0.28); const sg = add(g, box(4.45, 0.92, 0.06), [0, 0, 0, 0, 1, 0].map((f) => (f ? new THREE.MeshStandardMaterial({ map: signTex(s), roughness: 0.8 }) : C("#5d2a1a"))), 0, 3.4, 0.37); sg.castShadow = false;
  add(g, box(5, 3, 0.3), M("#b5654a", "bricks", 2.4, 1.6), 0, 5.4, 0.02); add(g, box(5.1, 0.12, 0.9), wood, 0, 4.05, 0.4); for (let i = 0; i < 17; i++) add(g, box(0.17, 0.5, 0.05), M(["#e0582a", "#f0a030"][i % 2], "", 0.3, 0.5, i), -2.3 + i * 0.29, 4.36, 0.8); windowBox(g, -1.1, 5.15, 0.2, true); windowBox(g, 1.1, 5.15, 0.2, true);
  for (const x of [-4.4, 4.4]) add(g, box(4, 7, 0.4), M(x < 0 ? "#2b8c83" : "#8f6a9a", "bricks", 2, 3.5), x, 3.5, -0.2); tree(g, 3.3, 0.9, 2.3, 5); tree(g, -3.4, 0.8, 2.5, 8);
  bulbs(g, -2.3, 2.3, 2.5, 0.98, 16); for (const x of [-1.2, 0, 1.2]) { const p = hang(g, x, 2.9, -0.6); add(p, ball(0.13), glow("#ffe0ae", 1.7), 0, -0.4, 0, { cast: false }); add(p, cyl(0.008, 0.008, 0.3), C("#222222"), 0, -0.15, 0); live((t) => { p.rotation.z = 0.13 * Math.sin(t * 1.9 + x * 2); p.rotation.x = 0.06 * Math.sin(t * 1.4 + x); }); }
  for (const x of [-1.95, 1.95]) { add(g, box(0.55, 0.5, 0.5), M("#b8402a", "planks", 0.4, 0.5), x, 0.42, 0.5); make(g, r, x, 0.68, 0.5); }
  motes(g, 60, -0.6, 2.6); return { g, warm: [[0, 2.45, -0.3, 9], [0, 2.9, 2.1, 5], [0, 4.7, 1.6, 7]] };
}
function street() {
  const g = new THREE.Group(); ground(g, "#8f5f45"); add(g, box(8, 0.18, 1.5), M("#a8968c", "", 3, 0.6), 0, 0.09, -0.1);
  add(g, box(14, 1.25, 0.2), M("#a4564e", "bricks", 6, 0.7), 0, 0.62, -2.4); skyline(g, -7, 4); tree(g, -2.25, -1.95, 1.8, 3); tree(g, 2.35, -1.95, 2, 9); tree(g, -4.2, -2, 2, 14); tree(g, 4.4, -2, 2.1, 21); skyLife(g); rickshaw(g);
  for (const x of [-1.75, 1.8]) { add(g, box(0.62, 0.6, 0.55), M("#c23a28", "planks", 0.5, 0.6), x, 0.48, -0.35); add(g, ball(0.24), flat("#3aa552", { flatShading: true }), x, 0.95, -0.35); }
  bulbs(g, -4, 4, 4.7, -0.6, 22, 0.35); bunting(g, -3.6, 3.6, 4.5, -0.3, 20);
  motes(g, 40, -0.6, 2.6); return { g, warm: [[-1.9, 2.6, 1.6, 5], [1.9, 2.6, 1.6, 5]] };
}
function office() {
  const g = new THREE.Group(), w = M("#3558c9", "", 3, 2); ground(g, "#5b6b8c"); add(g, box(9, 6, 0.1), w, 0, 3, -1.8); add(g, box(3.8, 0.75, 0.7), M("#8fa3c9", "", 2, 1), 0, 0.42, -0.1); add(g, box(4, 0.08, 0.85), M("#a3501f", "planks", 1.4, 0.4), 0, 0.84, -0.1);
  for (const x of [-1.35, 1.35]) { add(g, box(0.8, 0.52, 0.05), C("#1a2036"), x, 1.28, -0.15, { r: [0, -x * 0.25, 0] }); { const code = codeTex(x > 0 ? 5 : 2); add(g, box(0.72, 0.44, 0.06), new THREE.MeshBasicMaterial({ map: code }), x, 1.28, -0.14, { r: [0, -x * 0.25, 0] }); live((t) => { code.offset.y = -t * 0.14 * (x > 0 ? 1 : 0.7); }); } add(g, cyl(0.04, 0.09, 0.2), C("#1a2036"), x, 0.96, -0.15); }
  add(g, new RoundedBoxGeometry(1.5, 0.42, 0.3, 3, 0.08), C("#e8edf5"), 0, 3.5, -1.6); add(g, box(6, 0.05, 0.05), glow("#bfe0ff", 1.8), 0, 4.1, -1.7, { cast: false });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { add(g, box(0.9, 0.05, 0.3), M("#8a4a24", "planks", 0.5, 0.3), s * 1.75, 1.9 + i * 0.6, -1.6); for (let j = 0; j < 5; j++) add(g, box(0.09, 0.3 + (j % 3) * 0.05, 0.2), C(PAL[(i * 3 + j) % 9]), s * 1.75 - 0.3 + j * 0.12, 2.08 + i * 0.6, -1.6); }
  return { g, warm: [[0, 3.4, 1.8, 9]] };
}
function room() {
  const g = new THREE.Group(); ground(g, "#7a4a3a"); add(g, box(9, 6, 0.1), M("#3c4a9e", "", 3, 2), 0, 3, -1.8); windowBox(g, 1, 2.7, -1.72, false); add(g, box(1.9, 0.4, 0.8), M("#1f8a8f", "", 1, 1), -0.9, 0.42, -1); add(g, box(1.9, 0.75, 0.25), M("#1f8a8f", "", 1, 1), -0.9, 0.85, -1.35); add(g, new RoundedBoxGeometry(0.45, 0.4, 0.16, 3, 0.07), C("#f0a030"), -1.3, 0.8, -1.05, { r: [-0.2, 0, 0.1] });
  add(g, box(0.7, 0.55, 0.5), M("#a3501f", "planks", 0.5, 0.5), 1.1, 0.3, -1.1); add(g, cyl(0.03, 0.05, 0.4), C("#f0b740"), 1.1, 0.78, -1.1); add(g, cyl(0.12, 0.22, 0.26), glow("#ffd08a", 1.7), 1.1, 1.08, -1.1, { cast: false });
  add(g, box(0.6, 0.75, 0.03), C("#f6ead2"), -1.1, 2.7, -1.72); add(g, box(0.6, 0.17, 0.035), C("#d9302a"), -1.1, 3, -1.72); bulbs(g, -2.4, 2.4, 3.9, -1.6, 14);
  return { g, warm: [[1.1, 1.3, -0.3, 5], [0, 3.2, 2, 5]] };
}
const face = (w, h, draw) => { const c = canvas(w, h); draw(c.getContext("2d"), w, h); return new THREE.MeshStandardMaterial({ map: tex(c), roughness: 0.8 }); };
function clinic(s) { // a doctor's clinic: desk, bed, medicine cabinet, fan, clock
  const g = new THREE.Group(), white = flat("#fbffff", { emissive: "#8fa5a8", emissiveIntensity: 0.22 }), steel = flat("#c3ccd6", { roughness: 0.4 }), teal = M("#26a295", "", 1, 1), wood = M("#b8743a", "planks", 1, 0.3), red = glow("#ff3b4e", 1.15);
  const fl = add(g, new THREE.PlaneGeometry(26, 16), M("#eef8fb", "tiles", 8, 5), 0, 0, 3, { r: [-Math.PI / 2, 0, 0] }); fl.castShadow = false;
  add(g, box(11, 6.6, 0.1), flat("#d9f1ff", { emissive: "#7fb4d6", emissiveIntensity: 0.34 }), 0, 3.3, -1.8); add(g, box(11, 1.2, 0.05), M("#6fe0d0", "tiles", 7, 0.8), 0, 0.6, -1.73); add(g, box(11, 0.08, 0.1), white, 0, 1.24, -1.71); add(g, box(11, 0.1, 0.1), white, 0, 4.25, -1.71);
  add(g, box(2.72, 0.66, 0.08), white, 0, 3.18, -1.7); const sg = add(g, box(2.6, 0.56, 0.06), [0, 0, 0, 0, 1, 0].map((f) => (f ? new THREE.MeshStandardMaterial({ map: signTex(s), roughness: 0.7 }) : white)), 0, 3.18, -1.65); sg.castShadow = false;
  const cr = hang(g, 0, 3.8, -1.68); add(cr, box(0.42, 0.14, 0.05), red, 0, 0, 0, { cast: false }); add(cr, box(0.14, 0.42, 0.05), red, 0, 0, 0, { cast: false }); live((t) => cr.scale.setScalar(1 + 0.06 * Math.max(0, Math.sin(t * 5.2)) ** 3));
  for (const x of [-1.5, 1.5]) add(g, box(1.5, 0.05, 0.05), glow("#f2ffff", 1.7), x, 4.05, -1.66, { cast: false });
  // clock
  const ck = hang(g, -1.3, 2.36, -1.68); add(ck, cyl(0.25, 0.25, 0.05), flat("#26324f"), 0, 0, 0, { r: [Math.PI / 2, 0, 0] }); add(ck, cyl(0.215, 0.215, 0.055), white, 0, 0, 0.005, { r: [Math.PI / 2, 0, 0] }); const hm = hang(ck, 0, 0, 0.045), hh = hang(ck, 0, 0, 0.04), hs = hang(ck, 0, 0, 0.05); add(hm, box(0.02, 0.17, 0.01), C("#1b2036"), 0, 0.075, 0); add(hh, box(0.028, 0.11, 0.01), C("#1b2036"), 0, 0.05, 0); add(hs, box(0.01, 0.18, 0.01), C("#e3183f"), 0, 0.07, 0); live((t) => { const k = Math.floor(t * 2) / 2, j = Math.min(1, (t * 2 % 1) * 6); hs.rotation.z = -(k + j * 0.5 - 0.5) * 0.52; hm.rotation.z = -0.9 - t * 0.02; hh.rotation.z = -5.2; });
  // eye chart and poster
  add(g, box(0.5, 0.72, 0.03), face(300, 432, (c, w, h) => { c.fillStyle = "#fffdf6"; c.fillRect(0, 0, w, h); c.fillStyle = "#1b2036"; c.textAlign = "center"; c.textBaseline = "middle"; [["E", 110], ["F P", 72], ["T O Z", 52], ["L P E D", 38], ["P E C F D", 28]].forEach(([q, z], i) => { c.font = `900 ${z}px ${FONT}`; c.fillText(q, w / 2, [70, 168, 246, 312, 364][i]); }); c.fillStyle = "#e3183f"; c.fillRect(40, 396, w - 80, 8); }), 1.28, 2.34, -1.7);
  add(g, box(0.56, 0.42, 0.03), face(400, 300, (c, w, h) => { c.fillStyle = "#ffe9a8"; c.fillRect(0, 0, w, h); c.font = `120px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("🫀", 105, 120); c.fillText("🫁", 290, 120); c.fillStyle = "#26324f"; fit(c, "HEALTH FIRST", 900, 52, 350); c.fillText("HEALTH FIRST", w / 2, 246); }), -0.62, 2.36, -1.7);
  // medicine cabinet
  const cx = 1.62; add(g, box(0.98, 1.72, 0.08), white, cx, 0.98, -1.62); for (const x of [-0.47, 0.47]) add(g, box(0.05, 1.72, 0.36), white, cx + x, 0.98, -1.5); for (let i = 0; i < 5; i++) add(g, box(0.96, 0.045, 0.36), i % 4 ? steel : white, cx, 0.14 + i * 0.42, -1.5); const r = rng(5);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { const c = C(PAL[Math.floor(r() * 9)]), x = cx - 0.37 + j * 0.148, y = 0.17 + i * 0.42; if (r() > 0.4) { add(g, cyl(0.05, 0.05, 0.19), c, x, y + 0.095, -1.45); add(g, cyl(0.035, 0.035, 0.06), white, x, y + 0.22, -1.45); } else { add(g, box(0.115, 0.2 + r() * 0.07, 0.12), c, x, y + 0.115, -1.45); add(g, box(0.117, 0.05, 0.122), white, x, y + 0.13, -1.45); } }
  // bed behind a swaying curtain
  add(g, box(1.5, 0.12, 0.6), steel, -1.75, 0.6, -1.32); add(g, new RoundedBoxGeometry(1.46, 0.13, 0.58, 3, 0.05), flat("#eaf4ff"), -1.75, 0.72, -1.32); add(g, new RoundedBoxGeometry(0.34, 0.13, 0.42, 3, 0.05), white, -2.2, 0.84, -1.32); for (const x of [-2.4, -1.08]) add(g, cyl(0.025, 0.025, 0.6), steel, x, 0.3, -1.08);
  add(g, cyl(0.018, 0.018, 1.5), steel, -2, 2.02, -0.98, { r: [0, 0, Math.PI / 2] }); for (let i = 0; i < 7; i++) { const p = hang(g, -2.66 + i * 0.15, 2, -0.98); add(p, box(0.155, 1.62, 0.035), i % 2 ? teal : M("#3fc0b1", "", 0.4, 1, i), 0, -0.82, 0); live((t) => { p.rotation.x = 0.05 * Math.sin(t * 1.7 - i * 0.6); p.rotation.y = (i % 2 ? 0.35 : -0.35) + 0.12 * Math.sin(t * 1.2 + i); }); }
  // drip stand
  add(g, cyl(0.016, 0.016, 1.75), steel, -0.98, 0.9, -1.3); add(g, box(0.34, 0.02, 0.02), steel, -0.98, 1.77, -1.3); const iv = hang(g, -0.84, 1.77, -1.3); add(iv, new RoundedBoxGeometry(0.13, 0.24, 0.05, 2, 0.02), flat("#bfe9ff", { transparent: true, opacity: 0.85 }), 0, -0.17, 0); live((t) => { iv.rotation.z = 0.09 * Math.sin(t * 2.1); });
  // doctor's desk
  add(g, box(2.05, 0.78, 0.52), white, 0, 0.39, -0.5); add(g, box(2.07, 0.12, 0.54), teal, 0, 0.62, -0.5); add(g, box(2.2, 0.07, 0.68), wood, 0, 0.82, -0.5); add(g, box(0.26, 0.085, 0.03), red, 0, 0.33, -0.225, { cast: false }); add(g, box(0.085, 0.26, 0.03), red, 0, 0.33, -0.225, { cast: false });
  add(g, box(0.4, 0.27, 0.025), flat("#20263c"), 0.62, 1.02, -0.55, { r: [-0.22, -0.3, 0] }); add(g, box(0.4, 0.02, 0.26), steel, 0.6, 0.87, -0.42, { r: [0, -0.3, 0] }); for (let i = 0; i < 5; i++) add(g, box(0.34, 0.028, 0.24), C(["#ffc42e", "#2f7de0", "#f6ead2", "#e8432e", "#25a567"][i]), -0.72, 0.875 + i * 0.03, -0.5, { r: [0, 0.1 * (i % 3), 0] }); add(g, cyl(0.05, 0.045, 0.13), C("#7a4bd0"), -0.34, 0.92, -0.42); for (let i = 0; i < 3; i++) add(g, cyl(0.008, 0.008, 0.16), C(["#e8432e", "#1b2036", "#2f7de0"][i]), -0.36 + i * 0.02, 1.02, -0.42, { r: [0, 0, 0.15 * (i - 1)] }); add(g, new THREE.TorusGeometry(0.1, 0.012, 8, 24), C("#1b2036"), 0.12, 0.87, -0.36, { r: [Math.PI / 2, 0, 0] });
  // plant and ceiling fan
  add(g, cyl(0.2, 0.15, 0.34), C("#e07a3a"), 2.42, 0.17, -0.7); const pl = hang(g, 2.42, 0.34, -0.7); for (let i = 0; i < 12; i++) add(pl, new THREE.IcosahedronGeometry(0.15, 0), flat(["#2f8f45", "#3aa552"][i % 2], { flatShading: true }), Math.cos(i * 1.7) * 0.2, 0.12 + (i % 5) * 0.12, Math.sin(i * 1.7) * 0.18); live((t) => { pl.rotation.z = 0.04 * Math.sin(t * 1.5); });
  add(g, cyl(0.02, 0.02, 0.7), steel, 0, 4.95, 0); const fan = hang(g, 0, 4.6, 0); add(fan, cyl(0.12, 0.12, 0.1), steel, 0, 0, 0); for (let i = 0; i < 3; i++) { const b = hang(fan, 0, 0, 0); b.rotation.y = i * 2.094; add(b, box(0.95, 0.02, 0.17), wood, 0.58, 0, 0, { r: [0.14, 0, 0], cast: false }); } live((t) => { fan.rotation.y = t * 7; });
  motes(g, 30, -0.6, 2.6); return { g, warm: [[0, 3.5, 0.9, 3], [-1.8, 2.6, 0.5, 1.5], [1.8, 2.6, 0.5, 1.5]] };
}
function pharmacy(s) { // a medical store: full medicine shelves, glass counter, billing computer, fridge, alarm lights
  const g = new THREE.Group(), white = flat("#fbffff", { emissive: "#8fa5a8", emissiveIntensity: 0.22 }), steel = flat("#c3ccd6", { roughness: 0.4 }), G = "#1fa35a", green = M(G, "", 1, 1), wood = M("#c98a4a", "planks", 1.4, 0.3), lit = glow("#2dff8a", 1.05), r = rng(17), quiet = { cast: false };
  const fl = add(g, new THREE.PlaneGeometry(26, 16), M("#f4f6ee", "tiles", 8, 5), 0, 0, 3, { r: [-Math.PI / 2, 0, 0] }); fl.castShadow = false;
  add(g, box(11, 6.6, 0.1), flat("#e2f7ea", { emissive: "#86c7a2", emissiveIntensity: 0.3 }), 0, 3.3, -1.8); add(g, box(11, 0.1, 0.1), white, 0, 4.3, -1.71);
  // sign, green cross and tube lights
  add(g, box(3.32, 0.76, 0.08), white, 0, 3.24, -1.5); const sg = add(g, box(3.2, 0.66, 0.06), [0, 0, 0, 0, 1, 0].map((f) => (f ? new THREE.MeshStandardMaterial({ map: signTex(s), roughness: 0.7 }) : white)), 0, 3.24, -1.45); sg.castShadow = false;
  const cr = hang(g, 0, 3.92, -1.5); add(cr, box(0.5, 0.17, 0.05), lit, 0, 0, 0, quiet); add(cr, box(0.17, 0.5, 0.05), lit, 0, 0, 0, quiet); live((t) => cr.scale.setScalar(1 + 0.07 * Math.max(0, Math.sin(t * 5.2)) ** 3)); for (const x of [-1.6, 1.6]) add(g, box(1.6, 0.05, 0.05), glow("#f2fff6", 1.7), x, 4.12, -1.6, quiet);
  // medicine shelves along the whole wall
  const cap = C("#ffffff"), amber = C("#b8641e"), COL = ["#2f7de0", "#e8432e", "#25a567", "#ffb52e", "#7a4bd0", "#1fb5b0", "#e8407a", "#f2792b"];
  for (let b = -2; b < 2; b++) { const bx = (b + 0.5) * 1.34; add(g, box(1.32, 2.1, 0.05), flat("#cfeedd"), bx, 1.82, -1.72, quiet); add(g, box(0.05, 2.1, 0.4), white, bx - 0.67, 1.82, -1.55, quiet);
    for (let i = 0; i < 5; i++) { const y = 0.82 + i * 0.5; add(g, box(1.32, 0.045, 0.4), white, bx, y, -1.53, quiet); if (i > 3) continue; let x = bx - 0.57; while (x < bx + 0.52) { const q = r(), col = C(COL[Math.floor(r() * 8)]);
      if (q < 0.45) { const w = 0.15 + r() * 0.09, h = 0.2 + r() * 0.13; add(g, box(w, h, 0.16), cap, x + w / 2, y + 0.03 + h / 2, -1.45, quiet); add(g, box(w + 0.002, h * 0.42, 0.163), col, x + w / 2, y + 0.03 + h * 0.3, -1.45, quiet); x += w + 0.03; }
      else if (q < 0.75) { add(g, cyl(0.062, 0.062, 0.22), r() > 0.5 ? amber : col, x + 0.07, y + 0.14, -1.43, quiet); add(g, box(0.1, 0.1, 0.09), cap, x + 0.07, y + 0.13, -1.4, quiet); add(g, cyl(0.045, 0.045, 0.06), cap, x + 0.07, y + 0.28, -1.43, quiet); x += 0.165; }
      else { for (let k = 0; k < 3; k++) add(g, box(0.2, 0.075, 0.16), k % 2 ? cap : col, x + 0.1, y + 0.062 + k * 0.08, -1.45, { ...quiet, r: [0, r() * 0.16 - 0.08, 0] }); x += 0.24; } } } }
  add(g, box(0.05, 2.1, 0.4), white, 2.68, 1.82, -1.55, quiet);
  // hanging sachet strips
  for (const x of [-1.98, -1.8, 1.8, 1.98]) { const h = hang(g, x, 2.86, -1.18), col = C(COL[Math.floor(r() * 8)]); for (let i = 0; i < 7; i++) { add(h, box(0.13, 0.14, 0.02), i % 2 ? cap : col, 0, -0.08 - i * 0.155, 0, quiet); } live((t) => { h.rotation.z = 0.06 * Math.sin(t * 1.9 + x * 3); }); }
  // glass counter with medicines inside
  add(g, box(3.5, 0.16, 0.62), green, 0, 0.08, -0.45); add(g, box(3.44, 0.66, 0.05), flat("#bfe8d0"), 0, 0.49, -0.72); for (const y of [0.18, 0.5]) add(g, box(3.4, 0.03, 0.5), white, 0, y, -0.45, quiet); for (const y of [0.2, 0.52]) for (let x = -1.6; x < 1.6; x += 0.2) { const h = 0.13 + r() * 0.1; add(g, box(0.15, h, 0.12), C(COL[Math.floor(r() * 8)]), x + 0.06, y + h / 2, -0.32, quiet); add(g, box(0.152, h * 0.3, 0.122), cap, x + 0.06, y + h * 0.55, -0.32, quiet); }
  const gl = add(g, box(3.46, 0.68, 0.02), new THREE.MeshStandardMaterial({ color: "#e4fbff", transparent: true, opacity: 0.22, roughness: 0.1 }), 0, 0.5, -0.15, quiet); gl.receiveShadow = false; for (const x of [-1.74, 0, 1.74]) add(g, box(0.045, 0.7, 0.045), steel, x, 0.5, -0.15); add(g, box(3.62, 0.075, 0.74), wood, 0, 0.88, -0.45);
  // on the counter: computer, bill printer, sweets jar, sanitiser
  add(g, box(0.62, 0.42, 0.04), C("#20263c"), 1.12, 1.24, -0.5, { r: [0, -0.25, 0] }); const bill = canvas(320, 210), k = bill.getContext("2d"); k.fillStyle = "#eafff2"; k.fillRect(0, 0, 320, 210); k.fillStyle = G; k.fillRect(0, 0, 320, 40); for (let i = 0; i < 5; i++) { k.fillStyle = i % 2 ? "#9fd6b6" : "#6fbf92"; k.fillRect(16, 58 + i * 28, 170 - (i * 37) % 60, 14); k.fillRect(236, 58 + i * 28, 66, 14); } add(g, box(0.56, 0.36, 0.05), new THREE.MeshBasicMaterial({ map: tex(bill) }), 1.12, 1.24, -0.49, { r: [0, -0.25, 0], cast: false }); add(g, cyl(0.03, 0.09, 0.14), steel, 1.12, 0.97, -0.5);
  add(g, new RoundedBoxGeometry(0.24, 0.16, 0.22, 3, 0.03), C("#3a4256"), 0.6, 1, -0.45); const slip = add(g, box(0.14, 0.12, 0.006), white, 0.6, 1.12, -0.42, quiet); live((t) => { slip.position.y = 1.1 + 0.05 * ((t * 0.7) % 1); });
  add(g, cyl(0.11, 0.11, 0.22), new THREE.MeshStandardMaterial({ color: "#dff6ff", transparent: true, opacity: 0.5 }), -0.72, 1.03, -0.42); for (let i = 0; i < 9; i++) add(g, ball(0.035), C(COL[i % 8]), -0.72 + 0.055 * Math.cos(i * 2.2), 0.95 + (i % 3) * 0.05, -0.42 + 0.055 * Math.sin(i * 2.2), quiet); add(g, cyl(0.115, 0.115, 0.04), C("#e8432e"), -0.72, 1.16, -0.42);
  add(g, cyl(0.055, 0.055, 0.2), flat("#8fdcff"), -1.12, 1.02, -0.42); add(g, box(0.03, 0.08, 0.03), white, -1.12, 1.16, -0.42); add(g, box(0.09, 0.025, 0.03), white, -1.09, 1.2, -0.42);
  // fridge with a lit door, and a plant
  add(g, box(0.86, 2, 0.6), white, -2.5, 1, -1.05); add(g, box(0.72, 1.62, 0.02), glow("#c8f1ff", 1.05), -2.5, 1.06, -0.74, quiet); for (let i = 0; i < 4; i++) { add(g, box(0.7, 0.025, 0.05), steel, -2.5, 0.42 + i * 0.4, -0.72, quiet); for (let j = 0; j < 5; j++) add(g, cyl(0.045, 0.045, 0.2), C(COL[(i * 3 + j) % 8]), -2.76 + j * 0.13, 0.54 + i * 0.4, -0.71, quiet); } add(g, box(0.03, 0.5, 0.05), steel, -2.12, 1.1, -0.71);
  add(g, cyl(0.2, 0.15, 0.34), C("#e07a3a"), 2.35, 0.17, -0.3); const pl = hang(g, 2.35, 0.34, -0.3); for (let i = 0; i < 12; i++) add(pl, new THREE.IcosahedronGeometry(0.15, 0), flat(["#2f8f45", "#3aa552"][i % 2], { flatShading: true }), Math.cos(i * 1.7) * 0.2, 0.12 + (i % 5) * 0.12, Math.sin(i * 1.7) * 0.18); live((t) => { pl.rotation.z = 0.04 * Math.sin(t * 1.5); });
  // two red alarm lights above the shelves, dark until a line has alarm
  const off = new THREE.Color("#6a1a20"), on = new THREE.Color("#ff2a35").multiplyScalar(2.2), beam = canvas(256, 64), bg = beam.getContext("2d"), bl = bg.createLinearGradient(0, 0, 256, 0); bl.addColorStop(0, "rgba(255,50,50,.75)"); bl.addColorStop(1, "rgba(255,50,50,0)"); bg.fillStyle = bl; bg.beginPath(); bg.moveTo(0, 26); bg.lineTo(256, 0); bg.lineTo(256, 64); bg.lineTo(0, 38); bg.fill(); const bt = tex(beam);
  const lamps = [-1.35, 1.35].map((x) => { const m = new THREE.MeshBasicMaterial({ color: off.clone() }), h = hang(g, x, 3.84, -1.35); add(h, cyl(0.17, 0.19, 0.07), C("#2a2f40"), 0, -0.02, 0, quiet); add(h, new THREE.SphereGeometry(0.14, 20, 12, 0, 6.283, 0, 1.571), m, 0, 0.015, 0, quiet); const rays = hang(h, 0, 0.08, 0.12), rm = new THREE.MeshBasicMaterial({ map: bt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); for (const q of [0, Math.PI]) { const p = hang(rays, 0, 0, 0); p.rotation.z = q; add(p, new THREE.PlaneGeometry(1.5, 0.5), rm, 0.8, 0, 0, quiet).receiveShadow = false; } return { m, rays, rm }; });
  motes(g, 30, -0.6, 2.6); return { g, warm: [[0, 3.5, 0.9, 3], [-1.8, 2.6, 0.5, 1.5], [1.8, 2.6, 0.5, 1.5]], alarm: (q, t) => lamps.forEach(({ m, rays, rm }, i) => { m.color.copy(off).lerp(on, q * (0.55 + 0.45 * Math.sin(t * 7.5))); rays.visible = q > 0.02; rm.opacity = q * 0.8; rays.rotation.z = (i ? -1 : 1) * t * 3.4; }) };
}
function studio() { // a glowing digital space for information and websites
  const g = new THREE.Group(), gr = canvas(512, 512), k = gr.getContext("2d"); k.fillStyle = "#0c1440"; k.fillRect(0, 0, 512, 512); k.strokeStyle = "#2f6bff"; for (let i = 0; i <= 4; i++) { k.lineWidth = i % 4 ? 3 : 7; k.globalAlpha = i % 4 ? 0.5 : 0.95; k.beginPath(); k.moveTo(i * 128, 0); k.lineTo(i * 128, 512); k.moveTo(0, i * 128); k.lineTo(512, i * 128); k.stroke(); } const gt = tex(gr, 7, 6), fl = add(g, new THREE.PlaneGeometry(26, 22), new THREE.MeshBasicMaterial({ map: gt }), 0, 0, 0, { r: [-Math.PI / 2, 0, 0], cast: false }); live((t) => { gt.offset.y = t * 0.05; }); fl.receiveShadow = true;
  const cy = glow("#4fd8ff", 1.5), pk = glow("#a06bff", 1.5), disc = add(g, new THREE.CircleGeometry(2.1, 48), new THREE.MeshBasicMaterial({ color: "#16245f" }), 0, 0.006, 0.6, { r: [-Math.PI / 2, 0, 0], cast: false }); for (const [q, m] of [[2.1, cy], [1.94, pk]]) { const o = add(g, new THREE.TorusGeometry(q, 0.014, 6, 72), m, 0, 0.012, 0.6, { r: [-Math.PI / 2, 0, 0], cast: false }); live((t) => { o.scale.setScalar(1 + 0.012 * Math.sin(t * 3 + q)); }); } disc.castShadow = false;
  const rings = hang(g, 0, 2.35, -1.7); [[1.95, cy, 4.6, 1], [2.2, pk, 2.2, -0.7], [2.45, cy, 1.2, 0.5]].forEach(([q, m, arc, sp]) => { const a = hang(rings, 0, 0, 0); add(a, new THREE.TorusGeometry(q, 0.02, 6, 80, arc), m, 0, 0, 0, { cast: false }); live((t) => { a.rotation.z = t * sp * 0.45; }); });
  const r = rng(31); for (let i = 0; i < 22; i++) { const z = 0.1 + r() * 0.13, p = hang(g, 0, 0, 0), m = glow(["#4fd8ff", "#a06bff", "#ff5d8f", "#7be495"][i % 4], 0.95), x = (r() * 2 - 1) * 3.1, d = -1 - r() * 3.4, sp = 0.16 + r() * 0.25, o = r() * 6; if (i % 3) { add(p, box(z, z / 3, z / 3), m, 0, 0, 0, { cast: false }); add(p, box(z / 3, z, z / 3), m, 0, 0, 0, { cast: false }); } else add(p, box(z * 0.7, z * 0.7, z * 0.7), m, 0, 0, 0, { cast: false }); live((t) => { p.position.set(x + 0.15 * Math.sin(t * 0.8 + o), (o + t * sp) % 6, d); p.rotation.set(t * 0.6 + o, t * 0.8, t * 0.3); }); }
  motes(g, 60, -1.5, 2.6); return { g, warm: [[0, 3.2, 2.2, 3]] };
}
export const SETS = Object.fromEntries(Object.entries({ shop, street, office, room, clinic, studio, pharmacy }).map(([k, f]) => [k, (s) => { TICKS = []; const r = f(s); r.ticks = TICKS; return r; }]));

export function makeSky(scene) { // returns set(dayness): 0 = night, 1 = day
  const c = canvas(16, 512), g = c.getContext("2d"), t = tex(c), N = ["#0c1238", "#2a2768", "#6a3d78"], M2 = ["#4a5aa8", "#e88a6a", "#ffd08a"], D = ["#5fb4ea", "#a9dcf2", "#ffe9c4"], a = new THREE.Color(), b = new THREE.Color(); scene.background = t; let last = -1;
  return (k) => { if (Math.abs(k - last) < 0.003) return; last = k; const l = g.createLinearGradient(0, 0, 0, 512); for (let i = 0; i < 3; i++) { a.set(k < 0.5 ? N[i] : M2[i]); b.set(k < 0.5 ? M2[i] : D[i]); l.addColorStop(i / 2, "#" + a.lerp(b, k < 0.5 ? k * 2 : k * 2 - 1).getHexString()); } g.fillStyle = l; g.fillRect(0, 0, 16, 512); t.needsUpdate = true; };
}
