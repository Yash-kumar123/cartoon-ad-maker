# Cartoon ad maker: instructions for AI tools

This project turns one story file into a vertical (1080×1920) 3D cartoon ad: voices, captions, music, sound effects and MP4. Everything is drawn by code. You write the story file and run the commands. The person you work with may not use the command line, so run everything for them and explain results in plain words.

## What to do

| The user… | You |
|---|---|
| is on a new computer | follow "For AI tools" in `SETUP.md`; `node setup.mjs --check` must end with "Ready" |
| says "set up Vaxalor" | follow `VAXALOR-SETUP.md`. Ask for the Vaxalor pack first when `vaxalor.md` is missing |
| wants a video for Vaxalor or with Anshul CEO | follow `vaxalor.md`. Not there? `VAXALOR-SETUP.md` |
| wants a new video | follow "Make a reel" below |
| sends a filled-in form from `SCRIPT-TEMPLATE.md` | that is the brief: start at step 1 and ask only for what is missing |
| asks how to send an idea, scene or script | show them the two forms in `SCRIPT-TEMPLATE.md` |
| wants a change to a finished video | edit its story file, check with `--stills`, render again. Only changed scenes are redrawn |
| wants to watch or move things by hand | `--preview` or `--edit`; see "Watch it live and edit by hand" in `README.md` |
| wants a new set, prop, action or phone screen | see "Changing the engine" below |
| wants it on GitHub | "Put your own copy on GitHub" in `SETUP.md` |

## Make a reel

**1. Ask for the brief first.** Never start from a guess. In one message, ask what is still missing: what the reel is about, who should watch it, what they should do at the end (comment word, website, call), length, language, characters, brand name, logo, colours and contact details, and any facts or offers it must mention. If they prefer to write it down, give them a form from `SCRIPT-TEMPLATE.md`. With Form B, keep their scenes and words: suggest improvements, don't replace them silently.

**2. Write the script and get it approved.** Save it as `<name>-script.txt` (these stay private and out of git): number the scenes; for each one the place, the time and what is seen; for each line who speaks, the feeling, the words and an empty `CHANGE:` line. Say plainly when they ask for something the engine cannot show yet. What works:
- 30 to 60 seconds, 8 to 12 short scenes. The first line is a problem or a question the viewer knows.
- Two or three characters who talk to each other, one running joke, one clear offer, one call to action.
- Something moves in every scene: people walk in, the camera glides, a prop falls, the time of day changes.

**3. Write `<name>.js`.** Save it next to `story.js` and copy its structure. Every option is in `README.md`, and `examples/all-options.js` uses each one once. A crowd, laptop, notice or newspaper stays until its scene ends, so give each its own scene. Never overwrite somebody's existing story file.
- `say` is what the voice reads: Hindi words in हिंदी, English words in English. `caption` is what the screen shows, in Latin letters, with `*stars*` around the yellow words.
- Brand names may need Hindi spelling in `say`.
- Set `brand.qr` whenever a QR code is shown.

**4. Voices.** `node make.mjs <name>.js --voice-only` writes `out/<name>-audio.wav`. Let the user listen and approve before you draw anything.
- Best: a clip from `assets/voices` with `person` and a `tone` on every line (VoxCPM2; `node setup.mjs` installs it when there is an NVIDIA card). Invent a new speaker with `node voice.mjs <name> "<description>"`; try two or three and let the user choose. A bad line gets `take: 2`.
- No NVIDIA card: `hi-IN-MadhurNeural` (man) and `hi-IN-SwaraNeural` (woman), online. VoxCPM2 also works there after `node setup.mjs --voice`, but takes about 2 to 3 minutes for each line. Let the user choose.
- Very short lines (one or two words) sound worst. Make them a little longer.

**5. Look at every picture.** `node make.mjs <name>.js --stills` writes one picture per line to `out/<name>-stills`, and all of them together to `all-lines.jpg`. Open that sheet first, then the single pictures. Check cut-off words, covered faces, wrong moods, empty scenes and spelling.

**6. Render.** Final: `node make.mjs <name>.js` → `out/<name>.mp4`, about 2 minutes per minute of video on an RTX 3050 laptop, and much longer without a graphics card. A laptop on battery is slower. Run it in the background. A stopped render continues where it was. Use `--draft` when the user wants to see the movement sooner.

**7. Check the result before you say it is done.** Look at frames from the start, every scene change and the end. Confirm that it has sound and the expected length.

