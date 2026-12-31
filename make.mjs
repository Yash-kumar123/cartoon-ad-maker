// story.js -> voice -> timeline -> music/sfx -> 3D cartoon -> MP4
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync, copyFileSync, readFileSync, readdirSync, renameSync, rmSync, statSync, openSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve, extname } from "node:path";
import { pathToFileURL } from "node:url";
import { check, where } from "./engine/check.mjs";
import { encoder, film, stills } from "./engine/render.mjs";
process.chdir(import.meta.dirname);
const args = process.argv.slice(2), has = (f) => args.includes(f);
const storyFile = args.find((a) => a.endsWith(".js")) || "story.js", title = storyFile.replace(/^.*[\\/]|\.js$/g, "");
const env = { ...process.env, PYTHONUTF8: "1", HYPERFRAMES_NO_TELEMETRY: "1", DO_NOT_TRACK: "1" };
const stop = (m) => { console.error("\n✗ " + m + "\n"); process.exit(1); };
if (!existsSync(storyFile)) stop(`${storyFile} was not found. Check the name, or copy story.js to ${storyFile} first.`);
if (has("--preview")) { await (await import("./engine/live.mjs")).live(storyFile, title, env); await new Promise(() => {}); }
const story = (await import(pathToFileURL(resolve(storyFile)).href).catch((e) => stop(`${storyFile} has a typing mistake: ${e.message}`))).default;

// ---------- check the story and explain mistakes in plain words ----------
const { bad, warn } = check(story, existsSync); for (const w of warn) console.warn(`! ${where(w)}${w.text}`);
if (bad.length) stop(`Please fix ${storyFile}:\n  - ` + bad.map((b) => where(b) + b.text).join("\n  - "));

// ---------- voice (only new or changed lines are generated) ----------
const work = join("build", title), cache = join(work, "scenes"), edit = has("--edit"), draws = !["--page", "--stills", "--voice-only"].some(has);
const page = join(work, draws ? `render-${process.pid}` : "page"); // a render gets its own copy, so saving the story meanwhile cannot disturb it
if (draws) process.on("exit", () => rmSync(page, { recursive: true, force: true }));
for (const d of ["build/voice", page, cache, "out"]) mkdirSync(d, { recursive: true });
const py = process.platform === "win32" ? ".venv/Scripts/python.exe" : ".venv/bin/python"; if (!existsSync(py)) stop("Setup is not finished. Run: node setup.mjs");
const run = (cmd, a, o = {}) => { const r = spawnSync(cmd, a, { env, stdio: "inherit", encoding: "utf8", ...o }); if (r.status !== 0) stop(`Step failed: ${a.slice(0, 3).join(" ")}`); return r.stdout; };
const all = story.scenes.flatMap((s, si) => s.lines.map((l) => ({ l, si }))), spoken = all.filter(({ l }) => l.say || l.audio), jobs = [];
for (const x of spoken) {
  if (x.l.audio) { x.src = x.l.audio; continue; }
  const voice = story.voices?.[x.l.who] || "hm_omega", speed = x.l.speed || story.voiceSpeed || 1.1, pitch = x.l.pitch ?? story.voicePitch?.[x.l.who] ?? 0;
  if (voice.clip) { // expressive voice: copies the person in the clip, acted in the given tone
    if (!existsSync(voice.clip)) stop(`Voice clip not found: ${voice.clip}`);
    const tone = [voice.person, x.l.tone || voice.tone].filter(Boolean).join(", "), take = x.l.take || 1; x.src = `build/voice/v${createHash("md5").update(x.l.say + tone + take).update(readFileSync(voice.clip)).digest("hex").slice(0, 12)}.wav`;
    if (!existsSync(x.src)) jobs.push({ vox: true, text: x.l.say, clip: voice.clip, tone, take, out: x.src }); continue;
  }
  x.src = `build/voice/${createHash("md5").update(x.l.say + voice + speed + (pitch || "")).digest("hex").slice(0, 12)}.wav`;
  if (!existsSync(x.src)) jobs.push({ text: x.l.say, voice, speed, pitch, out: x.src });
}
const json = (n, d) => { const p = join(work, n); writeFileSync(p, JSON.stringify(d)); return p; };
const acted = jobs.filter((j) => j.vox); jobs.splice(0, jobs.length, ...jobs.filter((j) => !j.vox));
if (acted.length) {
  const vpy = [process.env.VOICE_PYTHON, join(homedir(), ".voicelab/Scripts/python.exe"), join(homedir(), ".voicelab/bin/python")].find((p) => p && existsSync(p));
  if (!vpy) stop("This story uses the expressive voice, which is not installed. Run: node setup.mjs --voice   (slow without an NVIDIA card). Or use hi-IN-MadhurNeural / hi-IN-SwaraNeural in voices.");
  run(vpy, ["engine/voice_vox.py", json("vox.json", acted)], { stdio: ["ignore", "inherit", openSync(join(work, "voice-errors.txt"), "w")] });
}
const parts = jobs.some((j) => j.voice.endsWith("Neural")) ? 1 : Math.min(3, Math.ceil(jobs.length / 3)); // up to 3 voices at once
await Promise.all(Array.from({ length: parts }, (_, i) => new Promise((ok) => {
  spawn(py, ["engine/audio.py", "tts", json(`tts${i}.json`, jobs.filter((_, j) => j % parts === i))], { env: { ...env, OMP_NUM_THREADS: "4" }, stdio: "inherit" }).on("exit", (c) => (c ? stop("Voice generation failed") : ok()));
})));
spoken.forEach((x, i) => (x.wav = join(work, `line${i}.wav`)));
const info = JSON.parse(run(py, ["engine/audio.py", "prep", json("prep.json", spoken.map((x) => ({ src: x.src, out: x.wav })))], { stdio: ["ignore", "pipe", "inherit"] }).split("JSON")[1]);
spoken.forEach((x, i) => Object.assign(x, info[i]));

