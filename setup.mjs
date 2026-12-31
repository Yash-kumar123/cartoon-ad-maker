// Sets up this project on a new computer. Safe to run again: it only does what is missing.
//   node setup.mjs            install everything, then make a small test video. With an NVIDIA card, also the better voices
//   node setup.mjs --check    only look at what is ready and what is missing
//   node setup.mjs --voice    install the better voices (VoxCPM2) without an NVIDIA card too: they work, but slowly
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream, existsSync, mkdirSync, renameSync, rmSync, statSync } from "node:fs";
import { homedir, totalmem } from "node:os";
import { join } from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
process.chdir(import.meta.dirname);

const has = (f) => process.argv.includes(f), win = process.platform === "win32", mac = process.platform === "darwin";
const env = { ...process.env, PYTHONUTF8: "1", PIP_DISABLE_PIP_VERSION_CHECK: "1", HYPERFRAMES_NO_TELEMETRY: "1", DO_NOT_TRACK: "1" };
const bin = (dir, name) => join(dir, win ? `Scripts/${name}.exe` : `bin/${name}`), PY = bin(".venv", "python"), VOICE = join(homedir(), ".voicelab");
const HF = "node_modules/hyperframes/dist/cli.js", LINK = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/";
const MODELS = [
  ["kokoro-v1.0.onnx", 325532387, "7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5"],
  ["voices-v1.0.bin", 28214398, "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d"],
];

const ask = (cmd, args) => { const r = spawnSync(cmd, args, { env, encoding: "utf8", timeout: 90000 }); return r.status === 0 ? r.stdout.trim() : null; };
const run = (cmd, args, o = {}) => new Promise((ok, bad) => spawn(cmd, args, { env, stdio: "inherit", ...o }).on("error", bad).on("exit", (c) => (c ? bad(new Error(`${[cmd, ...args].join(" ").slice(0, 120)} stopped with code ${c}`)) : ok())));
const stop = (m) => { console.error(`\n✗ ${m}\n`); process.exit(1); };
const line = (good, name, note = "") => console.log(`${good ? "✓" : "✗"} ${name.padEnd(18)} ${note}`);

// ---------- the programs you install yourself ----------
const get = (w, m, l) => (win ? w : mac ? m : l);
function findPython(newest = 14) { // the first supported one on this computer: 3.10 to 3.14
  for (const [cmd, ...pre] of [...(win ? [["py", "-3"]] : []), ["python3"], ["python"], ...["3.14", "3.13", "3.12", "3.11", "3.10"].map((v) => (win ? ["py", `-${v}`] : [`python${v}`]))]) {
    const v = ask(cmd, [...pre, "-c", "import sys;print(*sys.version_info[:2])"])?.split(" ").map(Number);
    if (v && v[0] === 3 && v[1] >= 10 && v[1] <= newest) return { cmd, pre, version: v.join(".") };
  }
}
function programs() {
  const [a, b] = process.versions.node.split(".").map(Number), node = a > 22 || (a === 22 && b >= 19), python = findPython(), ffmpeg = ask("ffmpeg", ["-version"]) && ask("ffprobe", ["-version"]);
  line(node, "Node.js", node ? process.versions.node : `${process.versions.node} is too old. ${get("winget install OpenJS.NodeJS.LTS", "brew install node", "install Node.js 22.19 or newer from nodejs.org")}`);
  line(python, "Python", python ? python.version : `3.10 to 3.14 not found. ${get("winget install Python.Python.3.12", "brew install python@3.12", "sudo apt install python3 python3-venv")}`);
  line(ffmpeg, "FFmpeg", ffmpeg ? ffmpeg.split(" ")[2] : `not found. ${get("winget install Gyan.FFmpeg", "brew install ffmpeg", "sudo apt install ffmpeg")}`);
  return { ok: node && python && ffmpeg, python };
}

// ---------- the graphics card: VoxCPM2, the better voice, is fast on an NVIDIA card with 6 GB and about 6 times slower without one ----------
const smi = ask("nvidia-smi", ["--query-gpu=name,memory.total", "--format=csv,noheader,nounits"])?.split("\n")[0].split(", "), fast = Number(smi?.[1]) >= 5900;
const cardNote = !smi ? "not found on this computer" : `${smi[0].trim()} (${Math.round(smi[1] / 1024)} GB)${fast ? "" : ": too small for fast voices, they need 6 GB"}`;
const slowVoice = () => console.log(`
! ${smi ? "The NVIDIA card in this computer is too small for the better voices." : "No NVIDIA card was found on this computer."}
  Your videos use the free online voices. They work now and need internet.

  Do you want better voices? Then install VoxCPM2 with this command:

      node setup.mjs --voice

  It works without the card, but making voices takes much longer:
  about 2 to 3 minutes for each line, instead of about 20 seconds.
  It downloads about 6 GB and needs 16 GB of memory${totalmem() < 15e9 ? `. This computer has ${Math.round(totalmem() / 2 ** 30)} GB, so it may not work here` : ""}.`);

// ---------- what this script installs ----------
const ready = {
  parts: () => ["hyperframes", "puppeteer-core", "three", "esbuild", "@fontsource/rubik", "@fontsource/baloo-2"].every((p) => existsSync(`node_modules/${p}/package.json`)),
  python: () => existsSync(PY) && ask(PY, ["-c", "import kokoro_onnx, edge_tts, soundfile, scipy.signal; print('ok')"]) === "ok",
  models: () => MODELS.every(([n, size]) => existsSync(join("models", n)) && statSync(join("models", n)).size === size),
  browser: () => existsSync(HF) && !!ask(process.execPath, [HF, "browser", "path"]),
  voice: () => existsSync(bin(VOICE, "python")) && ask(bin(VOICE, "python"), ["-c", `import importlib.util as u, torch; print('ok' if u.find_spec('voxcpm') and (torch.cuda.is_available() or ${fast ? "False" : "True"}) else 'no')`]) === "ok",
};
const NAMES = { parts: ["Video tools", "node_modules"], python: ["Voice tools", ".venv"], models: ["Offline voice", "models"], browser: ["Render browser", "Chrome, used in the background"] };

