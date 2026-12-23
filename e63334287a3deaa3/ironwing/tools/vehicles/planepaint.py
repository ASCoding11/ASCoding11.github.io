# Ironwing aircraft paint: the camouflage, bands and chevrons (livery) and everything that has happened to them since
# (air_painter: panel lines, rivets, hatches, chips, exhaust and gun soot, oil, fuel stains, faded tops, worn walkways).
# Both are worked out per texel from where the texel is on the aircraft and which zone (material `z_<zone>`) it belongs
# to, so edges are as sharp as the texture and nothing depends on how the mesh is cut up. The far copy, which carries no
# texture, is coloured by the same livery, one colour per face (recolour).
import math
import numpy as np
from texbake import fbm, vnoise, ss, lin, mixc, _hash

PAINTED = ('fus', 'cowl', 'nac', 'pod', 'wing', 'tail', 'fin', 'door', 'bay', 'frame', 'tank')
def isin(z, names):
    m = np.zeros(len(z), bool)
    for n in names: m |= (z == n)
    return m

def section(st, x):
    """Chord, leading edge, chord-plane height at span x, from the planform's stations."""
    X = np.array([s[0] for s in st]); o = np.argsort(X); g = lambda k: np.interp(x, X[o], np.array([s[k] for s in st])[o]).astype(np.float32)
    return g(1), g(2), g(3)

def livery(T, S):
    """fn(P, N, zone, texel) -> linear colour of clean paint and how much of it is a marking (bands, chevrons)."""
    ours = T['scheme'] == 'blue'; Z = T['zones']; W = T['wing']; seed = sum(ord(c) for c in T['scheme']) + len(T['fus']) * 7
    top, bot, mark = lin(S['top']), lin(S['bot']), lin(S['mark']); top2 = lin(S.get('top2', S['top']))
    def fn(P, N, zone, texel=0.01):
        x, y, z = P[:, 0], P[:, 1], P[:, 2]; ax = np.abs(x); nz = N[:, 2]; nx = np.abs(N[:, 0]); aa = lambda d: np.clip(d / max(texel * 1.3, 0.003) + 0.5, 0, 1)
        fl = isin(zone, ('fus', 'cowl', 'frame', 'bay')); wg = isin(zone, ('wing', 'tail')); nac = zone == 'nac'
        zc = np.zeros_like(x)
        if 'nac' in Z: zc = np.where(nac, Z['nac'][1] + 0.05, zc)
        if 'pods' in Z: zc = np.where(zone == 'pod', Z['pods'] + 0.02, zc)
        wob = 0.09 * np.sin(y * 1.15 + 0.7) + 0.05 * np.sin(y * 2.7) + 0.16 * (fbm(y * 0.7, x * 0.2, z * 0 + seed, 3, seed) - 0.5)
        soft = 0.09 if ours else 0.05      # sprayed edges
        spl = zc - (0.08 if ours else 0.02) + wob * (0.35 if ours else 1.0)
        t = ss(-soft, soft, z - spl)
        t = np.where(wg, ss(-0.12, 0.12, nz), t); t = np.where(zone == 'fin', 1.0, t); t = np.where(isin(zone, ('door', 'bay', 'tank')), 0.0, t); t = np.where((zone == 'pod') & (ax < 0.01), 0.0, t)
        # two greens (or green and earth) in long soft waves over the top; ours is one sea blue, a shade deeper along the spine
        v = 0.5 * (fbm(x * 0.33 + 3, y * 0.42, z * 0.3, 2, seed + 1) - 0.5) * 2 + 0.32 * np.sin(y * 0.95 + x * 0.55 + 1.2 * np.sin(x * 0.5 + 1))
        k2 = ss(-0.035, 0.035, v - 0.05) if not ours else 0.0 * x
        up = mixc(np.broadcast_to(top, P.shape), top2, k2)
        # soft mottles of the top colour down the sides of theirs
        c = mixc(np.broadcast_to(bot, P.shape), up, t)
        if not ours:
            mo = ss(0.56, 0.66, fbm(x * 2.2, y * 2.4, z * 2.4, 3, seed + 5)) * ss(0.62, 0.1, spl - z) * (z < spl) * isin(zone, ('fus', 'cowl', 'nac', 'pod')) * 0.75
            c = mixc(c, np.broadcast_to(top, P.shape), mo)
        m = np.zeros_like(x)
        if T.get('band'): b0, b1 = T['band']; m = np.maximum(m, aa(y - b0) * aa(b1 - y) * isin(zone, ('fus',)))
        if T.get('wingtip'): m = np.maximum(m, aa(ax - T['wingtip']) * (zone == 'wing'))
        for (cy, cz, cs, side) in T.get('chev') or ():
            u, w = ((y - cy) / cs, (z - cz) / cs) if side == 'fus' else ((ax - cy) / cs, (-y - cz) / cs); tp = 0.35 - np.abs(u) * 0.95; k = cs / 1.38
            q = aa((tp - w) * k) * aa((w - tp + 0.32) * k) * aa((0.6 - np.abs(u)) * cs)
            m = np.maximum(m, q * ((fl & (nx > 0.35)) if side == 'fus' else ((zone == 'wing') & (nz > 0.2))))
        if T.get('tanks'): m = np.maximum(m, aa(Z['tank'] - 1.0 - y) * (zone == 'tank'))
        if T['engine'] in ('radial', 'twin'):      # the front ring of a cowling: yellow on ours, dark on theirs
            cy = T['cowl'][0] if T['engine'] == 'radial' else -3.95; ring = aa(cy + 0.2 - y) * (zone == 'cowl')
            c = mixc(c, lin(S['spin'] if ours else '#2c2d2e'), ring)
        return mixc(c, mark, m), m
    return fn