// ---------- timeline ----------
let t = 0; const scenes = [], cues = [], cue = (at, name) => cues.push({ at: Math.max(0, at), name });
story.scenes.forEach((s, si) => {
  const start = t; if (si) cue(t - 0.2, "whoosh"); t += si ? 0.22 : 0.1; let screen;
  const lines = all.filter((x) => x.si === si).map((x) => {
    const l = x.l, dur = x.dur || l.hold, at = t; t += dur + (l.pause ?? 0.14);
    if (l.screen && (l.screen !== screen || l.step)) { cue(at, l.screen === "order" ? "ting" : "tap"); screen = l.screen; }
    if (l.fx) cue(at + (l.fx === "rocket" ? 0.6 : 0.1), { money: "coins", rocket: "rocket", sparkle: "magic" }[l.fx] || l.fx);
    if (l.big) { let n = 0; for (const ch of [l.big].flat().join("")) { if (ch !== " ") cue(at + (l.bigAt ?? 0.3) * dur + n * 0.05 + 0.17, n ? "tick" : "thud"); n++; } }
    if (l.calendar) l.calendar.pages.slice(1).forEach((_, i) => cue(at + 0.3 + i * Math.max(0.12, (dur - 0.45) / l.calendar.pages.length), "flip")); if (l.comment) cue(at + 1.85, "ting");
    if (l.screen && !s.lines.slice(0, s.lines.indexOf(l)).some((q) => q.screen)) cue((s.lines[0] === l ? start + 0.04 : at - 0.1) + (l.screenAt || 0) * dur + 0.36, "thud"); if (l.tag || l.comment) cue(at + 0.1, "pop");
    if (l.newspaper || l.notice) { cue(Math.max(start + 0.05, at - 0.15), "whoosh"); cue(Math.max(start + 0.05, at - 0.15) + 0.55, "thud"); }
    if (l.notice) cue(Math.max(start + 0.05, at - 0.15) + 1.64, "thud"); if (l.alarm === true) for (let i = 0; i < Math.min(2, dur / 1.4); i++) cue(at + 0.2 + i * 1.1, "alarm"); if (l.qr && !s.lines.slice(0, s.lines.indexOf(l)).some((q) => q.qr)) { cue((s.lines[0] === l ? start + 0.04 : at - 0.1) + 0.36, "thud"); cue(at + (l.screen ? (l.screenAt || 0) * dur - 0.2 : 1.1), "beep"); } if (l.scan) cue(at + (l.screenAt || 0) * dur + 0.75, "beep");
    if (l.laptop && l.laptop !== "new" && !s.lines.slice(0, s.lines.indexOf(l)).some((q) => q.laptop)) cue(start + 0.4, "thud"); if (l.laptop === "old") { for (let i = 0; i < 5; i++) cue(at + 1.25 + i * 0.15, "pop"); cue(at + 2.5, "error"); }
    if (l.panel) cue(start + 0.05, "magic"); (l.rows || []).forEach(([, k]) => cue(at + k * dur, "pop")); (l.chips || []).forEach(([, k]) => cue(at + k * dur, "pop")); if (l.buzz) for (let i = 0; i < 3; i++) cue(at + 0.1 + i * 0.75, "buzz"); if (l.laptop === "store" && dur > 4) { cue(at + 3.3, "tap"); cue(at + 3.65, "ting"); } if (l.screen === "booking") { cue(at + 1.75, "tap"); cue(at + 2, "ting"); }
    (l.bubbles || []).forEach((_, i) => cue(at + 0.3 + i * 0.35, "pop"));
    const { say, audio, ...keep } = l; return { ...keep, start: at, dur, env: x.env, wav: x.wav };
  });
  t = Math.ceil((t + 0.12) * 30 - 1e-6) / 30; scenes.push( // scenes start on a whole frame, so a finished scene can be moved without drawing it again
    { ...s, start, end: t, lines });
});
const duration = t, tl = { ...story, scenes, duration, title, clean: edit };
const mixIn = JSON.stringify({ duration, music: story.music ?? 0.5, cues, src: spoken.map((x) => x.src) }) + readFileSync("engine/audio.py"), mixKey = createHash("md5").update(mixIn).digest("hex"), keyFile = join(work, "mix.key"), mixFile = join(work, "mix.wav");
const mixJson = () => json("mix.json", { duration, music: story.music ?? 0.5, cues, lines: scenes.flatMap((s) => s.lines) });
if (!existsSync(mixFile) || !existsSync(keyFile) || readFileSync(keyFile, "utf8") !== mixKey) { // skip when nothing changed
  run(py, ["engine/audio.py", "mix", mixJson(), mixFile]); writeFileSync(keyFile, mixKey);
}
console.log(`✓ Voice and music ready. Video length: ${duration.toFixed(1)} s`);
if (has("--voice-only")) { copyFileSync(mixFile, join("out", `${title}-audio.wav`)); console.log(`✓ out/${title}-audio.wav`); process.exit(0); }

