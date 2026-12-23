"""Packs sounds for js/audio.js: many small MP3s in one file (assets/audio/<bank>.bin), listed in assets/audio/audio.json
   as [start, bytes, seconds, loop start, loop end, loudness]. Used by voices.py, sfx.py and music.py.
   MP3 because every browser unpacks it; ffmpeg must be installed."""
import json, os, subprocess, hashlib, numpy as np
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'audio')
def mp3(x, sr, kbps, cache, stereo=False, rate=None, bare=False):
    """bare: without the 45-byte tag ffmpeg puts in front, which adds up over a few hundred short sounds."""
    x = np.clip(np.asarray(x, np.float32), -1, 1); key = hashlib.sha1(x.tobytes() + str((sr, kbps, stereo, rate) + ((1,) if bare else ())).encode()).hexdigest()[:20]; f = os.path.join(cache, key + '.mp3')
    if not os.path.exists(f):
        os.makedirs(cache, exist_ok=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '2' if stereo else '1', '-i', '-', '-ar', str(rate or sr), '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-compression_level', '0'] + (['-id3v2_version', '0'] if bare else []) + [f], input=x.tobytes(), check=True)
    return open(f, 'rb').read()
def seam(files, a, b, room=.06):
    """Where to make the jump from b back to a. Packing leaves the two ends of a loop a little different, so somewhere within room seconds after a
    there is a moment when they agree best: that many seconds are added to both. files: the MP3s that jump together."""
    e = 0; R = 48000
    for f in files:
        x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'mp3', '-i', '-', '-f', 'f32le', '-ar', str(R), '-ac', '2', '-'], input=f, capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(float); i, j, n = round(a * R), round(b * R), int(room * R); d = x[i:i + n] - x[j:j + n]; g = np.gradient(d, axis=0); e = e + ((d * d + 40 * g * g) / np.mean(x * x)).sum(1)
    e = np.convolve(e, np.ones(3) / 3, 'same'); return int(np.argmin(e[2:-2]) + 2) / R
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
