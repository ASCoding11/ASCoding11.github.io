#!/usr/bin/env python3
"""
Voices for the dialogue, made by Kokoro (an open text-to-speech model, Apache 2.0; https://huggingface.co/hexgrad/Kokoro-82M).
They are synthetic: no real person is imitated, and the credits say so.

  pip install kokoro-onnx soundfile numpy;  ffmpeg on the path
  kokoro-v1.0.onnx and voices-v1.0.bin from https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
  node tools/story/dump.js > lines.json
  python3 tools/story/voice.py lines.json MODELDIR WORKDIR en [mission ...]     -> assets/story/voice/<mission>-en.mp3 and en.json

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
  'desk': ('af_jessica', 1.05, 0), 'guest': ('af_river', 1.1, 1), 'scanner': ('af_alloy', 1.1, -1), 'bastion': ('am_adam', 1.05, 0), 'auctioneer': ('bm_fable', 1.12, 0), 'seller': ('bm_lewis', 1.05, 1), 'gus': ('am_santa', 1.0, -1), 'crew': ('am_fenrir', 0.98, -2), 'officer': ('am_liam', 0.95, -1), 'boyle': ('af_heart', 0.9, -2), 'someone': ('am_onyx', 1.05, 0) },
 'es': {
  'mara': ('ef_dora', 1.05, -1), 'jonah': ('em_alex', 1.12, 0.5), 'odell': ('em_santa', 0.95, -2), 'nell': ('ef_dora', 0.98, -3), 'fenn': ('ef_dora:0.5+em_alex:0.5', 1.08, 1), 'pete': ('em_alex', 1.12, 3),
  'stroud': ('em_santa', 1.02, 0), 'cole': ('em_alex', 1.05, -2), 'philippa': ('ef_dora', 1.08, 2), 'guest': ('ef_dora', 1.1, 3), 'guard': ('em_santa', 1.08, 1), 'scanner': ('ef_dora', 1.12, 0), 'desk': ('ef_dora', 1.08, 1), 'bastion': ('em_alex', 1.05, -3), 'bestman': ('em_alex', 1.05, 2) } }
QUIET = {'Speech! Speech!', 'Awww!', 'Laaa?', 'Ha! ... Why?', 'AAAAAH.', 'Hm hm hmmm.', '...'}                    # noises, which it reads as words: these stay subtitles
lines, model, work, lang, only = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5:]
K = Kokoro(model + '/kokoro-v1.0.onnx', model + '/voices-v1.0.bin'); os.makedirs(work, exist_ok=True); cache = {}
OUT = os.path.join(os.path.dirname(__file__), '../../assets/story/voice'); os.makedirs(OUT, exist_ok=True)
def style(v):
    if v not in cache: cache[v] = sum(K.get_voice_style(a.split(':')[0]) * float((a.split(':') + ['1'])[1]) for a in v.split('+'))
    return cache[v]
def speak(l):
    v, speed, pitch = CAST[lang].get(l['who'], CAST[lang]['guard']); t = l[lang]; t = re.sub(r'—$', '...', t); t = re.sub(r'\b[A-Z]{2,}\b', lambda m: m.group().lower(), t); t = re.sub(r'^\.\.\. ', '', t)
    f = os.path.join(work, hashlib.md5(repr((lang, v, speed, pitch, t)).encode()).hexdigest()[:16] + '.wav')
    if not os.path.exists(f):
        a, sr = K.create(t, voice=style(v), speed=speed * 2 ** (-pitch / 12), lang='es' if lang == 'es' else 'en-gb' if v.startswith('b') else 'en-us')
        sf.write(f + '.raw.wav', a, sr); r = 2 ** (pitch / 12)
        # pitch: played faster or slower (the speed asked for above makes up for it); then quiet ends off, and one loudness for all
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f + '.raw.wav', '-af', f'asetrate={int(sr * r)},aresample=24000,silenceremove=start_periods=1:start_threshold=-48dB,areverse,silenceremove=start_periods=1:start_threshold=-48dB,areverse,apad=pad_dur=0.05,loudnorm=I=-18:TP=-2:LRA=9,aresample=24000', '-ac', '1', f], check=True); os.remove(f + '.raw.wav')
    return sf.read(f)[0]
idx = os.path.join(OUT, lang + '.json'); V = json.load(open(idx)) if os.path.exists(idx) else {}
for m in dict.fromkeys(l['of'] for l in lines):
    if only and m not in only: continue
    at, parts, t = {}, [], 0
    for l in (x for x in lines if x['of'] == m and x['en'] not in QUIET):
        a = speak(l); at[l['id']] = [round(t, 3), round(len(a) / 24000, 3)]; parts += [a, np.zeros(2400)]; t += (len(a) + 2400) / 24000
    w = os.path.join(work, m + '.wav'); sf.write(w, np.concatenate(parts), 24000); name = f'{m}-{lang}.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-b:a', '40k', '-ar', '24000', os.path.join(OUT, name)], check=True)
    V[m] = {'file': name, 'at': at}; print(m, len(at), 'lines', round(t), 's', os.path.getsize(os.path.join(OUT, name)) // 1024, 'KB', flush=True)
    json.dump(V, open(idx, 'w'), separators=(',', ':'))