async function model([name, size, sum]) {
  const file = join("models", name), part = file + ".part"; mkdirSync("models", { recursive: true });
  if (existsSync(file) && statSync(file).size === size) return;
  console.log(`Downloading ${name} (${Math.round(size / 1e6)} MB)...`);
  const r = await fetch(LINK + name); if (!r.ok) throw new Error(`Download of ${name} failed (${r.status}). Check the internet and run this again.`);
  let done = 0, next = 25; const count = new Transform({ transform(c, _, ok) { done += c.length; if ((done / size) * 100 >= next) { console.log(`  ${name}: ${next}%`); next += 25; } ok(null, c); } });
  await pipeline(Readable.fromWeb(r.body), count, createWriteStream(part));
  const h = createHash("sha256"); await pipeline(createReadStream(part), h);
  if (h.digest("hex") !== sum) { rmSync(part); throw new Error(`${name} arrived damaged. Run this again.`); }
  renameSync(part, file);
}

async function voice() { // copies a short clip's voice and acts each line
  const python = findPython(13); if (!python) throw new Error(`It needs Python 3.10 to 3.13. ${get("winget install Python.Python.3.12", "brew install python@3.12", "sudo apt install python3.12 python3.12-venv")}`);
  if (!existsSync(bin(VOICE, "python"))) await run(python.cmd, [...python.pre, "-m", "venv", VOICE]);
  await run(bin(VOICE, "python"), ["-m", "pip", "install", "-r", fast ? "requirements-voice.txt" : "requirements-voice-slow.txt"]);
  if (!ready.voice()) throw new Error(fast ? "The voice tool cannot use the NVIDIA card. Update its driver from nvidia.com." : "The voice tool does not start.");
}

console.log("\nPrograms on this computer"); const { ok, python } = programs(); console.log(`${fast ? "✓" : "–"} ${"NVIDIA card".padEnd(18)} ${cardNote}`);
if (!ok && !has("--check")) stop("Install the programs marked ✗, open a new terminal, then run this again.");

if (!has("--check")) {
  const todo = [];
  if (!ready.parts()) todo.push(run(`npm ${existsSync("package-lock.json") ? "ci" : "install"} --no-audit --no-fund`, [], { shell: true }));
  if (!ready.python()) todo.push((async () => { if (!existsSync(PY)) await run(python.cmd, [...python.pre, "-m", "venv", ".venv"]); await run(PY, ["-m", "pip", "install", "-q", "-r", "requirements.txt"]); })());
  if (!ready.models()) todo.push(Promise.all(MODELS.map(model)));
  if (todo.length) console.log("\nInstalling, a few minutes..."); // all at the same time
  const failed = (await Promise.allSettled(todo)).filter((r) => r.status === "rejected"); if (failed.length) stop(failed.map((f) => f.reason.message).join("\n  "));
  if (!ready.browser()) await run(process.execPath, [HF, "browser", "ensure"]);
}

console.log("\nIn this project"); let good = !!ok;
for (const [k, [name, note]] of Object.entries(NAMES)) { const r = ready[k](); good &&= r; line(r, name, r ? note : "missing. Run: node setup.mjs"); }
let better = ready.voice(); if (has("--check") || better) console.log(`${better ? "✓" : "–"} ${"Better voices".padEnd(18)} ${better ? `VoxCPM2${fast ? "" : ", slow without an NVIDIA card"}` : "not installed. Run: node setup.mjs" + (fast ? "" : " --voice   (slow without an NVIDIA card)")}`);
if (!good) stop("Not ready yet. Fix the lines marked ✗, then run: node setup.mjs");

if (!has("--check")) {
  console.log("\nMaking a small test video (about a minute)..."); const video = "out/hello-draft.mp4"; rmSync(video, { force: true });
  await run(process.execPath, ["make.mjs", "examples/hello.js", "--draft"], { stdio: ["ignore", "pipe", "inherit"] }).catch((e) => stop(`The test video failed: ${e.message}\n  Run this to see why: node make.mjs examples/hello.js --draft`));
  const seen = ask("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type", "-of", "csv=p=0", video]) || ""; if (!/video/.test(seen) || !/audio/.test(seen)) stop("The test video has no picture or no sound. Run: node make.mjs examples/hello.js --draft");
  line(true, "Test video", video);
  if (!better && (fast || has("--voice"))) {
    console.log(`\n${fast ? "NVIDIA card found. " : ""}Installing the better voices, VoxCPM2: about ${fast ? 5 : 1} GB now, and 5 GB more when you make the first voice.\nEverything else is ready, so you can stop this with Ctrl+C and run it again later.\n`);
    better = await voice().then(() => true, (e) => console.error(`\n✗ The better voices could not be installed: ${e.message}\n  Everything else works, with the online voices. To try again: node setup.mjs${fast ? "" : " --voice"}`));
    if (better) line(true, "Better voices", `VoxCPM2${fast ? "" : ". Making voices is slow on this computer: about 2 to 3 minutes for each line"}`);
  } else if (!better) slowVoice();
}
console.log("\n✓ Ready. Make a video: change story.js, then run  npm run make\n");
