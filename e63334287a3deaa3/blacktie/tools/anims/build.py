"""Bake Agent 00X's animation library (assets/anim.bin + anim.json) from real motion sources."""
import os, sys, json, struct, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from gltf import load_glb
from retarget import Target, retarget, CMU, UAL1, UAL2
from loops import find_cycle, make_loop, contacts, heading, mirror_clip, resample, rest_up, smooth1
from quat import qmul, qinv, qnorm, qaxis, qslerp, qrot, qcont
from gltf import qmat, matq
# the downloaded sources (fetch.sh puts them here); never committed
D = os.environ.get('ANIM_WORK', os.path.expanduser('~/animwork')).rstrip('/') + '/'
U1 = D + 'ual1/Animation Library[Standard]/Godot/AnimationLibrary_Godot_Standard.glb'
U2 = D + 'ual2/Universal Animation Library 2 [Standard]/Unreal-Godot/UAL2_Standard.glb'
tg = Target(); I = tg.idx; UPL = rest_up(tg)          # vertical axis in root-local space
FING = [k for k, n in enumerate(tg.names) if n.startswith(('index', 'middle', 'ring', 'pinky', 'thumb'))]
_cache = {}
def source(kind, name, ts=1.0):
    key = (kind, name, ts)
    if key in _cache: return _cache[key]
    if kind == 'cmu':
        s = load_glb(D + 'cmu/' + name + '.glb', fps=60.0)   # 60 samples per clip second; real time per sample = ts/60
        r = retarget(tg, s, CMU, ('lfemur', 'ltibia', 'lfoot'))
        Q = r[0]; Q[:, FING] = relaxed()[None]
    elif kind == 'ual1':
        s = load_glb(U1, clip=name, fps=60); r = retarget(tg, s, UAL1, ('DEF-thigh.L', 'DEF-shin.L', 'DEF-foot.L'))
    else:
        s = load_glb(U2, clip=name, fps=60); r = retarget(tg, s, UAL2, ('thigh_l', 'calf_l', 'foot_l'))
    out = dict(Q=qcont(r[0]), pos=r[1], W=r[2], P=r[3], fps=60.0 / ts)
    _cache[key] = out; return out
_rel = None
def relaxed():
    global _rel
    if _rel is None:
        s = load_glb(U1, clip='Idle_Loop', fps=30); r = retarget(tg, s, UAL1, ('DEF-thigh.L', 'DEF-shin.L', 'DEF-foot.L')); _rel = r[0][0, FING].copy()
    return _rel
