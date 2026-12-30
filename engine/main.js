// Puts everything together. draw(t) paints the exact frame for time t, so every render is identical.
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { Person, PLANE } from "./characters.js";
import { SETS, makeSky } from "./sets.js";
import { Phone } from "./phone.js";
import { Puffs, Calendar, blob } from "./props.js";
import { Laptop, Panel, Newspaper, Notice, CRASH } from "./screens.js";
import { Stand } from "./qr.js";
import { bakeActor, bakeCamera, stroll, spring } from "./motion.js";
import * as hud from "./hud.js";
import { use, liveTexture, camera } from "./gpu.js";
import { clamp, lerp, ease, rng } from "./util.js";
const S = window.STORY, W = 1080, H = 1920, hc = document.getElementById("hud").getContext("2d");
let draw = () => {};

function someone(i) { // random look for passers-by and crowds
  const r = rng(i * 57 + 11), p = (a) => a[Math.floor(r() * a.length)], w = i % 2; return { skin: p(["#c98a55", "#b9774a", "#d9a272", "#9c6238"]), hairColor: p(["#2a2130", "#33221c", "#1f1a22"]), hair: w ? p(["long", "bun"]) : p(["short", "curly", "side", "topi", "cap"]), earrings: !!w, top: w ? p(["kurta", "saree"]) : p(["shirt", "kurta", "hoodie"]), topColor: p(["#e8407a", "#1fa89a", "#f2792b", "#2f7de0", "#25a567", "#7a4bd0", "#ffc42e"]), pattern: p(["none", "dots", "check", "stripes"]), trim: p(["#ffd84d", "#ffffff"]), inner: "#fff6e6", bottomColor: p(["#23253f", "#5a4634", "#e9dfc8"]), moustache: !w && r() > 0.5, glasses: r() > 0.7 };
}
function drop(u) { // falls in, bounces twice
  const F = 0.36; if (u < 0) return { y: 4, s: 1 }; if (u < F) return { y: 3.9 * (1 - (u / F) ** 2), s: 1.03 }; const v = u - F, b = (a, d, h) => (v > a && v < a + d ? 4 * h * ((v - a) / d) * (1 - (v - a) / d) : 0);
  return { y: b(0, 0.27, 0.3) + b(0.27, 0.16, 0.07), s: 1 - 0.11 * Math.exp(-v * 11) * Math.cos(v * 30) };
}

