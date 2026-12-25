"""Adds Thunderwake's own clips to the end of ../../assets/anim (anim.bin + anim.json); everything before them stays as it is, byte for byte.

  ANIM_WORK=~/animwork python3 -B add.py ../../assets/anim [names]      then raise ANIM_VERSION in ../../js/chars.js

The library itself is Agent 00X's (../../../blacktie/tools/anims, its README). These are cut with the same scripts, on the same skeleton, from
CMU takes that fetch.sh there knows how to get (cmu/<take>.glb in $ANIM_WORK; the only download this needs). What those scripts take from
Rocketbox (collarbones at ease, a runner's half-closed hands) is read back from the clips already in the library.

A jump backwards is a standing jump forwards, played backwards: the feet are ahead of him as they leave the ground, and reach behind him for it."""
import os, sys, json, types
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.path.join(HERE, '../../../blacktie/tools/anims'); sys.path.insert(0, LIB)
A = sys.argv[1]; J = json.load(open(A + '/anim.json')); BIN = open(A + '/anim.bin', 'rb').read()
def clip(name):
    """a clip of the library again: its rotations (frames, joints, xyzw), as js/anim.js reads them"""
    c = J['clips'][name]; n = c['n']; Q = np.zeros((n, len(J['bones']), 4)); at = c['off']
    def rot(k):
        nonlocal at
        v = np.frombuffer(BIN, '<u2', k * 3, at).reshape(-1, 3); at += k * 6; m = (v[:, 0] >> 15) | ((v[:, 1] >> 15) << 1); a = ((v & 32767) / 16383.5 - 1) * .5 ** .5; w = np.sqrt(np.maximum(0, 1 - (a * a).sum(1)))
        return np.array([np.insert(x, i, y) for x, i, y in zip(a, m, w)]).reshape(-1, 4)
    Q[:, c['c']] = rot(len(c['c']))[None]; Q[:, c['a']] = rot(n * len(c['a'])).reshape(n, -1, 4); return Q
# sources.py starts by opening a Rocketbox idle: it gets the library's own
src = types.ModuleType('sources'); src.__file__ = os.path.join(LIB, 'sources.py'); sys.modules['sources'] = src
exec(compile(open(src.__file__).read().replace('\n_ease()\n', '\n'), src.__file__, 'exec'), src.__dict__)
at = [src.I[n] for n in J['bones']]; full = lambda q: (lambda f: (f.__setitem__((slice(None), at), q), f)[1])(np.tile([0., 0, 0, 1], (len(q), len(src.rig.names), 1)))
idle = full(clip('idle')); src._cache[('rb', 'm_idle_neutral_01', 1.0)] = dict(Q=idle, W=src.rig.fk(idle, np.zeros((len(idle), 3)))[0]); src._ease()
src._cache[('rb', 'm_run_neutral_01', 1.0)] = dict(Q=full(clip('hop')), fps=30.0)
import build; from library import C, RB
HAND = {'fingers': ('rb', 'm_run_neutral_01')}
def back(name, take, off, on): return dict(name=name, src=(C, take, 1), kind='shot', retime=[(0, on), (on - off, off)], inplace='xyz', ground='none', face='mean', edit=HAND)
# from the first foot down (on) back to the last one up (off), in seconds of the take
CLIPS = [back('leapB', '105_39-jumpforward', 1.36, 1.84), back('hopB', '13_11-forward-jump', 1.97, 2.45)]
if __name__ == '__main__':
    want = [c for c in CLIPS if not sys.argv[2:] or c['name'] in sys.argv[2:]]
    if os.environ.get('LOOK'):
        for c in want:
            s = src.source(*c['src']); P = s['P']; k = src.I
            for i in range(0, len(P), 3): p = P[i]; print(c['name'], '%.2f hips %.2f %.2f balls %.3f %.3f ankles %.3f %.3f' % (i / s['fps'], p[k['pelvis'], 1], p[k['pelvis'], 2], p[k['ball_l'], 1], p[k['ball_r'], 1], p[k['foot_l'], 1], p[k['foot_r'], 1]))
        sys.exit()
    names = [c['name'] for c in want]; keep = {k: v for k, v in J['clips'].items() if k not in names}; end = max([v['off'] for v in keep.values()]); last = next(v for v in keep.values() if v['off'] == end)
    end += (len(last['c']) + last['n'] * len(last['a'])) * 6 + last['n'] * 6; end += -end % 4
    new = {}
    for c in want: new[c['name']] = build.shot(c); new[c['name']]['tol'] = 5e-4
    build.write(new, A + '/_n.bin', A + '/_n.json'); n = json.load(open(A + '/_n.json')); assert n['bones'] == J['bones']
    for k, v in n['clips'].items(): v['off'] += end; keep[k] = v
    J['clips'] = keep; open(A + '/anim.bin', 'wb').write(BIN[:end] + open(A + '/_n.bin', 'rb').read()); json.dump(J, open(A + '/anim.json', 'w'), separators=(',', ':')); os.remove(A + '/_n.bin'); os.remove(A + '/_n.json')
    print('from byte', end, 'of', len(BIN))
