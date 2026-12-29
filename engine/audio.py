"""Voice (Kokoro, local) + synthesised music and sound effects. Called by make.mjs."""
import json, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly
SR = 48000

def tts(path):
    jobs = json.load(open(path, encoding="utf-8"))
    online = [j for j in jobs if j["voice"].endswith("Neural")]  # Microsoft Edge neural voices (free, needs internet)
    if online:
        import asyncio, os, edge_tts
        gate = asyncio.Semaphore(2)  # be gentle: the free service refuses too many at once
        async def one(j):
            for n in range(6):
                try:
                  async with gate:
                    await edge_tts.Communicate(j["text"], j["voice"], rate=f"{round(j['speed'] * 100 - 100):+d}%", pitch=f"{j['pitch']:+d}Hz").save(j["out"] + ".part"); os.replace(j["out"] + ".part", j["out"]); print("voice:", j["out"], flush=True); return
                except Exception as e:
                    if n == 5: raise SystemExit(f"Could not make every voice line. Check the internet and run the same command again: finished lines are kept. ({e})")
                    await asyncio.sleep(1.5 * (n + 1))
        async def every(): await asyncio.gather(*map(one, online))
        asyncio.run(every())
    jobs = [j for j in jobs if j not in online]
    if not jobs: return
    from kokoro_onnx import Kokoro
    k = Kokoro("models/kokoro-v1.0.onnx", "models/voices-v1.0.bin")
    for j in jobs:
        a, sr = k.create(j["text"], voice=j["voice"], speed=j["speed"], lang="hi")
        sf.write(j["out"], a, sr); print("voice:", j["out"], f"{len(a)/sr:.2f}s", flush=True)

