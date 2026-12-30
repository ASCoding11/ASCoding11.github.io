#!/usr/bin/env python3
"""Houses beside their photographs: 1,895 buildings below 59th Street have photographs on Wikimedia Commons whose name is their address. This puts a photograph and our own picture of
the same house, taken from the street, next to each other, two dozen on a sheet, so that a wrong wall, a missing floor or a wrong shop front is seen at a glance.

  python3 -B tools/photos/byaddress.py list x0 z0 x1 z1 [all]                 the houses in that box nobody has checked yet: number, the point it goes by (`at` in tools/city/fixes), height, storeys,
                                                                              the City's form and material, address, how many photographs (all: the checked ones too)
  python3 -B tools/photos/byaddress.py sheet <folder> <out.jpg> 12 15 20-31    photograph | game for these numbers (24 at most look well on one sheet; a server must run on the repo's root, PORT=8971)
  python3 -B tools/photos/byaddress.py house <folder> <out.jpg> <number>       all its photographs, bigger, and ours
  python3 -B tools/photos/byaddress.py done <number> "<what was found>" ...    write it down in tools/photos/checked.txt: ok, fixed, or what is still wrong

<folder> lies outside the repo: photographs are kept there, they are for looking at only and never go into the repo or the game (say in credits/ which ones helped).
Look with your own eyes: a name can be wrong (a photograph taken FROM the address, a house of the same number elsewhere, an old picture of a house that is gone); then say so with done.
How to judge: the wall's material and colour first, then how many floors and windows, how they are grouped, the ground floor, the roof line, fire escapes, signs.
Our picture: from a place on the street from where most of the front is seen, at 14:00, without trees; faces that look uptown are in shade then.

How to put it right: the blue line under a pair says who built the house in the game. `city`: an entry in your part's tools/city/fixes/<part>.json ({"name": "55 W 13", "at": [x, z], "mat": "brownred",
"form": "loft", "floors": 9 ...}, the fields are at the top of fixes.py, the forms too, the materials in js/city/walls.js), then fixes.py and look.py in tools/city to see it. Another name is a landmark: in its own file.

tools/photos/byaddress.json: [x, z, height, "address", [names of photographs, the likeliest view of the whole front first]] a house; checked.txt: number, tab, what was found (merge=union)."""
import functools, json, math, os, re, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.normpath(HERE + '/../..'); sys.path[:0] = [HERE, GAME + '/tools/landmarks']
import commons, tile
EYE, W, H = 1.7, 480, 600


def houses(): return json.load(open(HERE + '/byaddress.json', encoding='utf-8'))
def checked():
    f = HERE + '/checked.txt'; o = {}
    if os.path.exists(f):
        for l in open(f, encoding='utf-8'):
            a = l.rstrip('\n').split('\t')
            if a[0].isdigit(): o[int(a[0])] = a[-1]
    return o


# ------------------------------------------------------------------ streets
def key(s):   # one spelling for a street's name: "WEST 9 STREET", "West 9th Street" and "W 9 St" are the same
    s = re.sub(r"[.'’]", '', s.upper()); s = re.sub(r'\b(\d+)(ST|ND|RD|TH)\b', r'\1', s); s = re.sub(r'\s+', ' ', s).strip()
    for a, b in ((r'^WEST (?=\d|HOUSTON|BROADWAY)', 'W '), (r'^EAST (?=\d|HOUSTON|BROADWAY)', 'E '), (r'\bAVENUE OF THE AMERICAS\b', '6 AV'), (r'\b(AVENUE|AVE)\b', 'AV'), (r'\bSTREET\b', 'ST'), (r'\bPLACE\b', 'PL'), (r'\bSQUARE\b', 'SQ'), (r'\bLANE\b', 'LN'), (r'\bPLAZA\b', 'PLZ'),
                 (r'\bSOUTH$', 'S'), (r'\bNORTH$', 'N'), (r'\bWEST$', 'W'), (r'\bEAST$', 'E'), (r'\bSAINT\b', 'ST')): s = re.sub(a, b, s)
    return s


