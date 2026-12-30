// Draws the page in hidden browsers and turns the frames into video files. Used by make.mjs.
// The frames go straight from the graphics card to FFmpeg. That is much faster than a screenshot of every frame, and nothing is lost on the way.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { cpus, totalmem } from "node:os";
import { extname, join } from "node:path";
const TYPE = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8" }, COLOUR = ["-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"], W = 1080, H = 1920;

// NVIDIA cards have a video encoder of their own, which leaves the processor free. Everyone else uses x264.
let found; export const encoder = () => (found ??= !process.env.NO_GPU && spawnSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "color=s=256x256:d=0.1", "-c:v", "h264_nvenc", "-f", "null", "-"], { stdio: "ignore", timeout: 20000 }).status === 0 ? "nvenc" : "x264");
const settings = (draft) => (encoder() === "nvenc" ? ["-c:v", "h264_nvenc", "-preset", draft ? "p3" : "p5", "-tune", "hq", "-rc", "vbr", "-cq", draft ? "30" : "24", "-b:v", "0", "-spatial-aq", "1", "-temporal-aq", "1", "-rc-lookahead", "20"] : ["-c:v", "libx264", "-preset", draft ? "veryfast" : "fast", "-crf", draft ? "24" : "15", "-aq-mode", "3", "-aq-strength", "0.8"]);

async function studio(page, env, count, work) { // opens the page in some browsers, gives them to work(), and always closes them again
  const { default: chrome } = await import("puppeteer-core"), path = spawnSync(process.execPath, ["node_modules/hyperframes/dist/cli.js", "browser", "path"], { env, encoding: "utf8", timeout: 60000 }).stdout?.trim().split(/\r?\n/).at(-1);
  if (!path || !existsSync(path)) throw new Error("the render browser is missing. Run: node setup.mjs");
  const jobs = new Map(), open = [];
  const server = createServer({ highWaterMark: 1 << 20 }, (req, res) => {
    const m = /^\/frame\/(\d+)\/(\d+)$/.exec(req.url), s = m && jobs.get(m[1]);
    if (req.method === "POST") { const c = []; req.on("data", (d) => c.push(d)); req.on("end", () => (s ? s.take(+m[2], c, () => res.end()) : res.writeHead(404).end())); return; }
    const f = { "/": "index.html", "/app.js": "app.js", "/timeline.js": "timeline.js" }[req.url]; if (!f) return res.writeHead(204).end();
    res.writeHead(200, { "content-type": TYPE[extname(f)] }); res.end(readFileSync(join(page, f)));
  });
  await new Promise((ok, no) => server.once("error", no).listen(0, "127.0.0.1", ok));
  const kill = () => { for (const b of open) b.process()?.kill(); }; process.on("exit", kill);
  const gpu = process.env.NO_GPU ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : ["--enable-gpu", "--ignore-gpu-blocklist", "--force_high_performance_gpu", ...(process.platform === "win32" ? ["--use-angle=d3d11"] : process.platform === "darwin" ? ["--use-angle=metal"] : ["--enable-unsafe-swiftshader"])];
  try {
    return await work(async () => {
      const b = await chrome.launch({ executablePath: path, headless: "shell", protocolTimeout: 0, args: [...gpu, "--disable-background-timer-throttling", "--disable-renderer-backgrounding"], defaultViewport: { width: W, height: H } }); open.push(b);
      const p = await b.newPage(), bad = new Promise((_, no) => { p.on("pageerror", (e) => no(new Error(`the drawing code stopped: ${e.message}`))); p.on("error", no); b.on("disconnected", () => no(new Error("the render browser closed"))); }); bad.catch(() => {});
      const ask = (f, ...a) => Promise.race([p.evaluate(f, ...a), bad]);
      await p.goto(`http://127.0.0.1:${server.address().port}/`); await ask(() => window.__ready);
      const slow = await ask(() => { const g = document.getElementById("scene").getContext("webgl2"), d = g.getExtension("WEBGL_debug_renderer_info"); return /swiftshader|llvmpipe|basic render/i.test(g.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : g.RENDERER)); }); return { ask, slow, jobs };
    }, count);
  } finally { process.off("exit", kill); await Promise.all(open.map((b) => b.close().catch(() => b.process()?.kill()))); server.closeAllConnections(); server.close(); }
}

const tabs = (draft) => Math.max(1, Number(process.env.WORKERS) || (cpus().length >= 12 && totalmem() > 12e9 ? (draft ? 3 : 2) : 1));

// clips: [{ i, from, frames }]. started(clip) and done(clip, file) are called for each one, percent(0 to 100) on the way.
export function film({ page, env, clips, fps, draft, sharp, started, done, percent }) {
  const queue = [...clips].sort((a, b) => b.frames - a.frames); // longest first, so all browsers finish at about the same time
  const all = clips.reduce((n, c) => n + c.frames, 0); let drawn = 0;
  return studio(page, env, Math.min(tabs(draft), clips.length), (open, count) => Promise.all(Array.from({ length: count }, async (_, k) => {
    const { ask, slow, jobs } = await open();
    for (let c; (c = queue.shift()); ) {
      started(c); const part = join(page, `part${k}.mp4`), id = String(c.i); let next = 0, last = Date.now(), errors = "";
      const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "yuv420p", ...COLOUR, "-s", `${W}x${H}`, "-r", String(fps), "-i", "-", ...settings(draft), "-bf", "0", "-g", String(fps * 2), "-pix_fmt", "yuv420p", ...COLOUR, "-chroma_sample_location", "left", part], { stdio: ["pipe", "ignore", "pipe"] });
      ff.stdin.on("error", () => {}); ff.stdin.setMaxListeners(40); ff.stderr.on("data", (d) => { errors += d; });
      const end = new Promise((ok, no) => { ff.on("error", no); ff.on("exit", (code) => (code ? no(new Error(`FFmpeg stopped: ${errors.trim().slice(0, 300)}`)) : ok())); }), wait = new Map(); end.catch(() => {});
      jobs.set(id, { take: (n, data, ok) => { wait.set(n, [data, ok]); last = Date.now(); while (wait.has(next)) { const [d, answer] = wait.get(next); wait.delete(next++); percent((++drawn / all) * 100); let room = true; for (const x of d) room = ff.stdin.write(x); if (room) answer(); else ff.stdin.once("drain", answer); } } });
      let watch; const stuck = new Promise((_, no) => { watch = setInterval(() => Date.now() - last > 120000 && no(new Error("no new frame for two minutes")), 5000); });
      try {
        await Promise.race([ask((o) => window.__film(o, (n, b) => fetch(`/frame/${o.id}/${n}`, { method: "POST", body: b })), { id, from: c.from, frames: c.frames, fps, q: slow ? 1 : sharp }), stuck, end.then(() => { throw new Error("FFmpeg closed too early"); })]);
        ff.stdin.end(); await end;
      } catch (e) { ff.kill(); throw e; } finally { clearInterval(watch); jobs.delete(id); }
      if (next !== c.frames) throw new Error(`scene ${c.i + 1} has ${next} frames instead of ${c.frames}`); done(c, part);
    }
  })));
}

export const stills = ({ page, env, shots, sharp }) => studio(page, env, 1, async (open) => { // shots: [{ t, file }]
  const { ask, slow } = await open();
  for (const s of shots) writeFileSync(s.file, Buffer.from(await ask(async (t, q) => { const b = await window.__still(t, q); return new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result.split(",")[1]); r.readAsDataURL(b); }); }, s.t, slow ? 1 : sharp), "base64"));
});
