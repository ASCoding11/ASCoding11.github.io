#!/usr/bin/env python3
"""
Voices for the dialogue, made by Kokoro (an open text-to-speech model, Apache 2.0; https://huggingface.co/hexgrad/Kokoro-82M).
They are synthetic: no real person is imitated, and the credits say so.

  pip install kokoro-onnx soundfile numpy;  ffmpeg on the path
  kokoro-v1.0.onnx and voices-v1.0.bin from https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0  (or the same from https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX: onnx/model.onnx, and voices/*.bin put together with np.savez)
  node tools/story/dump.js > lines.json
  python3 tools/story/voice.py lines.json MODELDIR WORKDIR en [mission ...]     -> assets/story/voice/<mission>-en.mp3 and en.json (or into VOICE_OUT, until they are final)

One file a mission, with every line in it one after another; the JSON says where each is. Lines already made stay in WORKDIR, so only
changed ones are spoken again. CAST: voice (or two mixed: 'a:0.6+b:0.4'), speed, pitch in semitones.
"""
import sys, json, os, re, subprocess, hashlib
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
CAST = {
 'en': {
  'mara': ('af_kore:0.6+af_sarah:0.4', 1.04, -0.5), 'jonah': ('am_michael', 1.08, 0), 'odell': ('am_onyx:0.7+am_santa:0.3', 0.94, -1.5), 'nell': ('af_bella:0.5+bf_emma:0.5', 1.0, -1.5),
  'dov': ('am_echo', 1.12, 1), 'fenn': ('af_nicole:0.35+am_puck:0.35+af_sky:0.3', 1.06, 0), 'hale': ('bm_george', 0.92, 0), 'marlow': ('af_aoede', 0.95, -1), 'stroud': ('bm_daniel', 0.98, -1),
  'walter': ('bm_lewis', 0.88, -1), 'pete': ('am_puck', 1.08, 1), 'cole': ('am_eric', 1.05, 0), 'philippa': ('bf_isabella', 1.04, 1), 'bestman': ('am_liam', 1.0, 0), 'guard': ('am_fenrir', 1.0, 0),
  'desk': ('af_jessica', 1.05, 0), 'guest': ('af_river', 1.1, 1), 'scanner': ('af_alloy', 1.1, -1), 'bastion': ('am_adam', 1.05, 0), 'auctioneer': ('bm_fable', 1.12, 0), 'seller': ('bm_lewis', 1.05, 1), 'gus': ('am_santa', 1.0, -1), 'crew': ('am_fenrir', 0.98, -2), 'officer': ('am_liam', 0.95, -1), 'boyle': ('af_heart', 0.9, -2), 'someone': ('am_onyx', 1.05, 0),
  'leonard': ('am_eric:0.6+am_santa:0.4', 0.98, 0.5), 'skip': ('am_liam:0.5+am_puck:0.5', 1.14, 1.5), 'ray': ('am_adam:0.5+am_onyx:0.5', 1.02, -0.5), 'enzo': ('im_nicola', 0.96, -2), 'finch': ('bm_fable:0.5+am_echo:0.5', 1.02, 1.5),
  'cyril': ('bm_lewis:0.5+bm_george:0.5', 0.86, 0), 'captain': ('am_fenrir:0.5+am_adam:0.5', 0.96, -1), 'pike': ('bm_daniel:0.5+bm_fable:0.5', 0.94, 0.5), 'clerk': ('af_heart', 1.06, 0.5), 'buyer': ('af_sarah', 1.05, 0.5),
  'bernard': ('bm_george:0.5+am_echo:0.5', 1.0, 1), 'milton': ('am_onyx:0.5+bm_lewis:0.5', 0.92, 0.5), 'alma': ('bf_alice:0.6+af_bella:0.4', 0.96, 0.5), 'lou': ('am_eric:0.5+am_onyx:0.5', 1.08, -1), 'stan': ('am_puck:0.6+am_fenrir:0.4', 1.12, 0.5),
  'theo': ('am_liam:0.6+am_michael:0.4', 1.12, 1), 'ruth': ('af_nova:0.6+af_river:0.4', 1.04, 0), 'ida': ('bf_emma:0.5+af_nicole:0.5', 0.9, -2), 'winnie': ('af_nicole:0.3+bf_isabella:0.7', 1.0, -1.5),
  'sal': ('am_fenrir:0.5+am_santa:0.5', 1.1, 0.5), 'carmine': ('im_nicola:0.6+am_onyx:0.4', 1.06, -1),
  'bea': ('bf_alice:0.4+af_bella:0.6', 0.94, -2), 'ines': ('af_nicole', 1.0, 0), 'vell': ('bm_george:0.6+am_onyx:0.4', 0.9, -2), 'osk': ('bm_fable:0.7+bm_lewis:0.3', 0.94, 0), 'dot': ('af_nova:0.5+af_jessica:0.5', 1.12, -1), 'amos': ('am_onyx:0.6+am_echo:0.4', 0.9, 0), 'usher': ('am_eric:0.5+am_adam:0.5', 1.02, -1.5), 'usher2': ('am_puck:0.6+am_santa:0.4', 1.12, 1.5), 'vera': ('bf_isabella:0.5+af_heart:0.5', 0.94, -2.5), 'otto': ('am_santa:0.5+bm_lewis:0.5', 0.88, -1) },
 'es': {
  'mara': ('ef_dora', 1.05, -1), 'jonah': ('em_alex', 1.12, 0.5), 'odell': ('em_santa', 0.95, -2), 'nell': ('ef_dora', 0.98, -3), 'fenn': ('ef_dora:0.5+em_alex:0.5', 1.08, 1), 'pete': ('em_alex', 1.12, 3),
  'stroud': ('em_santa', 1.02, 0), 'cole': ('em_alex', 1.05, -2), 'philippa': ('ef_dora', 1.08, 2), 'guest': ('ef_dora', 1.1, 3), 'guard': ('em_santa', 1.08, 1), 'scanner': ('ef_dora', 1.12, 0), 'desk': ('ef_dora', 1.08, 1), 'bastion': ('em_alex', 1.05, -3), 'bestman': ('em_alex', 1.05, 2),
  'dov': ('em_alex:0.6+em_santa:0.4', 1.12, 2), 'hale': ('em_santa', 0.92, -1), 'marlow': ('ef_dora', 0.96, -2), 'walter': ('em_santa', 0.88, -2.5), 'gus': ('em_santa', 0.98, -3), 'leonard': ('em_alex:0.5+em_santa:0.5', 1.0, 0.5), 'skip': ('em_alex', 1.16, 2.5),
  'ray': ('em_santa', 1.04, 0.5), 'enzo': ('im_nicola:0.5+em_santa:0.5', 0.96, -2), 'finch': ('em_alex', 1.0, 1.5), 'cyril': ('em_santa', 0.86, -1), 'captain': ('em_santa', 0.98, -0.5), 'pike': ('em_santa:0.7+em_alex:0.3', 0.96, 1),
  'clerk': ('ef_dora', 1.08, 1.5), 'buyer': ('ef_dora', 1.05, 2), 'bernard': ('em_alex:0.6+em_santa:0.4', 1.0, 1.5), 'milton': ('em_santa', 0.92, 0.5), 'alma': ('ef_dora', 0.96, -1.5), 'lou': ('em_santa', 1.08, -1.5), 'stan': ('em_alex', 1.12, 1), 'theo': ('em_alex', 1.12, 2.5), 'ruth': ('ef_dora', 1.05, 0.5), 'ida': ('ef_dora', 0.88, -1), 'winnie': ('ef_dora:0.7+if_sara:0.3', 1.0, -2), 'sal': ('em_santa:0.7+em_alex:0.3', 1.12, 0.5), 'carmine': ('im_nicola:0.5+em_alex:0.5', 1.06, -1), 'bea': ('ef_dora:0.8+if_sara:0.2', 0.94, -2.5), 'ines': ('ef_dora:0.5+af_nicole:0.5', 1.0, 0), 'vell': ('em_santa', 0.9, -2), 'osk': ('em_alex:0.5+em_santa:0.5', 0.95, 0), 'dot': ('ef_dora:0.6+if_sara:0.4', 1.12, 0), 'amos': ('em_santa:0.6+em_alex:0.4', 0.9, -0.5), 'boyle': ('ef_dora', 0.92, -2.5), 'officer': ('em_alex', 0.95, -1), 'crew': ('em_alex', 1.0, -2.5), 'auctioneer': ('em_alex', 1.14, 1), 'seller': ('em_santa', 1.05, 2), 'someone': ('em_alex', 1.05, -1), 'usher': ('em_santa', 1.04, -1), 'usher2': ('em_alex', 1.14, 2), 'vera': ('ef_dora:0.6+if_sara:0.4', 0.95, -3), 'otto': ('em_santa', 0.86, -2) } }