**8. Keep the video folder clean.** Only finished videos lie directly in the output folder, so the user sees them at once. Covers, captions, voice samples, pictures, tests and old versions go into `other-files/` inside it. Move an old version there, never delete it.

## Rules

1. Only true claims. Prices, laws, dates and offers come from the user or from an official source you opened. Tell the user when something is out of date or could not be confirmed.
2. Every video uses the user's own brand. Never leave example names, prices, contacts or links in a real video, and never use another company's brand.
3. Never copy a real person's voice, face or brand without permission. No clips, music or characters from films, TV or other creators.
4. Ask before installing system programs, signing in anywhere, pushing to GitHub or posting. The user signs in themselves. Keys and passwords never go into a project file. Story files, scripts, logos and voices are ignored by git on purpose: never add them with `git add -f` unless the user asks.
5. Never delete or overwrite the user's videos, story files or hand edits (`edit/`). `--fresh` replaces a hand-edited timeline (a copy is kept): use it only when asked.
6. One heavy job at a time. Voice making and rendering both fill the graphics card and slow each other down many times over.

## Commands

```
node setup.mjs --check                 is everything installed?
node voice.mjs <name> "<description>"   new speaker         -> assets/voices/<name>.wav
node make.mjs <name>.js --voice-only   sound only          -> out/<name>-audio.wav
node make.mjs <name>.js --stills       one picture a line  -> out/<name>-stills/
node make.mjs <name>.js --draft        30 fps, quicker     -> out/<name>-draft.mp4
node make.mjs <name>.js                60 fps, final       -> out/<name>.mp4
node make.mjs <name>.js --preview      live in the browser, rebuilt on every save (keeps running)
node make.mjs <name>.js --edit         timeline for editing by hand -> edit/<name>/
```

Without a name, `story.js` is used. `--preview` and `--edit` open the user's browser; add `--no-open` to stop that. On weak computers set `WORKERS=1` and `SHARP=1` (see "How a render works" in `README.md`).

## Where things are

| | |
|---|---|
| Every story option | `README.md`, `examples/all-options.js` |
| Forms for ideas and scripts | `SCRIPT-TEMPLATE.md` |
| Checks, voices, timeline, page, scene cache | `make.mjs` |
| Hidden browsers, frames to video, stills | `engine/render.mjs` |
| Fast canvas textures, reading frames back | `engine/gpu.js` |
| Scene drawing, light and camera | `engine/main.js` |
| Movement and poses | `engine/motion.js` |
| People and their faces | `engine/characters.js` |
| Places | `engine/sets.js` |
| Phone, laptop, panel and paper screens; QR | `engine/phone.js`, `engine/screens.js`, `engine/qr.js` |
| Captions, big words, confetti | `engine/hud.js` |
| Music, sound effects, mixing | `engine/audio.py` |
| Expressive voice and its checks | `engine/voice_vox.py` |
| Allowed names, and the story check | `engine/check.mjs` |
| Live preview, hand-editing timeline | `engine/live.mjs`, `engine/edit.mjs` |

`build/`, `out/`, `edit/`, `models/`, `.venv/` and `node_modules/` are made by the tools and stay out of git.

## Changing the engine

- **A picture depends only on its scene and the time `t` inside that scene.** Several browsers draw frames in any order. No `Math.random`, no clocks, and nothing remembered from the frame before. Use `rng(seed)` from `engine/util.js`.
- Each scene has its own clock: `scene.start` is 0 while drawing, and line times count from there.
- Any edit to `engine/*.js` makes every scene of every video redraw once. Finish and check with `--stills` before a full render.
- New names (sets, screens, actions, moods, effects) must also go into the `OK` lists in `engine/check.mjs` and into `README.md`. New sounds go into `sfx()` in `engine/audio.py`.
- A canvas that is redrawn for every frame needs `liveTexture()` from `engine/gpu.js`, and `redraw()` after drawing. An ordinary `CanvasTexture` costs about 50 ms per frame each time it changes.
- Images and fonts must be embedded in the page as `data:` addresses. Separate files stay black in the live preview.
- Afterwards, run `--stills` on `examples/all-options.js` and one finished story to confirm that old videos still look right.

## Differences between tools

- **Claude:** reads this file through `CLAUDE.md`. Its built-in browser shows the live preview as a black picture, so give the user the printed address for Chrome or Edge.
- **Antigravity:** reads this file by itself. The `/new-reel` skill is in `.agents/skills`; the same file for Claude is in `.claude/skills`. If you change one, change the other.
