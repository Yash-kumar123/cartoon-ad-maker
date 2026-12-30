// Smooth motion. Every joint, face part and camera value is a spring that chases its target, so nothing snaps.
// Springs are worked out once per scene and then only read, so any frame can be drawn in any order.
import { clamp, lerp, ease } from "./util.js";
const HZ = 120, SPEED = 2.2, sin = Math.sin, cos = Math.cos, PI = Math.PI;

export function spring(t0, t1, target, w, z, x0) { // w = speed, z = damping (below 1 overshoots a little)
  const n = Math.ceil((t1 - t0) * HZ) + 2, out = new Float32Array(n), dt = 1 / HZ; let x = x0 ?? target(t0), v = 0;
  for (let i = 0; i < n; i++) { out[i] = x; const t = t0 + i * dt, k = typeof w === "function" ? w(t) : w; v += (k * k * (target(t) - x) - 2 * z * k * v) * dt; x += v * dt; }
  return (t) => { const f = clamp((t - t0) * HZ, 0, n - 1.001), i = f | 0; return out[i] + (out[i + 1] - out[i]) * (f - i); };
}

// arms: [upper-arm angle, forearm angle, hand]. 0 = down, 90 = outwards, 180 = up.  v = variations it moves between
const F = "fist", O = "open", down = [15, 5, F];
export const POSES = {
  idle: { l: down, r: down },
  talk: { beat: 16, v: [{ l: down, r: [40, 116, O] }, { l: [36, 112, O], r: [42, 120, O] }, { l: [20, 10, F], r: [30, 152, "point"] }, { l: [40, 104, O], r: [24, 20, F] }] },
  wave: { l: down, r: [64, 168, O], wave: 36 },
  hips: { l: [54, -44, F], r: [54, -44, F] },
  cheer: { l: [130, 166, O], r: [130, 166, O], pump: 27, hop: 1 },
  point: { beat: 8, v: [{ l: down, r: [74, 102, "point"] }, { l: [52, -42, F], r: [82, 112, "point"] }] },
  thumb: { l: [50, -40, F], r: [44, 138, "thumb"], pump: 7 },
  shrug: { l: [38, 122, O], r: [38, 122, O], lift: 14, pump: 6 },
  scratch: { l: [50, -40, F], r: [114, 212, F], jitter: 7 },
  phone: { l: down, r: [26, 160, "phone"], beat: 5 },
  sad: { l: [6, 2, F], r: [6, 2, F], droop: 1 },
};
// brow raise, brow tilt, eye size, squint, mouth curve, mouth open, mouth width, sweat, pupil
const FACE = { smile: [0, 0, 29, 0, 0.75, 0, 27, 0, 14], happy: [-7, -2, 30, 0.2, 1, 0.24, 31, 0, 14], sad: [3, -10, 28, 0.12, -0.8, 0, 22, 1, 13], shock: [-17, -4, 35, 0, 0, 0.62, 17, 1, 10], angry: [7, 12, 27, 0.18, -0.4, 0, 24, 0, 13] };

const bump = (p, w) => { const d = Math.min(p, 1 - p); return d < w ? cos((PI / 2) * d / w) : 0; };

