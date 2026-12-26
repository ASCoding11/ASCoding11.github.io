"""speak.py: a voice for the radio's hosts, its adverts and the people in the street. Kokoro-82M (Apache 2.0), run here, from words we wrote.

say(text, voice, speed) gives mono samples at 24 kHz. MODEL is a folder with model.onnx, tokenizer.json and voices/*.bin
(huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX); needs onnxruntime, phonemizer-fork and espeakng-loader.
Voices named after a well-known company's are not used, nor "sky".
"""
import os, re, json, numpy as np
MODEL = os.environ.get('KOKORO', '/tmp/kokoro'); _s = {}
def _start(threads=1):
    if _s: return
    import onnxruntime as ort, espeakng_loader; from phonemizer.backend.espeak.wrapper import EspeakWrapper; from phonemizer.backend import EspeakBackend
    EspeakWrapper.set_library(espeakng_loader.get_library_path()); EspeakWrapper.set_data_path(espeakng_loader.get_data_path()); o = ort.SessionOptions(); o.intra_op_num_threads = threads
    _s['m'] = ort.InferenceSession(MODEL + '/model.onnx', o, providers=['CPUExecutionProvider']); _s['v'] = json.load(open(MODEL + '/tokenizer.json'))['model']['vocab']; _s['b'] = {k: EspeakBackend(k, preserve_punctuation=True, with_stress=True) for k in ('en-us', 'en-gb', 'es-419')}; _s['s'] = {}
def phones(text, lang):
    p = _s['b'][lang].phonemize([text])[0].strip()
    for a, b in (('ʲ', 'j'), ('r', 'ɹ') if lang != 'es-419' else ('', ''), ('x', 'k') if lang != 'es-419' else ('', ''), ('ɬ', 'l')): p = p.replace(a, b) if a else p
    return p
def say(text, voice='af_heart', speed=1.0, lang=None, threads=1):
    _start(threads); lang = lang or ('es-419' if voice[0] == 'e' else 'en-gb' if voice[0] == 'b' else 'en-us'); out = []
    if voice not in _s['s']: _s['s'][voice] = np.fromfile('%s/voices/%s.bin' % (MODEL, voice), np.float32).reshape(-1, 1, 256)
    for part in re.split(r'\s*\|\s*', text):                # a bar: a breath
        ids = [_s['v'][c] for c in phones(part, lang) if c in _s['v']][:508]
        w = _s['m'].run(None, {'input_ids': np.array([[0] + ids + [0]], np.int64), 'style': _s['s'][voice][len(ids)], 'speed': np.array([speed], np.float32)})[0].reshape(-1)
        a = np.abs(w) > .008; i = np.flatnonzero(a); w = w[max(0, i[0] - 600):i[-1] + 2400] if len(i) else w; out += [w, np.zeros(int(24000 * .22), np.float32)]
    return np.concatenate(out[:-1])
