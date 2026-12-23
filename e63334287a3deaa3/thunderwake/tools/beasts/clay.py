"""Clay-Shin, seven metres of river clay put up in a hurry: handfuls pressed on with the thumb, over roots and stones out of the river bed.
A soft body on fourteen joints, and apart from it the two shin shells, the chest plate, the heart, the stone shield and the clods it breaks into.
python -I clay.py <raw dir>"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from out import Raw
from sdf import *
RAW = sys.argv[1]; rng = np.random.default_rng(11)
J = [('pelvis', -1, (0, 3.02, 0)), ('spine', 0, (0, 3.75, .02)), ('chest', 1, (.05, 4.75, .05)), ('head', 2, (0, 5.95, .42)), ('jaw', 3, (0, 6.02, .52)),
     ('armL1', 2, (1.52, 5.50, .05)), ('armL2', 5, (2.58, 4.16, .0)), ('handL', 6, (3.02, 2.86, .10)), ('fingL', 7, (3.06, 2.48, .16)),
     ('armR1', 2, (-1.22, 5.35, .05)), ('armR2', 9, (-2.12, 4.10, .0)), ('handR', 10, (-2.50, 2.84, .10)), ('fingR', 11, (-2.54, 2.46, .16)),
     ('legL1', 0, (.66, 2.92, 0)), ('legL2', 13, (.86, 1.66, .10)), ('footL', 14, (.92, .42, .0)), ('legR1', 0, (-.66, 2.92, 0)), ('legR2', 16, (-.84, 1.66, .10)), ('footR', 17, (-.90, .42, .0)),
     ('browL', 3, (.24, 6.52, 1.0)), ('browR', 3, (-.24, 6.50, 1.0)), ('eyeL', 3, (.25, 6.36, .92)), ('eyeR', 3, (-.25, 6.34, .92))]
ix = {n: i for i, (n, _, _) in enumerate(J)}; at = {n: np.array(p, float) for n, _, p in J}
# ---- the clay, joint by joint: (joint, shape)
F = Field((-3.4, -.05, -1.75), (4.1, 7.35, 1.95), .062); P = F.P; parts = []
def lay(j, d, k=.16): F.add(d, k); parts.append((ix[j], d))
lay('pelvis', egg(P, (0, 3.0, -.02), (1.12, .62, .80))); lay('pelvis', egg(P, (0, 2.62, -.30), (.90, .45, .62)))
lay('spine', egg(P, (0, 3.72, .16), (1.14, .82, .98))); lay('chest', egg(P, (.05, 4.75, .04), (1.42, .98, 1.02))); lay('chest', egg(P, (.0, 5.35, -.30), (1.35, .72, .86)))
lay('chest', cap(P, (0, 5.5, .05), (0, 5.95, .30), .62, .48))
lay('armL1', egg(P, (1.62, 5.62, -.02), (.98, .86, .94)), .22); lay('armL1', cap(P, at['armL1'], at['armL2'], .60, .47)); lay('armL2', cap(P, at['armL2'], at['handL'], .47, .54)); lay('armL2', egg(P, (2.82, 3.45, .0), (.62, .80, .60)))
lay('armR1', egg(P, (-1.28, 5.42, .0), (.62, .56, .60)), .22); lay('armR1', cap(P, at['armR1'], at['armR2'], .46, .40)); lay('armR2', cap(P, at['armR2'], at['handR'], .40, .44)); lay('armR2', egg(P, (-2.34, 3.38, .0), (.50, .72, .50)))
for s, L in ((1, 'L'), (-1, 'R')):
    h = at['hand' + L]; k = 1.1 if s > 0 else .95; lay('hand' + L, egg(P, h + V(s * .02, -.18, .04), (.40 * k, .46 * k, .46 * k)))
    for i, z in enumerate((-.24, .04, .31)): a = h + V(s * .10, -.42, z) * k; m = a + V(s * .06, -.34 + .03 * i, .02) * k; lay('fing' + L, cap(P, a, m, .165 * k, .16 * k), .05); lay('fing' + L, cap(P, m, m + V(-s * .12, -.26, .0) * k, .155 * k, .14 * k), .05)
    lay('hand' + L, cap(P, h + V(-s * .16, -.14, .34) * k, h + V(-s * .24, -.52, .56) * k, .17 * k, .14 * k), .08)
    a, b, c = at['leg' + L + '1'], at['leg' + L + '2'], at['foot' + L]; lay('leg' + L + '1', cap(P, a, b, .66, .54)); lay('leg' + L + '2', cap(P, b, c, .44, .40)); lay('leg' + L + '2', egg(P, b + V(0, .0, .10), (.56, .50, .56))); lay('foot' + L, egg(P, c + V(s * .04, -.16, .22), (.66, .46, .92))); lay('foot' + L, egg(P, c + V(s * .02, -.05, -.05), (.54, .56, .56)))
    for i in range(3): lay('foot' + L, egg(P, c + V(s * .04 + (i - 1) * .36, -.24, 1.02 - abs(i - 1) * .10), (.21, .20, .27)), .06)
# the head: an egg with a heavy brow stuck on, a pinched nose, a mouth pushed in with a stick, two thumb holes
hd = at['head']; lay('head', egg(P, (0, 6.38, .50), (.60, .66, .60))); lay('head', egg(P, (.03, 6.72, .38), (.50, .38, .52))); lay('jaw', egg(P, (0, 5.98, .74), (.50, .26, .42)), .10)
for s in (1, -1): lay('brow' + 'LR'[s < 0], cap(P, (s * .08, 6.60, 1.04), (s * .44, 6.54 + .05 * s, .86), .115, .10), .07)
lay('head', egg(P, (.02, 6.25, 1.10), (.15, .20, .17)), .10); lay('head', egg(P, (.58, 6.32, .42), (.13, .22, .17)), .08); lay('head', egg(P, (-.58, 6.28, .44), (.11, .20, .15)), .08)
F.cut(egg(P, (.25, 6.36, 1.05), (.165, .14, .22)), .05); F.cut(egg(P, (-.25, 6.34, 1.05), (.15, .135, .22)), .05); F.cut(egg(P, (0, 6.055, 1.10), (.34, .060, .36)), .04)
# the hollow in the chest for the heart
HC = V(.02, 4.72, .78); F.cut(egg(P, HC + V(0, 0, .20), (.68, .70, .52)), .10)
# pressed from handfuls: round clods with a crease between, then thumbs
c = rng.random((900, 3)) * (np.array([7.5, 7.4, 3.7])) + F.lo; near = np.abs(F.D) < .35; d = cKDTree(c).query(P[near], k=2)[0]; F.D[near] += .10 * np.clip((d[:, 1] - d[:, 0]) / .22, 0, 1) - .075 + .05 * fbm3(P[near] * 1.6, 3); v, n, t = F.skin()
for q in rng.choice(len(v), 420, replace=False):
    if (v[q][1] < .5) or np.linalg.norm(v[q] - (0, 6.3, .9)) < .55 or np.linalg.norm(v[q] - HC) < .75: continue
    r = rng.uniform(.10, .19); e = unit(np.cross(n[q], (0, 1, .2))); up = np.cross(e, n[q]); I = np.flatnonzero(((P - v[q]) ** 2).sum(1) < 9 * r * r); o = P[I] - v[q]; a = (o @ e) / r; b = (o @ up) / (r * 1.5); g = a * a + b * b; F.D[I] -= r * .42 * np.exp(-g * 1.2) - r * .16 * np.exp(-(np.sqrt(g) - 1.5) ** 2 * 5)
F.D = np.minimum(F.D, P[:, 1] - .0); v, n, t = F.skin()
# weights from the shapes themselves
tr = cKDTree(P)
def weights(p):
    q = tr.query(p)[1]; W = np.zeros((len(p), len(J)))
    for j, d in parts: W[:, j] = np.maximum(W[:, j], np.exp(np.clip(d[q], -3, .4) * 11))
    W[p[:, 1] < 5.6, ix['head']:ix['jaw'] + 1] = 0; W[:, 13:19] *= (p[:, 1] < 3.35)[:, None]
    lo = np.clip((4.3 - p[:, 1]) / .5, 0, 1); inn = np.where(p[:, 0] > 0, 1.72, 1.45); arm = (np.abs(p[:, 0]) > inn) & ((p[:, 1] > 1.95) | (np.abs(p[:, 0]) > 1.9)); W[:, 5:13] *= (1 - lo * ~arm)[:, None]; W[:, :3] *= (1 - lo * arm)[:, None]; W[:, 13:19] *= (~(arm & (p[:, 1] < 4.6)))[:, None]; W[W.sum(1) < 1e-6] = 1e-3
    for a, b in ((13, 16), (14, 17), (15, 18)): W[p[:, 0] < 0, a] *= .02; W[p[:, 0] > 0, b] *= .02
    return W / W.sum(1, keepdims=True)
def four(W): o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); return o, w / w.sum(1, keepdims=True)
CL = np.array([1.12, 1.10, 1.10])                                  # river clay over the MUD scan: grey, a little brown
def claymesh(v, n, t, k, full, shade=1., wetk=1.):
    a, b = thin(v, t, k); q = full[0].query(a, k=3)[1]; nn = unit(full[1][q].mean(1)); nb = normals(a, b); nn = np.where((nn * nb).sum(1, keepdims=True) < .2, nb, unit(nn + nb * .4)); h = full[2][q].mean(1); src, uv, b = boxuv(a, nn, b, TILE[MUD]); p, nn, h = a[src], nn[src], h[src]
    m = fbm3(p * .9, 5); dry = np.clip(.5 + nn[:, 1] * .45 + m * .9 + (p[:, 1] - 3) * .05, 0, 1)[:, None]; col = CL * (.72 * (1 - dry) + 1.16 * dry) * np.array([1.0 , .985, .96]) ** (1 + 3 * m[:, None]); col *= np.clip(1 - h * 11, .50, 1.35)[:, None] * shade; col *= 1 + .22 * np.clip(fbm3(p * 5, 9), -1, 1)[:, None]; low = np.clip(1.1 - p[:, 1] / 1.5, 0, 1)[:, None]; col *= 1 - .35 * low
    return Mesh(p, nn, uv, b, MUD, .5 * np.sqrt(np.clip(col, .02, 3.6)), np.clip(.42 * (1 - dry[:, 0]) + np.clip(h * 9, 0, .5) + low[:, 0] * .3, 0, 1) * .8 * wetk, 0)
full = (cKDTree(v), n, hollow(v, n, t, 6)); body = claymesh(v, n, t, 12600, full); BW = weights(body.v); solid = Rays(v, t); ST = cKDTree(v)
bits, bw = [body], [BW]
def stick(m, w=None, at_=None): bits.append(m); W = weights(at_[None])[0][None].repeat(len(m.v), 0) if at_ is not None else weights(v[ST.query(m.v)[1]]); bw.append(W)
# stones from the river bed, half sunk
for i, q in enumerate(rng.choice(len(v), 150, replace=False)):
    if sum(1 for b in bits if b is not body) > 25: break
    p = v[q]
    if p[1] < .7 or np.linalg.norm(p - (0, 6.35, .8)) < .75 or np.linalg.norm(p - HC) < .95 or (p[1] < 2.0 and abs(p[0]) > .3): continue
    r = rng.uniform(.10, .27); m = lump(r, i, PEBBLE if i % 3 else ROCK, tone(*[(.8, 1, 1, 1.05), (1.25, 1.02, 1, .96), (.55, 1, 1, 1)][i % 3]), (1, .62, .85), 1).rot(look(unit(n[q] + rng.normal(size=3) * .2), (.1, 1, .3)) @ rotX(math.pi / 2)).at(*(p - n[q] * r * .16)); stick(m, at_=p)
# roots wound in with it
def root(pts, r, off=.0):
    pts = [np.array(p, float) for p in pts]; pp = smooth(pts, 5); out = []
    for p in pp: d, q = ST.query(p); out.append(v[q] + n[q] * (off + r * .15) if d < .8 else p)
    out = np.array(out); out[1:-1] = (out[:-2] + out[1:-1] * 2 + out[2:]) / 4; u = np.linspace(0, 1, len(out)); m = tube(out, r * (1 - .72 * u), 5, BARK, tone(.62, 1.1, .95, .8)); stick(m)
root([(2.3, 5.9, .5), (1.7, 5.5, .95), (1.0, 4.9, 1.05), (.9, 4.1, 1.1), (.5, 3.5, 1.2)], .085); root([(1.2, 6.3, -.5), (1.9, 5.6, -.8), (2.4, 4.7, -.4), (3.0, 4.0, .1), (2.9, 3.3, .6)], .075); root([(-1.5, 5.8, .3), (-1.7, 5.0, .5), (-2.4, 4.4, .1), (-2.6, 3.6, -.2), (-2.3, 3.1, -.4)], .06); root([(-.9, 5.6, .7), (-1.1, 4.8, .8), (-1.05, 4.0, .85), (-.8, 3.2, .8), (-1.0, 2.4, .5)], .07); root([(.3, 5.9, -.9), (-.3, 5.0, -1.0), (.2, 4.1, -.9), (-.3, 3.2, -.9)], .08); root([(.9, 3.2, .7), (1.3, 2.7, .3), (1.2, 2.1, -.3)], .06); root([(-.25, 6.95, .1), (.1, 7.02, .5), (.45, 6.7, .75)], .045)
for i in range(16): # torn ends poking out
    q = rng.integers(len(v)); p = v[q]
    if p[1] < 2.2 or p[2] > .9 and p[1] > 5.5 or np.linalg.norm(p - HC) < .9: continue
    d = unit(n[q] + rng.normal(size=3) * .5); L = rng.uniform(.3, .7); stick(tube(smooth([p - n[q] * .06, p + d * L * .5, p + d * L + V(0, -L * .35, 0)], 3), np.linspace(.035, .010, 7), 4, BARK, tone(.6, 1.1, .95, .8)), at_=p)
# reeds: rushes stuck upright in the big shoulder, the back and the crown
for (cx, cy, cz, k, sp) in ((1.95, 6.2, -.25, 16, .34), (-.55, 5.9, -.55, 11, .30), (.05, 7.0, .30, 9, .20), (-1.4, 5.85, -.1, 7, .18), (1.2, 6.15, -.62, 8, .25)):
    for i in range(k):
        q = ST.query((cx + rng.normal() * sp, cy, cz + rng.normal() * sp))[1]; p = v[q] - V(0, .06, 0); L = rng.uniform(.55, 1.25) * (.55 if cy > 6.8 else 1); d = unit(V(rng.normal() * .30, 1, rng.normal() * .30 - .12)); e = unit(np.cross(d, (rng.normal(), 0, rng.normal()))); b = V(d[0], 0, d[2]) * L * .5; g = [tone(1.1, 1.0, 1.05, .6), tone(1.4, 1.1, 1, .62)][i % 2]; rows = [p + d * L * u + b * u * u for u in (0, .4, .75, 1)]; w = .030
        stick(loft([np.array([r - e * w * (1 - u ** 2 * .9), r + e * w * (1 - u ** 2 * .9)]) for r, u in zip(rows, (0, .4, .75, 1))], THATCH, g, closed=False, sharp=180, two=True), at_=p)
        if i % 5 == 0: stick(tube([rows[2], rows[3], rows[3] + d * .02], [.035, .035, .01], 5, BARK, tone(.42, 1.2, .9, .7)), at_=p)
# eyes: two wet pebbles, black, each with a pale vein across it
for s, L in ((1, 'L'), (-1, 'R')):
    c0 = at['eye' + L] + V(0, 0, .02); m = lump(.138 if s > 0 else .124, 4 + s, STONE, tone(.30, 1.05, 1, .95), (1, .92, .8), 2).at(*c0); m.w[:] = 1; bits.append(m); W = np.zeros((len(m.v), len(J))); W[:, ix['eye' + L]] = 1; bw.append(W)
    g = lathe([(0, .03), (.022, .022), (.030, 0)], 8, STONE, tone(3.2)).rot(rotX(math.pi / 2)).at(*(c0 + V(.035, .04, .085 if s > 0 else .075))); g.w[:] = 1; bits.append(g); W = np.zeros((len(g.v), len(J))); W[:, ix['eye' + L]] = 1; bw.append(W)
M_ = join(bits); W = np.vstack(bw); A_ = W[:, 5:13].sum(1); e_ = np.ptp(A_[M_.t], axis=1); L_ = W[:, 13:19].sum(1); e2 = np.ptp(np.column_stack([W[:, [14, 15, 17, 18]].sum(1)])[M_.t][:, :, 0], axis=1); q_ = e_ > .6; print('torn', q_.sum(), M_.v[M_.t[q_][:, 0]][:12].round(2).tolist(), M_.l[M_.t[q_][:, 0]][:40].tolist()); jn, wt = four(W); R_ = Raw('clay'); fl = np.array([[-9, 0, -9], [9, 0, -9], [9, 0, 9], [-9, 0, 9]], float); occ = Rays(np.vstack([v, fl]), np.vstack([t, np.array([[0, 2, 1], [0, 3, 2]]) + len(v)])); ao = openness(occ, M_.v + M_.n * .02, M_.n, 56, 2.2, .03); R_.world('body', M_, .22 + .78 * np.clip(ao * 1.2, 0, 1), jn, wt)
# ---- the shells round the shins (round the knee joint), the plate over the chest (round the heart), all of the same clay
def clod(shape, lo, hi, k, o, seed, cell=.05, sh=1.):
    f = Field(lo, hi, cell); shape(f); c = np.random.default_rng(seed).random((160, 3)) * (np.array(hi) - lo) + lo; d = cKDTree(c).query(f.P, k=2)[0]; f.D += .09 * np.clip((d[:, 1] - d[:, 0]) / .2, 0, 1) - .06 + .04 * fbm3(f.P * 2.2, seed); g = np.random.default_rng(seed); a, b, t_ = f.skin()
    for q in g.choice(len(a), 26): r = g.uniform(.10, .16); I = np.flatnonzero(((f.P - a[q]) ** 2).sum(1) < 9 * r * r); f.D[I] -= r * .45 * np.exp(-((f.P[I] - a[q]) ** 2).sum(1) / r / r)
    a, b, t_ = f.skin(); m = claymesh(a, b, t_, k, (cKDTree(a), b, hollow(a, b, t_, 6)), sh); return m, a, t_
def put(name, m, a, t_, o, extra=None, more=()):
    ms = join([m] + list(more)); ao = openness(Rays(np.vstack([a] + [x.v for x in more]) if more else a, t_ if not more else np.vstack([t_] + [x.t + s for x, s in zip(more, np.cumsum([len(a)] + [len(x.v) for x in more[:-1]]))])), ms.v, ms.n, 40, .9, .02); ms = wrapuv(ms).at(*(-np.asarray(o, float))) if len(ms.v) else ms; R_.world(name, ms, .3 + .7 * np.clip(ao * 1.2, 0, 1)[:len(ms.v)] if len(ao) >= len(ms.v) else np.ones(len(ms.v)))
def shin(L):
    b, c = at['leg' + L + '2'], at['foot' + L]; s = 1 if L == 'L' else -1
    def f(F): F.add(cap(F.P, b + V(0, -.16, .05), c + V(0, .02, .02), .60, .66)); F.add(egg(F.P, (b + c) / 2 + V(s * .06, -.05, .10), (.70, .52, .72))); F.D = np.minimum(F.D, b[1] - .02 - F.P[:, 1]); F.D = np.minimum(F.D, F.P[:, 1] - c[1] + .30)
    m, a, t_ = clod(f, b * [1, 0, 1] + V(-1, 0, -1), b * [1, 0, 1] + V(1, 2.0, 1.1), 900, b, 5 + s); more = []
    for i in range(3): y = c[1] + .1 + i * .36; more.append(tube(smooth([(b[0] + math.cos(q) * .70, y + .06 * math.sin(q * 2 + i), b[2] - .02 + math.sin(q) * .72) for q in np.linspace(0, 6.283, 8)], 2), .035, 4, BARK, tone(.6, 1.1, .95, .8), caps=False))
    put('shin' + L, m, a, t_, b, more=more)
shin('L'); shin('R')
def plate(F): F.add(egg(F.P, HC + V(0, .02, .06), (.86, .84, .34))); F.cut(egg(F.P, HC + V(0, 0, -.30), (.66, .66, .42)), .06)
m, a, t_ = clod(plate, HC + V(-1.05, -1.0, -.5), HC + V(1.05, 1.05, .65), 800, HC, 21, sh=1.08); put('plate', m, a, t_, HC, more=[tube(smooth([HC + V(-.8, .5, .22), HC + V(-.2, .2, .46), HC + V(.4, .36, .42), HC + V(.82, -.1, .2)], 4), .05, 5, BARK, tone(.6, 1.1, .95, .8))])
# the heart: a whetstone with three corners, "and it has kept that shape, cut in runes, ever since": grey, edged, with a groove along every side
a3 = [math.pi / 2 + i * 2 * math.pi / 3 for i in range(3)]; out = []
for i in range(3): p, q = V(math.cos(a3[i]), math.sin(a3[i])), V(math.cos(a3[(i + 1) % 3]), math.sin(a3[(i + 1) % 3])); out += [p * .50, p * .62 + q * -.0, p * .52 + q * .10, (p + q) * .5 * .74, q * .52 + p * .10]
out = [o * .80 for i, o in enumerate(out) if i % 5]; heart = prism(out, -.13, .13, ROCK, tone(.62, .92, 1, 1.12), smoothA=20).rot(rotX(math.pi / 2)); inner = prism([o * .52 for o in out], -.17, .17, ROCK, tone(1.7, .95, 1, 1.08), smoothA=20).rot(rotX(math.pi / 2)); hm = wrapuv(join([heart, inner])); R_.world('heart', hm, .55 + .45 * openness(Rays(hm.v, hm.t), hm.v, hm.n, 32, .5, .01, t=hm.t))
# ---- the shield: one split flagstone, thick, chipped, bound with roots; its grip is at the origin, face +Z, foot at y -2.35
def stone(F):
    p = F.P; r = np.sqrt((p[:, 0] / 1.42) ** 2 + ((p[:, 1] - .10) / 2.32) ** 2); a = np.arctan2(p[:, 1], p[:, 0]); e = 1 - r + .05 * np.sin(a * 3 + 1) + .035 * np.sin(a * 7) + .05 * fbm3(p * V(1.5, 1.5, .1) + 7, 2); d = np.minimum(e * 1.3, .17 + .05 * fbm3(p * 1.1, 4) - np.abs(p[:, 2] - .24 + .10 * (p[:, 0] ** 2) * .5)); st = np.floor((p[:, 1] * .9 + p[:, 0] * .45 + .4 * fbm3(p * .8, 8)) * 1.7) % 2; F.D = np.minimum(d - .022 * st, p[:, 1] + 2.30)
    for i in range(16): q = rng.uniform(0, 6.283); F.cut(egg(p, (math.cos(q) * 1.45, .1 + math.sin(q) * 2.36, .40), rng.uniform(.10, .26, 3)), .03)
f = Field((-1.65, -2.5, -.25), (1.65, 2.65, .65), .055); stone(f); a, b, t_ = f.skin(); q3 = cKDTree(a); h = hollow(a, b, t_, 5); aa, tt = thin(a, t_, 1800); nn = unit(normals(aa, tt) * .6 + b[q3.query(aa)[1]] * .4); src, uv, tt = boxuv(aa, nn, tt, TILE[ROCK] * .8); p = aa[src]; hh = h[q3.query(p)[1]]; col = np.clip(1.25 - hh * 14, .5, 1.9) * (1 + .3 * fbm3(p * 1.4, 3)); moss = np.clip(fbm3(p * 1.3, 12) * 2.2 + p[:, 1] * -.18 - .1, 0, 1)[:, None] * .75; col = col[:, None] * ((1 - moss) * np.array([1.0, 1.0, 1.02]) + moss * np.array([.72, .86, .42])); sm = Mesh(p, nn[src], uv, tt, ROCK, .5 * np.sqrt(np.clip(col * .92, .02, 3.6)), .1, 0)
more = [tube(smooth([(-1.35, .55 + s, .2), (-1.0, .62 + s, .50), (0, .75 + s, .54), (1.0, .60 + s, .50), (1.38, .5 + s, .2), (1.0, .55 + s, .0), (0, .6 + s, -.03), (-1.0, .55 + s, .0), (-1.35, .55 + s, .2)], 4), .055, 6, BARK, tone(.6, 1.1, .95, .8), caps=False) for s in (0, -1.35)] + [tube(smooth([(-.5, .1, .05), (-.25, .06, -.22), (.25, -.04, -.22), (.5, -.1, .05)], 4), .07, 6, TIMBER, OAK)]
sm = join([sm] + more); R_.world('shield', sm, .3 + .7 * np.clip(openness(Rays(sm.v, sm.t), sm.v, sm.n, 40, .8, .02) * 1.15, 0, 1))
# ---- clods and shards, thrown when something breaks
def lumpy(F): F.add(egg(F.P, (0, 0, 0), (.40, .34, .36)))
m, a, t_ = clod(lumpy, V(-.6, -.55, -.55), V(.6, .55, .55), 260, V(0, 0, 0), 31); put('clod', m, a, t_, (0, 0, 0)); s_ = wrapuv(prism([(-.42, -.20), (-.10, -.36), (.34, -.24), (.46, .10), (.12, .34), (-.30, .22)], -.09, .09, ROCK, tone(1.1), smoothA=20)); R_.world('shard', s_, np.ones(len(s_.v)))
R_.man['joints'] = [dict(n=n, p=p, t=list(q)) for n, p, q in J]; R_.man['extra'] = dict(heart=list(HC)); R_.write(RAW)
