# Set up the cartoon ad maker

This project turns a short story file into a vertical 3D cartoon ad with voices, captions, music and sound effects. You need this page once per computer.

> **Shortcut:** open the project folder in Claude or Antigravity and say:
> *"Read SETUP.md and set this up for me."*

## What you need

- Windows, macOS or Linux. Tested on Windows 11 only.
- Internet for the setup, and about 13 GB of free space: 3 GB for the project and 10 GB for the better voices.
- **An NVIDIA graphics card with 6 GB or more, for fast better voices (step 4).** Without one, you use the free online voices, or make the better voices slowly.

| AI tool | Works? |
|---|---|
| **Claude desktop app, Code tab** | Yes. Made and tested with it |
| **Claude Code** in a terminal or VS Code | Yes |
| **Google Antigravity** | Should work: it reads `AGENTS.md` and the `/new-reel` skill by itself. Not tested yet |
| Codex, Cursor and others that read `AGENTS.md` | Should work. Not tested yet |
| Normal Claude chat (claude.ai or the phone app) | No. It cannot run the video tools |
| No AI tool | Yes. Follow the steps below and edit `story.js` yourself |

## Setup (about 10 minutes, plus a 10 GB download for the voices)

### 1. Install four free programs

Skip the ones you have. Open a **new** terminal afterwards.