def load(p):
    a, sr = sf.read(p, always_2d=True); a = a.mean(1)
    if sr != SR:
        g = np.gcd(sr, SR); a = resample_poly(a, SR // g, sr // g)
    return a

def trim(a):
    n = SR // 100; e = np.array([np.abs(a[i:i + n]).max() for i in range(0, len(a) - n, n)])
    on = np.where(e > e.max() * 0.015)[0]
    return a[max(0, on[0] * n - 2400): min(len(a), on[-1] * n + 3360)]

def prep(path):  # trim every line, level it, and report length + mouth envelope at 30 fps
    out = []
    for j in json.load(open(path, encoding="utf-8")):
        a = trim(load(j["src"])); a = a / (np.sqrt(np.mean(a[np.abs(a) > .02 * np.abs(a).max()] ** 2)) + 1e-9) * .16
        a = filt(a, "high", 85); a = a + .28 * filt(a, "band", [2500, 6500]) + .12 * filt(a, "band", [130, 260])  # clearer, warmer
        g = np.sqrt(np.convolve(a ** 2, np.ones(1920) / 1920, "same")) + 1e-6; a = a * np.clip(.16 / g, .5, 2.2) ** .35  # even loudness
        a = np.tanh(a * 1.15) / 1.15
        sf.write(j["out"], a, SR, subtype="PCM_16"); w = SR // 60; n = len(a) // w + 1; p = np.pad(a, (w, 3 * w))
        env = np.array([np.sqrt(np.mean(p[i * w:i * w + 3 * w] ** 2)) for i in range(n)]); m = np.percentile(env, 92) + 1e-9
        hi = np.abs(filt(p, "band", [1700, 3800])); lo = np.abs(filt(p, "band", [250, 900])); wide = np.array([hi[i * w:i * w + 3 * w].mean() / (lo[i * w:i * w + 3 * w].mean() + 1e-4) for i in range(n)])  # "ee" is wide, "oo" is round
        out.append({"dur": len(a) / SR, "env": [round(float(min(1, (v / m) ** .8)), 2) for v in env], "wide": [round(float(min(1, v * 1.3)), 2) for v in wide]})
    print("JSON" + json.dumps(out))

rs = np.random.RandomState(7)
T = lambda d: np.arange(int(d * SR)) / SR
def filt(a, kind, f): return sosfilt(butter(2, f, kind, fs=SR, output="sos"), a)
def sweep(f): return np.sin(2 * np.pi * np.cumsum(f) / SR)

def sfx(n):
    if n == "whoosh":
        t = T(.45); a = rs.randn(len(t)); return (filt(a, "band", [350, 1600]) + .6 * filt(a, "band", [1500, 5000]) * (t / .45)) * np.sin(np.pi * t / .45) ** 2 * .55
    if n == "pop": t = T(.14); return sweep(320 + 900 * np.exp(-t * 45)[::-1]) * np.exp(-t * 26) * .45
    if n == "tap": t = T(.07); return (np.sin(2 * np.pi * 1500 * t) * .5 + filt(rs.randn(len(t)), "high", 2500) * .3) * np.exp(-t * 90) * .5
    if n == "thud": t = T(.5); return (sweep(55 + 110 * np.exp(-t * 22)) * np.exp(-t * 9) + .3 * filt(rs.randn(len(t)), "low", 900) * np.exp(-t * 40)) * .8
    if n == "ting":
        t = T(1.3); return sum(g * np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, g, d in [(1568, .3, 4), (3136, .14, 6), (4720, .06, 9)]) + np.roll(sum(g * np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, g, d in [(2093, .3, 4), (4186, .1, 7)]), 5200) * (t > .108)
    if n == "tick": t = T(.09); return (sweep(150 + 260 * np.exp(-t * 60)) * .5 + filt(rs.randn(len(t)), "low", 2200) * .25) * np.exp(-t * 45) * .55
    if n == "flip": t = T(.13); return filt(rs.randn(len(t)), "band", [1800, 7000]) * np.sin(np.pi * t / .13) ** 1.5 * .3
    if n == "rocket": t = T(1.7); a = rs.randn(len(t)); return (filt(a, "low", 420) * 1.5 + filt(a, "band", [600, 2600]) * .5 * (t / 1.7)) * np.minimum(1, t * 6) * np.exp(-np.maximum(0, t - .7) * 2.4) * .8
    if n == "buzz": t = T(.42); return np.sign(np.sin(2 * np.pi * 165 * t)) * (.55 + .45 * np.sin(2 * np.pi * 27 * t)) * np.sin(np.pi * t / .42) ** .4 * .13
    if n == "error": t = T(.75); return sweep(np.where(t < .2, 420, np.where(t < .4, 330, 220 - 90 * (t - .4)))) * np.exp(-np.maximum(0, t - .45) * 9) * .3 + .25 * filt(rs.randn(len(t)), "low", 700) * np.exp(-t * 12)
    if n == "alarm": t = T(.8); return sweep(np.where(t % .4 < .2, 880, 660)) * np.sin(np.pi * t / .8) ** .5 * .11
    if n == "beep": t = T(.16); return np.sin(2 * np.pi * 1976 * t) * np.sin(np.pi * t / .16) ** .5 * .22
    if n == "magic":
        o = np.zeros(int(1.5 * SR))
        for i, f in enumerate([1047, 1319, 1568, 2093, 2637, 3136, 4186]): t = T(.6); j = int((.25 + i * .07) * SR); o[j:j + len(t)] += np.sin(2 * np.pi * f * t) * np.exp(-t * 7) * .12
        return o
    if n == "coins":
        o = np.zeros(int(1.6 * SR))
        for _ in range(16):
            i = rs.randint(0, SR); t = T(.3); f = rs.choice([2637, 3136, 3520, 4186]); o[i:i + len(t)] += (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 1.51 * t)) * np.exp(-t * 20) * .1
        return o
    if n == "confetti": t = T(.8); return filt(rs.randn(len(t)), "high", 1800) * (np.exp(-t * 14) + .25 * np.exp(-t * 4)) * .4
    raise SystemExit("unknown sound " + n)

