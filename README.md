# Cartoon ad maker

Edit **`story.js`**, run one command, get a vertical 1080×1920 cartoon ad with voice, captions, music and sound effects. No paid services. Everything runs on your computer, except the online voices if you choose them.

![Scenes from a finished ad](docs/preview.jpg)

## Start here

```powershell
git clone https://github.com/Yash-kumar123/cartoon-ad-maker.git
```

```powershell
cd cartoon-ad-maker
```

```powershell
node setup.mjs
```

You need Git, Node.js, Python and FFmpeg first. **[SETUP.md](SETUP.md)** explains everything step by step.

**With Claude or Google Antigravity:** open the folder there and say *"Read SETUP.md and set this up for me."* Then type `/new-reel` to make a video, or fill in **[SCRIPT-TEMPLATE.md](SCRIPT-TEMPLATE.md)** and send it. The instructions they follow are in [AGENTS.md](AGENTS.md).

## Make a video

1. Open `story.js` and change the text.
2. Look at one picture per line (about 15 seconds). `all-lines.jpg` shows all of them on one sheet:

   ```powershell
   npm run stills
   ```

3. Make the final video. It is saved in the `out` folder:

   ```powershell
   npm run make
   ```

Only the scenes you changed are drawn again, so a small fix takes seconds instead of the whole wait. If you stop it halfway, the finished scenes are kept.

Other commands: `npm run draft` (quicker, lower quality), `npm run voice` (audio only), `npm run preview` and `npm run edit` (see below).

**More than one video:** copy `story.js` to `diwali.js`, then run `node make.mjs diwali.js`. The result is `out/diwali.mp4`.

## Watch it live and edit by hand

| I want to | Command | Opens in |
|---|---|---|
| See my story changes at once, without making the video | `npm run preview` | HyperFrames Studio, in the browser |
| Move captions, scenes, voices and music with the mouse | `npm run edit` | OpenFilm, in the browser |
| Use a bigger timeline, or go to Premiere / Final Cut | `npm run edit`, then import the files | OpenChatCut, a separate app |

For another story, use `node make.mjs diwali.js --preview` or `node make.mjs diwali.js --edit`.

### Live preview

Keep the browser open, change the story file and save. The picture updates in a few seconds (a new spoken line takes longer, because its voice has to be made first). A typing mistake is explained in the terminal, and the last good version stays on screen. Press `Ctrl+C` to stop.

- Change the **story file**, not the Studio window. Changes made in that window are lost at the next save.
- Use Chrome or Edge. Claude's built-in browser shows a black picture here.

### Edit by hand

`npm run edit` makes the folder `edit/story` with every part as its own piece, already in place on a timeline: scenes without captions, captions, each voice line, sound effects and music. Export the finished video from OpenFilm.

- The first time, every scene is drawn once more, without captions. Add `--draft` for a quick, lower-quality try: `node make.mjs story.js --edit --draft`.
- Your hand edits are safe: running it again refreshes the scenes and sounds but keeps your timeline and captions. Add `--fresh` to start over; your version is saved beside the new one.
- Hand edits stay in the `edit` folder. `npm run make` does not know about them.
- With Claude: *"Open this video in OpenFilm so I can move things myself."* You can point at a moment there and say what to change.

### OpenChatCut (optional, not tested here yet)