@functools.lru_cache(None)
def roads():   # -> places along the streets every 4 m: x, z, half width to the right and left, direction, number of its name; {name: number}
    D = json.load(open(GAME + '/assets/city/roads.json', encoding='utf-8')); N = np.array(D['N'], float).reshape(-1, 4) / 10; P = []
    for e in D['E']:
        if e[3] != 0 or e[4] < 0: continue
        x, z = N[e[0]][:2]; L = [(x, z)]
        for i in range(0, len(e[18]), 2): x += e[18][i] / 10; z += e[18][i + 1] / 10; L.append((x, z))
        L.append(tuple(N[e[1]][:2]))
        for a, b in zip(L, L[1:]):
            l = math.dist(a, b)
            if l < 0.1: continue
            for i in range(max(1, int(l / 4)) + 1): t = i / max(1, int(l / 4)); P.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, e[6] / 100, e[5] / 100, (b[0] - a[0]) / l, (b[1] - a[1]) / l, e[2]))
    names = {}
    for i, n in enumerate(D['names']): names.setdefault(key(n), []).append(i)
    return np.array(P), names


# ------------------------------------------------------------------ the City's buildings (what we built by hand stands in the same places)
@functools.lru_cache(400)
def square(tx, tz):   # its walls: x0, z0, x1, z1, foot, top, which building
    try: B = tile.bld(tx * 256 + 128, tz * 256 + 128, 182)
    except Exception: return []
    return [(b[1], np.hstack([b[2], np.array(b[3])[:, :2], np.full((len(b[2]), 1), i)]), b[7]) for i, b in enumerate(B) if b[7][0] == tx and b[7][1] == tz]


