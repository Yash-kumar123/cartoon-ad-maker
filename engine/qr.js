// Real QR codes that phones can scan, and the QR stand for a shop counter.
import * as THREE from "three";
import { canvas, rr, fit, FONT } from "./util.js";
const SIZE = { 1: [16, 10], 2: [28, 16], 3: [44, 26] }, EXP = [], LOG = []; // [data, repair] bytes for each version, medium error correction
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);

export function qr(text) { // -> rows of true / false (dark / light). Up to 42 letters
  const d = [...new TextEncoder().encode(text)], v = [1, 2, 3].find((k) => d.length <= SIZE[k][0] - 2); if (!v) throw new Error("The QR address is too long (42 letters at most): " + text);
  const [nd, ne] = SIZE[v], n = 17 + 4 * v, bits = [], put = (x, len) => { for (let i = len - 1; i >= 0; i--) bits.push((x >> i) & 1); }; put(4, 4); put(d.length, 8); d.forEach((b) => put(b, 8)); put(0, 4);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join("").padEnd(8, "0"), 2)); for (let i = 0; data.length < nd; i++) data.push(i % 2 ? 0x11 : 0xec);
  let gen = [1]; for (let i = 0; i < ne; i++) { const next = new Array(gen.length + 1).fill(0); gen.forEach((c, j) => { next[j] ^= c; next[j + 1] ^= mul(c, EXP[i]); }); gen = next; }
  const rest = [...data, ...new Array(ne).fill(0)]; for (let i = 0; i < nd; i++) { const f = rest[i]; if (f) gen.forEach((c, j) => (rest[i + j] ^= mul(c, f))); }
  const all = [...data, ...rest.slice(nd)], m = Array.from({ length: n }, () => new Array(n).fill(null)), set = (x, y, k) => { if (x >= 0 && y >= 0 && x < n && y < n) m[y][x] = !!k; };
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const r = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, r !== 2 && r !== 4); }
  if (v > 1) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(n - 7 + x, n - 7 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  for (let i = 8; i < n - 8; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); }
  const mask = 0; let f = mask; for (let i = 0; i < 10; i++) f = (f << 1) ^ ((f >> 9) * 0x537); f = ((mask << 10) | f) ^ 0x5412; const b = (i) => (f >> i) & 1;
  for (let i = 0; i < 6; i++) set(8, i, b(i)); set(8, 7, b(6)); set(8, 8, b(7)); set(7, 8, b(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, b(i)); for (let i = 0; i < 8; i++) set(n - 1 - i, 8, b(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, b(i)); set(8, n - 8, 1);
  let k = 0; for (let right = n - 1; right > 0; right -= 2) { if (right === 6) right = 5; for (let q = 0; q < n; q++) for (let j = 0; j < 2; j++) { const x = right - j, y = ((right + 1) & 2) === 0 ? n - 1 - q : q; if (m[y][x] !== null) continue; const bit = k < all.length * 8 ? (all[k >> 3] >> (7 - (k & 7))) & 1 : 0; k++; m[y][x] = !!(bit ^ ((x + y) % 2 === 0 ? 1 : 0)); } }
  return m;
}
const made = {};
export function drawQR(c, text, x, y, size, ink = "#10131f") { // white card with the quiet border phones need
  const m = (made[text] ||= qr(text)), n = m.length + 8, s = size / n; c.fillStyle = "#fff"; c.fillRect(x, y, size, size); c.fillStyle = ink; m.forEach((row, j) => row.forEach((on, i) => { if (on) c.fillRect(x + (i + 4) * s, y + (j + 4) * s, s + 0.6, s + 0.6); }));
}

// ---------- stand on the counter: line.qr = { x, y, z, size } ----------
export class Stand {
  constructor(story) {
    const s = story.shop, link = story.brand.qr, c = canvas(720, 1000), g = c.getContext("2d"); g.fillStyle = "#ffffff"; g.fillRect(0, 0, 720, 1000); g.fillStyle = s.signColor; g.fillRect(0, 0, 720, 190); g.fillStyle = "#ffc42e"; g.fillRect(0, 190, 720, 14); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; fit(g, "SCAN KAREIN", 900, 104, 640); g.fillText("SCAN KAREIN", 360, 102);
    drawQR(g, link, 70, 222, 580); g.strokeStyle = s.signColor; g.lineWidth = 12; rr(g, 64, 216, 592, 592, 26); g.stroke(); g.fillStyle = "#10131f"; fit(g, s.name, 900, 62, 640); g.fillText(s.name, 360, 868); g.fillStyle = "#53607d"; fit(g, "Licence • Pharmacist • Stock", 700, 44, 640); g.fillText("Licence • Pharmacist • Stock", 360, 936);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; this.g = new THREE.Group(); const dark = new THREE.MeshStandardMaterial({ color: "#1b1e2e", roughness: 0.4 }), board = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.42, 0.06), dark), card = new THREE.Mesh(new THREE.PlaneGeometry(0.97, 1.347), new THREE.MeshBasicMaterial({ map: t, color: 0xf4f4f4 })), foot = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.07, 0.42), dark); card.position.z = 0.034; foot.position.set(0, -0.74, 0.03); board.castShadow = foot.castShadow = true;
    this.beam = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.028), new THREE.MeshBasicMaterial({ color: new THREE.Color("#2dff8a").multiplyScalar(1.8), transparent: true })); this.beam.position.z = 0.05; this.g.add(board, card, foot, this.beam);
  }
  at(u, t, scan) { this.beam.visible = scan && u > 0.5; this.beam.position.y = 0.02 + 0.36 * Math.cos((u - 0.5) * 4.6); this.beam.material.opacity = 0.9; this.g.rotation.set(-0.03, 0.09 * Math.sin(t * 1.3), 0.03 * Math.exp(-Math.max(0, u - 0.36) * 5) * Math.sin((u - 0.36) * 24)); }
}