BODY_PTS = [('Head', 0.1), ('spine_03', 0.13), ('pelvis', 0.11), ('hand_l', 0.035), ('hand_r', 0.035), ('calf_l', 0.06), ('calf_r', 0.06), ('foot_l', 0.07), ('foot_r', 0.07), ('ball_l', 0.03), ('ball_r', 0.03)]
def ground_body(Q, pos, smooth=7):
    """per frame: lift or lower the body so its lowest part (joints with flesh round them) rests on y=0, for get-ups"""
    W, P = tg.fk(Q, pos); h = np.min(np.stack([P[:, I[n], 1] - r for n, r in BODY_PTS], 1), 1)
    k = np.ones(smooth) / smooth; hp = np.pad(h, (smooth // 2, smooth // 2), mode='edge'); h = np.convolve(hp, k, mode='valid')
    return pos - UPL[None] * h[:, None]
def ground(Q, pos, mode='contact'):
    """shift the pelvis so the soles rest on y=0 (world == armature here). mode: 'contact' (a low percentile over the
    clip, for loops), 'start' (the first frame), 'body' (whatever part of the body is lowest, frame by frame)"""
    if mode == 'body': return ground_body(Q, pos)
    W, P = tg.fk(Q, pos); lo = np.minimum(P[:, I['ball_l'], 1], P[:, I['ball_r'], 1])
    lo2 = np.minimum(P[:, I['foot_l'], 1], P[:, I['foot_r'], 1]) - (tg.P[I['foot_l'], 1] - tg.P[I['ball_l'], 1])
    g = np.minimum(lo, lo2)
    h = np.percentile(g, 8) if mode == 'contact' else g[0]
    return pos - UPL[None] * (h - tg.P[I['ball_l'], 1])
def yaw_fix(Q, pos, ang):
    """rotate the whole clip about the vertical by ang (rad), per frame or scalar"""
    ang = np.broadcast_to(np.asarray(ang, float), (Q.shape[0],)); rq = qaxis(UPL, ang)
    Q = Q.copy(); Q[:, I['pelvis']] = qmul(rq, Q[:, I['pelvis']]); return Q, qrot(rq, pos)
def char_xz(v):
    """root-local vector -> character space (x left, z fwd)"""
    R = tg.armW @ qmat(tg.Q[I['root']]); w = R @ v; return [float(w[0]), float(w[2])]
def edit(Q, e):
    """hand edits after retargeting: spine=v keeps v of the clip's spine bend (the rest is the rest pose)"""
    Q = Q.copy()
    for k, v in (e or {}).items():
        if k == 'spine':
            for b in ('spine_01', 'spine_02', 'spine_03'):
                j = I[b]; Q[:, j] = qslerp(np.tile(tg.Q[j], (len(Q), 1)), Q[:, j], np.full(len(Q), v))
    return Q
def gait(c):
    s = source(*c['src'])
    best, psi = find_cycle(tg, s['Q'], s['pos'], s['P'], s['fps'], want_dir=c.get('dir', 0), want_speed=c.get('speed'), cycles=c.get('cycles', 1), window=c.get('window'))
    cost, a, b, info = best
    Q, pos, T, stride = make_loop(tg, s['Q'], s['pos'], s['P'], psi, a, b, s['fps'], fps_out=c.get('fps', 30), start=int(info['lstrike']))
    # align the travel direction exactly with the wanted direction (body keeps its own small offset otherwise)
    sx = char_xz(stride); ang = np.arctan2(sx[0], sx[1]); want = np.radians(c.get('dir', 0))
    d = (want - ang + np.pi) % (2 * np.pi) - np.pi
    if abs(d) < np.radians(c.get('alignMax', 20)): Q, pos = yaw_fix(Q, pos, d); stride = qrot(qaxis(UPL, d), stride)
    Q = edit(Q, c.get('edit')); pos = ground(Q, pos)
    # contacts in phase
    W2, P2 = tg.fk(Q, pos); n = len(Q)
    cts = {}
    for side in 'lr':
        y = np.minimum(P2[:, I['ball_' + side], 1], P2[:, I['foot_' + side], 1] - 0.08)
        lo = np.percentile(y, 5); on = y < lo + 0.035; iv = []; i = 0
        while i < n - 1:
            if on[i]:
                j = i
                while j < n - 1 and on[j]: j += 1
                iv.append([round(i / (n - 1), 3), round(j / (n - 1), 3)]); i = j
            else: i += 1
        cts[side] = iv
    sp = np.linalg.norm(stride) / T
    print(f"  {c['name']:12s} {c['src'][1][:24]:24s} cycle {a}-{b} T={T:.3f}s speed {sp:.2f} m/s stride {char_xz(stride)} turn {info['dpsi']:.1f} mis {info['mis']:.0f}")
    return dict(Q=Q, pos=pos, T=T, loop=True, meta=dict(speed=round(float(sp), 3), stride=[round(x, 3) for x in char_xz(stride)], contacts=cts, src=c['src'][1]))
def best_window(s, t0, t1, lmin, lmax):
    """loop window in [t0,t1] with length in [lmin,lmax] and the closest start/end poses"""
    fps = s["fps"]; Q = s["Q"]; best = None; t1 = min(t1, (len(Q) - 1) / fps)
    body = [k for k, n in enumerate(tg.names) if not n.startswith(('index', 'middle', 'ring', 'pinky', 'thumb', 'weapon', 'root')) and 'leaf' not in n]
    for a in range(int(t0 * fps), int((t1 - lmin) * fps), 3):
        for b in range(a + int(lmin * fps), min(int(t1 * fps), a + int(lmax * fps)), 3):
            d = np.degrees(2 * np.arccos(np.minimum(1, np.abs((Q[a, body] * Q[b, body]).sum(-1))))).sum()
            dp = np.linalg.norm(s['pos'][a] - s['pos'][b]) * 100
            if best is None or d + dp < best[0]: best = (d + dp, a, b)
    return best
def loop_time(c):
    s = source(*c['src']); fps = s['fps']
    if 'frames' in c: a, b = c['frames']; mis = -1
    else: mis, a, b = best_window(s, c['t'][0], c['t'][1], c.get('lmin', 2.0), c.get('lmax', 6.0))
    psi = heading(tg, s['P'])
    psi2 = psi.copy(); psi2[a:b + 1] = psi[a]                     # keep the facing fixed at the start
    Q, pos, T, stride = make_loop(tg, s['Q'], s['pos'], s['P'], psi2, a, b, fps, fps_out=c.get('fps', 30))
    # an idle: no travel (make_loop has removed the linear drift), facing kept from the window's start
    Q = edit(Q, c.get('edit')); pos = ground(Q, pos)
    print(f"  {c['name']:12s} {c['src'][1][:24]:24s} window {a / fps:.2f}-{b / fps:.2f}s T={T:.2f}s mismatch {mis:.0f}")
    return dict(Q=Q, pos=pos, T=T, loop=True, meta=dict(speed=0, src=c['src'][1]))
def shot(c):
    s = source(*c['src']); fps = s['fps']; n0 = len(s['Q'])
    a = int(round(c.get('t', (0, None))[0] * fps)); b = c.get('t', (0, None))[1]; b = n0 - 1 if b is None else min(n0 - 1, int(round(b * fps)))
    Q = s['Q'][a:b + 1].copy(); pos = s['pos'][a:b + 1].copy(); P = s['P'][a:b + 1]
    psi = heading(tg, P); fc = c.get('face', 'start')
    h0 = psi[0] if fc == 'start' else psi[min(len(psi) - 1, int(round(fc * fps)))] if isinstance(fc, (int, float)) else np.mean(psi)   # a number: face forward at that time (s)
    Q, pos = yaw_fix(Q, pos, -h0)
    vert = (pos @ UPL)[:, None] * UPL[None]; hor = pos - vert
    hor0 = hor[0].copy()
    ip = c.get('inplace', 'xz')
    if ip in ('xz', 'keep'): hor = hor - hor0           # keep motion relative to the start
    elif ip == 'end': hor = hor - hor[-1]                 # relative to the end (body ends over the root)
    elif ip == 'back':                                    # out and back: the drift ramps away so it ends where it began
        u = np.linspace(0, 1, len(hor))[:, None]; hor = hor - hor0 - u * (hor[-1] - hor0)
    elif ip == 'xyz':                                     # pinned: the game moves the body (vault, climb)
        hor = hor * 0; vert = np.broadcast_to(vert[:1], vert.shape).copy()
    pos = hor + vert
    if c.get('mirror'): Q, pos = mirror_clip(tg, Q, pos)
    if c.get('twist'):
        u = np.clip(np.linspace(0, 1, len(Q)) / c.get('twistEnd', 0.6), 0, 1); u = u * u * (3 - 2 * u)
        Q, pos = yaw_fix(Q, pos, np.radians(c['twist']) * u)
    if c.get('pose') is not None:                        # one held frame (at this fraction of the window)
        k = int(round(c['pose'] * (len(Q) - 1))); Q = np.repeat(Q[k:k + 1], 2, 0); pos = np.repeat(pos[k:k + 1], 2, 0)
    Q = edit(Q, c.get('edit'))
    if c.get('ground', 'start') != 'none': pos = ground(Q, pos, mode=c.get('ground', 'start'))
    n = len(Q); T = (n - 1) / fps; n_out = max(2, int(round(T * c.get('fps', 30)))) + 1
    Q, pos = resample(Q, pos, n_out)
    rm = char_xz(pos[-1] - pos[0]) + [float((pos[-1] - pos[0]) @ UPL)]
    if c.get('pose') is not None: T = 0.1
    meta = dict(src=c['src'][1], rm=[round(x, 3) for x in rm])
    W2, P2 = tg.fk(Q, pos); R = tg.armW
    if c.get('head'): meta['head'] = [round(float(P2[-1, I['Head'], 0]), 3), round(float(P2[-1, I['Head'], 2]), 3)]
    if c.get('hit'):                                     # contact: the striking end furthest from its root joint
        e, r0 = c['hit']; d = np.linalg.norm(P2[:, I[e]] - P2[:, I[r0]], axis=1); meta['hit'] = round(float(np.argmax(d)) / (len(Q) - 1) * T, 3)
    print(f"  {c['name']:12s} {c['src'][1][:24]:24s} {a / fps:.2f}-{b / fps:.2f}s T={T:.2f}s root motion x,z,y {np.round(rm, 2).tolist()} {meta.get('head', '')} {meta.get('hit', '')}")
    return dict(Q=Q, pos=pos, T=T, loop=bool(c.get('loop')), meta=meta)
BONES = [n for n in tg.names if n != 'root' and 'leaf' not in n and not n.startswith('weapon')]
def write(clips, out_bin, out_json):
    buf = bytearray(); idx = {}
    bi = [I[n] for n in BONES]
    for name, c in clips.items():
        Q = qcont(c['Q'][:, bi]); pos = c['pos']; n = len(Q)
        var = np.abs(Q - Q[:1]).max(axis=(0, 2)) > 2e-4; anim = [k for k in range(len(bi)) if var[k]]; const = [k for k in range(len(bi)) if not var[k]]
        off = len(buf)
        cq = np.round(Q[0, const] * 32767).astype('<i2'); buf += cq.tobytes()
        aq = np.round(Q[:, anim] * 32767).astype('<i2'); buf += aq.tobytes()
        pq = np.round(np.clip(pos * 4000, -32767, 32767)).astype('<i2'); buf += pq.tobytes()
        while len(buf) % 4: buf += b'\0'
        idx[name] = dict(n=n, dur=round(float(c['T']), 4), loop=c['loop'], off=off, c=const, a=anim, **c['meta'])
    open(out_bin, 'wb').write(bytes(buf))
    json.dump(dict(v=1, bones=BONES, posScale=1 / 4000, clips=idx), open(out_json, 'w'), separators=(',', ':'))
    print('wrote', out_bin, len(buf), 'bytes,', len(idx), 'clips')
def read(json_path, bin_path, names):
    """clips back out of a built library (the inverse of write), for the ones with no source to bake from"""
    j = json.load(open(json_path)); buf = open(bin_path, 'rb').read(); bi = [I[n] for n in j['bones']]; out = {}
    for name in names:
        e = j['clips'][name]; n, c, a, off = e['n'], e['c'], e['a'], e['off']
        q = np.frombuffer(buf, '<i2', len(c) * 4, off).reshape(len(c), 4) / 32767; off += len(c) * 8
        qa = np.frombuffer(buf, '<i2', n * len(a) * 4, off).reshape(n, len(a), 4) / 32767; off += n * len(a) * 8
        pos = np.frombuffer(buf, '<i2', n * 3, off).reshape(n, 3) * j['posScale']
        Q = np.tile(tg.Q[None], (n, 1, 1))
        for k, b in enumerate(c): Q[:, bi[b]] = q[k]
        for k, b in enumerate(a): Q[:, bi[b]] = qa[:, k]
        meta = {k: v for k, v in e.items() if k not in ('n', 'dur', 'loop', 'off', 'c', 'a')}
        out[name] = dict(Q=Q, pos=pos, T=e['dur'], loop=e['loop'], meta=meta)
        print(f"  {name:12s} kept from {os.path.basename(json_path)} ({n} frames)")
    return out
def splice(c):
    """a clip that ends by falling into a held pose: c['a'] (shot spec) then an accelerating blend into c['b']'s pose
    (placed so the ankles stay where they were), held. For the falls onto the face, which no capture here has cleanly."""
    A = shot(dict(c['a'], name=c['name'] + '<a')); B = shot(dict(c['b'], name=c['name'] + '<b', pose=0.5))
    Qa, pa = A['Q'], A['pos']; Qb, pb = B['Q'][0], B['pos'][0]
    _, Pa = tg.fk(Qa[-1:], pa[-1:]); _, Pb = tg.fk(Qb[None], pb[None])
    ma = (Pa[0, I['foot_l']] + Pa[0, I['foot_r']]) / 2; mb = (Pb[0, I['foot_l']] + Pb[0, I['foot_r']]) / 2
    d = ma - mb; d[1] = 0; R = tg.armW @ qmat(tg.Q[I['root']]); pb = pb + R.T @ d
    nb = max(2, int(round(c.get('blend', 0.45) * 30))); nh = int(round(c.get('hold', 0.6) * 30))
    u = (np.arange(1, nb + 1) / nb); u = u * u
    Qs = np.empty((nb, Qa.shape[1], 4))
    for j in range(Qa.shape[1]): Qs[:, j] = qslerp(np.repeat(Qa[-1, j][None], nb, 0), np.repeat(Qb[j][None], nb, 0), u)
    ps = pa[-1][None] + (pb - pa[-1])[None] * u[:, None]
    Q = np.concatenate([Qa, Qs, np.repeat(Qb[None], nh, 0)]); pos = np.concatenate([pa, ps, np.repeat(pb[None], nh, 0)])
    Q = qcont(Q); T = (len(Q) - 1) / 30
    _, P2 = tg.fk(Q[-1:], pos[-1:])
    meta = dict(src=c['a']['src'][1] + ' + ' + c['b']['src'][1], head=[round(float(P2[0, I['Head'], 0]), 3), round(float(P2[0, I['Head'], 2]), 3)])
    print(f"  {c['name']:12s} spliced T={T:.2f}s head {meta['head']}")
    return dict(Q=Q, pos=pos, T=T, loop=False, meta=meta)
