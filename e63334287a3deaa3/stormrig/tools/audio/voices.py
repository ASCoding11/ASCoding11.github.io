"""Records every line in js/lines.js with Kokoro (Apache-2.0, https://github.com/hexgrad/kokoro), a small speech model that runs here.
   python voices.py <folder with kokoro.onnx + voices.bin> <cache folder>      The voices are blends of the model's own; nobody real is imitated."""
import sys, os, json, subprocess, hashlib, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import pack
from kokoro_onnx import Kokoro
TTS, CACHE = sys.argv[1], sys.argv[2]; HERE = os.path.dirname(os.path.abspath(__file__)); SR = 24000
# who: ([(voice, share)], speed, pitch in semitones, loudness)
CAST = {
  'kit': ([('bm_fable', .55), ('am_michael', .45)], 1.02, 0, 1), 'tern': ([('bm_george', 1)], 1.02, .4, 1), 'mor': ([('bf_emma', 1)], 1.06, 0, 1), 'horn': ([('bf_emma', 1)], 1.02, 0, 1),
  'vane': ([('bf_isabella', .7), ('bf_emma', .3)], .92, -1.2, 1), 'fore': ([('bm_lewis', .7), ('am_onyx', .3)], .98, -1.6, 1.05),
  'den': ([('bm_lewis', .5), ('bm_fable', .5)], .95, -1.0, 1), 'jago': ([('bm_daniel', 1)], 1.06, .5, 1), 'tam': ([('bf_lily', .6), ('bf_alice', .4)], 1.08, .5, 1) }
WR = [([('bm_daniel', 1)], 1.12, -.8, 1.1), ([('bm_lewis', .6), ('am_fenrir', .4)], 1.1, .2, 1.1), ([('bm_fable', .5), ('am_puck', .5)], 1.14, 1.2, 1.1)]
def lines():
    js = 'global.window=global;require(process.argv[1]);process.stdout.write(JSON.stringify(SR.LINES))'
    return json.loads(subprocess.run(['node', '-e', js, os.path.join(HERE, '..', '..', 'js', 'lines.js')], capture_output=True, text=True, check=True).stdout)
def resample(x, k):
    n = int(len(x) / k); return np.interp(np.arange(n) * k, np.arange(len(x)), x).astype(np.float32)
def tidy(x, loud):
    a = np.abs(x); e = np.convolve(a, np.ones(240) / 240, 'same'); on = np.where(e > .008)[0]
    if len(on): x = x[max(0, on[0] - 360):min(len(x), on[-1] + 2200)]
    f = np.fft.rfft(x); hz = np.fft.rfftfreq(len(x), 1 / SR); f *= 1 / (1 + (70 / np.maximum(hz, 1)) ** 4); x = np.fft.irfft(f, len(x))      # rumble out
    r = np.sqrt(np.mean(x[np.abs(x) > .01] ** 2)) if np.any(np.abs(x) > .01) else 1; x = x * (.145 * loud / r); x = np.tanh(x * 1.25) / 1.1; n = 400; x[:120] *= np.linspace(0, 1, 120); x[-n:] *= np.linspace(1, 0, n); return x.astype(np.float32)
def recipe(i, l):
    """a line -> (what is said, the voice, its pitch as a factor, the name of its recording in the cache)"""
    say = l[2] if len(l) > 2 else l[1]; c = WR[int(hashlib.md5(i.encode()).hexdigest(), 16) % 3] if l[0] == 'wr' else CAST[l[0]]
    return say, c, 2 ** (c[2] / 12), hashlib.sha1(json.dumps([say, c[0], c[1], c[2]]).encode()).hexdigest()[:20] + '.npy'
def main():
    os.makedirs(CACHE, exist_ok=True); L = lines(); k = None; banks = {}
    for i, l in L.items():
        who = l[0]; say, c, p, f = recipe(i, l); f = os.path.join(CACHE, f)
        if not os.path.exists(f):
            if k is None: k = Kokoro(os.path.join(TTS, 'kokoro.onnx'), os.path.join(TTS, 'voices.bin'))
            v = sum(k.get_voice_style(n) * w for n, w in c[0]); x, sr = k.create(say, voice=v, speed=c[1] / p, lang='en-gb'); x = resample(np.asarray(x, np.float32), p) if p != 1 else np.asarray(x, np.float32); np.save(f, x); print(i, who, round(len(x) / sr, 2), flush=True)
        x = tidy(np.load(f), c[3]); b = 'vo' + (i[1] if i[0] == 'c' else 'x'); banks.setdefault(b, []).append((i, pack.mp3(x, SR, 40, CACHE), [len(x) / SR]))
    for b, items in banks.items(): pack.bank(b, items)
if __name__ == '__main__': main()
