# Set up Vaxalor

Only for people who make videos for Vaxalor. Everybody else can skip this page.

Vaxalor's animation style, its office and the character "Anshul CEO" are **private, so they are not in this project on GitHub**. They come in one file, `vaxalor-pack.zip`, from the Vaxalor team. The manual `vaxalor.md` is inside it.

## For you

1. Get the project and open its folder in Claude or Antigravity: steps 1, 2 and 5 of [SETUP.md](SETUP.md).
2. Say: **"Set up Vaxalor."**
3. The AI asks for `vaxalor-pack.zip`. Tell it where the file is, for example *"it is in Downloads"*.
4. It installs what is missing and shows you a 6-second test video with Anshul.

After that, paste a script and say: *"Make this with Anshul CEO."* Your finished videos are in `out/vaxalor/anshul-ceo/`. Covers, captions, old versions and the test video are in `other-files` inside it.

## For AI tools

When the user says "set up Vaxalor" (or "setup", "step up", "install Vaxalor"):

1. **Look for the pack.** If `vaxalor.md` and `assets/anshul-ceo/sec3/make.mjs` are both in the project folder, go to step 4.
2. **If one is missing, ask for it before you do anything else:** *"Please give me `vaxalor-pack.zip` from the Vaxalor team. `vaxalor.md` is inside it. Where did you save it?"*
   - They only have `vaxalor.md`: that is the manual without the drawings and the voice. Ask for the zip.
   - They do not have it: the Vaxalor team has to send it. Offer to set up the normal cartoon ad maker now (`SETUP.md`), and add Vaxalor later.
   - Never draw your own version of the character, and never copy the voice from somewhere else.
3. **Unpack it into the project folder.** First list what is inside. Everything must be `vaxalor.md` or start with `assets/`; if not, stop and tell the user. If files with the same names exist already, ask before you replace them.

   ```powershell
   tar -tf "C:\path\to\vaxalor-pack.zip"
   ```

   ```powershell
   tar -xf "C:\path\to\vaxalor-pack.zip"
   ```
4. **Set up the project.** Run `node setup.mjs --check`. If it does not end with "Ready", follow "For AI tools" in `SETUP.md`.
5. **Read `vaxalor.md` completely**, then do everything under "Check that it works" there. Ask before you install the listening tool (it downloads about 2 GB).
6. **Show the user** the test picture and the test video, and say in plain words what works and what does not, for example slow voices without an NVIDIA card.
7. **Keep it private.** `git status` must not list `vaxalor.md`, the zip or anything in `assets/`. Never upload them.

For every Vaxalor video after that, follow `vaxalor.md`. It replaces "Make a reel" in `AGENTS.md`; the rules there still apply.
