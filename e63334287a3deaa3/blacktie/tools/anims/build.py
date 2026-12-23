"""Bake Agent 00X's animation library (assets/anim.bin + anim.json) from real motion sources."""
import os, sys, json, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from sources import rig, I, FING, source, relaxed
from retarget import axrot, unit, smooth
from loops import find_cycle, make_loop, contacts, heading, mirror_clip, resample, rest_up, smooth1
from quat import qmul, qinv, qnorm, qaxis, qslerp, qrot, qcont
from gltf import qmat, matq
from scipy.interpolate import PchipInterpolator
tg = rig; UPL = rest_up(tg)          # vertical axis in root-local space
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
    w = tg.R0 @ v; return [float(w[0]), float(w[2])]
TRUNK = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head']; LEGJ = [k for k, n in enumerate(tg.names) if n.startswith(('thigh', 'calf', 'foot', 'ball'))]
def pitch(W, j):
    """how far a torso joint is tipped forward from standing (degrees), against the way the hips face"""
    A = W[:, I[j]] @ tg.W[I[j]].T; f = W[:, I['pelvis']] @ tg.W[I['pelvis']].T @ np.array([0, 0, 1.0]); f[:, 1] = 0; f = unit(f); u = A[:, :, 1]
    return np.degrees(np.arctan2((u * f).sum(1), u[:, 1]))
def tip(Q, pos, joints, deg):
    """tip torso joints forward by deg (a number or one a frame) each, about the hips' own left-right line, everything
    above going with them; the legs stay as they are"""
    W, P = tg.fk(Q, pos); l = W[:, I['pelvis']] @ tg.W[I['pelvis']].T @ np.array([1.0, 0, 0]); l[:, 1] = 0; l = unit(l); W2 = W.copy(); have = np.ones(len(tg.names), bool); tot = np.zeros(len(Q))
    kids = {j: [k for k in range(len(tg.names)) if k not in LEGJ and _under(k, I[j])] for j in joints}
    for j, d in zip(joints, deg):
        R = axrot(l, np.radians(np.broadcast_to(np.asarray(d, float), (len(Q),))))
        for k in kids[j]: W2[:, k] = R @ W2[:, k]
    return qcont(tg.local(W2, have))
def _under(k, a):
    while k >= 0:
        if k == a: return True
        k = tg.parents[k]
    return False
def sink(Q, pos, d):
    """the hips d metres lower, the feet left where they were: the knees bend to make up for it, the way they were bending
    (a leg that was straight, or past straight, bends forward)"""
    W, P = tg.fk(Q, pos); pos = pos - UPL * d; W2, P2 = tg.fk(Q, pos); W2 = W2.copy()
    for s in 'lr':
        t, c, f, b = (I[n + '_' + s] for n in ('thigh', 'calf', 'foot', 'ball')); A, K, F = P2[:, t], P[:, c], P[:, f]
        la = np.linalg.norm(P[:, c] - P[:, t], axis=1); lb = np.linalg.norm(P[:, f] - P[:, c], axis=1); u = F - A; D = np.minimum(np.linalg.norm(u, axis=1), (la + lb) * 0.999); u = unit(u)
        x = (la ** 2 - lb ** 2 + D ** 2) / (2 * D); h = np.sqrt(np.maximum(0, la ** 2 - x ** 2)); v = K - A - W[:, t, :, 2] * 0.06; v = unit(v - u * (v * u).sum(1, keepdims=True)); k = A + u * x[:, None] + v * h[:, None]
        for j, q0, q1 in ((t, P[:, c] - P[:, t], k - A), (c, P[:, f] - P[:, c], A + u * D[:, None] - k)):
            q0, q1 = unit(q0), unit(q1); ax = np.cross(q0, q1); sn = np.linalg.norm(ax, axis=1); W2[:, j] = axrot(np.where(sn[:, None] > 1e-6, ax, [1.0, 0, 0]), np.arctan2(sn, (q0 * q1).sum(1))) @ W[:, j]
        W2[:, f] = W[:, f]; W2[:, b] = W[:, b]
    return qcont(tg.local(W2)), pos