async function init() {
  // every scene runs on its own clock (0 = its first frame), so changing one scene never changes the pictures of another
  for (const s of S.scenes) { const o = (s.t0 = s.start); s.start = 0; s.end -= o; for (const l of s.lines) l.start -= o; }
  await Promise.all(["500 40px Rubik", "700 40px Rubik", "900 40px Rubik", "800 40px 'Baloo 2'"].map((f) => document.fonts.load(f, "A₹आ")));
  let logo; if (S.logoFile) { logo = new Image(); logo.src = S.logoFile; await logo.decode(); }
  const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("scene"), antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.14;
  use(renderer); const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, W / H, 0.1, 60), setSky = makeSky(scene);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x6b4a3a, 1), sun = new THREE.DirectionalLight(0xffffff, 1); sun.position.set(-3, 7, 6); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 2.5; Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 6.5, bottom: -2, near: 1, far: 20 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; scene.add(hemi, sun);
  const points = [0, 1, 2].map(() => { const p = new THREE.PointLight(0xffb060, 0, 9, 1.6); scene.add(p); return p; }), HC = [new THREE.Color("#8f8fe0"), new THREE.Color("#fff6e6")], SC = [new THREE.Color("#ffc79a"), new THREE.Color("#ffe9c8")], PC = [new THREE.Color("#fbeee0"), new THREE.Color("#fbf8f3")], RED = new THREE.Color("#ff3b30");

  const sets = {}; for (const n of new Set(S.scenes.map((s) => s.set || "shop"))) { sets[n] = SETS[n](S.shop); sets[n].g.visible = false; scene.add(sets[n].g); }
  const body = (look, res) => { const p = new Person(look, res), tx = liveTexture(p.out); const m = new THREE.Mesh(new THREE.PlaneGeometry(PLANE.w, PLANE.h).translate(0, PLANE.h / 2 - PLANE.foot, 0), new THREE.MeshBasicMaterial({ map: tx, alphaTest: 0.35, alphaToCoverage: true })), b = blob(); m.castShadow = true; m.visible = b.visible = false; scene.add(m, b); return { p, tx, m, b }; };
  const people = {}, extra = Array.from({ length: Math.max(3, ...S.scenes.flatMap((s) => s.lines.map((l) => l.crowd || 0))) }, (_, i) => body(someone(i + 1), 1)); for (const n of new Set(S.scenes.flatMap((s) => (s.people || []).map((p) => p.who)))) people[n] = body(S.cast[n], 1.6);
  const phone = new Phone(S, logo), has = (k) => S.scenes.some((s) => s.lines.some((l) => l[k])), laptop = has("laptop") && new Laptop(S, logo), panel = has("panel") && new Panel(), stand = has("qr") && new Stand(S); for (const d of [phone, laptop, panel, stand]) if (d) { d.g.visible = false; scene.add(d.g); }

  // work out all movement once, before the first frame
  let seed = 1; const seeds = {}; for (const n in people) seeds[n] = seed++;
  S.scenes.forEach((sc, si) => {
    const puffs = (sc.puffs = []); sc.place = sc.set || "shop"; const first = sc.lines.find((l) => l.screen), inPhone = !!sc.lines.find((l) => l.screen || l.laptop || l.panel || l.newspaper || l.notice || l.qr), deep = ["shop", "office", "room"].includes(sc.place); sc.deep = deep; const from = (k) => { const l = sc.lines.find((q) => q[k]); return l ? (l === sc.lines[0] ? sc.start + 0.04 : l.start - 0.1) : 0; }; sc.lapAt = from("laptop"); sc.panelAt = from("panel"); sc.qrAt = from("qr"); sc.phoneAt = first ? (first === sc.lines[0] ? sc.start + 0.04 : first.start - 0.1) + (first.screenAt || 0) * first.dur : 0; sc.pz = deep ? 1.35 : sc.place === "street" ? 0.25 : 0.4; const size = inPhone ? 0.76 : 1, z = inPhone && deep ? 1.7 : 1.25;
    const talk = (who) => sc.lines.reduce((n, l) => n + (l.who === who ? l.dur : 0), 0), front = (sc.people || []).map((p) => p.who).sort((p, q) => talk(p) - talk(q)); // each person has their own depth, the main speaker in front: at the same depth, crossing hands flicker
    sc.actors = (sc.people || []).map((a) => { const b = bakeActor(sc, a, { seed: seeds[a.who], phone: inPhone, size }); b.stops.forEach(([t, x]) => puffs.push({ t: t - 0.12, x, y: 0, z: (a.z ?? z) - 0.17, k: 0.46 })); return { a, at: b.at, body: people[a.who], size: a.size || size, z: (a.z ?? z) + front.indexOf(a.who) * 0.03, y: 0, flip: a.flip ?? (a.x || 0) > 0.55 }; });
    sc.lines.forEach((l) => { for (let i = 0; i < (l.crowd || 0); i++) { const side = i % 2 ? 1 : -1, x = side * [0.62, 1.02, 1.4][i >> 1], who = "_" + i, fake = { ...sc, lines: [{ start: l.start, dur: l.dur, do: { [who]: i % 3 === 2 ? "thumb" : "cheer" }, mood: { [who]: "happy" } }], people: [] }, b = bakeActor(fake, { who, x, enter: side < 0 ? "left" : "right", delay: 0.25 + i * 0.16 }, { seed: 20 + i, size: 0.84 }); sc.actors.unshift({ a: { x }, at: b.at, body: extra[i], size: 0.84, z: 0.72 - (i >> 1) * 0.12, y: { shop: 0.16, street: 0.18 }[sc.place] || 0, flip: side > 0 }); } });
    sc.lines.forEach((l) => { if (l.laptop === "old") for (let i = 0; i < 4; i++) puffs.push({ t: l.start + CRASH[1] - 0.05 + i * 0.35, x: (i % 2 ? 0.55 : -0.5) * (i ? 1 : 0), y: 1.75 + (i % 3) * 0.3, z: 0.95, k: 0.95 }); if (l.newspaper) { l.news = new Newspaper(l.newspaper); l.news.g.visible = false; scene.add(l.news.g); } if (l.notice) { l.news = new Notice(l.notice); l.news.g.visible = false; scene.add(l.news.g); } });
    if (first && !first.phone) puffs.push({ t: sc.phoneAt + 0.35, x: 0, y: sc.place === "street" ? 0.18 : 0, z: sc.pz + 0.25, k: 1.25 });
    sc.cam = bakeCamera(sc, si, si === S.scenes.length - 1); const li = (t) => { let i = 0; while (i + 1 < sc.lines.length && t >= sc.lines[i + 1].start - 0.1) i++; return i; }; sc.li = li;
    sc.alarm = sc.lines.some((l) => l.alarm) && spring(sc.start, sc.end, (t) => { const l = sc.lines[li(t)]; return l.alarm && (l.alarm === true || t < l.start + l.alarm) ? 1 : 0; }, 9, 1); // true = the whole line, a number = that many seconds
    sc.day = spring(sc.start, sc.end, (t) => { let d = sc.time; for (const l of sc.lines) if (l.time && t > l.start + 0.1) d = l.time; return d === "day" ? 1 : 0; }, 4.2, 1); sc.turn = spring(sc.start, sc.end, (t) => (li(t) % 2 ? 0.17 : -0.17) + Math.sin(t * 0.9) * 0.05, 4.5, 0.6, si % 2 ? -0.5 : 0.5);
    sc.walkers = sc.passers ?? (sc.lines.some((l) => l.crowd || ["close", "face"].includes(l.camera || sc.camera)) ? 0 : { street: 2, shop: sc.camera === "wide" ? 1 : 0 }[sc.place] || 0);
    sc.lines.forEach((l) => { if (l.calendar) { l.cal = new Calendar({ title: "CALENDAR", ...l.calendar }); l.cal.g.visible = false; scene.add(l.cal.g); } });
  });
  const dust = new Puffs(scene);

  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }), comp = new EffectComposer(renderer, rt); comp.renderTarget1.samples = 0; comp.addPass(new RenderPass(scene, cam)); const glow = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.42, 0.6, 1), fitGlow = glow.setSize.bind(glow); glow.setSize = () => fitGlow(W, H); comp.addPass(glow); comp.addPass(new OutputPass());
  const fin = new ShaderPass({ uniforms: { tDiffuse: { value: null }, blur: { value: 0 }, vig: { value: 0.4 } }, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "uniform sampler2D tDiffuse;uniform float blur,vig;varying vec2 v;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec3 c=vec3(0.);if(blur>.002){float j=h(gl_FragCoord.xy)-.5;for(int i=0;i<32;i++){float k=((float(i)+j)/31.-.5)*blur;c+=texture2D(tDiffuse,vec2(clamp(v.x+k,.002,.998),v.y)).rgb;}c/=32.;}else c=texture2D(tDiffuse,v).rgb;float g=dot(c,vec3(.3,.59,.11));c=mix(vec3(g),c,1.05);c=mix(c,c*c*(3.-2.*c),.12);vec2 q=v-.5;c*=1.-vig*smoothstep(.25,.85,length(q*vec2(1.,1.1)));gl_FragColor=vec4(c,1.);}" }); comp.addPass(fin);

  const show = (o, st, x, y, z, size, day) => { o.p.draw(st); o.tx.redraw(); o.m.visible = o.b.visible = true; o.m.position.set(x, y + 0.004, z); o.m.scale.set(size, size, 1); o.m.material.color.copy(PC[0]).lerp(PC[1], day); o.b.position.set(x, y + 0.014, z - 0.02); const k = clamp(1 - st.hop / 110); o.b.scale.set(size * (0.6 + 0.4 * k), size * (0.6 + 0.4 * k), 1); o.b.material.opacity = 0.35 + 0.65 * k; };
  draw = (T) => {
    T += 1e-4; let si = S.scenes.findIndex((s) => T < s.t0 + s.end); if (si < 0) si = S.scenes.length - 1; const sc = S.scenes[si], t = T - sc.t0, u = t, place = sc.place, day = clamp(sc.day(t)), li = sc.li(t), line = sc.lines[li], next = sc.lines[li + 1], v = t - line.start, out = clamp(((next ? next.start - 0.1 : sc.end - 0.1) - t) / 0.2);
    // light, sky and everything that moves by itself
    for (const n in sets) sets[n].g.visible = n === place; for (const f of sets[place].ticks) f(t, day); setSky(day);
    const al = sc.alarm ? clamp(sc.alarm(t)) : 0, red = al * (0.62 + 0.38 * Math.sin(t * 7.5)); if (sets[place].alarm) sets[place].alarm(al, t);
    hemi.color.copy(HC[0]).lerp(HC[1], day); hemi.intensity = lerp(0.75, 1.7, day); sun.color.copy(SC[0]).lerp(SC[1], day); sun.intensity = lerp(0.85, 2.6, day); if (al > 0) { hemi.color.lerp(RED, red * 0.5); sun.color.lerp(RED, red * 0.42); hemi.intensity *= 1 - 0.22 * al; sun.intensity *= 1 - 0.25 * al; }
    points.forEach((p, i) => { const w = sets[place].warm[i]; p.intensity = w ? w[3] * lerp(1.15, 0.45, day) * (1 + 0.05 * Math.sin(t * 7 + i * 2)) : 0; if (w) p.position.set(w[0], w[1], w[2]); });
    // phone
    let k = -1; sc.lines.forEach((l, i) => { if (l.screen && t >= l.start - 0.08) k = i; }); if (k < 0) k = sc.lines.findIndex((l) => l.screen); const sl = sc.lines[k]; phone.g.visible = !!sl && t >= sc.phoneAt - 0.02;
    if (phone.g.visible) { let prev; for (let j = k - 1; j >= 0 && !prev; j--) if (sc.lines[j].screen) prev = sc.lines[j]; const a = Math.max(0, t - sl.start - (sl.screenAt || 0) * sl.dur); phone.draw(sl.screen, a, t, sl, prev && prev.screen !== sl.screen ? prev : null); const pu = t - sc.phoneAt, d = drop(pu), at = sl.phone || {}, fit = (sc.deep ? 0.9 : 1) * (at.size || 1), tap = ["home", "golive"].includes(sl.screen) ? clamp(1 - Math.abs(a - 0.95) / 0.13) : 0; phone.g.scale.set(fit * (2 - d.s), fit * d.s, fit); phone.g.position.set(at.x || 0, (at.y ?? 1.86) + d.y - 1.65 * fit * (1 - d.s) + Math.sin(t * 1.5) * 0.012, (at.z ?? sc.pz) - tap * 0.07); phone.g.rotation.set(-0.02 + tap * 0.03, sc.turn(t), (pu < 0.36 ? 0.14 * (1 - clamp(pu / 0.36)) : 0.05 * Math.exp(-(pu - 0.36) * 5) * Math.sin((pu - 0.36) * 24))); }
    // laptop, QR stand, info panel, newspaper and notice
    const latest = (key) => { let l = null; for (const q of sc.lines) if (q[key] && t >= q.start - 0.08) l = q; return l || sc.lines.find((q) => q[key]); };
    if (laptop) { const l = latest("laptop"), pu = t - sc.lapAt; laptop.g.visible = !!l && pu > -0.02; if (laptop.g.visible) { const a = Math.max(0, t - l.start), d = drop(pu), fresh = l.laptop === "new", sp = fresh ? ease((a - 0.3) / 1.1) : 0, crash = l.laptop === "old" ? Math.exp(-Math.max(0, a - CRASH[1]) * 5) * (a > CRASH[1] ? 1 : 0) : 0; const lp = l.laptopAt || {}; laptop.draw(l.laptop, a, t, l); laptop.g.position.set((lp.x || 0) + Math.sin(t * 70) * crash * 0.035, (lp.y ?? 2.5) + (fresh ? 0 : d.y) + Math.sin(t * 1.5) * 0.02 + Math.sin(sp * Math.PI) * 0.22, 0.3); laptop.g.rotation.set(0.02, (fresh ? sp * Math.PI * 4 : 0) + sc.turn(t) * 0.75, Math.sin(t * 55) * crash * 0.03); const z = (lp.size || 1) * (1 + 0.1 * Math.sin(sp * Math.PI) * (fresh ? -1.6 : 0)); laptop.g.scale.set(z * (2 - d.s), z * d.s, z); } }
    if (stand) { const l = latest("qr"), pu = t - sc.qrAt; stand.g.visible = !!l && pu > 0; if (stand.g.visible) { const q = l.qr === true ? {} : l.qr, d = drop(pu), z = q.size || 1, mv = q.to ? ease((t - l.start - q.at * l.dur) / 0.45) : 0; stand.at(pu, t, q.scan !== false); stand.g.scale.set(z * (2 - d.s), z * d.s, z); stand.g.position.set(lerp(q.x || 0, q.to ?? 0, mv), (q.y ?? 1.5) + d.y, q.z ?? 0.75); } }
    if (panel) { const l = latest("panel"), pu = t - sc.panelAt; panel.g.visible = !!l && pu > 0; if (panel.g.visible) { const on = l.panel.rows.map((_, i) => { let s = -1; for (const q of sc.lines) for (const [row, at] of q.rows || []) if (row === i + 1) s = t - q.start - at * q.dur; return s; }), k = ease(pu / 0.35); panel.draw(l.panel, on, t); panel.g.position.set(0, (l.panel.rows.length > 4 ? 2.52 : 2.16) + Math.sin(t * 1.4) * 0.018, 0.25); panel.g.rotation.set(0, sc.turn(t) * 0.6, 0); panel.g.scale.set(0.3 + 0.7 * ease(pu / 0.22), Math.max(0.01, k) * (1 + 0.05 * Math.exp(-pu * 7) * Math.sin(pu * 40)), 1); } }
    for (const s of S.scenes) for (const l of s.lines) if (l.news) { if (s === sc) l.news.at(t - Math.max(0.05, l.start - 0.15), 0.55); else l.news.g.visible = false; }
    // people
    for (const o of [...Object.values(people), ...extra]) o.m.visible = o.b.visible = false; const c = sc.cam(t);
    for (let i = 0; i < sc.walkers; i++) { const s = i % 2 ? -1 : 1, sp = s * (0.62 + i * 0.2), x = s * ((((t * Math.abs(sp) + i * 2.3 + si * 1.7) % 7) + 7) % 7 - 3.5), shop = place === "shop"; if (Math.abs(x - c.x) < 2.6) show(extra[(i + si) % extra.length], stroll(t, i * 2.1 + si, sp, x, 0.74), x, shop ? 0.16 : 0.18, shop ? 0.6 : -0.45 - i * 0.18, 0.74, day); }
    for (const q of sc.actors) { const st = q.at(t); if (Math.abs(st.x - c.x) > 2.5) continue; st.flip = q.flip; show(q.body, st, st.x, q.y, q.z, q.size, day); if (q.a.shadow) q.body.m.material.color.setScalar(0.018); }
    for (const s of S.scenes) for (const l of s.lines) if (l.cal) { if (s === sc) l.cal.at(v + line.start - l.start, l.dur); else l.cal.g.visible = false; }
    dust.at(t, sc.puffs);
    // camera, with a little shake each time big letters land
    const bigAt = line.start + (line.bigAt ?? 0.3) * line.dur, letters = line.big ? [line.big].flat().join("").length : 0, bu = t - bigAt - hud.FALL, hit = line.news ? t - Math.max(0.05, line.start - 0.15) - 0.55 : -1, shake = (line.big && bu > 0 ? 0.022 * Math.exp(-Math.max(0, bu - letters * hud.LETTER) * 9) : 0) + (hit > 0 ? 0.05 * Math.exp(-hit * 9) : 0);
    cam.position.set(c.x + Math.sin(t * 61) * shake, c.y + Math.cos(t * 53) * shake, c.z); cam.lookAt(c.lx, c.ly, 0); cam.rotateZ(c.roll); cam.updateMatrixWorld();
    const e0 = si ? clamp(1 - u / 0.24) : 0, e1 = si < S.scenes.length - 1 ? clamp(1 - (sc.end - t) / 0.17) : 0, w = Math.max(e0, e1); fin.uniforms.blur.value = w * w * 0.7; fin.uniforms.vig.value = lerp(0.55, 0.34, day); comp.render();
    // overlay
    hc.clearRect(0, 0, W, H); if (w > 0.6) return; const top = line.captionAt || sc.captionAt; hud.alarm(hc, red);
    if (line.fx) hud.particles(hc, line.fx, v - (line.fx === "rocket" ? 0.25 : 0.1), si + 3); if (line.bubbles) hud.bubbles(hc, line.bubbles, v, out); if (line.big) hud.bigText(hc, line.big, t - bigAt, out, line.bigColor, line.bigY); if (line.tag) hud.tag(hc, line.tag, v - 0.1, out); if (line.chips) hud.chips(hc, line.chips.map(([s, at]) => [s, at * line.dur]), v, out, line.chipsY); if (sc.note) hud.note(hc, sc.note, u - 0.3, clamp((sc.end - 0.1 - t) / 0.2)); if (line.comment) hud.commentBar(hc, S.brand.commentWord, v - 0.1, out, S.brand.primary);
    if (!S.clean && t >= line.start - 0.02) hud.caption(hc, line, t, top === "bottom" ? 1640 : top === "top" ? 300 : sl ? 1640 : 300, out);
  };
  draw(window.__hfThreeTime ?? 0); draw(0);
  // for make.mjs: draws q times larger than the video and shrinks it, so every edge is smooth
  let grab, big = 1; const size = (q) => { if (q !== big) { comp.renderTarget2.samples = q > 1 ? 2 : 4; renderer.setPixelRatio(q); comp.setPixelRatio(q); big = q; grab = null; } grab ??= camera(hc.canvas, W, H, q); };
  window.__film = async ({ from, frames, fps, q }, send) => { // send(number, picture) hands a frame to the video encoder. A few frames are on their way at any time
    const read = [], out = new Set(); size(q); comp.renderToScreen = false;
    const pass = async () => { const [n, b] = read.shift(), d = await b; while (out.size > 2) await Promise.race(out); const p = send(n, new Blob([d])).then(() => out.delete(p)); out.add(p); };
    for (let n = 0; n < frames; n++) { draw(from + n / fps); read.push([n, grab(comp.readBuffer.texture)]); if (read.length > 3) await pass(); }
    while (read.length) await pass(); await Promise.all(out); comp.renderToScreen = true;
  };
  window.__still = (t, q) => { size(q); draw(t); const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = W; c.height = H; g.imageSmoothingQuality = "high"; for (const p of [renderer.domElement, hc.canvas]) g.drawImage(p, 0, 0, W, H); return new Promise((ok) => c.toBlob(ok, "image/png")); };
}
const hf = window.__hyperframes;
if (hf?.registerFrameSource) hf.registerFrameSource({ element: document.getElementById("scene"), ready: init(), render: (t) => draw(t) });
else { let last = 0; window.addEventListener("hf-seek", (e) => draw((last = Number(e.detail?.time) || 0))); window.__ready = init().then(() => draw(last)); window.__draw = (t) => draw(t); }