# cab fares and voices without a name of their own: somebody else in every scene, but the same one all through it
MANY = { 'en': [('af_river', 1.06, 0), ('am_michael:0.4+am_eric:0.6', 1.02, -1), ('af_bella', 1.04, 1), ('bm_daniel', 1.0, 0), ('am_puck', 1.1, 1.5), ('af_nova', 1.02, -1), ('am_onyx', 0.96, 0), ('bf_alice', 1.02, 0.5), ('am_echo', 1.05, -1), ('af_jessica', 1.08, 0)],
 'es': [('ef_dora', 1.06, 1.5), ('em_alex', 1.04, -1.5), ('em_santa', 1.02, 1), ('ef_dora', 1.0, -1.5), ('em_alex', 1.1, 2), ('em_santa', 0.94, -1)] }
QUIET = {'Speech! Speech!', 'Awww!', 'Laaa?', 'Ha! ... Why?', 'AAAAAH.', 'Hm hm hmmm.', '...', 'LAAAAAAAAAAAA!'}                    # noises, which it reads as words: these stay subtitles
lines, model, work, lang, only = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5:]
K = Kokoro(model + '/kokoro-v1.0.onnx', model + '/voices-v1.0.bin'); os.makedirs(work, exist_ok=True); cache = {}
OUT = os.environ.get('VOICE_OUT') or os.path.join(os.path.dirname(__file__), '../../assets/story/voice'); os.makedirs(OUT, exist_ok=True)
def style(v):
    if v not in cache: cache[v] = sum(K.get_voice_style(a.split(':')[0]) * float((a.split(':') + ['1'])[1]) for a in v.split('+'))
    return cache[v]