def edit(Q, pos, e):
    """posture after retargeting. lean: the chest's mean tip forward from upright (degrees), the change shared by the hips
    and spine; face: the mean way the face points (degrees up from level), shared by neck and head; fingers: a clip
    to take them from; hips: the hips alone tipped forward (degrees); sink: the hips lower (metres) over feet that
    stay put"""
    e = e or {}
    if 'hips' in e:                                        # the hips tipped forward under a chest that stays (Quaternius's fighters tuck theirs under by 24)
        Q = tip(Q, pos, ['pelvis', 'spine_01', 'spine_02', 'spine_03'], [e['hips'], -e['hips'] / 3, -e['hips'] / 3, -e['hips'] / 3])
    if 'lean' in e:
        W, _ = tg.fk(Q, pos); d = e['lean'] - pitch(W, 'spine_03').mean(); Q = tip(Q, pos, ['pelvis', 'spine_01', 'spine_02', 'spine_03'], [d * 0.3, d * 0.2, d * 0.25, d * 0.25])
    if 'face' in e:
        W, _ = tg.fk(Q, pos); d = -e['face'] - pitch(W, 'Head').mean(); Q = tip(Q, pos, ['neck_01', 'Head'], [d * 0.45, d * 0.55])
    if 'steady' in e:                                      # the face kept to within a part of its own nodding
        W, _ = tg.fk(Q, pos); p = pitch(W, 'Head'); d = (p.mean() - p) * e['steady']; Q = tip(Q, pos, ['neck_01', 'Head'], [d * 0.45, d * 0.55])
    if 'sink' in e: Q, pos = sink(Q, pos, e['sink'])
    if 'fingers' in e: s = source(*e['fingers'][:2]); Q = Q.copy(); Q[:, FING] = s['Q'][int(e['fingers'][2] * s['fps']) if len(e['fingers']) > 2 else 0, FING]
    return Q
def tiled(s, n=3):
    """a clip that is one exact cycle (Rocketbox's walks and runs), n of them end to end"""
    Q, pos = s['Q'], s['pos']; step = pos[-1] - pos[0]; step = step - (step @ UPL) * UPL
    Q = np.concatenate([Q[:-1]] * n + [Q[-1:]]); pos = np.concatenate([pos[:-1] + step * k for k in range(n)] + [pos[-1:] + step * (n - 1)]); W, P = tg.fk(Q, pos); return dict(Q=qcont(Q), pos=pos, W=W, P=P, fps=s['fps'])
def gait(c):
    s = source(*c['src']); s = tiled(s) if c['src'][0] == 'rb' else s
    best, psi = find_cycle(tg, s['Q'], s['pos'], s['P'], s['fps'], want_dir=c.get('dir', 0), want_speed=c.get('speed'), cycles=c.get('cycles', 1), window=c.get('window'))
    cost, a, b, info = best
    Q, pos, T, stride = make_loop(tg, s['Q'], s['pos'], s['P'], psi, a, b, s['fps'], fps_out=c.get('fps', 30), start=int(info['lstrike']))
    # align the travel direction exactly with the wanted direction (body keeps its own small offset otherwise)
    sx = char_xz(stride); ang = np.arctan2(sx[0], sx[1]); want = np.radians(c.get('dir', 0))
    d = (want - ang + np.pi) % (2 * np.pi) - np.pi
    if abs(d) < np.radians(c.get('alignMax', 20)): Q, pos = yaw_fix(Q, pos, d); stride = qrot(qaxis(UPL, d), stride)
    if c.get('mirror'): Q, pos = mirror_clip(tg, Q, pos); stride = stride * [-1, 1, 1]
    Q = edit(Q, pos, c.get('edit')); pos = ground(Q, pos)
    # contacts in phase
    W2, P2 = tg.fk(Q, pos); n = len(Q)
    cts = {}
    for side in 'lr':
        y = np.minimum(P2[:, I['ball_' + side], 1], P2[:, I['foot_' + side], 1] - (tg.P[I['foot_l'], 1] - tg.P[I['ball_l'], 1]))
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
    mis, a, b = best_window(s, c['t'][0], c['t'][1], c.get('lmin', 2.0), c.get('lmax', 6.0))
    psi = heading(tg, s['P'])
    psi2 = psi.copy(); psi2[a:b + 1] = psi[a]                     # keep the facing fixed at the start
    Q, pos, T, stride = make_loop(tg, s['Q'], s['pos'], s['P'], psi2, a, b, fps, fps_out=c.get('fps', 30))
    # an idle: no travel (make_loop has removed the linear drift), facing kept from the window's start
    Q = edit(Q, pos, c.get('edit')); pos = ground(Q, pos)
    print(f"  {c['name']:12s} {c['src'][1][:24]:24s} window {a / fps:.2f}-{b / fps:.2f}s T={T:.2f}s mismatch {mis:.0f}")
    return dict(Q=Q, pos=pos, T=T, loop=True, meta=dict(speed=0, src=c['src'][1]))
