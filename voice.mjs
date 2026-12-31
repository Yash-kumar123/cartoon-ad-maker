// Invents a new speaker for the expressive voice from a description. Nobody real is copied.
//   node voice.mjs shopkeeper "middle-aged man, deep warm voice"      saves assets/voices/shopkeeper.wav
//   node voice.mjs shopkeeper "middle-aged man, deep warm voice" 2    another try: shopkeeper-2.wav
// Then use it in a story:  voices: { meena: { clip: "assets/voices/shopkeeper.wav", person: "middle-aged man", tone: "friendly" } }
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, openSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
process.chdir(import.meta.dirname);
const [name, person, take = "1"] = process.argv.slice(2), stop = (m) => { console.error(`\n✗ ${m}\n`); process.exit(1); };
if (!name || !person || !/^[\w-]+$/.test(name) || !/^[1-9]\d?$/.test(take)) stop('Write a short name (letters and numbers) and a description, e.g.  node voice.mjs shopkeeper "middle-aged man, deep warm voice"');
const python = [process.env.VOICE_PYTHON, join(homedir(), ".voicelab/Scripts/python.exe"), join(homedir(), ".voicelab/bin/python")].find((p) => p && existsSync(p));
if (!python) stop("The expressive voice is not installed. Run: node setup.mjs --voice   (slow without an NVIDIA card)");
const out = `assets/voices/${name}${take === "1" ? "" : "-" + take}.wav`; if (existsSync(out)) stop(`${out} exists already. Choose another name, or add a number for another try.`);
const pitch = /\b(woman|female|girl|lady|aunty)\b/i.test(person) ? 215 : /\b(man|male|boy|uncle)\b/i.test(person) ? 122 : undefined; // so a man does not come out with a woman's voice
const text = "नमस्ते! आज का दिन बहुत अच्छा है। दुकान खुल गई है, सामान ready है, और customers भी आने लगे हैं।", jobs = "build/new-voice.json", errors = "build/new-voice-errors.txt";
mkdirSync("assets/voices", { recursive: true }); mkdirSync("build", { recursive: true }); writeFileSync(jobs, JSON.stringify([{ text, tone: person, take: Number(take), pitch, out }]));
if (spawnSync(python, ["engine/voice_vox.py", jobs], { env: { ...process.env, PYTHONUTF8: "1" }, stdio: ["ignore", "inherit", openSync(errors, "w")] }).status !== 0) stop(`The voice could not be made. Close other programs, because they fill the graphics card or the memory, and try again. The reason is at the end of ${errors}`);
console.log(`\n✓ ${out}   Listen to it. For a different one, add a number: node voice.mjs ${name} "${person}" ${Number(take) + 1}\n`);