def recolour(T, S, objs):
    """Paint every painted zone of these objects by the livery, a colour per face, into 'Col'."""
    f = livery(T, S)
    for o in objs:
        me = o.data; n = len(me.polygons)
        if not n: continue
        M = np.array(o.matrix_world); C = np.empty(n * 3, np.float32); N = np.empty(n * 3, np.float32); I = np.empty(n, np.int32)
        me.polygons.foreach_get('center', C); me.polygons.foreach_get('normal', N); me.polygons.foreach_get('material_index', I)
        P = C.reshape(-1, 3) @ M[:3, :3].T.astype(np.float32) + M[:3, 3].astype(np.float32); N = N.reshape(-1, 3) @ M[:3, :3].T.astype(np.float32)
        names = np.array([s.material.name.split('.')[0].replace('z_', '') for s in o.material_slots]); z = names[I]; pm = isin(z, PAINTED)
        if not pm.any(): continue
        col, _ = f(P.astype(np.float32), N.astype(np.float32), z, 0.05)
        a = me.color_attributes['Col']; v = np.empty(len(me.loops) * 4, np.float32); a.data.foreach_get('color', v); v = v.reshape(-1, 4)
        ls = np.empty(n, np.int32); lt = np.empty(n, np.int32); me.polygons.foreach_get('loop_start', ls); me.polygons.foreach_get('loop_total', lt)
        face = np.repeat(np.arange(n), lt); order = np.concatenate([np.arange(s, s + t) for s, t in zip(ls, lt)]) if n else []
        k = pm[face]; v[order[k], :3] = col[face[k]]; a.data.foreach_set('color', v.ravel())

# roughness, metal and how readily each zone chips to bare metal
ZONES = {'fus': (0.5, 0.12, 1), 'cowl': (0.47, 0.14, 1.2), 'nac': (0.5, 0.12, 1), 'pod': (0.48, 0.14, 1), 'wing': (0.52, 0.12, 1), 'tail': (0.54, 0.12, 0.9), 'fin': (0.54, 0.12, 0.8), 'door': (0.5, 0.14, 1.2), 'bay': (0.52, 0.12, 1),
         'frame': (0.5, 0.2, 1.4), 'tank': (0.42, 0.2, 1), 'ring': (0.42, 0.2, 0.62), 'spin': (0.42, 0.16, 0.7), 'prop': (0.5, 0.25, 0.6), 'leg': (0.42, 0.3, 0.7), 'mark': (0.6, 0, 0), 'mark2': (0.5, 0.1, 1), 'red': (0.55, 0.1, 1.2),
         'chrome': (0.16, 1, 0), 'steel': (0.38, 0.85, 0), 'case': (0.5, 0.7, 0), 'fins': (0.55, 0.7, 0), 'burnt': (0.62, 0.75, 0), 'soot': (0.95, 0, 0), 'gun': (0.36, 0.75, 0), 'tyre': (0.86, 0, 0), 'rubber': (0.8, 0, 0), 'wire': (0.6, 0.4, 0),
         'inner': (0.66, 0.08, 0.5), 'dial': (0.2, 0.1, 0), 'lens': (0.08, 0.3, 0), 'lamp': (0.12, 0, 0), 'leather': (0.6, 0, 0), 'cloth': (0.92, 0, 0), 'vest': (0.8, 0, 0), 'web': (0.9, 0, 0), 'skin': (0.62, 0, 0), 'bomb': (0.56, 0.2, 1), 'torp': (0.42, 0.35, 1)}

