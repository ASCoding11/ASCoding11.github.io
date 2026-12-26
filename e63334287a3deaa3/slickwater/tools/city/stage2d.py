# buildings: footprints + the 3D model + land-use records -> per-building walls and roofs, st3/<cell>.pkl.   python3 -B stage2d.py [cell ...]
# A wall: (x0, z0, x1, z1, foot, top, face, touches the ground); its outside is on the left when going from 0 to 1 with +z towards you, as the shader has it.
# face: 0 on the line to the neighbour's lot, 1 a street in front of it, 2 a street or park further off, 3 a yard
# shape.pkl, if it is there (tools/photos/shape/choose.py): {number of the building: [[height, outline, holes], ...]}, the blocks a laser scan of 2017 found on the footprints where the 3D model is wrong
import sys, time, collections, os
from multiprocessing import Pool
from common import *
from shapely import STRtree, affinity
from PIL import Image, ImageDraw
from wallrect import rects
from fixes import solid
M = 60.0; RES = 0.5; SOUTH = -1140.0      # (the outlines from the table of footprints are put right in Manhattan below 59th Street, where the scan is; elsewhere the tiles stay as they were made)
SKIP = {'1003', '1005', '1000', '1002'}
# what the records have wrong, seen on the State's 2024 aerial photo: a height for the whole building; not there at all; one roof of the 3D model that has grown since
HEIGHT = {1281325: 27.0, 408411: 56.0, 292289: 19.5, 524444: 24.0, 735606: 16.0, 1284627: 24.0, 1306883: 12.0}
GONE = {1115385}      # the bridge over East 24th Street, made by hand
GROWN = {1119374: (250.0, 426.0)}
STAY = {1283683, 1264524, 1260269}      # (225 Cherry, 49 Ann, 111 W 57: a room you can enter was made for their wall where it stood; tools/photos/shape/under.py, rooms())
SHAPE = pickle.load(open('shape.pkl', 'rb')) if os.path.exists('shape.pkl') else {}
def blocks(B):
    """every block stands on the ground and reaches its own height"""
    W, R, _ = solid([(0.0, h, sg.Polygon(o, i).buffer(0)) for h, o, i in B])
    return [(y, [np.array(r.coords)[:-1] for r in [p.exterior, *p.interiors]]) for y, p in R], [list(w) for w in W]
def w3(a): x, z = w2263(a[:, 0] / FT, a[:, 1] / FT); return np.column_stack([x, z])
def merge(ws):
    """join walls that carry on in the same plane: stacked ones first, then side by side"""
    k = lambda v: round(v * 20)
    d = {}
    for w in ws: d.setdefault((k(w[0]), k(w[1]), k(w[2]), k(w[3])), []).append(w)
    out = []
    for l in d.values():
        l.sort(key=lambda w: w[4]); c = l[0]
        for w in l[1:]:
            if w[4] <= c[5] + .12: c[5] = max(c[5], w[5])
            else: out.append(c); c = w
        out.append(c)
    again = True
    while again:
        again = False; st = {}
        for i, w in enumerate(out):
            if w: st.setdefault((k(w[0]), k(w[1])), []).append(i)
        for i, w in enumerate(out):
            if not w: continue
            for j in st.get((k(w[2]), k(w[3])), []):
                v = out[j]
                if j == i or not v or abs(v[4] - w[4]) > .1 or abs(v[5] - w[5]) > .1: continue
                a, b = np.array([w[2] - w[0], w[3] - w[1]]), np.array([v[2] - v[0], v[3] - v[1]]); la, lb = np.hypot(*a), np.hypot(*b)
                if la < 1e-6 or lb < 1e-6 or (a @ b) / (la * lb) < .9998: continue
                w[2], w[3] = v[2], v[3]; out[j] = None; again = True; break
        out = [w for w in out if w]
    return out
