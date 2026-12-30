"""radio.py <out folder> songs [name ...] | talk [station ...] | score: makes the radio (js/radio.js plays it). Songs come from songs.py, words from words.py.
INST and KOKORO say where the instruments and the voice model are. Talk goes into packs like every other sound (build.py keeps the index)."""
import sys, os, re, json, zlib, fcntl, subprocess, numpy as np
from scipy import signal as S
from cut import SR, Pack, filt, shelf, average
import words
def spoken(text, who, speed=1):
    """'S: words | more words || P: words': each letter one of the cast; or plain words, all by `who`"""
    import speak; out = []; v, sp = (who, speed) if who else words.CAST['S']
    for w in text.split('|'):
        w = w.strip()
        if not w: out.append(np.zeros(int(24000 * .12))); continue
        m = re.match(r'(\w+):\s+(.*)', w)
        if m and (m[1] in words.CAST or '_' in m[1]): v, sp = words.CAST.get(m[1], (m[1], 1.05)); w = m[2]
        out += [speak.say(w, v, sp, threads=1), np.zeros(int(24000 * .16))]
    y = S.resample_poly(np.concatenate(out[:-1]), 147, 80)[:, None]; return y
def desk(y, lufs=-18.5):
    """a broadcast microphone: rumble off, presence on, evened out"""
    y = filt(y, 'highpass', 85); y = shelf(shelf(y, 180, 2), 4200, 3, True); e = np.sqrt(S.sosfiltfilt(S.butter(1, 6 / (SR / 2), output='sos'), (y ** 2)[:, 0]).clip(1e-9)); r = np.sqrt((y ** 2).mean()); g = (np.maximum(e, r * .35) / r) ** -.45; y = y * g[:, None]
    from band import limiter
    for _ in range(2): y = limiter(y * 10 ** ((lufs - average(y)) / 20))
    return y
def index(out, **new):
    ix = out + '/index.json'
    with open('/tmp/sound-index.lock', 'w') as l: fcntl.flock(l, fcntl.LOCK_EX); X = json.load(open(ix)); [X.setdefault(k, {}).update(v) if k == 'songs' else X.__setitem__(k, v) for k, v in new.items()]; open(ix + '.new', 'w').write(json.dumps(X, separators=(',', ':'))); os.replace(ix + '.new', ix)
LEAN = {'blue1': '56k', 'blue2': '56k'}   # 72k is written as 64k, the nearest there is (piano, bass and brushes ask for the least: this made room for the shouts from the roofs)
def crc(p): return zlib.crc32(open(p, 'rb').read()) % 100000
if __name__ == '__main__':
    out, what, names = sys.argv[1], sys.argv[2], sys.argv[3:]
    if what == 'songs':
        import songs
        for n in names or [f.__name__ for t in songs.STATIONS.values() for f in t]:
            y = getattr(songs, n)(); p = '%s/%s.mp3' % (out, n); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-ar', '32000', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', LEAN.get(n, '72k'), '-write_xing', '0', p], input=y.astype(np.float32).tobytes(), check=True)
            index(out, songs={n: [round(len(y) / SR, 2), crc(p)]}); print(n, round(len(y) / SR, 1), 's', os.path.getsize(p) // 1000, 'KB', 'loud %.1f peak %.2f' % (average(y), np.abs(y).max()), flush=True)
    elif what == 'score':
        import songs; from cut import loop
        pad = int(.12 * SR); p = Pack('score', 1, '64k', .06)
        for k, (y, n) in songs.score().items(): p.add('score.' + k, np.concatenate([y[-pad:], y, y[:pad]]), n); print(k, round(n, 2), 'loud %.1f' % average(y), flush=True)
        i = p.write(out); i['v'] = crc(out + '/score.mp3'); q = Pack('stings', 1, '80k'); [q.add('sting.' + k, y) for k, y in songs.stings().items()]; j = q.write(out); j['v'] = crc(out + '/stings.mp3'); index(out, score=i, stings=j); print(os.path.getsize(out + '/score.mp3') // 1000, os.path.getsize(out + '/stings.mp3') // 1000, 'KB')
    else:
        W = {k: {a: (t, v[2], v[3]) for a, t in v[4].items()} for k, v in words.STATIONS.items()}; W['desk'] = {a: (t, None, 1) for a, t in words.DESK.items()}; W['ads'] = {a: (t, None, 1) for a, t in words.ADS.items()}; W['adsES'] = {a: (t, None, 1) for a, t in words.ADS_ES.items()}
        for k in names or W:
            p = Pack('talk.' + k, 1, '48k', .08)
            for a, (t, v, sp) in W[k].items(): p.add('talk.%s.%s' % (k, a), desk(spoken(t, v, sp)))
            i = p.write(out); i['v'] = crc('%s/talk.%s.mp3' % (out, k)); index(out, **{'talk.' + k: i}); print(k, i['len'], 's', os.path.getsize('%s/talk.%s.mp3' % (out, k)) // 1000, 'KB', flush=True)
