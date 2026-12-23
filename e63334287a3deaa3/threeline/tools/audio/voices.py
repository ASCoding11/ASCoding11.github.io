"""Records every line in js/script.js with Kokoro (Apache-2.0, https://github.com/hexgrad/kokoro), a small speech model that runs here.
   python voices.py <folder with kokoro.onnx + voices.bin> <cache folder>      The voices are blends of the model's own; nobody real is imitated."""
import sys, os, json, subprocess, hashlib, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import pack
from kokoro_onnx import Kokoro
TTS, CACHE = sys.argv[1], sys.argv[2]; HERE = os.path.dirname(os.path.abspath(__file__)); SR = 24000
# who: ([(voice, share)], speed, pitch in semitones, loudness)
CAST = {
  'marlow': ([('bm_lewis', .6), ('bm_george', .4)], .94, -1.4, 1), 'dez': ([('am_puck', .6), ('bm_fable', .4)], 1.17, .4, 1), 'pip': ([('bf_lily', .7), ('af_nova', .3)], 1.12, 1.7, 1),
  'ada': ([('bf_emma', .7), ('bf_isabella', .3)], .90, -.6, 1), 'nell': ([('bf_alice', .6), ('bf_emma', .4)], .98, .2, 1), 'benny': ([('bm_daniel', .6), ('bm_fable', .4)], 1.04, .7, 1), 'jo': ([('bf_isabella', .6), ('af_heart', .4)], .98, -.3, 1),
  'mags': ([('af_nicole', .2), ('af_bella', .8)], 1.08, -.6, 1), 'win': ([('am_onyx', .5), ('bm_george', .5)], .88, -.8, 1), 'mum': ([('af_kore', .5), ('bf_emma', .5)], 1.04, 0, 1), 'teo': ([('bf_lily', .5), ('am_puck', .5)], 1.05, 2.2, 1),
  'crake': ([('am_fenrir', .6), ('bm_lewis', .4)], .98, -2.2, 1.05), 'halogen': ([('am_michael', .5), ('bm_daniel', .5)], 1.08, .3, 1.05), 'folk': ([('af_sarah', .6), ('bf_alice', .4)], 1.04, 0, 1) }
WR = [([('bm_daniel', 1)], 1.12, -.8, 1.1), ([('bm_lewis', .6), ('am_fenrir', .4)], 1.1, .2, 1.1), ([('bm_fable', .5), ('am_puck', .5)], 1.14, 1.2, 1.1)]
def lines():
    js = 'global.window=global;global.TL={};require(process.argv[1]);process.stdout.write(JSON.stringify(TL.LINES))'
    return json.loads(subprocess.run(['node', '-e', js, os.path.join(HERE, '..', '..', 'js', 'script.js')], capture_output=True, text=True, check=True).stdout)
def resample(x, k):
    n = int(len(x) / k); return np.interp(np.arange(n) * k, np.arange(len(x)), x).astype(np.float32)
def tidy(x, loud):
    a = np.abs(x); e = np.convolve(a, np.ones(240) / 240, 'same'); on = np.where(e > .008)[0]
    if len(on): x = x[max(0, on[0] - 360):min(len(x), on[-1] + 2200)]
    f = np.fft.rfft(x); hz = np.fft.rfftfreq(len(x), 1 / SR); f *= 1 / (1 + (70 / np.maximum(hz, 1)) ** 4); x = np.fft.irfft(f, len(x))      # rumble out
    r = np.sqrt(np.mean(x[np.abs(x) > .01] ** 2)) if np.any(np.abs(x) > .01) else 1; x = x * (.145 * loud / r); x = np.tanh(x * 1.25) / 1.1; n = 400; x[:120] *= np.linspace(0, 1, 120); x[-n:] *= np.linspace(1, 0, n); return x.astype(np.float32)
def main():
    os.makedirs(CACHE, exist_ok=True); L = lines(); k = None; banks = {}
    sh = [int(v) for v in os.environ.get('SHARD', '0/1').split('/')]      # SHARD=1/3 records every third line and packs nothing
    for no, (i, l) in enumerate(L.items()):
        if no % sh[1] != sh[0]: continue
        who = l[0]; say = l[2] if len(l) > 2 else l[1]; c = WR[int(hashlib.md5(i.encode()).hexdigest(), 16) % 3] if who in ('clip', 'glow') else CAST[who]; p = 2 ** (c[2] / 12); key = hashlib.sha1(json.dumps([say, c[0], c[1], c[2]]).encode()).hexdigest()[:20]; f = os.path.join(CACHE, key + '.npy')
        if not os.path.exists(f):
            if k is None: k = Kokoro(os.path.join(TTS, 'kokoro.onnx'), os.path.join(TTS, 'voices.bin'))
            v = sum(k.get_voice_style(n) * w for n, w in c[0]); x, sr = k.create(say, voice=v, speed=c[1] / p, lang='en-gb'); x = resample(np.asarray(x, np.float32), p) if p != 1 else np.asarray(x, np.float32); np.save(f, x); print(i, who, round(len(x) / sr, 2), flush=True)
        x = tidy(np.load(f), c[3]); b = 'vo' + (i[1] if i[0] == 'c' else 'x'); banks.setdefault(b, []).append((i, pack.mp3(x, SR, 40, CACHE), [len(x) / SR]))
    if sh[1] > 1: return
    for b, items in banks.items(): pack.bank(b, items)
if __name__ == '__main__': main()