export function bakeActor(sc, a, o) {
  const L = sc.lines, t0 = sc.start - 1.2, t1 = sc.end + 0.3, who = a.who, sd = o.seed * 1.7, size = a.size || o.size || 1;
  const li = (t) => { let i = 0; while (i + 1 < L.length && t >= L[i + 1].start - 0.1) i++; return i; };
  const get = (key, t, d) => { for (let j = li(t); j >= 0; j--) if (L[j][key]?.[who]) return L[j][key][who]; return a[key] || d; };
  // where they walk
  const off = (s) => (s === "left" ? -2.6 : 2.6), keys = []; let x = a.x || 0; const first = a.enter ? off(a.enter) : x;
  if (a.enter) keys.push([(a.at ? L[a.at].start - 0.2 : sc.start - 0.25) + (a.delay || 0), first, x]);
  L.forEach((l) => { if (l.move?.[who] !== undefined) { keys.push([l.start - 0.05, x, l.move[who]]); x = l.move[who]; } });
  if (a.exit) keys.push([sc.end - (Math.abs(off(a.exit) - x) / SPEED) * 0.75, x, off(a.exit)]);
  const long = (k) => Math.max(0.42, Math.abs(k[2] - k[1]) / SPEED), px = (t) => { let v = first; for (const k of keys) { if (t < k[0]) break; v = lerp(k[1], k[2], ease((t - k[0]) / long(k))); } return v; };
  const vx = (t) => (px(t + 0.01) - px(t - 0.01)) / 0.02, n = Math.ceil((t1 - t0) * HZ) + 2, dist = new Float32Array(n); for (let i = 1; i < n; i++) dist[i] = dist[i - 1] + Math.abs(px(t0 + i / HZ) - px(t0 + (i - 1) / HZ));
  const phase = (t) => dist[clamp(Math.round((t - t0) * HZ), 0, n - 1)] / (0.29 * size) * PI + sd, S = (f, w, z, x0) => spring(t0, t1, f, w, z, x0), soft = (f, w, z) => S(S((t) => f(t + 0.07), 27, 1), w, z); // soft = starts gently too, instead of jumping off at full force
  const walk = S((t) => clamp(Math.abs(vx(t)) / 0.7), 16, 1), dir = S((t) => Math.sign(Math.round(vx(t) * 20)), 14, 0.9);
  // the voice drives mouth, nods and gestures
  const env = (t) => { const l = L[li(t)]; if (l.who !== who || !l.env) return 0; return l.env[Math.floor((t - l.start) * 60)] || 0; }, wideE = (t) => { const l = L[li(t)]; return l.who === who && l.wide ? l.wide[Math.floor((t - l.start) * 60)] || 0 : 0; };
  const mouth = S(env, 48, 0.85), wide = S(wideE, 30, 0.9), beat = S((t) => clamp(env(t) * 1.5 - 0.35), 13, 0.6);
  const talking = (t) => { const l = L[li(t)]; return l.who === who && l.env && t > l.start - 0.1 && t < l.start + l.dur; }, other = (t) => { const w = L[li(t)].who, p = (sc.people || []).find((q) => q.who === w && q.who !== who); return p ? Math.sign((p.x || 0) - (a.x || 0)) : 0; };
  const act = (t) => get("do", t, "idle"), pose = (t) => { const P = POSES[act(t)]; return P.v ? { ...P, ...P.v[Math.floor((t - L[li(t)].start + 9) / 0.95 + o.seed) % P.v.length] } : P; };
  // somebody close by: keep the arm on that side near the body, so it does not reach through them
  const place = (q, t) => { let x = q.x || 0; for (const l of L) if (l.move?.[q.who] !== undefined && t >= l.start - 0.05) x = l.move[q.who]; return x; }, turned = a.flip ?? (a.x || 0) > 0.55;
  const tight = ["l", "r"].map((side) => S((t) => { const s = (side === "r" ? 1 : -1) * (turned ? -1 : 1); let k = 0; for (const q of sc.people || []) { const d = (place(q, t) - px(t)) * s; if (q.who !== who && d > 0.2) k = Math.max(k, clamp((1.3 * size - d) / 0.3)); } return k; }, 9, 1));
  const arm = (side, j) => (t) => {
    const P = pose(t), m = side === "l" ? 1 : 0; let v = P[side][j] + sin(t * 2.3 + sd + m * 2) * (j ? 4 : 1.8);
    if (j) { if (P.wave && !m) v += P.wave * sin(t * 12); if (P.jitter && !m) v += P.jitter * sin(t * 21); if (P.beat && P[side][2] !== F) v += P.beat * (beat(t) * 1.6 - 0.3); }
    if (P.pump) v += P.pump * sin(t * (P.hop ? 13 : 6) + m * 0.6) * (j ? 1 : 0.5);
    const n = tight[1 - m](t); if (n > 0.01) v = lerp(v, j ? (v > 25 && v < 158 ? 158 + (v - 158) * 0.12 : v) : (v > 100 ? v + 16 : v * 0.62), n);
    const w = clamp(Math.abs(vx(t)) / 0.8); if (w > 0 && !(P[side][2] === "phone")) v = lerp(v, 14 + 32 * Math.sign(vx(t)) * cos(phase(t)) + (j ? 14 : 0), w); return v;
  };
  const A = { l1: soft(arm("l", 0), 11.5, 0.72), l2: soft(arm("l", 1), 10.5, 0.62), r1: soft(arm("r", 0), 11.5, 0.72), r2: soft(arm("r", 1), 10.5, 0.62) };
  // fingers curl in and out again whenever the hand changes its shape
  const swaps = [[], []]; for (let t = t0 + 0.01; t < t1; t += 1 / HZ) ["l", "r"].forEach((s, i) => { if (pose(t - 0.06)[s][2] !== pose(t - 0.06 - 1 / HZ)[s][2]) swaps[i].push(t); });
  const open = (i, t) => { let k = 1; for (const s of swaps[i]) k = Math.min(k, ease(Math.abs(t - s) / 0.1)); return k; };
  const near = o.phone, look = soft((t) => { const v = vx(t); if (Math.abs(v) > 0.3) return Math.sign(v); const s = sin(t * 1.1 + sd); if (near) return s > 0.72 ? 0 : -Math.sign(px(t) || 1) * 0.85; const q = other(t); if (q) return q * 0.9; if (talking(t) && (sc.people || []).length > 1) return s > 0.1 ? 0 : -Math.sign(px(t) || 1) * 0.8; return s * 0.3; }, 15, 0.75);
  const lean = S((t) => vx(t) * 3.2 + sin(t * 1.6 + sd) * 1.6 + beat(t) * 1.6 * (sin(t * 2 + sd) > 0 ? 1 : -1) + (act(t) === "scratch" ? 3 : 0), 9, 0.42), sway = S((t) => sin(t * 1.35 + sd) * 7, 6, 0.8);
  const tilt = S((t) => look(t) * 3.5 + sin(t * 2.1 + sd) * 1.6 + (get("mood", t) === "shock" ? -3 : 0) - lean(t) * 0.5, 11, 0.42), droop = S((t) => (POSES[act(t)].droop || 0) * 15, 9, 0.7), lift = S((t) => POSES[act(t)].lift || 0, 14, 0.5);
  const nod = S((t) => beat(t) * 9 + (!talking(t) && L[li(t)].env && t > L[li(t)].start ? Math.max(0, sin(t * 5.2 + sd)) * 5 * (sin(t * 1.3 + sd) > 0 ? 1 : 0) : 0), 18, 0.55);
  const hair = S((t) => -vx(t) * 13 - lean(t) * 2.2 + sin(t * 2 + sd) * 3, 8, 0.24);
  const faceT = (t) => { const f = FACE[get("mood", t, "smile")].slice(); if (get("mood", t) === "happy" && !talking(t)) { f[3] = 1; } return f; }, face = FACE.smile.map((_, i) => S((t) => faceT(t)[i], 19, 0.72));
  // jumps
  const joy = S((t) => (POSES[act(t)].hop && Math.abs(vx(t)) < 0.2 ? 1 : 0), 12, 1), gasps = L.filter((l, i) => l.mood?.[who] === "shock" && t0 < l.start).map((l) => l.start - 0.05), starts = L.flatMap((l) => (l.do?.[who] ? [l.start - 0.12] : [])), stops = keys.map((k) => k[0] + long(k));
  const settle = S((t) => (starts.some((s) => t > s && t < s + 0.09) ? 46 : 0) + (stops.some((s) => t > s - 0.12 && t < s) ? 40 : 0), 21, 0.42);
  const at = (t) => {
    const p = (((t * 2.05 + sd) % 1) + 1) % 1, s = clamp((p - 0.2) / 0.6), J = joy(t); let hop = J * 34 * 4 * s * (1 - s), dip = J * 25 * bump(p, 0.22) + settle(t) + beat(t) * 5;
    for (const g of gasps) { const q = clamp((t - g - 0.09) / 0.34); hop += 52 * 4 * q * (1 - q); const d1 = Math.abs(t - g - 0.05), d2 = Math.abs(t - g - 0.47); dip += 24 * (d1 < 0.14 ? cos(PI / 2 * d1 / 0.14) ** 2 : 0) + 26 * (d2 < 0.16 ? cos(PI / 2 * d2 / 0.16) ** 2 : 0); }
    const P = pose(t - 0.06), ph = phase(t), w = walk(t), bl = (t * 0.37 + sd * 0.31) % 1, blink = bl > 0.955 ? 1 - Math.abs((bl - 0.9775) / 0.0225) : 0; dip += w * 9 * cos(ph) ** 2;
    return { t: t + sd, x: px(t), l: [A.l1(t), A.l2(t)], r: [A.r1(t), A.r2(t)], hl: P.l[2], hr: P.r[2], gl: open(0, t), gr: open(1, t), lean: lean(t), sway: sway(t), tilt: tilt(t), nod: nod(t) + droop(t), droop: droop(t), lift: lift(t), hair: hair(t), look: clamp(look(t), -1.15, 1.15), hop, dip: Math.max(-8, dip), sq: 1 + clamp(hop / 34) * 0.035 - Math.max(0, dip) * 0.0012, walk: w, dir: dir(t), phase: ph, blink, mouth: clamp(mouth(t)), wide: wide(t), face: face.map((f) => f(t)) };
  };
  return { at, stops: keys.map((k) => [k[0] + long(k), k[2]]) };
}