def around(x, z, r): return [b for tx in range(int((x - r) // 256), int((x + r) // 256) + 1) for tz in range(int((z - r) // 256), int((z + r) // 256) + 1) for b in square(tx, tz)]


def camera(x, z, h, addr):
    """A place on the street from where most of the front is seen: x, y, z, yaw, pitch, field of view (degrees; yaw 0 looks uptown, 90 east)"""
    P, names = roads(); near = around(x, z, 230); own = min(near, key=lambda b: math.hypot(b[0][0] - x, b[0][1] - z)); V = own[1]; c = V[:, :4].reshape(-1, 2).mean(0); m = re.match(r'^[\d-]+[A-Z]?\s+(.*)$', addr); want = names.get(key(m[1] if m else addr), [])
    d = np.hypot(P[:, 0] - x, P[:, 1] - z); Q = P[(d < 90) & np.isin(P[:, 6], want)]
    if not len(Q): Q = P[d < 60]
    if not len(Q): Q = P[np.argsort(d)[:20]]
    # its walls that look at a street
    A = []
    for w in V:
        l = math.hypot(w[2] - w[0], w[3] - w[1])
        if l < 1.2 or w[4] > 8 or w[5] - w[4] < 2.5: continue
        mx, mz = (w[0] + w[2]) / 2, (w[1] + w[3]) / 2; nx, nz = (w[3] - w[1]) / l, -(w[2] - w[0]) / l   # (from the street a wall runs from right to left: this is outward)
        for R, main in ((Q, 1), (P[d < 90], 0)):
            t = (R[:, 0] - mx) * nx + (R[:, 1] - mz) * nz; s = np.abs((R[:, 0] - mx) * -nz + (R[:, 1] - mz) * nx); ok = (t > 2) & (s < 6) & (t < 28)
            if ok.any(): A.append((main, l, w, nx, nz)); break
    if not A: return None
    main = [a for a in A if a[0]] or A; big = max(main, key=lambda a: a[1]); F = [a for a in A if a[0] or a[1] > 0.5 * big[1]]
    # points on them that ought to be seen, and what may stand in between
    top = min(h, 75); T = []
    for a in F:
        w = a[2]
        for u in ((0.12, 0.5, 0.88) if a[1] > 9 else (0.5,)):
            for v in (0.08, 0.35, 0.65, 0.96): T.append((w[0] + (w[2] - w[0]) * u + a[3] * 0.25, w[4] + (min(w[5], top) - w[4]) * v, w[1] + (w[3] - w[1]) * u + a[4] * 0.25, a[1] * (1.5 if a[0] else 0.6), a[3], a[4]))
    T = np.array(T); size = max(min(h, 110), 0.7 * sum(a[1] for a in main), 9); R = P[(d > 6) & (d < 1.7 * size + 30)]; C = []
    for p in R[::max(1, len(R) // 160)]:
        for o in (p[2] - 1.2 + 2.6, 0, -(p[3] - 1.2 + 2.6)): C.append((p[0] - p[5] * o, p[1] + p[4] * o))
    C = np.array(C); S = np.vstack([b[1] for b in near if math.hypot(b[0][0] - x, b[0][1] - z) < 1.7 * size + 90]); best = None
    for q in C:
        g = np.hypot(q[0] - T[:, 0], q[1] - T[:, 2]); face = ((q[0] - T[:, 0]) * T[:, 4] + (q[1] - T[:, 2]) * T[:, 5]) / g
        if g.min() < 5: continue
        # each ray against every wall between
        dx, dz = T[:, 0] - q[0], T[:, 2] - q[1]; ex, ez = S[:, 2] - S[:, 0], S[:, 3] - S[:, 1]; den = dx[:, None] * ez[None] - dz[:, None] * ex[None]; ax, az = S[:, 0] - q[0], S[:, 1] - q[1]
        with np.errstate(divide='ignore', invalid='ignore'):
            t = (ax * ez - az * ex)[None] / den; u = (ax[None] * dz[:, None] - az[None] * dx[:, None]) / den; y = EYE + (T[:, 1] - EYE)[:, None] * t; hit = (t > 0.001) & (t < 0.985) & (u >= 0) & (u <= 1) & (y > S[:, 4][None]) & (y < S[:, 5][None])
        free = ~hit.any(1); see = float((T[:, 3] * free * np.clip(face * 1.6, 0, 1)).sum() / T[:, 3].sum()); far = g.mean(); up = math.degrees(math.atan2(min(h, 110) - EYE, g.min()))
        v = see - 0.25 * abs(math.log(far / (1.15 * size))) - max(0, up - 58) / 45
        if best is None or v > best[0]: best = (v, q, see)
    v, q, see = best; E = []
    for a in F:
        for i in (0, 2):
            for y in (a[2][4], min(a[2][5], h)): E.append((a[2][i] - q[0], y - EYE, a[2][i + 1] - q[1]))
    E = np.array(E); mid = E[:, [0, 2]].mean(0); yaw = math.atan2(mid[0], -mid[1]); pit = 0.0; fov = 40
    for _ in range(6):   # turn the camera until the front lies in the middle of the picture
        cy, sy, cp, sp = math.cos(yaw), math.sin(yaw), math.cos(pit), math.sin(pit); f = E[:, 0] * sy - E[:, 2] * cy; r = E[:, 0] * cy + E[:, 2] * sy; D = f * cp + E[:, 1] * sp; U = E[:, 1] * cp - f * sp; ok = D > 0.5; a, b = r[ok] / D[ok], U[ok] / D[ok]
        yaw += math.atan((a.max() + a.min()) / 2) * 0.9; pit = min(1.0, pit + math.atan((b.max() + b.min()) / 2) * 0.9); fov = 2 * math.degrees(math.atan(max((b.max() - b.min()) / 2, (a.max() - a.min()) / 2 * H / W) * 1.08))
    return [round(float(q[0]), 1), EYE, round(float(q[1]), 1), round(math.degrees(yaw), 1), round(math.degrees(pit), 1), round(max(30, min(84, fov)))]


# ------------------------------------------------------------------ pictures
def photo(folder, h, n=0, wide=500):
    k = 0
    for name in h[4]:
        try: f = commons.picture(folder, [name, ''], wide)
        except SystemExit: raise
        except Exception: f = None
        if f:
            if k == n: return f, name
            k += 1
    return None, ''


def shots(folder, L):   # our pictures of these houses -> {number: file}, {number: who built it}
    views, who = [], []; Hs = houses()
    for i in L:
        h = Hs[i]; v = camera(h[0], h[1], h[2], h[3])
        if v: views.append('%d:%s' % (i, ','.join(map(str, v)))); who.append((i, '%s,%s' % tuple(tile.bld(h[0], h[1])[0][1])))
    if not views: return {}, {}
    env = dict(os.environ, W=str(W), H=str(H), WHO=';'.join(w for i, w in who)); env.setdefault('PORT', '8971')
    if 'NODE_PATH' not in env: env['NODE_PATH'] = subprocess.run(['npm', 'root', '-g'], capture_output=True, text=True).stdout.strip()
    out = subprocess.run(['node', GAME + '/tests/shot.js', 'q=medium&reach=%s&h=14&bare=1&trees=0&far=0' % os.environ.get('REACH', '160'), folder + '/game_'] + views, env=env, capture_output=True, text=True).stdout; sys.stderr.write('\n'.join(l for l in out.split('\n') if 'ERROR' in l or 'INSIDE' in l or 'timeout' in l) + '\n')
    m = re.search(r'^WHO (.*)$', out, re.M); ids = json.loads(m[1]) if m else []; return {i: '%s/game_%d.jpg' % (folder, i) for i, w in who}, {i: n for (i, w), n in zip(who, ids)}


def fit(f, w, h):
    from PIL import Image
    im = Image.new('RGB', (w, h), (20, 20, 20))
    if f and os.path.exists(f):
        try: p = Image.open(f).convert('RGB'); k = min(w / p.width, h / p.height); p = p.resize((max(1, int(p.width * k)), max(1, int(p.height * k))), Image.LANCZOS); im.paste(p, ((w - p.width) // 2, (h - p.height) // 2))
        except Exception: pass
    return im


def write(d, x, y, t, c=(255, 255, 255), s=13):
    from PIL import ImageFont
    try: f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', s)
    except OSError: f = None
    d.text((x, y), t, fill=c, font=f)


def main(a):
    if not a: raise SystemExit(__doc__)
    Hs = houses(); ok = checked()
    if a[0] == 'list':
        x0, z0, x1, z1 = map(float, a[1:5]); n = 0; FORMS = re.search(r"^FORMS = '([^']*)'", open(GAME + '/tools/city/fixes.py').read(), re.M)[1].split(','); MATS = re.findall(r"^    '([a-z]+):", open(GAME + '/js/city/walls.js').read(), re.M)
        for i, h in enumerate(Hs):
            if x0 <= h[0] < x1 and z0 <= h[1] < z1 and (i not in ok or 'all' in a):
                b = tile.bld(h[0], h[1])[0]; I = b[5]; print('%4d  [%.1f, %.1f]  %3.0f m %2d  %-11s %-13s %-32s %d%s' % (i, b[1][0], b[1][1], h[2], I[6], FORMS[I[0]], MATS[I[1] - 8] if I[1] > 7 else I[1], h[3], len(h[4]), '   ' + ok[i] if i in ok else '')); n += 1
        print(n, 'houses'); return
    if a[0] == 'done':
        with open(HERE + '/checked.txt', 'a', encoding='utf-8') as f: [f.write('%d\t%s\t%s\n' % (int(i), Hs[int(i)][3], t.replace('\t', ' '))) for i, t in zip(a[1::2], a[2::2])]
        return
    folder, out = os.path.abspath(a[1]), a[2]; os.makedirs(folder, exist_ok=True)
    if folder.startswith(os.path.abspath(GAME + '/../..')): raise SystemExit('the folder must lie outside the repo')
    from PIL import Image, ImageDraw
    L = [n for s in a[3:] for n in (range(int(s.split('-')[0]), int(s.split('-')[1]) + 1) if '-' in s else [int(s)])]
    if a[0] == 'house':
        h = Hs[L[0]]; G, who = shots(folder, L[:1]); F = []
        while len(F) < 7:
            f = photo(folder, h, len(F), 960)
            if not f[0]: break
            F.append(f)
        sheet = Image.new('RGB', (4 * 480, 2 * 520), (20, 20, 20)); d = ImageDraw.Draw(sheet)
        for k, (f, n) in enumerate([(G.get(L[0]), 'ours: ' + who.get(L[0], ''))] + F): x, y = k % 4 * 480, k // 4 * 520; sheet.paste(fit(f, 476, 496), (x, y)); write(d, x + 2, y + 499, n[:66], s=12)
        sheet.save(out, quality=88); print(h[3], out); return
    G, who = shots(folder, L); cw, ch, cols = 240, 300, 4; sheet = Image.new('RGB', (cols * (cw * 2 + 8), max(1, (len(L) + cols - 1) // cols) * (ch + 38)), (20, 20, 20)); d = ImageDraw.Draw(sheet)
    for k, i in enumerate(L): x, y = k % cols * (cw * 2 + 8), k // cols * (ch + 38); f, n = photo(folder, Hs[i]); sheet.paste(fit(f, cw, ch), (x, y)); sheet.paste(fit(G.get(i), cw, ch), (x + cw + 2, y)); write(d, x + 2, y + ch + 2, '%d  %s' % (i, Hs[i][3])); write(d, x + 2, y + ch + 18, '%s   %s' % (who.get(i, 'no view'), ('20%s' % re.search(r'20([0-2]\d)', n)[1]) if re.search(r'20([0-2]\d)', n) else ''), (150, 190, 255), 11)
    sheet.save(out, quality=88); print(len(L), 'houses', out)


if __name__ == '__main__': main(sys.argv[1:])