const fps = has("--draft") ? 30 : story.fps || 60;
// ---------- page ----------
const put = (p, data) => { const b = Buffer.from(data); if (!existsSync(p) || !readFileSync(p).equals(b)) writeFileSync(p, b); }; // untouched files do not reload the preview
put(join(page, "mix.wav"), readFileSync(mixFile));
// fonts and logo go inside the page: the preview window is not allowed to load them as separate files
const inline = (type, f) => `data:${type};base64,${readFileSync(f).toString("base64")}`, mime = (f) => ({ ".svg": "image/svg+xml", ".jpg": "image/jpeg" })[extname(f).toLowerCase()] || `image/${extname(f).slice(1).toLowerCase()}`;
if (story.brand.logo) tl.logoFile = inline(mime(story.brand.logo), story.brand.logo);
const fonts = [["Rubik", "rubik", "latin", [500, 700, 900]], ["Rubik", "rubik", "latin-ext", [500, 700, 900]], ["Baloo 2", "baloo-2", "devanagari", [800]]];
const range = { latin: "U+0000-00FF,U+2000-206F,U+20AC,U+2122", "latin-ext": "U+0100-02BA,U+20A0-20AB,U+20AD-20C0", devanagari: "U+0900-097F,U+1CD0-1CF9,U+200C-200D" };
const faces = fonts.flatMap(([fam, pkg, sub, ws]) => ws.map((w) => { const name = `${pkg}-${sub}-${w}-normal.woff2`; return { name, file: `node_modules/@fontsource/${pkg}/files/${name}`, rule: (url) => `@font-face{font-family:"${fam}";font-weight:${w};src:url(${url}) format("woff2");unicode-range:${range[sub]}}\n` }; }));
const css = faces.map((f) => f.rule(inline("font/woff2", f.file))).join("");
const esbuild = await import("esbuild");
put(join(page, "app.js"), (await esbuild.build({ entryPoints: ["engine/main.js"], bundle: true, minify: true, format: "iife", write: false, logLevel: "warning" })).outputFiles[0].contents);
put(join(page, "timeline.js"), `window.STORY=${JSON.stringify(tl)};`);
put(join(page, "index.html"), `<!doctype html><html lang="hi"><head><meta charset="utf-8"><title>${title}</title><meta name="viewport" content="width=1080, height=1920"><style>
${css}html,body{margin:0;background:#000}#root{position:relative;width:1080px;height:1920px;overflow:hidden}canvas{position:absolute;left:0;top:0;width:1080px;height:1920px}</style></head>
<body><div id="root" data-composition-id="main" data-start="0" data-duration="${duration}" data-width="1080" data-height="1920" data-fps="${fps}" data-no-timeline>
<canvas id="scene" width="1080" height="1920"></canvas><canvas id="hud" width="1080" height="1920"></canvas>
<audio id="mix" src="mix.wav" data-start="0" data-duration="${duration}" data-track-index="1" data-volume="1"></audio></div>
<script src="timeline.js"></script><script src="app.js"></script></body></html>`);

