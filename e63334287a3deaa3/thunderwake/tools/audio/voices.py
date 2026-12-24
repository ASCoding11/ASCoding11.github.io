"""Records every line in js/lines.js with Kokoro (Apache-2.0, https://github.com/hexgrad/kokoro), a small speech model that runs here.
   python voices.py <folder with kokoro-v1.0.onnx + voices-v1.0.bin> <cache folder>      The voices are blends of the model's own; nobody real is imitated."""
import sys, os, re, json, subprocess, hashlib, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import pack
from kokoro_onnx import Kokoro
TTS, CACHE = sys.argv[1], sys.argv[2]; HERE = os.path.dirname(os.path.abspath(__file__)); SR = 24000
# who: ([(voice, share)], speed, pitch in semitones, loudness)
CAST = {
  'magni': ([('am_fenrir', .55), ('bm_george', .45)], 1.03, -1.6, 1.08), 'modi': ([('bm_daniel', .55), ('bm_fable', .45)], 1.07, .6, 1), 'ragna': ([('bf_emma', .6), ('bf_isabella', .4)], .92, -2.2, 1),
  'bersi': ([('bm_lewis', .7), ('bm_george', .3)], .93, -1.8, 1), 'tove': ([('bf_lily', .7), ('af_nova', .3)], 1.06, 3.2, 1), 'thrym': ([('bm_george', .5), ('bm_lewis', .5)], .96, -4.6, 1.08, 'hall'), 'busla': ([('bf_alice', .7), ('af_kore', .3)], 1.02, -3.4, 1.05, 'hall'),
  'gate': ([('bm_lewis', 1)], .98, -4.2, 1.05, 'hall'), 'rider': ([('am_onyx', .6), ('bm_daniel', .4)], .95, -3.2, 1), 'eagle': ([('bm_fable', .6), ('bm_george', .4)], .86, -6.2, 1.05, 'hall'), 'drown': ([('bm_fable', .5), ('af_nicole', .5)], .82, -1.0, .8, 'sea') }
GI = [([('am_onyx', .6), ('bm_lewis', .4)], 1.02, -4.6, 1.08), ([('am_michael', .5), ('bm_george', .5)], 1.05, -3.8, 1.08), ([('bm_lewis', .5), ('am_fenrir', .5)], 1.0, -5.2, 1.08)]
FO = [([('bm_daniel', .5), ('am_michael', .5)], 1.02, -.6, 1), ([('bf_alice', .7), ('bf_emma', .3)], 1.02, .4, 1), ([('bm_fable', 1)], .98, -1.2, 1), ([('bf_isabella', 1)], 1.0, 0, 1)]
SAID = {'Selvik': 'Selvick', 'Thrym': 'Thrim', 'Tove': 'Tohva', 'Bersi': 'Bairsee', 'Magni': 'Magnee', 'Modi': 'Mohdee', 'Busla': 'Boosla'}    # spelled as they sound
def lines():
    js = 'global.window=global;require(process.argv[1]);process.stdout.write(JSON.stringify(TW.LINES))'
    return json.loads(subprocess.run(['node', '-e', js, os.path.join(HERE, '..', '..', 'js', 'lines.js')], capture_output=True, text=True, check=True).stdout)
def resample(x, k):
    n = int(len(x) / k); return np.interp(np.arange(n) * k, np.arange(len(x)), x).astype(np.float32)
def place(x, where):
    """hall: the voice of somebody large in a large room. sea: heard through water, and a little of it backwards."""
    rng = np.random.default_rng(3); d = 1.1 if where == 'hall' else 1.6; n = int(d * SR); ir = rng.standard_normal(n) * np.exp(-np.arange(n) / SR / (.22 if where == 'hall' else .45)); F = np.fft.rfft(ir); hz = np.fft.rfftfreq(n, 1 / SR); ir = np.fft.irfft(F / (1 + (hz / (2600 if where == 'hall' else 1400)) ** 2), n); ir /= np.sqrt((ir ** 2).sum()); y = np.concatenate([x, np.zeros(n)]); m = len(y) + n
    wet = np.fft.irfft(np.fft.rfft(y, m) * np.fft.rfft(ir, m), m)[:len(y)]
    if where == 'hall': return (y + .16 * wet)[:len(x) + SR // 3].astype(np.float32)
    t = np.arange(len(y)); w = np.interp(t + 60 * np.sin(t / SR * 2 * np.pi * .9) + 90, t, y); b = np.fft.irfft(np.fft.rfft(y[::-1], m) * np.fft.rfft(ir, m), m)[:len(y)][::-1]; z = .55 * y + .5 * w + .45 * wet + .25 * b; F = np.fft.rfft(z); hz = np.fft.rfftfreq(len(z), 1 / SR); return np.fft.irfft(F / (1 + (hz / 2100) ** 2), len(z))[:len(x) + SR].astype(np.float32)
def tidy(x, loud):
    a = np.abs(x); e = np.convolve(a, np.ones(240) / 240, 'same'); on = np.where(e > .008)[0]
    if len(on): x = x[max(0, on[0] - 360):min(len(x), on[-1] + 2200)]
    f = np.fft.rfft(x); hz = np.fft.rfftfreq(len(x), 1 / SR); f *= 1 / (1 + (70 / np.maximum(hz, 1)) ** 4); x = np.fft.irfft(f, len(x))      # rumble out
    r = np.sqrt(np.mean(x[np.abs(x) > .01] ** 2)) if np.any(np.abs(x) > .01) else 1; x = x * (.145 * loud / r); x = np.tanh(x * 1.25) / 1.1; n = 400; x[:120] *= np.linspace(0, 1, 120); x[-n:] *= np.linspace(1, 0, n); return x.astype(np.float32)
def main():
    os.makedirs(CACHE, exist_ok=True); L = lines(); k = None; banks = {}
    for i, l in L.items():
        who = l[0]; say = l[2] if len(l) > 2 else l[1]; h = int(hashlib.md5(i.encode()).hexdigest(), 16); c = GI[h % 3] if who == 'giant' else FO[h % 4] if who == 'folk' else CAST[who]; say = re.sub('|'.join(SAID), lambda m: SAID[m[0]], say); p = 2 ** (c[2] / 12); key = hashlib.sha1(json.dumps([say, c[0], c[1], c[2]]).encode()).hexdigest()[:20]; f = os.path.join(CACHE, key + '.npy')
        if not os.path.exists(f):
            if k is None: k = Kokoro(os.path.join(TTS, 'kokoro-v1.0.onnx'), os.path.join(TTS, 'voices-v1.0.bin'))
            v = sum(k.get_voice_style(n) * w for n, w in c[0]); x, sr = k.create(say, voice=v, speed=c[1] / p, lang='en-gb'); x = resample(np.asarray(x, np.float32), p) if p != 1 else np.asarray(x, np.float32); np.save(f, x); print(i, who, round(len(x) / sr, 2), flush=True)
        x = tidy(place(np.load(f), c[4]) if len(c) > 4 else np.load(f), c[3]); b = 'vo' + (i[1] if i[0] == 'c' else 'x'); banks.setdefault(b, []).append((i, pack.mp3(x, SR, 40, CACHE), [len(x) / SR]))
    for b, items in banks.items(): pack.bank(b, items)
if __name__ == '__main__': main()