1. Install the app (about 760 MB) from [its releases page](https://github.com/0xsline/OpenChatCut/releases).
2. Open **Settings > MCP** in the app and copy the token. Then run this with your token in place of `<token>`. The token is secret: never put it in a project file.

   ```powershell
   claude mcp add --transport http -H "Authorization: Bearer <token>" openchatcut http://localhost:5199/api/external-mcp/mcp
   ```

3. Start a new Claude session and say: *"Import edit/story into OpenChatCut."* By hand: import everything in `edit/story/assets`, and `captions.srt`.

## What you can change

| In `story.js` | What it does |
|---|---|
| `brand` | App name, tagline, logo, colours, contact lines, comment word |
| `shop` | Shop name, sign, colours, what it sells, 3 products with prices. For the clinic and medical store screens also `doctor`, `address` and `area` (short address) |
| `cast` | How each person looks. Add as many people as you like |
| `voices` | Which voice each person uses |
| `scenes` | The story, line by line |

### Scene options

| Option | Choices |
|---|---|
| `set` | `shop` `street` `office` `room` `clinic` `pharmacy` `studio` (glowing digital space) |
| `time` | `day` `night` |
| `camera` | `wide` `medium` `close` `face` `phone`. Also works on a single line: the camera glides there |
| `people` | `{ who: "meena", x: 0 }`. `x` is left/right, from -1 to 1. Optional: `enter: "left"` or `"right"` (walks in), `exit: "left"` (walks out), `delay` (seconds), `size`, `flip: true` |
| `captionAt` | `top` `bottom` |
| `passers` | People walking past in the background: `0` to `3` |
| `note` | Small factual line at the bottom of the scene |
| `focus` | Who the camera follows, e.g. `"meena"`, or `"all"` |

### Line options

**[examples/all-options.js](examples/all-options.js)** uses every place, screen and prop once. See them all with `node make.mjs examples/all-options.js --stills`. A crowd, laptop, notice or newspaper stays until its scene ends, so give each its own scene.

| Option | What it does |
|---|---|
| `say` | Spoken words, in हिंदी letters. English words too: "ऑनलाइन ऑर्डर" |
| `caption` | Words on screen. `*stars*` make them yellow |
| `who` | Who speaks. If they are in the scene, their mouth moves |
| `audio` | Your own recording instead of the computer voice: `audio: "assets/line1.wav"` |
| `hold` | Seconds to wait with no voice, e.g. the end card |
| `do` | Action: `idle` `talk` `wave` `hips` `cheer` `point` `thumb` `shrug` `scratch` `phone` `sad` |
| `mood` | Face: `smile` `happy` `sad` `shock` `angry` |
| `screen` | Giant phone: `home` `products` `golive` `live` `order` `end` `chat` `plan` `site` `booking`. For `pharmacy`, add `scan: true` to show the camera reading a QR code first. `screenAt: 0.5` makes the phone appear halfway through the line |
| `laptop` | Giant laptop: `old` (a 2009 website that crashes), `new` (spins into a modern website), `end` (end card), `blank` (no website yet), `store` (pharmacy website). `laptopAt: { x, y, size }` moves it |
| `panel` + `rows` | Floating list whose points appear one by one |
| `newspaper` | Newspaper that spins in: `{ headline: ["LINE 1", "LINE 2"], sub: "...", note: "...", date: "...", place: "..." }` |
| `notice` | Notice paper that drops in and gets stamped |
| `qr` | QR stand: `true` or `{ x, y, z, size }`. The code opens `brand.qr`, which also adds a QR code to the `end` laptop |
| `alarm` | Red flashing light: `true` for the whole line, or a number of seconds. The lamps are in the `pharmacy` set |
| `chips` | Coloured labels: `[["3 LANGUAGES", 0.5]]`. The number is how far into the line it appears (0 to 1) |
| `buzz: true` | Phone vibration sound |
| `big` + `bigColor` | Huge word whose letters drop in: `red` `gold` `green` `purple`. Two rows: `["20", "WORKING DAYS"]`. `bigAt: 0.5` = halfway through the line |
| `fx` | `confetti` `coins` `money` `rocket` `sparkle` |
| `move` | Walk to a new place: `move: { meena: -0.5 }` |
| `calendar` | Calendar with tearing pages: `calendar: { pages: ["JAN", "FEB", "MAR"], x: 0.4 }` |
| `crowd` | Happy customers run in: `crowd: 4` |
| `time` | Turn night into day (or back) on this line: `time: "day"` |
| `bubbles` | Chat bubbles: `["Order?", "Rate?"]` (up to 5) |
| `tag` | Name plate |
| `comment: true` | Comment box that types your comment word |
| `speed`, `pause` | Voice speed for this line, seconds of silence after it |

If you mistype an option, the command stops and tells you which scene and line to fix.

### People

- `hair`: `curly` `short` `side` `bun` `long` `beanie` `cap` `bald` `topi` `turban`
- `top`: `shirt` `kurta` `saree` `hoodie` `jacket` `overalls` `vest` `coat` (doctor)
- `pattern`: `none` `check` `dots` `stripes` `zigzag`
- `bottom`: `pants` `skirt`
- extras (`true`): `glasses` `moustache` `beard` `stubble` `earrings` `bindi` `flowers`
- colours: `skin` `hairColor` `topColor` `trim` `inner` `bottomColor` `shoes` `hatColor` `hatTrim` `streak`

## Better voice

There are three kinds. Set them in `voices`:

| Voice | Sound | Where it runs |
|---|---|---|
| `{ clip: "assets/voices/shopkeeper.wav", person: "middle-aged man", tone: "friendly" }` | Most expressive. Copies the clip's voice and acts the `tone` | On this computer (fast with an NVIDIA card of 6 GB, about 6 times slower without) |
| `hi-IN-MadhurNeural` `hi-IN-SwaraNeural` | Man / woman, fluent but flatter | Online (Microsoft Edge voices, free, no account) |
| `hm_omega` `hm_psi` `hf_alpha` `hf_beta` | Plainest, weak on English words | On this computer |

**Expressive voice**

- Invent a speaker from a description: `node voice.mjs shopkeeper "middle-aged man, deep warm voice"`. It saves `assets/voices/shopkeeper.wav`. Add `2` or `3` at the end for another try.
- Give each line its own mood: `tone: "frustrated and impatient"`.
- A line sounds wrong? Add `take: 2` (then 3, 4...) to that line for a fresh recording. Only that line is redone.
- To use your own voice, record 5 to 10 clear seconds, save it in `assets/voices` and use it as the `clip`. Only use a real person's voice with their permission.
- Every take is checked for the right pitch and for extra sounds, and redone if needed.

**All voices**

- For fluent Hinglish, write Hindi words in हिंदी and English words in English: `"मेरी website कब बनेगी?"`
- Brand names may need Hindi spelling: `मीना स्वीट्स`
- For the online voices, `voicePitch: { meena: -14 }` makes a voice deeper or higher. `speed` and `pitch` also work on a single line.
- The online voices send the spoken text to Microsoft. They come through the open-source `edge-tts` tool, which is not an official Microsoft product, so check Microsoft's terms before using them in paid ads.
- For the most natural result, record each line on your phone, put the files in `assets` and use `audio`.

## Setting up on another computer

See [SETUP.md](SETUP.md). In short: `node setup.mjs`. With an NVIDIA card it also installs the expressive voice. Without one, `node setup.mjs --voice` adds it, but it is slow.

## Smoothness

Final videos are 60 frames per second and drafts are 30. For a 30 fps final (renders in about half the time), add `fps: 30,` near `music` in your story file.

The final picture is drawn twice as large and then shrunk, so edges stay smooth. On a weak computer, `SHARP=1` draws it at normal size, which is faster (PowerShell: `$env:SHARP=1; npm run make`).

## How a render works

`engine/render.mjs` opens the page in hidden browsers, which draw different scenes at the same time. The finished frames go straight from the graphics card to FFmpeg. NVIDIA cards also compress the video themselves. If this does not work on a computer, `make.mjs` says so and uses the HyperFrames renderer instead, which takes a screenshot of every frame and is much slower.

| Setting | What it does |
|---|---|
| `WORKERS=1` | One browser at a time: needs less memory |
| `SHARP=1` | Normal size instead of double size |
| `NO_GPU=1` | Does not use the graphics card (very slow) |
| `SLOW=1` | Uses the HyperFrames renderer |

## Open-source parts

| Part | Used for | Licence |
|---|---|---|
| [HyperFrames](https://github.com/heygen-com/hyperframes) | Render browser, live preview, backup renderer | Apache-2.0 |
| [Puppeteer](https://github.com/puppeteer/puppeteer) | Controls the render browser | Apache-2.0 |
| [OpenFilm](https://github.com/openfilm/openfilm) | Editing by hand | MIT |
| [OpenChatCut](https://github.com/0xsline/OpenChatCut) | Bigger timeline (separate app) | AGPL-3.0 |
| [Three.js](https://github.com/mrdoob/three.js) | 3D sets, light, camera | MIT |
| [VoxCPM2](https://github.com/OpenBMB/VoxCPM) | Expressive voice | Apache-2.0 |
| [Kokoro](https://github.com/hexgrad/kokoro) + [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx) | Hindi voice | Apache-2.0 model, MIT code |
| [Rubik](https://github.com/googlefonts/rubik), [Baloo 2](https://github.com/EkType/Baloo2) | Fonts | OFL |
| [esbuild](https://github.com/evanw/esbuild) | Bundling | MIT |

The people, sets, music and sound effects are made by the code in `engine/`; nothing is copied from other videos. HyperFrames usage reporting is switched off in `make.mjs`.

## Licence

The code is under the [MIT licence](LICENSE). The shops, people and phone numbers in the examples are made up.
