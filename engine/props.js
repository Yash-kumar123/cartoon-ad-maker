// Things that fly, fall and puff: dust clouds, the calendar with tearing pages, and soft ground shadows.
import * as THREE from "three";
import { canvas, clamp, rng, rr, fit, ease } from "./util.js";
const T = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

export class Puffs { // events: { t, x, y, z, k } = when, where, how big
  constructor(scene) {
    const c = canvas(128, 128), g = c.getContext("2d"), l = g.createRadialGradient(64, 64, 6, 64, 64, 62); l.addColorStop(0, "rgba(255,246,230,.95)"); l.addColorStop(0.55, "rgba(255,240,220,.55)"); l.addColorStop(1, "rgba(255,240,220,0)"); g.fillStyle = l; g.fillRect(0, 0, 128, 128);
    const map = T(c); this.s = Array.from({ length: 48 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); return s; });
  }
  at(t, events) {
    let n = 0; for (const s of this.s) s.visible = false;
    events.forEach((e, j) => { const u = (t - e.t) / 0.85; if (u < 0 || u > 1) return; const r = rng(j * 31 + 7);
      for (let i = 0; i < 12 && n < this.s.length; i++) { const s = this.s[n++], a = (i / 12) * 6.283, o = 1 - Math.pow(1 - u, 3), q = 0.55 + r() * 0.6; s.visible = true; s.position.set(e.x + Math.cos(a) * o * 0.95 * e.k * q, e.y + 0.08 + o * 0.22 * q * e.k, e.z + Math.sin(a) * o * 0.35 * e.k + 0.05); s.scale.setScalar((0.16 + o * 0.42 * q) * e.k); s.material.opacity = 0.85 * (1 - u) * (1 - u); } });
  }
}

export class Calendar { // line.calendar: { title, pages: ["JAN", ...], x, y }
  constructor(d) {
    this.d = d; this.g = new THREE.Group(); const c = canvas(512, 620), g = c.getContext("2d"); g.fillStyle = "#6b3018"; rr(g, 0, 0, 512, 620, 26); g.fill(); g.fillStyle = "#d3122f"; rr(g, 18, 18, 476, 120, 14); g.fill(); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffe9a8"; fit(g, d.title, 900, 70, 430); g.fillText(d.title, 256, 82);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.19, 0.05), [0, 0, 0, 0, 1, 0].map((f) => (f ? new THREE.MeshBasicMaterial({ map: T(c), transparent: true }) : new THREE.MeshStandardMaterial({ color: "#5a2814" })))); board.castShadow = true; this.g.add(board);
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 2.2), new THREE.MeshStandardMaterial({ color: "#f0d9a0" })); w.position.set(s * 0.36, 1.68, 0); this.g.add(w); }
    this.p = d.pages.map((s, i) => { const k = canvas(440, 440), h = k.getContext("2d"); h.fillStyle = i % 2 ? "#fffaf0" : "#fdf3df"; h.fillRect(0, 0, 440, 440); h.strokeStyle = "#d9c9a8"; h.lineWidth = 5; for (let j = 0; j < 4; j++) { h.beginPath(); h.moveTo(40, 318 + j * 28); h.lineTo(400, 318 + j * 28); h.stroke(); } h.textAlign = "center"; h.textBaseline = "middle"; h.fillStyle = i === d.pages.length - 1 ? "#d3122f" : "#1a3fae"; fit(h, s, 900, 190, 380); h.fillText(s, 220, 180); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.84), new THREE.MeshBasicMaterial({ map: T(k), side: THREE.DoubleSide, transparent: true })); m.renderOrder = 100 - i; this.g.add(m); return m; });
  }
  at(u, dur) { // u = seconds since the line started
    const f = u < 0 ? 1 : 0, drop = f || Math.exp(-u * 5) * Math.cos(u * 11), n = this.p.length, step = Math.max(0.12, (dur - 0.45) / n), away = ease((u - dur - 0.02) / 0.3);
    this.g.visible = u > -0.05 && away < 1; this.g.position.set(this.d.x ?? 0.62, (this.d.y ?? 1.75) + drop * 1.9 + away * 3, 1.05); this.g.rotation.z = Math.exp(-u * 2.2) * Math.sin(u * 8) * 0.14 + Math.sin(u * 2) * 0.012;
    this.p.forEach((m, i) => { const v = i === n - 1 ? -1 : u - 0.3 - i * step, r = rng(i * 13 + 3), s = r() > 0.5 ? 1 : -1; m.position.set(0, -0.12, 0.03 + (n - i) * 0.004); m.rotation.set(0, 0, 0); m.material.opacity = 1; if (v > 0) { m.position.x += s * v * (0.9 + r()) ; m.position.y += v * (1.5 + r() * 0.8) - 3.4 * v * v; m.position.z += v * 0.9; m.rotation.set(-v * (3 + r() * 2), v * 2 * s, v * 3 * s); m.material.opacity = clamp((1.15 - v) * 4); } });
  }
}

export function blob() { const c = canvas(128, 128), g = c.getContext("2d"), l = g.createRadialGradient(64, 64, 4, 64, 64, 62); l.addColorStop(0, "rgba(20,5,20,.62)"); l.addColorStop(1, "rgba(20,5,20,0)"); g.fillStyle = l; g.fillRect(0, 0, 128, 128); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.42), new THREE.MeshBasicMaterial({ map: T(c), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; return m; }