def air_painter(T, S):
    lv = livery(T, S); Z = T['zones']; W = T['wing']; ours = T['scheme'] == 'blue'; twin = T['engine'] == 'twin'; k0 = 1.7 if twin else 1.0
    def fn(P, N, C, ID, AO, E, AOn, texel):
        zone = np.array([str(i).replace('z_', '') for i in np.unique(ID)]); un, inv = np.unique(ID, return_inverse=True); zone = zone[inv]
        x, y, z = P[:, 0], P[:, 1], P[:, 2]; ax = np.abs(x); nx, ny, nz = N[:, 0], N[:, 1], N[:, 2]; one = np.ones_like(x)
        gx, gy, gz = np.sqrt(np.clip(1 - nx ** 2, 0.04, 1)), np.sqrt(np.clip(1 - ny ** 2, 0.04, 1)), np.sqrt(np.clip(1 - nz ** 2, 0.04, 1))
        painted = isin(zone, PAINTED); P3 = [ZONES.get(n, (0.6, 0.1, 0)) for n in un_names(un)]; R0 = np.array([p[0] for p in P3], np.float32)[inv]; M0 = np.array([p[1] for p in P3], np.float32)[inv]; CH = np.array([p[2] for p in P3], np.float32)[inv]
        fus, cowl, nac, pod, wing, tail, fin = [zone == n for n in ('fus', 'cowl', 'nac', 'pod', 'wing', 'tail', 'fin')]; tube_ = fus | cowl | nac | pod | (zone == 'bay')
        ch, le, zp = section(Z['full'], ax); fw = np.where(wing, (y - le) / ch, 0); ct, lt, _ = section(Z['tail'], ax); ft = np.where(tail, (y - lt) / ct, 0); cf, lf, _ = section(Z['fin'], z); ff = np.where(fin, (y - lf) / cf, 0)
        clean, mk = lv(P, N, zone, texel); col = np.where(painted[:, None], clean, C)
        # ---- seams: distance (m) to the nearest panel line, and where along it the rivets go
        w = max(0.005, texel * 1.15); D = np.full(len(x), 9.0, np.float32); A = np.zeros(len(x), np.float32); H = np.full(len(x), 9.0, np.float32)
        def seam(mask, d, along, hinge=False):
            nonlocal D, A, H
            if hinge: H = np.where(mask & (d < H), d, H); return
            m = mask & (d < D); D[m] = d[m]; A[m] = along[m]
        per = lambda c, sp, off: np.abs(np.mod(c - off + sp / 2, sp) - sp / 2)
        cx, cz = np.zeros_like(x), np.zeros_like(x)
        if 'nac' in Z: cx = np.where(nac | (cowl & twin), Z['nac'][0] * np.sign(x), cx); cz = np.where(nac | (cowl & twin), Z['nac'][1], cz)
        if 'pods' in Z: cx = np.where(pod, T['pods'] * np.sign(x), cx); cz = np.where(pod, Z['pods'], cz)
        a = np.arctan2(z - cz, x - cx); r = np.hypot(x - cx, z - cz); arc = a * r
        seam(fus | (zone == 'bay'), per(y, 0.62 * k0, 0.21) / gy, arc); seam(nac | pod, per(y, 0.7, 0.1) / gy, arc)
        for q in (22, 58, 90, 122, 158, 200, 236, 270, 304, 340): seam(fus | nac, np.abs(np.angle(np.exp(1j * (a - math.radians(q))))).astype(np.float32) * r, y)
        for q in (0, 60, 120, 180, 240, 300): seam(pod | cowl, np.abs(np.angle(np.exp(1j * (a - math.radians(q + 18))))).astype(np.float32) * r, y)
        if T['engine'] == 'radial':
            for q in (0.24, 0.68): seam(cowl, np.abs(y - T['cowl'][0] - q) / gy, arc)
        if twin: seam(cowl, np.abs(y + 3.95 - 0.26) / gy, arc); seam(cowl, np.abs(y + 3.95 - 0.7) / gy, arc)
        seam(wing, per(ax, 0.5 * k0, W['x0'] + 0.08) / gx, y)
        for f in (0.13, 0.33, 0.55): seam(wing, np.abs(fw - f) * ch / gy, ax)
        seam(tail, per(ax, 0.42 * k0, 0.2) / gx, y); seam(fin, per(z, 0.42 * k0, 0.3) / gz, y)
        for f in (0.16, 0.38): seam(tail, np.abs(ft - f) * ct / gy, ax); seam(fin, np.abs(ff - f) * cf / gy, z)
        # hinge lines and the outlines of ailerons, flaps, elevators and rudder on the types whose surfaces do not move
        rib = np.zeros_like(x); FAB = np.zeros(len(x), bool)
        def surface(mask, s, f, c, s0, s1, f0):
            ins = mask & (s > s0) & (s < s1) & (f > f0); seam(mask & (s > s0) & (s < s1), np.abs(f - f0) * c, s, True)
            for e in (s0, s1): seam(mask & (f > f0), np.abs(s - e), y, True)
            nonlocal rib, FAB; FAB = FAB | ins; rib = np.where(ins, 1 - np.clip(per(s, 0.26 * k0, 0.0) / 0.03, 0, 1), rib)
        for (s0, s1, f0) in Z['surf']: surface(wing, ax, fw, ch, s0, s1, f0)
        surface(tail, ax, ft, ct, 0.24, T['tail']['x1'] - 0.1, 0.6); surface(fin, z, ff, cf, T['fin']['z0'] + 0.12, T['fin']['z0'] + T['fin']['h'] * 0.96, 0.6)
        # hatches: gun bays in the wing tops, inspection doors along the body, the wheel wells' doors under the wing
        def hatch(mask, u, v, cu, cv, hu, hv, rr=0.03):
            du, dv = np.abs(u - cu) - hu + rr, np.abs(v - cv) - hv + rr; sd = np.hypot(np.maximum(du, 0), np.maximum(dv, 0)) + np.minimum(np.maximum(du, dv), 0) - rr
            seam(mask, np.abs(sd), u + v)
        side = tube_ & (np.abs(nx) > 0.5)
        for (cy, czz, hy, hz) in ((1.55, 0.2, 0.3, 0.2), (-2.35, -0.02, 0.24, 0.17), (2.95, -0.1, 0.19, 0.13), (0.55, -0.35, 0.16, 0.2)): hatch(side & fus, y, z, cy * k0, czz, hy, hz)
        for (gx_, gy_, _) in T['guns']:
            if gx_ > 0.5: hatch(wing & (nz > 0), ax, y, gx_ + 0.02, gy_ + 1.12, 0.2, 0.34); hatch(wing & (nz > 0), ax, y, gx_ + 0.5, gy_ + 1.1, 0.24, 0.17)
        for (sx, f, hx, hy) in ((0.38, 0.45, 0.28, 0.2), (0.72, 0.42, 0.22, 0.16)): s = W['x0'] + (W['x1'] - W['x0']) * sx; hatch(wing & (nz < 0), ax, fw * ch, s, f * float(np.interp(s, [q[0] for q in Z['full']], [q[1] for q in Z['full']])), hx, hy, 0.12)
        g = T.get('gear')
        if g and T['engine'] != 'twin':
            rw = 0.42; hatch(wing & (nz < 0), ax, y, g[0] - (g[0] - 0.62) / 2, g[1], (g[0] - 0.3) / 2, 0.2, 0.08); seam(wing & (nz < 0), np.abs(np.hypot(ax - 0.75, y - g[1]) - rw), ax + y)
        # fuel and oil caps, tie-down rings
        cap = np.zeros_like(x)
        for (m, u, v, cu, cv, rr) in ((wing & (nz > 0), ax, fw * ch, W['x0'] + 0.75 * k0, 0.42 * W['c0'], 0.065), (fus & (nz > 0.3), x, y, 0.22, T['fus'][3][0] - 0.35, 0.06)): d = np.hypot(u - cu, v - cv); seam(m, np.abs(d - rr), u + v); cap = np.maximum(cap, m * (1 - ss(rr * 0.8, rr, d)))
        dr = zone == 'door'; seam(dr, per(z, 0.34 * k0, 0.1) / gz, y)
        groove = 1 - np.clip(D / w, 0, 1); hinge = 1 - np.clip(H / max(0.012, texel * 1.4), 0, 1)
        rp = max(0.04, texel * 5.5); rr = max(0.004, texel * 0.8); band = 1 - np.clip(np.abs(D - max(0.018, texel * 2.4)) / rr, 0, 1)
        riv = band * ss(1 - rr * 2.4 / rp, 1.0, np.abs(np.mod(A, rp) - rp / 2) / (rp / 2)) * painted * (D < 0.09)
        # ---- wear
        nlo = fbm(x * 1.1 / k0, y * 1.1 / k0, z * 1.1 / k0, 3, 1); nmid = fbm(x * 4, y * 4, z * 4, 3, 21); chipn = fbm(x * 38, y * 38, z * 38, 3, 2)
        pid = vnoise(np.floor((np.where(wing | tail, ax, y) - 0.21) / (0.5 * k0)) * 3.1, np.floor(np.where(wing, fw * 6, a * 3)) * 1.7, np.sign(x) * 5 + 9, 5)
        lead = (wing & (fw < 0.035)) | (tail & (ft < 0.05)) | (fin & (ff < 0.05)) | (cowl & (ny < -0.55)) | ((zone == 'ring') & (ny < -0.2))
        walk = wing & (nz > 0.5) & (fw > 0.06) & (fw < 0.72) & (ax > W['x0'] + 0.04) & (ax < W['x0'] + 0.5 * k0)
        foot = wing & (nz > 0.5) & (fw < 0.75) & (ax < W['x0'] + 1.25 * k0)
        chip = np.clip(ss(0.25, 0.75, E) * ss(0.54, 0.7, chipn) * 0.85 + lead * ss(0.6, 0.73, chipn) * 0.8 + foot * ss(0.66, 0.78, fbm(x * 44, y * 44, z * 44, 3, 3)) * 0.7 + ss(0.5, 1, 1 - np.clip(D / 0.03, 0, 1)) * ss(0.64, 0.76, chipn) * 0.7, 0, 1) * (CH > 0) * np.minimum(CH, 1.2); chip = np.clip(chip, 0, 1)
        bare = ss(0.5, 0.8, chip) * (zone != 'inner')
        soot = np.zeros_like(x); plumes = []
        if T['engine'] == 'radial': plumes = [(fus | wing, T['cowl'][0] + T['cowl'][2] + 0.1, -0.36, 3.4, 0.13, None)]
        elif T['engine'] == 'inline': plumes = [(fus, -3.9, 0.24, 4.2, 0.1, None)]
        elif twin: plumes = [(nac | wing, -2.75, Z['nac'][1] - 0.42, 3.6, 0.18, Z['nac'][0])]
        for (m, ys, zs, ln, hh, xc) in plumes:
            t = (y - ys) / ln; h = hh + np.clip(t, 0, 1) * 0.34; zc = zs + 0.06 * t
            pl = np.clip(1 - np.abs(z - zc) / h, 0, 1) ** 0.8 * (t > -0.02) * (t < 1) * (1 - np.clip(t, 0, 1)) ** 1.3 * m * (ax > 0.2)
            soot = np.maximum(soot, np.clip(pl * (0.6 + 1.1 * (fbm(x * 3, y * 0.8, z * 13, 3, 4) - 0.42)) * 1.7, 0, 1))
        for (gx_, gy_, _) in T['guns']:
            if gx_ > 0.5: t = (y - gy_ - 0.05) / 1.3; soot = np.maximum(soot, np.clip(1 - np.abs(ax - gx_) / (0.07 + np.clip(t, 0, 1) * 0.12), 0, 1) * (t > -0.2) * (t < 1) * (1 - np.clip(t, 0, 1)) * wing * 0.75)
        run = np.where(wing, ax * 5, np.where(fin, z * 5, a * 5)); streak = fbm(run * 1.6, y * 0.5, np.sign(x) * 3 + z * 0.2, 4, 7)
        under = (nz < -0.3) & tube_; oil = under * ss(0.54, 0.74, fbm(x * 12, y * 0.6, z * 3, 3, 6)) * np.clip(1 - (y - T['fus'][0][0]) / 7.5, 0, 1) * 0.8
        # dirt trailing back from seams and hinges, and dust and salt faded over the tops
        trail = np.zeros_like(x); d2 = np.where(wing, np.mod(fw * ch - 0.33 * ch, 0.7), np.mod(y - 0.21, 0.62 * k0)); trail = np.clip(1 - d2 / 0.22, 0, 1) * ss(0.45, 0.75, fbm(run * 4, y * 0.3, z * 0, 3, 9)) * (wing | tube_)
        top = np.clip(nz, 0, 1) * painted
        # ---- colour
        col = col * (0.92 + 0.16 * nlo)[:, None] * np.where(painted, 0.93 + 0.14 * pid, 1)[:, None]
        grey = col.mean(axis=1, keepdims=True); fade = (0.24 * top * ss(0.3, 0.7, nmid * 0.5 + nlo * 0.5))[:, None]; col = col * (1 - fade) + (grey * 0.8 + 0.035) * fade
        col = col * (1 - 0.2 * ss(0.48, 0.78, streak) * painted)[:, None]; col = mixc(col, col * 0.62, trail * 0.5 * painted)
        col = mixc(col, np.broadcast_to(lin('#23272b'), col.shape), walk * (0.55 + 0.35 * ss(0.35, 0.6, nmid)))
        col = mixc(col, col * 0.5, ss(0.45, 0.95, 1 - AOn) * 0.8)
        col = mixc(col, col * 0.4, np.maximum(groove * 0.8, hinge)); col = mixc(col, np.broadcast_to(lin('#8d3a2c'), col.shape) if ours else col * 0.7, cap * 0.7)
        col = mixc(col, np.broadcast_to(lin('#7f8a5c' if ours else '#8d7e62'), col.shape), chip * (1 - bare) * (CH > 0)); col = mixc(col, np.broadcast_to(lin('#969b9e'), col.shape), bare * 0.9)
        col = mixc(col, np.broadcast_to(lin('#1c1a18'), col.shape), np.clip(soot, 0, 1) * 0.88); col = mixc(col, np.broadcast_to(lin('#2c2418'), col.shape), oil * 0.55); col = mixc(col, np.minimum(col * 1.35, 1), riv * 0.5)
        # hot metal: straw, then blue, then grey toward the mouth; tyres go dusty on the tread; brass and dust on the rest
        bt = zone == 'burnt'; hn = fbm(x * 7, y * 5, z * 7, 3, 31); col = np.where(bt[:, None], mixc(mixc(col, np.broadcast_to(lin('#6d5138'), col.shape), ss(0.4, 0.6, hn)), np.broadcast_to(lin('#4a5060'), col.shape), ss(0.55, 0.72, fbm(x * 5, y * 4, z * 5, 2, 32)) * 0.6), col)
        ty = zone == 'tyre'; col = np.where(ty[:, None], col * (0.85 + 0.6 * ss(0.4, 0.7, nmid))[:, None] + 0.006, col)
        col = col * (0.72 + 0.28 * AO)[:, None]
        # ---- surface
        rough = R0 + painted * (0.12 * (nlo - 0.5) + 0.08 * top + 0.12 * (nmid - 0.5)); rough = rough + walk * (0.88 - rough); rough = np.where(FAB & painted, rough + 0.12, rough)
        rough = rough * (1 - bare) + (0.3 + 0.15 * chipn) * bare; rough = rough + np.clip(soot, 0, 1) * (0.86 - rough) + oil * (0.25 - rough) * 0.8
        metal = M0 * (1 - bare) + 0.95 * bare; metal = metal * (1 - np.clip(soot, 0, 1) * 0.8)
        # skin that has worked loose between its frames: a slight quilting that breaks up the reflections
        qu = np.where(tube_, np.cos((y - 0.21) / (0.62 * k0) * 2 * np.pi) * np.cos(a * 9), np.where(wing, np.cos((ax - W['x0'] - 0.08) / (0.5 * k0) * 2 * np.pi) * np.cos(fw * 4.7 * 2 * np.pi), 0)) * painted * ~FAB
        height = -groove * 0.6 - hinge * 1.4 + riv * 0.42 - bare * 0.22 - chip * 0.06 + rib * 0.5 + (0.035 / max(texel, 0.003)) * 0.10 * qu + 0.35 * (nmid - 0.5) * isin(zone, ('cloth', 'vest', 'leather'))
        occ = np.clip(0.3 + 0.7 * AO, 0, 1) * (1 - 0.3 * np.maximum(groove, hinge))
        return dict(alb=np.clip(col, 0, 1), rough=np.clip(rough, 0.05, 1), metal=np.clip(metal, 0, 1), height=height, ao=occ)
    return fn

def un_names(un):
    return [str(i).replace('z_', '') for i in un]