def music(dur):  # cheerful original loop, 108 bpm
    b = 60 / 108; o = np.zeros(int((dur + 3) * SR))
    def add(at, a):
        i = int(at * SR)
        if i < len(o): o[i:i + len(a)] += a[:len(o) - i]
    def mar(m, g, d=.5): t = T(d); f = 440 * 2 ** ((m - 69) / 12); return g * np.exp(-t * 8) * (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 22))
    def bass(m): t = T(b * .9); f = 440 * 2 ** ((m - 69) / 12); return .26 * np.exp(-t * 4) * (np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t))
    def dhol(f, g): t = T(.28); return g * sweep(f * (1 + .7 * np.exp(-t * 35))) * np.exp(-t * 13)
    def shk(g): t = T(.05); return g * filt(rs.randn(len(t)), "high", 6000) * np.exp(-t * 60)
    def clap(): t = T(.16); return .16 * filt(rs.randn(len(t)), "band", [900, 3200]) * np.exp(-t * 28)
    prog = [(48, [60, 64, 67, 72]), (45, [57, 60, 64, 69]), (41, [57, 60, 65, 69]), (43, [59, 62, 67, 71])]
    mel = [[2, None, 3, 2, None, 1, 2, None], [3, 2, None, 1, None, 2, 0, None], [1, None, 2, 3, None, 2, 1, None], [0, 1, 2, None, 3, None, 2, 1]]
    for bar in range(int(dur / (4 * b)) + 1):
        root, ch = prog[bar % 4]; s = bar * 4 * b
        for i in range(4):
            add(s + i * b, bass(root if i % 2 == 0 else root + 7))
            add(s + (i + .5) * b, sum(mar(n, .045, .3) for n in ch[:3]))
        for i in range(8):
            add(s + i * b / 2, shk(.10 if i % 2 else .05)); m = mel[(bar + bar // 4) % 4][i]
            if m is not None: add(s + i * b / 2, mar(ch[m] + 12, .10))
        for at, f, g in [(0, 72, .4), (1.5, 72, .28), (2, 80, .33), (2.75, 150, .14), (3.5, 150, .16)]: add(s + at * b, dhol(f, g))
        add(s + b, clap()); add(s + 3 * b, clap())
    return o

def parts(path):  # the voice, sound effects and music of the video, each on its own
    tl = json.load(open(path, encoding="utf-8")); n = int(tl["duration"] * SR); v = np.zeros(n); fx = np.zeros(n); duck = np.zeros(n)
    def put(dst, at, a):
        i = max(0, int(at * SR)); a = a[:max(0, n - i)]; dst[i:i + len(a)] += a
    for l in tl["lines"]:
        if l.get("wav"): a = load(l["wav"]); put(v, l["start"], a); duck[int(l["start"] * SR):int((l["start"] + l["dur"]) * SR)] = 1
    for c in tl["cues"]: put(fx, c["at"], sfx(c["name"]))
    k = int(.18 * SR); duck = np.convolve(duck, np.ones(k) / k, "same") if n < 1 else (np.cumsum(np.pad(duck, (k // 2, k)))[k:k + n] - np.cumsum(np.pad(duck, (k // 2, k)))[:n]) / k
    m = music(tl["duration"])[:n] * tl["music"]; f = int(.8 * SR); m[-f:] *= np.linspace(1, 0, f)
    return n, v, fx * .55, m, 1 - .62 * duck

def mix(path, out):
    n, v, fx, m, quiet = parts(path); m = m * quiet
    r = lambda a, d: np.pad(a, (d, 0))[:n]
    L = v + fx + m + .12 * r(m, 620); R = v + fx + m + .12 * r(m, 910); a = np.stack([L, R], 1)
    a = a / np.abs(a).max() * 1.35; a = np.tanh(a); a *= .89 / np.abs(a).max()
    sf.write(out, a, SR, subtype="PCM_16")

def stems(path, folder):  # voice lines, sounds.wav and music.wav at the loudness they have in the video. The editor lowers the music under the voice
    n, v, fx, m, quiet = parts(path); g = .8 / np.abs(v + fx + m * quiet).max(); w = lambda name, a: sf.write(f"{folder}/{name}", np.clip(a * g, -.98, .98), SR, subtype="PCM_16")
    w("sounds.wav", fx); w("music.wav", m)
    for l in json.load(open(path, encoding="utf-8"))["lines"]:
        if l.get("wav"): w(l["file"], load(l["wav"]))

{"tts": tts, "prep": prep, "mix": mix, "stems": stems}[sys.argv[1]](*sys.argv[2:])