def whole(c):
    """a take that starts and ends in the same stance (every Rocketbox idle does), all of it or the part in t: a loop as it is"""
    s = source(*c['src']); fps = s['fps']; a, e = c.get('t', (0, None)); a = int(a * fps); e = len(s['Q']) - 1 if e is None else int(e * fps); Q, pos = s['Q'][a:e + 1], s['pos'][a:e + 1]; T = (len(Q) - 1) / fps
    Q, pos = resample(Q, pos, int(round(T * c.get('fps', 10))) + 1); Q = edit(Q, pos, c.get('edit'))
    if c.get('ground') != 'none': pos = ground(Q, pos)
    print(f"  {c['name']:12s} {c['src'][1][:24]:24s} {a / fps:.2f}-{e / fps:.2f}s T={T:.2f}s")
    return dict(Q=Q, pos=pos, T=T, loop=c.get('loop', True), meta=dict(speed=0, src=c['src'][1]))
def shot(c):
    s = source(*c['src']); fps = s['fps']; n0 = len(s['Q'])
    a = int(round(c.get('t', (0, None))[0] * fps)); b = c.get('t', (0, None))[1]; b = n0 - 1 if b is None else min(n0 - 1, int(round(b * fps)))
    Q = s['Q'][a:b + 1].copy(); pos = s['pos'][a:b + 1].copy(); P = s['P'][a:b + 1]
    if c.get('retime'):                                   # [(time in the clip, time in the capture), ...]: held, hurried or run backwards
        to, ts = np.array(c['retime'], float).T; x = np.clip(PchipInterpolator(to, ts)(np.arange(int(round(to[-1] * fps)) + 1) / fps) * fps, 0, n0 - 1)
        i0 = np.floor(x).astype(int); i1 = np.minimum(i0 + 1, n0 - 1); u = x - i0; Q = qcont(np.stack([qslerp(s['Q'][i0, k], s['Q'][i1, k], u) for k in range(s['Q'].shape[1])], 1))
        pos = s['pos'][i0] * (1 - u)[:, None] + s['pos'][i1] * u[:, None]; _, P = tg.fk(Q, pos)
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
    if c.get('pose') is not None:                        # one held frame (at this fraction of the window)
        k = int(round(c['pose'] * (len(Q) - 1))); Q = np.repeat(Q[k:k + 1], 2, 0); pos = np.repeat(pos[k:k + 1], 2, 0)
    Q = edit(Q, pos, c.get('edit'))
    if c.get('ground', 'start') != 'none': pos = ground(Q, pos, mode=c.get('ground', 'start'))
    n = len(Q); T = (n - 1) / fps; n_out = max(2, int(round(T * c.get('fps', 30)))) + 1
    Q, pos = resample(Q, pos, n_out)
    rm = char_xz(pos[-1] - pos[0]) + [float((pos[-1] - pos[0]) @ UPL)]
    if c.get('pose') is not None: T = 0.1
    meta = dict(src=c['src'][1], rm=[round(x, 3) for x in rm])
    W2, P2 = tg.fk(Q, pos)
    if c.get('lie'):                                     # a get-up: which way the body lies as it starts (hips to chest, rad, + left) and where its hips are
        v = P2[0, I['spine_03']] - P2[0, I['pelvis']]; meta['lie'] = [round(float(np.arctan2(v[0], v[2])), 3), round(float(P2[0, I['pelvis'], 0]), 3), round(float(P2[0, I['pelvis'], 2]), 3)]
    if c.get('head'): meta['head'] = [round(float(P2[-1, I['Head'], 0]), 3), round(float(P2[-1, I['Head'], 2]), 3)]
    if c.get('hit'):                                     # contact: the striking end furthest from its root joint
        if isinstance(c['hit'], float): meta['hit'] = c['hit']
        else: e, r0 = c['hit']; d = np.linalg.norm(P2[:, I[e]] - P2[:, I[r0]], axis=1); meta['hit'] = round(float(np.argmax(d)) / (len(Q) - 1) * T, 3)
    print(f"  {c['name']:12s} {c['src'][1][:24]:24s} {a / fps:.2f}-{b / fps:.2f}s T={T:.2f}s root motion x,z,y {np.round(rm, 2).tolist()} {meta.get('head', '')} {meta.get('hit', '')}")
    return dict(Q=Q, pos=pos, T=T, loop=bool(c.get('loop')), meta=meta)
