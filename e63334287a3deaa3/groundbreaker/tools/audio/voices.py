"""Records every line in js/lines.js with Kokoro (Apache-2.0, https://github.com/hexgrad/kokoro), a small speech model that runs here.
   python voices.py <folder with kokoro.onnx + voices.bin> <cache folder> [an older lines.js]      The voices are blends of the model's own; nobody real is imitated.
   With an older lines.js (git show HEAD:.../js/lines.js > old.js) whatever is said by the same person in the same words keeps the recording it has."""
import sys, os, json, subprocess, hashlib, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import pack
from kokoro_onnx import Kokoro
TTS, CACHE, OLD = sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None; HERE = os.path.dirname(os.path.abspath(__file__)); SR = 24000
# who: ([(voice, share)], speed, pitch in semitones, loudness)
CAST = {
  'rafa': ([('am_puck', .6), ('am_fenrir', .4)], 1.07, .9, 1), 'mari': ([('bf_emma', .65), ('bf_isabella', .35)], .87, -1.7, .97), 'olu': ([('bm_fable', .5), ('bm_lewis', .5)], 1.04, -.6, 1), 'dot': ([('bf_alice', .6), ('af_sarah', .4)], 1.03, -1.0, 1),
  'hush': ([('bm_daniel', .7), ('am_adam', .3)], .9, .6, .88), 'ruth': ([('bf_isabella', .6), ('af_nicole', .0), ('af_kore', .4)], 1.04, -.9, 1), 'tally': ([('bm_george', .5), ('af_nova', .5)], .93, -2.0, .95), 'radio': ([('af_bella', .6), ('bf_emma', .4)], 1.06, 0, .9),
  'man': ([('bm_lewis', .4), ('am_michael', .6)], .98, -.4, 1), 'woman': ([('af_sarah', .5), ('bf_lily', .5)], 1.05, -.2, 1), 'kid': ([('bf_lily', .5), ('am_puck', .5)], 1.06, 3.6, 1), 'girl': ([('bf_lily', .7), ('af_sky', .3)], 1.0, 3.0, .95) }
def lines(f=os.path.join(HERE, '..', '..', 'js', 'lines.js')):
    js = 'global.window=global;require(process.argv[1]);process.stdout.write(JSON.stringify(GB.LINES))'
    return json.loads(subprocess.run(['node', '-e', js, os.path.abspath(f)], capture_output=True, text=True, check=True).stdout)
def resample(x, k):
    n = int(len(x) / k); return np.interp(np.arange(n) * k, np.arange(len(x)), x).astype(np.float32)
def tidy(x, loud):
    a = np.abs(x); e = np.convolve(a, np.ones(240) / 240, 'same'); on = np.where(e > .008)[0]
    if len(on): x = x[max(0, on[0] - 360):min(len(x), on[-1] + 2200)]
    f = np.fft.rfft(x); hz = np.fft.rfftfreq(len(x), 1 / SR); f *= 1 / (1 + (70 / np.maximum(hz, 1)) ** 4); x = np.fft.irfft(f, len(x))      # rumble out
    r = np.sqrt(np.mean(x[np.abs(x) > .01] ** 2)) if np.any(np.abs(x) > .01) else 1; x = x * (.145 * loud / r); x = np.tanh(x * 1.25) / 1.1; n = 400; x[:120] *= np.linspace(0, 1, 120); x[-n:] *= np.linspace(1, 0, n); return x.astype(np.float32)
def kept(i, b, j):
    m = j.get(b, {}).get(i)
    if not m: return None
    with open(os.path.join(pack.OUT, b + '.bin'), 'rb') as f: f.seek(m[0]); return i, f.read(m[1]), m[2:]
def main():
    os.makedirs(CACHE, exist_ok=True); L = lines(); k = None; banks = {}; was = lines(OLD) if OLD else {}; j = pack.index(); n = 0
    for i, l in L.items():
        b = 'vo' + (i[1] if i[0] == 'c' else 'x'); old = was.get(i) == l and kept(i, b, j)
        if old: banks.setdefault(b, []).append(old); n += 1; continue
        who = l[0]; say = l[2] if len(l) > 2 else l[1]; c = CAST[{'salas': 'man'}.get(who, who)]; p = 2 ** (c[2] / 12); key = hashlib.sha1(json.dumps([say, c[0], c[1], c[2]]).encode()).hexdigest()[:20]; f = os.path.join(CACHE, key + '.npy')
        if not os.path.exists(f):
            if k is None: k = Kokoro(os.path.join(TTS, 'kokoro.onnx'), os.path.join(TTS, 'voices.bin'))
            v = sum(k.get_voice_style(n) * w for n, w in c[0]); x, sr = k.create(say, voice=v, speed=c[1] / p, lang='en-gb'); x = resample(np.asarray(x, np.float32), p) if p != 1 else np.asarray(x, np.float32); np.save(f, x); print(i, who, round(len(x) / sr, 2), flush=True)
        x = tidy(np.load(f), c[3]); banks.setdefault(b, []).append((i, pack.mp3(x, SR, 40, CACHE), [len(x) / SR]))
    print(n, 'kept,', len(L) - n, 'recorded')
    for b, items in banks.items(): pack.bank(b, items)
if __name__ == '__main__': main()
