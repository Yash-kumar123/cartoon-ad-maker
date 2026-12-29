// npm run preview: plays the video in the browser and rebuilds it every time you save the story file.
import { spawn } from "node:child_process";
import { existsSync, watch } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";

export async function live(storyFile, title, env) {
  const node = (a, input) => spawn(process.execPath, a, { env, stdio: [input, "inherit", "inherit"] });
  let busy = false, again = false, timer;
  const build = () => new Promise((done) => // no keyboard input: Python hangs on Windows if it shares it with the preview
    node(["make.mjs", storyFile, "--page"], "ignore").on("exit", (code) => done(code === 0)));
  const update = async () => { // one build at a time; a save during a build starts one more
    if (busy) { again = true; return; }
    busy = true;
    do { again = false; const ok = await build(); console.log(ok ? "✓ Preview is up to date. Save the story file to see your next change." : "! Fix the story file and save it again. The preview still shows the last good version."); } while (again);
    busy = false;
  };
  const soon = () => { clearTimeout(timer); timer = setTimeout(update, 250); }; // editors often write a file twice
  watch(dirname(resolve(storyFile)), (_, f) => f === basename(storyFile) && soon());
  for (const d of ["engine", "assets"]) if (existsSync(d)) watch(d, { recursive: true }, (_, f) => /\.(js|py|wav|mp3|png|jpe?g|svg|webp)$/i.test(f || "") && soon());
  await update();
  const page = join("build", title, "page");
  if (!existsSync(join(page, "index.html"))) { console.error("\n✗ Nothing to show yet. Fix the story file, then run this again.\n"); process.exit(1); }
  node(["node_modules/hyperframes/dist/cli.js", "preview", page, "--foreground", ...process.argv.filter((a) => a === "--no-open" || a.startsWith("--port="))], "inherit").on("exit", (code) => process.exit(code ?? 0));
}
