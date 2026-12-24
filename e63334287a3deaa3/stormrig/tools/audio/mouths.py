"""When each sound of every spoken line comes: writes js/mouths.js, which js/face.js moves the mouths by.
   python mouths.py <folder with kokoro.onnx + voices.bin> <cache folder of voices.py>        (after voices.py; also needs `pip install onnx`)
The speech model decides itself how long every sound lasts. That number stays inside it, so this script gives the model one more
output, speaks every line again exactly as voices.py did (it stops if the recording differs) and writes the sounds down as mouth
shapes: two characters each, the shape (SHAPES below; a capital is a stressed one) and how long until the next, in 1/50 s
(0-9 a-z A-Z = 0..61)."""
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import voices
import onnx
from kokoro_onnx import Kokoro
TTS, CACHE = sys.argv[1], sys.argv[2]; SR = voices.SR; HZ = 50; DIG = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
# the shapes a mouth makes, and the sounds (as the model writes them) that make them
SHAPES = {'a': 'ɑaɐʌɒæA', 'e': 'ɛeəɜɚɝI', 'i': 'iɪjᵻY', 'o': 'ɔoOQ', 'u': 'uʊwW', 'm': 'mbp', 'f': 'fv', 't': 'θð', 's': 'szʃʒʧʤ', 'l': 'lɫtdnɾʔ', 'k': 'kɡgŋhx', 'r': 'ɹr'}
OF = {c: k for k, v in SHAPES.items() for c in v}; REST = ' .,;:!?—…"“”()\'-'; LONG = 'ːˑ'; STRESS = 'ˈˌ'
def model():
    m = onnx.load(os.path.join(TTS, 'kokoro.onnx')); clip = [n for n in m.graph.node if n.name == '/encoder/Clip'][0].output[0]
    m.graph.node.append(onnx.helper.make_node('Identity', [clip], ['duration'], name='/say_duration')); m.graph.output.append(onnx.helper.make_tensor_value_info('duration', onnx.TensorProto.FLOAT, None))
    f = os.path.join(CACHE, 'timed.onnx'); onnx.save(m, f); return Kokoro(f, os.path.join(TTS, 'voices.bin'))
def lead(x):
    """how many samples voices.tidy() takes off the front"""
    a = np.abs(x); e = np.convolve(a, np.ones(240) / 240, 'same'); on = np.where(e > .008)[0]; return max(0, on[0] - 360) if len(on) else 0
def write(sounds, total):
    """[(sound, start, end)] in seconds -> the string"""
    out = []; stress = ''
    for c, a, b in sounds:
        if c in STRESS: stress = c if c == 'ˈ' else stress; continue
        if c in LONG: continue
        if c in REST: s = '_'
        elif c in OF: s = OF[c]
        else: raise SystemExit('no mouth shape for ' + repr(c))
        if s in 'aeiou' and stress: s = s.upper(); stress = ''
        if out and out[-1][0].lower() == s.lower() and s in '_mfslkt': continue          # (the same shape held)
        out.append((s, max(0., a)))
    if not out or out[-1][0] != '_': out.append(('_', total))
    r = ''; t = 0
    if out[0][1] > .02: out.insert(0, ('_', 0.))
    for i, (s, a) in enumerate(out):
        n = (out[i + 1][1] if i + 1 < len(out) else total) - t; k = int(round(n * HZ))
        while True:
            d = min(61, max(k, 0)); r += s + DIG[d]; t += d / HZ; k -= d
            if k <= 0: break
    return r
def main():
    k = model(); L = voices.lines(); out = {}; worst = 0; seen = set()
    for i, l in L.items():
        say, c, p, f = voices.recipe(i, l); f = os.path.join(CACHE, f); have = np.load(f); v = sum(k.get_voice_style(n) * w for n, w in c[0])
        voice, _, batches = k._prepare(say, v, c[1] / p, 'en-gb', False, .25, .1); x, sounds = k._create_batches(batches, voice, c[1] / p, True)
        y = voices.resample(np.asarray(x, np.float32), p) if p != 1 else np.asarray(x, np.float32)
        d = float(np.abs(y[:len(have)] - have[:len(y)]).max()) if abs(len(y) - len(have)) < 3 else 9; worst = max(worst, d)
        if d > .02: raise SystemExit('%s does not come out as it was recorded (%.3f): run voices.py again' % (i, d))
        o = lead(have) / SR; total = len(voices.tidy(have, c[3])) / SR; out[i] = write([(s.phoneme, s.start / p - o, s.end / p - o) for s in sounds], total); seen |= {s.phoneme for s in sounds}
    js = '/* When each sound of every spoken line comes, for the faces (js/face.js). Made by tools/audio/mouths.py: don\'t edit by hand. */\nSR.MOUTHS = ' + json.dumps(out, separators=(',', ':')).replace('","', '",\n"') + ';\n'
    open(os.path.join(voices.HERE, '..', '..', 'js', 'mouths.js'), 'w', encoding='utf8').write(js); print(len(out), 'lines', len(js) // 1024, 'KB, worst difference from the recordings', round(worst, 5), 'sounds', ''.join(sorted(seen)))
if __name__ == '__main__': main()
