export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const outCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
// overshooting pop, 0 -> 1
export const pop = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + Math.pow(2, -9 * t) * Math.sin((t * 8 - 0.75) * 2.094));
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function shade(hex, k) { // k<0 darker, k>0 lighter
  const n = parseInt(hex.slice(1), 16), f = (c) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
export function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
export function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
export const FONT = "Rubik, 'Baloo 2', sans-serif";
// largest font size (<= size) at which text fits in max pixels
export function fit(c, text, weight, size, max, fam = FONT) {
  c.font = `${weight} ${size}px ${fam}`;
  const w = c.measureText(text).width;
  if (w > max) { size = Math.floor(size * max / w); c.font = `${weight} ${size}px ${fam}`; }
  return size;
}
// Big emojis are slow to draw, so each one is drawn once and reused. Set the font first. Returns false if s is not just an emoji.
const PIC = /^[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u200d\ufe0f]+$/u, drawn = new Map(), SHARP = 1.25;
export function emoji(c, s, x, y, size) {
  if (!PIC.test(s)) return false; const key = s + size; let k = drawn.get(key); const w = c.measureText(s).width;
  if (!k) { k = canvas(Math.ceil(w * 1.3 * SHARP), Math.ceil(size * 1.7 * SHARP)); const g = k.getContext("2d"); g.scale(SHARP, SHARP); g.font = c.font; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, k.width / 2 / SHARP, k.height / 2 / SHARP); drawn.set(key, k); }
  const W = k.width / SHARP, H = k.height / SHARP; c.drawImage(k, x - W / 2 + (c.textAlign === "left" ? w / 2 : c.textAlign === "right" ? -w / 2 : 0), y - H / 2, W, H); return true;
}
