"""Expressive voices with VoxCPM2 (Apache-2.0). Runs on an NVIDIA card, or about 6 times slower without one. Called by make.mjs with a list of jobs.
Every take is checked: right pitch for the person, and no extra sounds at the end. Bad takes are redone (up to 4 times)."""
import json, os, sys, time, warnings
warnings.filterwarnings("ignore"); os.environ.setdefault("HF_HUB_DISABLE_PROGRESS_BARS", "1")
import numpy as np, soundfile as sf, torch
from scipy.signal import resample_poly

def pitch(a, sr):  # median voice pitch in Hz
    g = np.gcd(sr, 16000); a = resample_poly(a, 16000 // g, sr // g); p = []; loud = np.sqrt((a ** 2).mean())
    for i in range(0, len(a) - 1024, 320):
        w = a[i:i + 1024] * np.hanning(1024)
        if np.sqrt((w ** 2).mean()) < .25 * loud: continue
        c = np.fft.irfft(np.abs(np.fft.rfft(w, 4096)) ** 2)[:512]; c = c / c[0] / np.maximum(.2, 1 - np.arange(512) / 1024) ** 1.5
        k = [j for j in range(38, 267) if c[j] > c[j - 1] and c[j] >= c[j + 1]]; m = max((c[j] for j in k), default=0)
        if m > .5: p.append(16000 / next(j for j in k if c[j] > .88 * m))
    return float(np.median(p)) if p else 0.0

def spoken(a, sr):  # seconds between the first and last sound
    n = sr // 100; e = np.array([np.abs(a[i:i + n]).max() for i in range(0, len(a) - n, n)]); on = np.where(e > e.max() * .03)[0]; return (on[-1] - on[0]) / 100

if __name__ == "__main__":
    from voxcpm import VoxCPM
    jobs = json.load(open(sys.argv[1], encoding="utf-8")); refs = {}
    print(f"Loading the expressive voice (about 1 minute), then {len(jobs)} line(s)...", flush=True)
    if not torch.cuda.is_available(): print("No NVIDIA card: this is slow, about 2 to 3 minutes for each line. Finished lines are kept.", flush=True)
    m = VoxCPM.from_pretrained("openbmb/VoxCPM2", load_denoiser=False, optimize=False); sr = m.tts_model.sample_rate; T = m.tts_model

    def memory(steps):  # how much speech the model can look back on. Its own setting (8192 steps, about 20 minutes) fills a 6 GB card and makes every line two to three times slower
        for lm in (T.base_lm, T.residual_lm): lm.setup_cache(1, steps, T.device, T._dtype())
        torch.cuda.empty_cache()

    def speak(j, k, usual):
        torch.manual_seed(1000 * j["take"] + k)
        return m.generate(text=(f"({j['tone']})" if j["tone"] else "") + j["text"], reference_wav_path=j.get("clip"), cfg_value=2.0, inference_timesteps=10, retry_badcase=False, max_len=int(usual * 1.9 * 6.25) + 6)  # the limit stops it from rambling on short lines

    memory(1024)  # a line of 5 seconds needs about 150
    for n, j in enumerate(jobs, 1):
        t = time.time(); best = None
        if j.get("clip") and j["clip"] not in refs: r, s = sf.read(j["clip"], always_2d=True); refs[j["clip"]] = pitch(r.mean(1), s)
        want = refs.get(j.get("clip")) or j.get("pitch"); usual = len(j["text"].replace(" ", "")) / 11 + .5
        for k in range(j.get("tries", 4)):
            try: a = speak(j, k, usual)
            except (ValueError, RuntimeError): memory(8192); a = speak(j, k, usual); memory(1024)  # a very long line
            p, d = pitch(a, sr), spoken(a, sr); off = abs(np.log2(max(p, 1) / want)) if want else 0; extra = max(0, d / usual - 1.35); score = off + extra * 1.5
            if best is None or score < best[0]: best = (score, a, p, d)
            if off < .38 and extra == 0: break
        sf.write(j["out"] + ".part.wav", best[1], sr); os.replace(j["out"] + ".part.wav", j["out"])
        print(f"voice {n}/{len(jobs)}: {best[3]:.1f}s, {best[2]:.0f} Hz, {k + 1} take(s), {time.time() - t:.0f}s", flush=True)