| | Windows | macOS | Linux (Ubuntu) |
|---|---|---|---|
| Git | `winget install Git.Git` | `brew install git` | `sudo apt install git` |
| Node.js 22.19+ | `winget install OpenJS.NodeJS.LTS` | `brew install node` | from [nodejs.org](https://nodejs.org) |
| Python 3.10 to 3.14 | `winget install Python.Python.3.12` | `brew install python@3.12` | `sudo apt install python3 python3-venv` |
| FFmpeg | `winget install Gyan.FFmpeg` | `brew install ffmpeg` | `sudo apt install ffmpeg` |

### 2. Get the project

```powershell
git clone https://github.com/Yash-kumar123/cartoon-ad-maker.git
```

```powershell
cd cartoon-ad-maker
```

### 3. Install the rest and test it

```powershell
node setup.mjs
```

It installs everything else and makes a 2-second test video in `out/hello-draft.mp4`. It also looks for an NVIDIA card and tells you which voices you can use (step 4). It worked when it says **Ready**. If something is missing, it tells you what to type. You can run it again at any time: it only does what is missing.

### 4. Get the better voices (VoxCPM2)

> **Fast only with an NVIDIA graphics card of 6 GB or more.** Without one, VoxCPM2 still works but is about 6 times slower.

VoxCPM2 is a free, open-source AI voice that acts each line with the feeling you choose. It runs on your own computer. The setup in step 3 checks your graphics card:

| Your computer | What the setup does | One spoken line |
|---|---|---|
| NVIDIA card, 6 GB or more | Installs VoxCPM2 by itself (about 5 GB) | about 20 seconds |
| No NVIDIA card, or a smaller one | Says so, and uses the free online voices: `hi-IN-MadhurNeural` (man) and `hi-IN-SwaraNeural` (woman). They need internet and sound flatter | a few seconds |

**No NVIDIA card, but you want the better voices?** Run this. Each line then takes about 2 to 3 minutes, so a 13-line reel needs half an hour or more. You need 16 GB of memory:

```powershell
node setup.mjs --voice
```

This was tested on one Windows laptop, with the card hidden from VoxCPM2. AMD and Intel graphics cards do not make it faster. Macs are not tested yet.

**Invent your first speaker** from a description:

```powershell
node voice.mjs shopkeeper "middle-aged man, deep warm voice"
```

The first speaker takes longest, because another 5 GB is downloaded once. After that, these voices work without internet. Listen to `assets/voices/shopkeeper.wav`. For a different one, add `2` or `3` at the end of the command.

`story.js` starts with the online voices. [Better voice](README.md#better-voice) in the README shows how to use your new speaker in a story.

Nobody real is copied. You can also use your own recording as a clip, but only use a real person's voice with their permission.

### 5. Open the folder in your AI tool

**Claude desktop app:** open the **Code** tab and choose the `cartoon-ad-maker` folder.

**Claude Code in a terminal:** run `claude` inside the folder.

**Antigravity:** click the new project icon next to **Projects**, then **Add Folder**, choose `cartoon-ad-maker` and click **Create**. Trust the folder if it asks, and approve the commands it wants to run.

Open the project folder itself, not a folder above it. Otherwise the tool does not find the instructions.

## Make your first video

**With Claude or Antigravity**, type `/new-reel`, or say it in your own words:

> *Make a 30-second reel for my sweet shop. The owner is worried because nobody orders online.*

It first asks about your business, then shows you the script, the voices and pictures of every scene. You approve each step before the long final render.

**Already have an idea or a script?** Fill in a form from [SCRIPT-TEMPLATE.md](SCRIPT-TEMPLATE.md) and send it instead.

**By hand:** change the text in `story.js`, then:

| Step | Command | Time |
|---|---|---|
| One picture per line | `npm run stills` | about 15 seconds |
| Quick version | `npm run draft` | about 1 minute per minute of video |
| Final video, saved in `out` | `npm run make` | about 2 minutes per minute of video |

Times are from a laptop with an RTX 3050. Without a graphics card it takes much longer. After the first time, only the scenes you changed are drawn again.

Every option is explained in [README.md](README.md), and `examples/all-options.js` shows all of them.

## Live preview and hand editing (optional)

`npm run preview` shows your changes in the browser while you type, and `npm run edit` opens the video on a timeline where you move things with the mouse. Both work right after the setup.

To let **Claude** use these tools better, run these once in the project folder and then start a new session:

```powershell
claude plugin marketplace add heygen-com/hyperframes
```

```powershell
claude plugin install hyperframes@hyperframes --scope local
```

```powershell
npx skills add openfilm/openfilm --skill openfilm -a claude-code --copy -y
```

For **OpenChatCut**, a separate app with a bigger timeline, see [README.md](README.md#openchatcut-optional-not-tested-here-yet).

## Vaxalor (only for Vaxalor's team)

Say *"Set up Vaxalor"* to your AI tool and give it the Vaxalor pack. [VAXALOR-SETUP.md](VAXALOR-SETUP.md) explains it.

## Put your own copy on GitHub

**The easy way:** click **Fork** at the top of the GitHub page. Then clone your fork in step 2 instead.

**As a new project of your own:** first create an **empty** repository at [github.com/new](https://github.com/new) (no README, no licence). Then run this inside the folder, with your own address:

```powershell
git remote set-url origin https://github.com/YOUR-NAME/YOUR-REPO.git
```

```powershell
git push -u origin main
```

Or tell your AI tool: *"Put this project in my new GitHub repo: (address)."* You sign in to GitHub yourself when it asks.

**Your own work stays on your computer.** Not uploaded, on purpose: your story files (every `.js` file next to `story.js`), scripts named `...-script.txt`, everything in `assets` (logos, voices), finished videos (`out`), hand edits (`edit`), and downloaded tools. `story.js` itself **is** uploaded, so copy it to a new name for real videos.

To upload one of your stories anyway:

```powershell
git add -f my-story.js
```

```powershell
git commit -m "Add my story"
```

```powershell
git push
```

## Get the newest version

```powershell
git pull
```

```powershell
node setup.mjs
```

## If something goes wrong

Start with `node setup.mjs --check`. It tests each part and prints the fix.

| Problem | Fix |
|---|---|
| `node`, `python` or `ffmpeg` "is not recognized" | Close the terminal and open a new one. If it still fails, install it again from step 1 |
| Windows opens the Microsoft Store instead of Python | Install Python with the command in step 1 |
| "Setup is not finished" | Run `node setup.mjs` |
| "No NVIDIA card was found", but the computer has one | Install its driver from [nvidia.com](https://www.nvidia.com/drivers), restart and run `node setup.mjs` again |
| "The better voices could not be installed" | Everything else works. Check the internet and the free space, then run `node setup.mjs --voice` again |
| "This story uses the expressive voice, which is not installed" | Run `node setup.mjs --voice`, or use `hi-IN-MadhurNeural` (man) and `hi-IN-SwaraNeural` (woman) in `voices` |
| "The voice could not be made" or "Step failed: engine/voice_vox.py" | Close games, video editors and other big programs, then run the same command again |
| "Could not make every voice line" | The online voices need internet. Run the same command again: finished lines are kept |
| The render stopped halfway | Run the same command again. Finished scenes are kept |
| Out of memory, or the computer is very slow | Use one worker and normal size. PowerShell: `$env:WORKERS=1; $env:SHARP=1; npm run make`. macOS and Linux: `WORKERS=1 SHARP=1 npm run make` |
| Rendering is slow on a laptop | Plug in the charger. On battery, Windows holds the graphics card back |
| The live preview is black | Open it in Chrome or Edge, not in the AI tool's built-in browser |
| `/new-reel` is not listed | Open the project folder itself and start a new session |
| "Repository not found" when cloning | The address is wrong, or the repository is private and you are not invited |

## For AI tools

When asked to set this up:

1. Run `node setup.mjs --check`. If Node itself is missing, start with the table in step 1.
2. Ask before installing any program from step 1. Use the command for the user's system.
3. Tell the user that with an NVIDIA card the setup also downloads the better voices (5 GB, and 5 GB more for the first voice). Then run `node setup.mjs` in the background. It takes several minutes, and much longer when it downloads the voices.
4. It must end with "Ready". Then look at `out/hello-draft.mp4` or tell the user where it is.
5. If it says that no NVIDIA card was found, pass that on in plain words: the online voices work now, and VoxCPM2 sounds better but takes about 2 to 3 minutes for each line. Run `node setup.mjs --voice` only when the user says yes.
6. Read `AGENTS.md` before making a video.
7. For GitHub: the user creates the repository and signs in. Ask before every first push, say whether the repository is public or private, and check `git ls-files` for private files first. Never use `git add -f` on somebody's story, script, logo or voice unless they ask.
