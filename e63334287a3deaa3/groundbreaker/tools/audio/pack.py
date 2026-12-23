"""Packs sounds for js/audio.js: many small MP3s in one file (assets/audio/<bank>.bin), listed in assets/audio/audio.json
   as [start, bytes, seconds, loop start, loop end, loudness]. Used by voices.py, sfx.py and music.py.
   MP3 because every browser unpacks it; ffmpeg must be installed."""
import json, os, subprocess, hashlib, numpy as np
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'audio')
def mp3(x, sr, kbps, cache, stereo=False, rate=None):
    x = np.clip(np.asarray(x, np.float32), -1, 1); key = hashlib.sha1(x.tobytes() + str((sr, kbps, stereo, rate)).encode()).hexdigest()[:20]; f = os.path.join(cache, key + '.mp3')
    if not os.path.exists(f):
        os.makedirs(cache, exist_ok=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '2' if stereo else '1', '-i', '-', '-ar', str(rate or sr), '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-compression_level', '0', f], input=x.tobytes(), check=True)
    return open(f, 'rb').read()
def index():
    p = os.path.join(OUT, 'audio.json'); return json.load(open(p)) if os.path.exists(p) else {'sfx': {}, 'music': {}}
def save(j):
    os.makedirs(OUT, exist_ok=True); json.dump(j, open(os.path.join(OUT, 'audio.json'), 'w'), separators=(',', ':'))
def bank(name, items):
    """items: [(id, mp3 bytes, [seconds, loop a, loop b, loudness])]"""
    j = index(); d = {}; at = 0
    with open(os.path.join(OUT, name + '.bin'), 'wb') as f:
        for i, b, meta in items: f.write(b); d[i] = [at, len(b)] + [round(float(m), 4) if m else 0 for m in meta]; at += len(b)
    j[name] = d; save(j); print(name, len(items), 'sounds', at // 1024, 'KB')