def run(CELL):
    t0 = time.time(); X0, Z0, X1, Z1, F, G, PL = pickle.load(open('cells/' + CELL + '.pkl', 'rb')); n_ = collections.Counter()
    W, H = int((X1 - X0 + 2 * M) / RES), int((Z1 - Z0 + 2 * M) / RES); px = lambda a: [((x - X0 + M) / RES - .5, (z - Z0 + M) / RES - .5) for x, z in a]
    sm = Image.new('L', (W, H), 0); sd = ImageDraw.Draw(sm)               # 1 sidewalk, 2 road, 3 park or plaza
    def clip(L): return [r for r in pickle.load(open(L + '.w.pkl', 'rb')) if r[0].bounds[2] > X0 - M and r[0].bounds[0] < X1 + M and r[0].bounds[3] > Z0 - M and r[0].bounds[1] < Z1 + M]
    for L, v in (('parks', 3), ('sidewalk', 1), ('roadbed', 2)):
        for p, *r in clip(L):
            sd.polygon(px(p.exterior.coords), fill=v)
            if v != 3:
                for h in p.interiors: sd.polygon(px(h.coords), fill=0)
    sm = np.asarray(sm); bl = []
    # a few models of the survey carry the number of the house next door: give each to the footprint it fits
    P = [r[0] for r in F]; ids = [r[1] for r in F]; at = {d: i for i, d in enumerate(ids)}; Tf = STRtree(P); iou = lambda p, q: p.intersection(q).area / max(1e-6, p.union(q).area); move = []
    for did, g in G.items():
        if not g['g'] or did not in at: continue
        q = shapely.union_all([sg.Polygon(w3(r[0])).buffer(0) for r in g['g'] if len(r[0]) > 2]); v = iou(P[at[did]], q)
        if v > .5: continue
        best = max(((iou(P[j], q), ids[j]) for j in Tf.query(q) if not (G.get(ids[j]) or {}).get('g')), default=(0, None))
        if best[0] > max(.55, v + .2): move.append((did, best[1]))
        elif v < .1: move.append((did, None))
    for a, b in move:
        g = G.pop(a); n_['moved' if b else 'dropped'] += 1
        if b: G[b] = g
    def samp(x, z): return sm[np.clip(((z - Z0 + M) / RES).astype(int), 0, H - 1), np.clip(((x - X0 + M) / RES).astype(int), 0, W - 1)]
    for p, did, bin_, h, ge, yr, fc, bbl in F:
        if fc in SKIP or int(did or 0) in GONE: continue
        g = G.get(did); src = 'x'; fix = HEIGHT.get(int(did or 0)); up = GROWN.get(int(did or 0))
        if fix: g = None; h = fix
        new = None if fix or up else SHAPE.get(did)
        if g and g['g']:
            base = min(r[0][:, 2].min() for r in g['g']); top = max((r[0][:, 2].max() for r in g['r']), default=base) - base
            ga = sum(sg.Polygon(w3(r[0])).area for r in g['g'] if len(r[0]) >= 3)
            if .6 < ga / max(1, p.area) < 1.7 and (h < 3 or .7 < top / h < 1.6 or abs(top - h) < 8 or top > 150): src = 'm'
        if new: roofs, walls = blocks(new); src = 's'
        elif src == 'm':
            grow = (lambda y: up[1] if up and y > up[0] else y); roofs = []; walls = []
            for r in g['r']: roofs.append((grow(float(r[0][:, 2].mean() - base)), [w3(q) for q in r]))
            for q in g['w']:
                R = rects(q, w3, base)
                if R is None: n_['leaning'] += 1; continue
                for w in R: walls.append([w[2], w[3], w[0], w[1], w[4], grow(w[5])])      # their rings run the right way round seen from outside; ours the other
        else:
            if h < 2.2:
                if p.area < 30: continue
                h = 4.0
            e = sg.polygon.orient(affinity.translate(p, *(FOOT if p.centroid.y > SOUTH and str(bbl)[:1] == '1' and int(did or 0) not in STAY else (0, 0))).simplify(.12), 1.0); roofs = [(h, [np.array(r.coords)[:-1] for r in [e.exterior, *e.interiors]])]; walls = []
            for r in roofs[0][1]:
                for i in range(len(r)): walls.append([*r[i], *r[(i + 1) % len(r)], 0.0, h])
        roofs.sort(key=lambda r: r[0]); bl.append(dict(id=did, bin=bin_, poly=p, h=max(r[0] for r in roofs), roofs=roofs, walls=walls, yr=yr, fc=fc, bbl=bbl, src=src))
    # how high the city stands at any point: from the roofs themselves, with their holes
    RP, RY, RB = [], [], []
    for i, b in enumerate(bl):
        for y, rs in b['roofs']:
            if len(rs[0]) < 3: continue
            q = sg.Polygon(rs[0], [r for r in rs[1:] if len(r) > 2])
            if not q.is_valid: q = q.buffer(0)
            if not q.is_empty: RP.append(q); RY.append(y); RB.append(i)
    T = STRtree(RP); RY = np.array(RY); RB = np.array(RB)
    def ht(x, z, own=None):
        o = np.zeros(len(x)); a, q = T.query(shapely.points(x, z), predicate='intersects')
        if own is not None: k = RB[q] != own[a]; a, q = a[k], q[k]
        np.maximum.at(o, a, RY[q]); return o
    WW = []; OW = []
    for i, b in enumerate(bl):
        c = b['poly'].centroid
        if not (X0 <= c.x < X1 and Z0 <= c.y < Z1): continue
        w = [w for w in b['walls'] if w[5] - w[4] > .25 and np.hypot(w[2] - w[0], w[3] - w[1]) > .05]; n_['raw'] += len(w); w = merge(w); WW += w; OW += [i] * len(w)
    a = np.array(WW); own = np.array(OW); d = a[:, 2:4] - a[:, :2]; L = np.hypot(d[:, 0], d[:, 1]); n = np.column_stack([d[:, 1], -d[:, 0]]) / L[:, None]; mid = (a[:, :2] + a[:, 2:4]) / 2
    # which side is out: the way the ring runs, unless the city stands higher there than behind it
    hp = ht(mid[:, 0] + n[:, 0] * .25, mid[:, 1] + n[:, 1] * .25, own); hs = ht(mid[:, 0] + n[:, 0] * .25, mid[:, 1] + n[:, 1] * .25); hn = ht(mid[:, 0] - n[:, 0] * .25, mid[:, 1] - n[:, 1] * .25)
    flip = (hs > a[:, 5] - .3) & (hn < a[:, 5] - .3) & (hp < a[:, 5] - .3); n_['turned'] = int(flip.sum()); a[flip] = a[flip][:, [2, 3, 0, 1, 4, 5]]; d = a[:, 2:4] - a[:, :2]; n[flip] *= -1
    # what stands right in front of it hides it up to there
    cov = np.min([ht(a[:, 0] + d[:, 0] * t + n[:, 0] * .3, a[:, 1] + d[:, 1] * t + n[:, 1] * .3) for t in (.04, .2, .4, .6, .8, .96)], axis=0)
    face = np.full(len(a), -1); lot = np.zeros(len(a), bool)
    for dist in (.4, .8, 1.3): lot |= np.sum([ht(a[:, 0] + d[:, 0] * t + n[:, 0] * dist, a[:, 1] + d[:, 1] * t + n[:, 1] * dist, own) > 2 for t in (.15, .5, .85)], axis=0) >= 2
    face[lot] = 0
    for dist in (1, 2, 3, 4.5, 6, 8, 10, 13, 16, 20):
        k = np.nonzero(face < 0)[0]
        if not len(k): break
        x, z = mid[k, 0] + n[k, 0] * dist, mid[k, 1] + n[k, 1] * dist; q = samp(x, z); hh = ht(x, z)
        f = np.where(hh > 3, 3, np.where(q > 0, 1 if dist <= 6 else 2, -1)); face[k] = f
    face[face < 0] = 3; res = collections.defaultdict(list)
    for i in range(len(a)):
        y0 = a[i, 4]
        if cov[i] > y0 + .4: y0 = min(cov[i], a[i, 5])
        if a[i, 5] - y0 < .3: n_['hidden'] += 1; continue
        res[own[i]].append((*map(float, a[i, :4]), float(y0), float(a[i, 5]), int(face[i]), bool(a[i, 4] < .5))); n_['f%d' % face[i]] += 1
    keep = []
    for i, b in enumerate(bl):
        c = b['poly'].centroid
        if not (X0 <= c.x < X1 and Z0 <= c.y < Z1): continue
        b['walls'] = res.get(i, []); r = PL.get(str(b['bbl']).split('.')[0]) or {}; n_['walls'] += len(b['walls']); n_[b['src']] += 1
        b['pl'] = {k: r.get(k) for k in ('bldgclass', 'landuse', 'numfloors', 'yearbuilt', 'histdist', 'zonedist1', 'overlay1', 'retailarea', 'ownername', 'unitsres', 'address', 'officearea', 'resarea')}
        b['poly'] = b['poly'].simplify(.1); keep.append(b)
    pickle.dump(keep, open('st3/' + CELL + '.pkl', 'wb'), protocol=5)
    return CELL, len(keep), n_, time.time() - t0
if __name__ == '__main__':
    t0 = time.time(); S = collections.Counter(); N = 0
    with Pool(4) as p:
        for c, k, n_, t in p.imap_unordered(run, sorted(sys.argv[1:] or open('cells.txt').read().split(), key=lambda c: -os.path.getsize('cells/' + c + '.pkl')), chunksize=1): S += n_; N += k; print(c, k, dict(n_), '%.0fs' % t, flush=True)
    print('all', N, dict(S), '%.0fs' % (time.time() - t0))
