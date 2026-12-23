#!/usr/bin/env python3
"""Cuts the recordings listed in clips.txt into one mono sound file, assets/sfx.mp3, with its table assets/sfx.json.

    python3 -I build.py <folder with the FSD50K wavs, named <id>.wav> <out folder> [--wav folder]

--wav also writes every cut as its own WAV (what tools/sfx/render.js reads, to try the game's recipes outside a browser).
Needs numpy, scipy and ffmpeg. The recordings come from FSD50K (https://huggingface.co/datasets/Fhrozen/FSD50k); each
one used here is CC0. A click at 0.1 s marks the start: decoders put a different bit of silence in front of an MP3, and
js/sfx.js measures it by finding the click.
"""
import json, os, subprocess, sys, wave
import numpy as np
from scipy.signal import butter, fftconvolve, medfilt, resample_poly, sosfilt, sosfiltfilt

SR, MARK, GAP = 44100, 0.1, 0.045
SHARP = ('gun', 'hit', 'glass', 'shell', 'click', 'clang', 'clip', 'boom')


def load(f, ch):
    w = wave.open(f, 'rb'); b = w.readframes(w.getnframes()); sw, c, sr = w.getsampwidth(), w.getnchannels(), w.getframerate()
    if sw == 2: x = np.frombuffer(b, '<i2').astype(np.float64) / 32768
    elif sw == 3:
        u = np.frombuffer(b, np.uint8).reshape(-1, 3)
        x = (u[:, 0].astype(np.int32) | (u[:, 1].astype(np.int32) << 8) | (u[:, 2].astype(np.int8).astype(np.int32) << 16)) / 8388608.0
    else: x = np.frombuffer(b, '<i4').astype(np.float64) / 2147483648
    if c > 1:
        x = x.reshape(-1, c); x = x[:, 0 if ch == 'L' else 1] if ch else x.mean(1)
    return x if sr == SR else resample_poly(x, SR, sr)


def even(x, win=1.6):
    """a bed: its slow ups and downs flattened by half, so the seam and the loops don't show"""
    n = int(win * SR); h = np.hanning(2 * n); e = np.sqrt(np.maximum(fftconvolve(np.pad(x * x, (n, n), 'reflect'), h / h.sum(), 'same')[n:-n], 1e-12))
    return x * (np.median(e) / e) ** 0.5


def straight(x, lo, hi, note):
    """an engine whose note wanders between lo and hi Hz, played at a changing speed so that it holds `note`"""
    y = resample_poly(sosfiltfilt(butter(3, [lo * 0.6, min(hi * 3.5, 900)], 'bp', fs=SR, output='sos'), x), 1, 10); s = SR / 10; w = int(0.16 * s); h = int(0.02 * s); win = np.hanning(w); t, f = [], []
    rw = np.fft.irfft(np.abs(np.fft.rfft(win, 4 * w)) ** 2)[:w]; p, q = int(s / (hi * 1.05)), int(np.ceil(s / (lo * 0.95))) + 1
    for i in range(0, len(y) - w, h):
        r = np.fft.irfft(np.abs(np.fft.rfft(y[i:i + w] * win, 4 * w)) ** 2)[:w] / np.maximum(rw, rw[0] * 0.02); k = p + int(np.argmax(r[p:q])); k = min(max(k, 1), w - 2)
        d = (r[k - 1] - r[k + 1]) / (2 * (r[k - 1] - 2 * r[k] + r[k + 1]) + 1e-12); t.append((i + w / 2) / s); f.append(s / (k + min(0.5, max(-0.5, d))))
    f = np.clip(medfilt(np.array(f), 9), lo * 0.95, hi * 1.05); c = np.polyfit(t, f, 3)                          # a smooth line through what was heard
    n = np.arange(len(x)) / SR; g = np.clip(np.polyval(c, np.clip(n, t[0], t[-1])), lo * 0.95, hi * 1.05); ph = np.cumsum(g) / SR
    at = np.interp(np.arange(0, ph[-1], note / SR), ph, np.arange(len(x))); i = np.clip(at.astype(int), 1, len(x) - 3); u = at - i; a, b, d, e = x[i - 1], x[i], x[i + 1], x[i + 2]
    return b + 0.5 * u * (d - a + u * (2 * a - 5 * b + 4 * d - e + u * (3 * (b - d) + e - a)))