BONES = [n for n in tg.names if n != 'root' and 'leaf' not in n and not n.startswith('weapon')]
R2 = 2 ** 0.5
def pack(q):
    """a rotation in 6 bytes ("smallest three"): the largest of its four numbers is left out (it follows from the others),
    the rest are 15 bits each, and two spare bits say which one is missing"""
    q = np.asarray(q, float); s = q.shape[:-1]; q = q.reshape(-1, 4); q = q / np.linalg.norm(q, axis=1, keepdims=True); r = np.arange(len(q)); m = np.abs(q).argmax(1); q = q * np.where(q[r, m] < 0, -1, 1)[:, None]
    o = np.array([[1, 2, 3], [0, 2, 3], [0, 1, 3], [0, 1, 2]])[m]; v = np.round((q[r[:, None], o] * R2 + 1) / 2 * 32767).clip(0, 32767).astype(np.uint16)
    v[:, 0] |= ((m & 1) << 15).astype(np.uint16); v[:, 1] |= ((m >> 1) << 15).astype(np.uint16); return v.reshape(s + (3,)).astype('<u2')
def write(clips, out_bin, out_json):
    buf = bytearray(); idx = {}
    bi = [I[n] for n in BONES]
    for name, c in clips.items():
        Q = qcont(c['Q'][:, bi]); pos = c['pos']; n = len(Q)
        var = np.abs(Q - Q[:1]).max(axis=(0, 2)) > c.get('tol', 5e-4); anim = [k for k in range(len(bi)) if var[k]]; const = [k for k in range(len(bi)) if not var[k]]
        off = len(buf)
        buf += pack(Q[0, const]).tobytes(); buf += pack(Q[:, anim]).tobytes()
        buf += np.round(np.clip(pos * 4000, -32767, 32767)).astype('<i2').tobytes()
        while len(buf) % 4: buf += b'\0'
        idx[name] = dict(n=n, dur=round(float(c['T']), 4), loop=c['loop'], off=off, c=const, a=anim, **c['meta'])
    open(out_bin, 'wb').write(bytes(buf))
    json.dump(dict(v=2, bones=BONES, posScale=1 / 4000, clips=idx), open(out_json, 'w'), separators=(',', ':'))
    print('wrote', out_bin, len(buf), 'bytes,', len(idx), 'clips')