def speak(l):
    v, speed, pitch = MANY[lang][int(hashlib.md5(re.sub(r'-z$', '', l['scene']).encode()).hexdigest(), 16) % len(MANY[lang])] if l['who'] == 'fare' else CAST[lang].get(l['who'], CAST[lang]['guard']); t = l[lang]; t = re.sub(r'—$', '...', t); t = re.sub(r'\b[A-Z]{2,}\b', lambda m: m.group().lower(), t); t = re.sub(r'^\.\.\. ', '', t)
    f = os.path.join(work, hashlib.md5(repr((lang, v, speed, pitch, t)).encode()).hexdigest()[:16] + '.wav')
    if not os.path.exists(f):
        a, sr = K.create(t, voice=style(v), speed=speed * 2 ** (-pitch / 12), lang='es' if lang == 'es' else 'en-gb' if v.startswith('b') else 'en-us')
        sf.write(f + '.raw.wav', a, sr, 'PCM_16'); r = 2 ** (pitch / 12)
        # pitch: played faster or slower (the speed asked for above makes up for it); then quiet ends off, and one loudness for all
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f + '.raw.wav', '-af', f'asetrate={int(sr * r)},aresample=24000,silenceremove=start_periods=1:start_silence=0.04:start_threshold=-48dB,areverse,silenceremove=start_periods=1:start_silence=0.04:start_threshold=-48dB,areverse,afade=d=0.006,apad=pad_dur=0.05,loudnorm=I=-18:TP=-2:LRA=9,aresample=24000', '-ac', '1', f], check=True)
    return sf.read(f)[0]
idx = os.path.join(OUT, lang + '.json'); V = json.load(open(idx)) if os.path.exists(idx) else {}
for m in dict.fromkeys(l['of'] for l in lines):
    if only and m not in only: continue
    at, parts, t = {}, [], 0
    for l in (x for x in lines if x['of'] == m and x['en'] not in QUIET):
        a = speak(l); at[l['id']] = [round(t, 3), round(len(a) / 24000, 3)]; parts += [a, np.zeros(2400)]; t += (len(a) + 2400) / 24000
    w = os.path.join(work, m + '.wav'); sf.write(w, np.concatenate(parts), 24000); name = f'{m}-{lang}.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-b:a', '24k', '-ar', '24000', '-ac', '1', '-reservoir', '0', '-write_xing', '0', '-id3v2_version', '0', '-map_metadata', '-1',   # frames all alike and nothing else: js/talk.js cuts lines out of it
        os.path.join(OUT, name)], check=True)
    V[m] = {'file': name, 'at': at}; print(m, len(at), 'lines', round(t), 's', os.path.getsize(os.path.join(OUT, name)) // 1024, 'KB', flush=True)
    json.dump(V, open(idx, 'w'), separators=(',', ':'))
