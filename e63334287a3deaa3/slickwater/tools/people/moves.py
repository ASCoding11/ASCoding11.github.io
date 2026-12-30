"""More motion for the people of Grand Burglary: assets/people/moves.json + moves.bin, loaded beside Agent 00X's library
(../../../blacktie/assets/anim.*) in the same format and for the same skeleton. Uses that library's own build scripts, unchanged.

    export ANIM_WORK=~/animwork
    python3 -I -B moves.py fetch                 # the takes named below, from Microsoft Rocketbox (MIT)
    python3 -I -B moves.py build /tmp/moves      # -> moves.bin + moves.json; then `node tools/people/pack.js /tmp/moves/moves assets/people/moves`, and bump MOVES_VERSION in js/chars.js

A name ending in F is the women's own take of the one without it; people without one use the other's."""
import os, re, subprocess, sys
import numpy as np
from multiprocessing import Pool
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../../../blacktie/tools/anims'))
RB = 'rb'
LIB = []
def loop(name, take, t=(0, 60), lmin=5, lmax=9, **k): LIB.append(dict(name=name, src=(RB, take, 1), kind='loop_time', t=t, lmin=lmin, lmax=lmax, fps=12, **k))
def once(name, take, **k): LIB.append(dict(name=name, src=(RB, take, 1), kind='shot', fps=k.pop('fps', 20), **k))
def gait(name, take): LIB.append(dict(name=name, src=(RB, take, 1), kind='gait', dir=0))
def both(f, name, take, **k): f(name, 'm_' + take, **k); f(name + 'F', 'f_' + take, **k)

# ---- standing about, with something in the hands
both(loop, 'umbrella', 'umbrella_idle_01')
both(loop, 'cup', 'drink_idle'); both(loop, 'sip', 'drink_drinking')
loop('bag', 'm_hold_bag_idle'); loop('bagF', 'f_hold_bag_idle_01')
loop('photo', 'm_take_picture', t=(1.9, 4.1), lmin=1.4, lmax=2.2); loop('photoF', 'f_take_picture', t=(1.9, 5.2), lmin=1.6, lmax=3.2); both(once, 'photoUp', 'take_picture', t=(0.2, 2.1)); both(once, 'photoDown', 'take_picture', t=(6.6, 8.4)); both(loop, 'headphones', 'headphones_idle')
# ---- leaning, sitting
loop('leanL', 'f_social loafing_left'); loop('leanR', 'f_social loafing_right')
both(loop, 'seat', 'sit_chair_idle_relaxed_01'); both(loop, 'seatWait', 'sit_chair_idle_waiting_01'); both(loop, 'seatThink', 'sit_chair_gestic_thoughtful')
both(once, 'sitDown', 'sit_down_chair_01'); both(once, 'standUp', 'sit_stand_up_chair_01')
# ---- to other people
both(once, 'wave', 'wave_01'); both(once, 'wave2', 'wave_02'); both(once, 'shrug', 'gestic_shrug_01')
both(loop, 'angry', 'gestic_talk_angry_01'); both(loop, 'excited', 'gestic_talk_excited_01')
both(once, 'laugh', 'gestic_laugh_loud', t=(0, 7)); both(loop, 'clap', 'claphands_01'); both(loop, 'nervous', 'idle_nervous_01')
both(once, 'knock', 'knock_door', t=(0, 5)); both(once, 'tryDoor', 'try_door_inwards')
# ---- small habits
both(once, 'around', 'idle_look_around_02'); both(once, 'stretch', 'idle_stretch_arms_01'); both(once, 'face', 'idle_touch_face_01'); both(once, 'yawn', 'idle_yawn_01')
# ---- ways of walking
both(gait, 'stroll', 'walk_stroll_01'); both(gait, 'cool', 'walk_cool_01'); both(gait, 'brisk', 'walk_fast_01'); both(gait, 'slow', 'walk_slow_01'); both(gait, 'flee', 'run_fast_01')
gait('hurtRun', 'm_run_injured'); gait('hurtF', 'f_walk_injured'); gait('hurt', 'm_walk_bruised')
# ---- made from the takes above, where there is none: both hands up (one waving arm, and its mirror image), the back against a wall
LIB += [dict(name='handsUp', kind='hands', base='m_idle_nervous_01', arm=('m_wave_01', 1.2)), dict(name='handsUpF', kind='hands', base='f_idle_nervous_01', arm=('m_wave_01', 1.2)),
        dict(name='lean', kind='lean', base='m_gestic_thoughtful_01'), dict(name='leanF', kind='lean', base='f_idle_waiting_01'), dict(name='leanText', kind='lean', base='m_cell_phone_textmessage'), dict(name='leanTextF', kind='lean', base='f_cell_phone_textmessage')]