def cut(line):
    a = line.split(); name, clip, t0, t1 = a[0], a[1], float(a[2]), float(a[3]); o = {}
    for s in a[4:]: k, _, v = s.partition('='); o[k] = v
    x = load(os.path.join(SRC, clip + '.wav'), o.get('ch'))
    pre = int(0.05 * SR); i0, i1 = int(round(t0 * SR)), min(len(x), int(round(t1 * SR))); p = min(pre, i0)
    y = x[i0 - p:i1]                                                      # the filters run in from a little before the cut
    if 'hp' in o: y = sosfilt(butter(2, float(o['hp']), 'hp', fs=SR, output='sos'), y)
    if 'lp' in o: y = sosfilt(butter(2, float(o['lp']), 'lp', fs=SR, output='sos'), y)
    y = y[p:].copy(); loop = 'loop' in o
    if 'hum' in o: y = straight(y, *[float(v) for v in o['hum'].split(',')])
    n = len(y)
    if loop: y = even(y)
    y -= y.mean()
    if name.split('.')[0] in SHARP:                                       # a sound that starts at once starts at once: 1 ms before it first gets loud
        k = int(np.argmax(np.abs(y) > 0.22 * np.abs(y).max())); y = y[max(0, k - int(0.001 * SR)):]; n = len(y)
    fi = int((0.004 if loop else float(o.get('fi', 0.7 if name.split('.')[0] in SHARP else 1.5)) / 1000) * SR); fo = int((0.004 if loop else float(o['fo']) / 1000 if 'fo' in o else min(0.15, n / SR * 0.25)) * SR)
    y[:fi] *= 0.5 - 0.5 * np.cos(np.pi * np.arange(fi) / fi); y[n - fo:] *= 0.5 + 0.5 * np.cos(np.pi * np.arange(fo) / fo)
    return name, y * float(o.get('pk', 0.9)) / max(1e-9, np.abs(y).max()), loop


def wav(f, x):
    w = wave.open(f, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()); w.close()


if __name__ == '__main__':
    A = sys.argv[1:]; W = None
    if '--wav' in A: i = A.index('--wav'); W = A[i + 1]; del A[i:i + 2]; os.makedirs(W, exist_ok=True)
    SRC, OUT = A; here = os.path.dirname(os.path.abspath(__file__)); os.makedirs(OUT, exist_ok=True)
    out = [np.zeros(int(0.3 * SR))]; out[0][int(MARK * SR)] = 0.98; out[0][int(MARK * SR) + 1] = -0.98; at = len(out[0]); T = {}
    for line in open(os.path.join(here, 'clips.txt'), encoding='utf-8'):
        if not line.strip() or line[0] == '#': continue
        name, y, loop = cut(line); assert name not in T, name
        T[name] = [round(at / SR, 5), round(len(y) / SR, 5)] + ([1] if loop else [])
        if W: wav(os.path.join(W, name + '.wav'), y)
        out += [y, np.zeros(int(GAP * SR))]; at += len(y) + int(GAP * SR)
    tmp = os.path.join(OUT, 'sfx.wav'); wav(tmp, np.concatenate(out)); mp3 = os.path.join(OUT, 'sfx.mp3')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-map_metadata', '-1', '-c:a', 'libmp3lame', '-q:a', '5', '-ac', '1', mp3], check=True); os.remove(tmp)
    json.dump({'mark': MARK, 'len': round(at / SR, 3), 'clips': T}, open(os.path.join(OUT, 'sfx.json'), 'w'), separators=(',', ':'))
    print(len(T), 'clips,', round(at / SR, 1), 's,', os.path.getsize(mp3) // 1024, 'KB')