// a passer-by: just keeps walking
export function stroll(t, seed, speed, x, size) { const ph = x / (0.29 * size) * PI + seed, c = cos(ph) * 28 * Math.sign(speed); return { t: t + seed, x, l: [14 + c, 26 + c], r: [14 + c, 26 + c], hl: F, hr: F, lean: speed * 2.5, sway: 0, tilt: sin(t * 2 + seed) * 2, nod: Math.abs(sin(ph)) * 3, droop: 0, lift: 0, hair: -speed * 9 + sin(ph * 2) * 4, look: Math.sign(speed), hop: 0, dip: 9 * cos(ph) ** 2, sq: 1, walk: 1, dir: Math.sign(speed), phase: ph, blink: 0, mouth: 0, wide: 0, face: FACE.smile }; }

// ---------- camera ----------
//            z     y     look-y
const CAM = { wide: [10, 1.85, 2.2], medium: [6.6, 1.48, 1.5], close: [5, 1.45, 1.36], face: [3.55, 1.5, 1.47], phone: [8.3, 1.75, 1.88] };
export function bakeCamera(sc, si, last) {
  const L = sc.lines, t0 = sc.start, t1 = sc.end + 0.05, side = si % 2 ? 1 : -1;
  const li = (t) => { let i = 0; while (i + 1 < L.length && t >= L[i + 1].start - 0.16) i++; return i; };
  const shot = (i) => { const l = L[i]; let n; for (let j = i; j >= 0 && !n; j--) n = L[j].camera; return n || sc.camera || (l.screen ? "phone" : "medium"); };
  const who = (i) => { const p = sc.people || [], l = L[i], f = l.focus || sc.focus; return p.find((q) => q.who === f) || (f === "all" ? null : p.find((q) => q.who === l.who)); }, posx = (i, q) => { let x = q.x || 0; for (let j = 0; j <= i; j++) if (L[j].move?.[q.who] !== undefined) x = L[j].move[q.who]; return x; };
  const T = (t) => { const i = li(t), l = L[i], s = shot(i), c = CAM[s], q = who(i), k = clamp((t - l.start) / Math.max(0.6, l.dur)), d = (i + si) % 2 ? 1 : -1, tight = s === "face" ? 1 : s === "close" ? 0.92 : s === "medium" ? 0.34 : 0.1, group = s === "medium" && (sc.people || []).length > 1, mid = group ? sc.people.reduce((n, p) => n + posx(i, p), 0) / sc.people.length : 0, fx = q ? (group ? mid + (posx(i, q) - mid) * 0.12 : posx(i, q) * tight) : 0; // two people: keep both of them in the picture
    return { z: c[0] - (s === "wide" ? 1 : s === "phone" ? 0.55 : 0.5) * k, y: c[1] + (s === "wide" ? 0.25 * (1 - k) : 0.06 * d * (k - 0.5)), ly: c[2], lx: fx, x: fx + d * (s === "phone" ? 0.75 : s === "wide" ? 0.6 : 0.42) * (k - 0.5) * 2 }; };
  const w = (t) => { const i = li(t); return shot(i) === "face" || L[i].punch ? 8.5 : 5; }, first = T(t0), out = (t) => (last ? 0 : Math.pow(clamp((t - sc.end + 0.24) / 0.24), 2.2) * 2.4 * side), S = (f, x0, ww = w) => spring(t0, t1, f, ww, 0.92, x0);
  const come = si ? -side * 2.1 : 0, x = S((t) => T(t).x, first.x + come * 0.55, (t) => (t < t0 + 0.6 ? 7 : w(t))), lx = S((t) => T(t).lx, first.lx + come, (t) => (t < t0 + 0.6 ? 9 : w(t))), y = S((t) => T(t).y, first.y), ly = S((t) => T(t).ly, first.ly), z = S((t) => T(t).z, first.z + (si ? 0.9 : 1.6));
  return (t) => ({ x: x(t) + sin(t * 0.9) * 0.03 + sin(t * 2.3) * 0.008 + out(t) * 0.4, y: y(t) + sin(t * 1.17) * 0.02, z: z(t), lx: lx(t) + out(t) + sin(t * 1.4) * 0.008, ly: ly(t) + cos(t * 1.1) * 0.01, roll: sin(t * 0.8) * 0.005 });
}