def fetch():
    w = os.path.join(os.environ.get('ANIM_WORK', os.path.expanduser('~/animwork')), 'rocketbox'); bad = []
    for n in sorted({c['src'][1] if 'src' in c else c['base'] for c in LIB} | {'m_idle_neutral_01', 'm_run_neutral_01'}):
        for d in ('static', 'xy', 'xyz'):
            f = 'Assets/Animations/all_animations_max_motextr_%s/%s.max.fbx' % (d, n)
            if os.path.exists(os.path.join(w, f)) or subprocess.run(['git', '-C', w, 'checkout', '-q', 'HEAD', '--', f], capture_output=True).returncode == 0: break
        else: bad.append(n)
    print('not found:', bad)
def base(c, t):
    import build; return build.loop_time(dict(name=c['name'], src=(RB, c['base'], 1), t=t, lmin=5, lmax=9, fps=12))
def hands(c):
    import build as b; from loops import mirror_clip
    import numpy as np
    r = base(c, (0, 40)); s = b.source(RB, *c['arm'][:1]); k = int(c['arm'][1] * s['fps']); q, p = s['Q'][k:k + 1], s['pos'][k:k + 1]; m, _ = mirror_clip(b.tg, q, p); Q = r['Q'].copy()
    for j, n in enumerate(b.tg.names):
        if re.match('(clavicle|upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)_', n): Q[:, j] = (m if n.endswith('_l') else q)[0, j]
    r['Q'] = Q; return r
def lean(c):
    # the hips go back to the wall while the feet stay out in front of it, the back upright along it
    import build as b
    import numpy as np
    r = base(c, (4, 30)); Q, pos, tg, I = r['Q'], r['pos'], b.tg, b.I; W, P = tg.fk(Q, pos); pos = pos + tg.R0.T @ np.array([0, -0.035, -0.2]); W2, P2 = tg.fk(Q, pos); W2 = W2.copy(); u_ = b.unit
    for s in 'lr':
        t, k, f, a = (I[n + '_' + s] for n in ('thigh', 'calf', 'foot', 'ball')); A, F = P2[:, t], P[:, f]; la = np.linalg.norm(P[:, k] - P[:, t], axis=1); lb = np.linalg.norm(P[:, f] - P[:, k], axis=1)
        d = F - A; D = np.minimum(np.linalg.norm(d, axis=1), (la + lb) * 0.999); d = u_(d); x = (la ** 2 - lb ** 2 + D ** 2) / (2 * D); h = np.sqrt(np.maximum(0, la ** 2 - x ** 2)); v = P[:, k] - A - W[:, t, :, 2] * 0.06; v = u_(v - d * (v * d).sum(1, keepdims=True)); K = A + d * x[:, None] + v * h[:, None]
        for j, q0, q1 in ((t, P[:, k] - P[:, t], K - A), (k, P[:, f] - P[:, k], A + d * D[:, None] - K)):
            q0, q1 = u_(q0), u_(q1); ax = np.cross(q0, q1); sn = np.linalg.norm(ax, axis=1); W2[:, j] = b.axrot(np.where(sn[:, None] > 1e-6, ax, [1.0, 0, 0]), np.arctan2(sn, (q0 * q1).sum(1))) @ W[:, j]
        W2[:, f] = W[:, f]; W2[:, a] = W[:, a]
    Q = b.qcont(tg.local(W2)); d = -3 - b.pitch(W2, 'spine_03').mean(); r['Q'] = b.tip(Q, pos, ['pelvis', 'spine_01', 'spine_02', 'spine_03'], [d * .4, d * .2, d * .2, d * .2]); r['pos'] = pos; return r
def bake(c):
    import build
    try: r = dict(gait=build.gait, loop_time=build.loop_time, shot=build.shot, whole=build.whole, hands=hands, lean=lean)[c['kind']](c)
    except Exception as e: print('FAILED', c['name'], repr(e)); return None
    # seated, the root stays where they stood before sitting down (the feet): the seat is 0.45 m behind it, so nothing has to be moved
    if re.match('seat|standUp', c['name']): r['pos'] = r['pos'] + build.tg.R0.T @ np.array([0, 0, -0.45])
    r['tol'] = 2e-3 if c['kind'] in ('loop_time', 'hands', 'lean') else 1e-3; return r
if __name__ == '__main__':
    if sys.argv[1:2] == ['fetch']: fetch()
    elif sys.argv[1:2] == ['build']:
        import build
        with Pool() as p: R = p.map(bake, LIB, chunksize=1)
        os.makedirs(sys.argv[2], exist_ok=True); build.write({c['name']: r for c, r in zip(LIB, R) if r}, sys.argv[2] + '/moves.bin', sys.argv[2] + '/moves.json')
    else: sys.exit(__doc__)
