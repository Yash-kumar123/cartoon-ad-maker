// npm run edit: puts the video on a real timeline (scenes, captions, voices, sounds, music) that you can change by hand.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chunks } from "./hud.js";

const md5 = (s) => createHash("md5").update(s).digest("hex"), sec = (t) => String(+t.toFixed(6)), esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const clock = (t, dot) => { const ms = Math.round(t * 1000), p = (n, w = 2) => String(n).padStart(w, "0"); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)}${dot}${p(ms % 1000, 3)}`; };

// one file name per spoken line, e.g. voice-03-meena.wav
export const voiceName = (l, i) => `voice-${String(i + 1).padStart(2, "0")}${l.who ? "-" + l.who.replace(/[^\w-]/g, "") : ""}.wav`;

function captions(scenes) { // same words and timing as in the video
  const list = scenes.flatMap((s) => { let phone = false; return s.lines.flatMap((l) => { phone ||= !!l.screen; const at = l.captionAt || s.captionAt || (phone ? "bottom" : "top"); return chunks(l).map((k) => ({ ...k, y: at === "bottom" ? 85.4 : 15.6 })); }); });
  const vtt = `WEBVTT

STYLE
::cue { font-family: Rubik, "Baloo 2", sans-serif; font-weight: 900; font-size: 92px; line-height: 1.1; color: #ffffff; background: none; -webkit-text-stroke: 24px #17111c; paint-order: stroke fill; }
::cue(.yellow) { color: #ffdb3d; font-size: 106px; }

` + list.map((k, i) => { const text = esc(k.words.join(" ")); return `c${i + 1}\n${clock(k.at, ".")} --> ${clock(k.end, ".")} line:${k.y}%,center position:50% size:90% align:center\n${k.hi ? `<c.yellow>${text}</c>` : text}\n`; }).join("\n");
  return { vtt, srt: list.map((k, i) => `${i + 1}\n${clock(k.at, ",")} --> ${clock(k.end, ",")}\n${k.words.join(" ")}\n`).join("\n") };
}

function film(scenes, voices, fontCss) {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=1080, height=1920">
<style>
${fontCss}</style>
</head>
<body>
<section>
  <track kind="captions" src="captions.vtt" srclang="hi-Latn" label="Captions">
</section>
<section>
${scenes.map((s, i) => `  <video id="scene-${i + 1}" src="assets/scene-${String(i + 1).padStart(2, "0")}.mp4" at="${sec(s.start)}"></video>`).join("\n")}
</section>
<section>
${voices.map((l) => `  <audio id="${l.file.replace(".wav", "")}" src="assets/${l.file}" at="${sec(l.start)}"></audio>`).join("\n")}
</section>
<section>
  <audio id="sounds" src="assets/sounds.wav"></audio>
</section>
<section>
  <audio id="music" src="assets/music.wav" overrides='[{"audio":{"duck":8}}]'></audio>
</section>
</body>
</html>
`;
}

// Writes the project folder. Pictures and sounds are always refreshed. The timeline and captions are only replaced if nobody changed them by hand.
export function writeEdit({ dir, record, scenes, clips, voices, faces, fresh }) {
  mkdirSync(join(dir, "assets"), { recursive: true });
  clips.forEach((f, i) => copyFileSync(f, join(dir, "assets", `scene-${String(i + 1).padStart(2, "0")}.mp4`)));
  mkdirSync(join(dir, "fonts"), { recursive: true }); for (const f of faces) copyFileSync(f.file, join(dir, "fonts", f.name));
  const { vtt, srt } = captions(scenes), made = existsSync(record) ? JSON.parse(readFileSync(record, "utf8")) : {}, kept = [];
  for (const [name, text] of [["film.html", film(scenes, voices, faces.map((f) => f.rule("fonts/" + f.name)).join(""))], ["captions.vtt", vtt], ["captions.srt", srt]]) {
    const p = join(dir, name), old = existsSync(p) ? readFileSync(p, "utf8") : null;
    if (old !== null && old !== text && md5(old) !== made[name]) {
      if (!fresh) { kept.push(name); continue; }
      renameSync(p, join(dir, name.replace(".", `-old-${Date.now()}.`)));
    }
    writeFileSync(p, text); made[name] = md5(text);
  }
  writeFileSync(record, JSON.stringify(made));
  return kept;
}