if (has("--page")) process.exit(0);

// ---------- render ----------
const draft = has("--draft"), sharp = Math.min(3, Math.max(1, Math.round(Number(process.env.SHARP)) || (draft ? 1 : 2))); // the final picture is drawn twice as large and shrunk, which makes every edge smooth
const hf = (a) => run(process.execPath, ["node_modules/hyperframes/dist/cli.js", ...a]), ff = (a) => run("ffmpeg", ["-v", "error", "-y", ...a]);
if (has("--stills")) { // one picture per line, and all of them together on one sheet
  const dir = join("out", title + "-stills"), shots = scenes.flatMap((s, i) => s.lines.map((l, j) => ({ t: l.start + l.dur * 0.7, file: join(dir, `scene-${String(i + 1).padStart(2, "0")}-line-${j + 1}.png`) })));
  mkdirSync(dir, { recursive: true }); for (const f of readdirSync(dir)) if (/^(at|frame|contact|scene|all)-.*\.(png|jpg)$/.test(f)) rmSync(join(dir, f));
  await stills({ page, env, shots, sharp }).catch((e) => stop(`Stills failed: ${e.message}`));
  const list = join(page, "sheet.txt"), across = Math.min(shots.length, 6); writeFileSync(list, shots.map((s) => `file '${resolve(s.file).replaceAll("\\", "/").replaceAll("'", "'\\''")}'\nduration 1`).join("\n"));
  ff(["-f", "concat", "-safe", "0", "-i", list, "-vf", `scale=360:-1,tile=${across}x${Math.ceil(shots.length / across)}:padding=8:color=white`, "-frames:v", "1", "-q:v", "3", join(dir, "all-lines.jpg")]);
  console.log(`✓ ${shots.length} pictures are in ${dir}. All of them together: all-lines.jpg`);
}
else {
  // Each scene is drawn into its own file, named after everything that shapes its picture. Unchanged scenes are reused.
  const version = (p) => JSON.parse(readFileSync(`node_modules/${p}/package.json`, "utf8")).version, drawing = readdirSync("engine").filter((f) => f.endsWith(".js")).map((f) => readFileSync(join("engine", f), "utf8")).join("");
  const names = [...new Set(scenes.flatMap((s) => (s.people || []).map((p) => p.who)))]; // their order gives each person their own rhythm
  const plan = (method) => { // the method is part of the name: scenes from two different encoders do not fit into one video
    const look = createHash("md5").update(drawing).update(story.brand.logo ? readFileSync(story.brand.logo) : "")
      .update(JSON.stringify([version("three"), method, fps, draft, edit, story.brand, story.shop, Math.max(3, ...scenes.flatMap((s) => s.lines.map((l) => l.crowd || 0)))])).digest("hex");
    return scenes.map((s, i) => {
      const words = edit ? { caption: 0, captionAt: 0 } : {}, own = JSON.stringify({ ...s, ...words, start: 0, end: s.end - s.start, lines: s.lines.map(({ wav, tone, take, speed, pitch, pause, ...l }) => ({ ...l, ...words, start: l.start - s.start })) }, (_, v) => (typeof v === "number" ? +v.toFixed(5) : v));
      const people = (s.people || []).map((p) => [names.indexOf(p.who), story.cast[p.who]]);
      return { s, i, from: s.start, frames: Math.round((s.end - s.start) * fps), file: join(cache, createHash("md5").update(look + own + JSON.stringify([people, i, i === scenes.length - 1])).digest("hex").slice(0, 16) + ".mp4") };
    });
  };
  const say = (c) => console.log(`Scene ${c.i + 1}: ${(c.s.end - c.s.start).toFixed(1)} s`), left = () => clips.filter((c) => !existsSync(c.file));
  const keep = (c, file) => { // finished scenes are kept, so a stopped render carries on where it was
    const got = Number(run("ffprobe", ["-v", "error", "-show_entries", "stream=nb_frames", "-of", "csv=p=0", file], { stdio: ["ignore", "pipe", "inherit"] })); if (got !== c.frames) stop(`Scene ${c.i + 1} has ${got} frames instead of ${c.frames}. Run the same command again.`);
    renameSync(file, c.file);
  };
  let clips = plan(process.env.SLOW ? "hyperframes" : `${encoder()} x${sharp}`), todo = left(), shown = 0; const began = Date.now();
  console.log(todo.length ? `Drawing ${todo.length} of ${clips.length} scenes (${todo.map((c) => c.i + 1).join(", ")}). The others have not changed.` : "No scene has changed. Nothing to draw.");
  if (todo.length && !process.env.SLOW) await film({ page, env, clips: todo, fps, draft, sharp, started: say, done: keep, percent: (p) => { if (p >= shown + 5 || p === 100) console.log(`Drawn ${(shown = Math.floor(p))}%`); } }).then(() => console.log(`Drawing took ${Math.round((Date.now() - began) / 1000)} seconds.`), (e) => { console.warn(`! The fast way did not work here: ${e.message}. Going on with the slow way.`); clips = plan("hyperframes"); });
  for (const c of left()) { // the slow way: HyperFrames takes a screenshot of every frame. It works on almost any computer
    const raw = join(page, "scene.mp4"), cut = join(page, "cut.mp4"); say(c);
    hf(["render", page, "--fps", String(fps), "--output", raw, "--quality", draft ? "draft" : "high", ...(process.env.WORKERS ? ["--workers", process.env.WORKERS] : []), "--start", c.s.start.toFixed(6), "--end", c.s.end.toFixed(6)]);
    ff(["-i", raw, "-map", "0:v", "-c", "copy", cut]); keep(c, cut);
  }
  const week = Date.now() - 7 * 864e5, used = new Set(clips.map((c) => c.file)); for (const f of readdirSync(cache).map((f) => join(cache, f))) if (!used.has(f) && statSync(f).mtimeMs < week) rmSync(f); // forget old versions

  if (edit) {
    const { writeEdit, voiceName } = await import("./engine/edit.mjs"), dir = join("edit", title), voices = scenes.flatMap((s) => s.lines).filter((l) => l.wav); voices.forEach((l, i) => (l.file = voiceName(l, i)));
    mkdirSync(join(dir, "assets"), { recursive: true }); run(py, ["engine/audio.py", "stems", mixJson(), join(dir, "assets")]);
    const kept = writeEdit({ dir, record: join(work, "edit.json"), scenes, clips: clips.map((c) => c.file), voices, faces, fresh: has("--fresh") });
    console.log(`\n✓ Timeline ready: ${dir}`); if (kept.length) console.log(`! Your hand edits were kept in: ${kept.join(", ")}. If the story's timing changed, add --fresh to start over (your version is saved beside it).`);
    if (!has("--no-open")) run(`npx -y openfilm@latest open "${dir}"`, [], { shell: true });
  } else {
    const out = join("out", title + (draft ? "-draft" : "") + ".mp4"), list = join(page, "list.txt"); writeFileSync(list, clips.map((c) => `file '${resolve(c.file).replaceAll("\\", "/").replaceAll("'", "'\\''")}'`).join("\n"));
    ff(["-f", "concat", "-safe", "0", "-i", list, "-i", mixFile, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out]);
    console.log(`\n✓ Your video: ${out}\n`);
  }
}
