# Ironwing ships: what paint, sea and weather did to them (runs on numpy arrays inside texbake.bake).
# Every texel comes with its place on the ship, its facing, its zone (kit.py) and its base colour. On those this lays the
# hull plating, weld seams and portholes, a splinter camouflage in greys (the game's tint makes it one side's blue-grey or
# the other's olive), non-skid decks and planking, rust below every scupper and hawse, weed at the waterline, salt on the
# bow and soot round the stacks.
import numpy as np
from texbake import vnoise, fbm, ss, lin, mixc, _hash, _lines, _rivets

def splinter(x, y, z, amount, texel):
    """Two darker tones in big slanting patches that ignore the ship's shape, port and starboard different."""
    q = np.where(x > 0, 0.0, 17.0); e = max(texel, 0.03) / 24
    a = np.mod((y + q) / 41 + z / 26, 1.0); b = np.mod((y - q) / 29 - z / 17 + 0.35, 1.0); c = np.mod((y + q * 2) / 63 - z / 60 + 0.6, 1.0)
    def band(v, lo, hi): return ss(lo - e, lo + e, v) * (1 - ss(hi - e, hi + e, v))
    dark = np.maximum(band(a, 0.05, 0.39) * band(b, 0.05, 0.66), band(c, 0.05, 0.24) * band(b, 0.34, 0.95)); light = (1 - dark) * band(a, 0.62, 0.97) * band(c, 0.45, 0.97) * band(b, 0.25, 0.97)
    return dark * amount, light * amount

def ship_painter(kind, S):
    H, L, D = S['H'], S['L'], S['D']; carrier = kind == 'carrier'; top = np.vectorize(H.top)
    ys = np.linspace(-L / 2, L / 2, 600); tops = np.array([H.top(v) for v in ys], np.float32)
    def paint(P, N, C, ID, AO, E, AOn, texel):
        x, y, z = P[:, 0], P[:, 1], P[:, 2]; nx, ny, nz = N[:, 0], N[:, 1], N[:, 2]
        gx, gy, gz = [np.sqrt(np.maximum(1e-4, 1 - n ** 2)) for n in (nx, ny, nz)]
        Z = {n: ID == 'z_' + n for n in ('hull', 'house', 'steel', 'wood', 'dark', 'gun', 'glass', 'stack', 'canvas', 'rope', 'boat', 'crew', 'pipe', 'plane', 'lamp', 'shutter')}
        hull, house, steel, wood = Z['hull'], Z['house'], Z['steel'], Z['wood']; painted = hull | house | Z['shutter']
        w = max(0.028, texel * 0.75); up = nz > 0.7; wall = np.abs(nz) < 0.5; edge = np.interp(y, ys, tops)
        n1, n2, n3 = fbm(x * 0.09, y * 0.09, z * 0.09, 3, 18), fbm(x * 1.3, y * 1.3, z * 1.3, 4, 5), fbm(x * 5, y * 5, z * 5, 3, 7)
        col = C.copy(); h = np.zeros_like(x); rough = np.full_like(x, 0.64); metal = np.full_like(x, 0.12)
        side = hull & (z > -0.7)
        # camouflage first: everything else dirties it
        if S['camo']:
            m = (painted & wall & (z > 0.95) | Z['stack'] * False) * S['camo']; dk, lt = splinter(x, y, z, m, texel)
            col = mixc(col, col * np.array([0.44, 0.47, 0.52], np.float32), dk); col = mixc(col, np.minimum(1, col * 1.38 + 0.02), lt * 0.9)
        # the hull: strakes, staggered butts, a row or two of portholes, the odd replaced plate
        st = np.floor((z - 0.4) / 2.2); by = y + np.mod(st, 2) * 3.4
        dS, dB = _lines(z, 2.2, 0.4, gz), _lines(by, 6.8, 1.0, gy); weld = side * (1 - np.clip(np.minimum(dS, dB) / w, 0, 1))
        cells = vnoise(st * 2.3, np.floor((by - 1) / 6.8) * 1.9, x * 0 + (x > 0) * 7, 19)
        col *= np.where(side, 0.93 + 0.14 * cells, 1.0)[:, None]
        # between the frames the plating is pushed in a little by the sea: seen when the sun runs along her side
        h += side * wall * 0.1 * (np.cos(y * 2 * np.pi / 1.7) * 0.5 + 0.5) * (0.5 + n1)
        port = np.zeros_like(x); rust = np.zeros_like(x)
        rows = [(edge - 2.5, 2.8, 0.5)] + ([(edge - 5.0, 3.6, 0.3)] if D > 8.6 or carrier else [])
        for i, (pz, sp, off) in enumerate(rows):
            on = side & (np.abs(y) < L * 0.4) & (np.abs(y + 2) > (3 if i == 0 else 14)); k = np.round((y - off) / sp); d = np.hypot(y - off - k * sp, z - pz)
            keep = _hash(k, k * 0 + i, k * 0, 77) < 0.86; port = np.maximum(port, on * keep * (1 - ss(0.17, 0.17 + texel, d))); h += on * keep * (1 - ss(0.05, 0.1, np.abs(d - 0.27))) * 0.8
        def streaks(mask, spacing, off, z0, lmin, lmax, wid, seed, amount):
            k = np.round((y - off) / spacing); yk = k * spacing + off + (_hash(k, k * 0 + 3, k * 0, seed) - 0.5) * spacing * 0.6
            ln = lmin + (lmax - lmin) * _hash(k, k * 0 + 7, k * 0, seed + 1); on = _hash(k, k * 0 + 11, k * 0, seed + 2) < amount; dz = z0 - z
            s = mask * on * (dz > 0) * (dz < ln) * np.clip(1 - np.abs(y - yk + 0.12 * (vnoise(z * 1.3, k, k * 0, seed + 4) - 0.5)) / (wid + 0.02 * dz), 0, 1) * (1 - np.clip(dz / ln, 0, 1)) ** 0.8
            return s * np.clip(0.3 + 1.3 * vnoise(y * 5, z * 0.4, x * 0.1, seed + 9), 0, 1)
        rust = np.maximum(rust, streaks(side, 2.8, 0.5, edge - 2.7, 0.8, 3.4, 0.08, 21, 0.35)); rust = np.maximum(rust, streaks(side, 5.3, 2.0, edge - 0.1, 1.2, 5.5, 0.12, 31, 0.6))
        ha = -L * 0.424; rust = np.maximum(rust, streaks(side & (np.abs(y - ha) < 2.0), 9.0, ha, edge - 2.6, 4.0, 8.0, 0.3, 41, 1.0))
        # deckhouses: panel seams, streaks from the roof edge, chipped corners
        long_ = np.abs(nx) > np.abs(ny); dI = np.minimum(_lines(z, 2.5, 0.2, gz), np.where(long_, _lines(y, 2.4, 0.5, gy), _lines(x, 2.4, 0.5, gx)))
        seam = house * wall * (1 - np.clip(dI / w, 0, 1)); u = np.where(long_, y, x)
        drip = ss(0.52, 0.86, vnoise(u * 3.2, z * 0.12, st * 0 + 4, 51)) * house * wall
        chips = painted * ss(0.35, 0.75, E) * ss(0.5, 0.7, n3)
        rust = np.clip(np.maximum(np.maximum(rust, chips * 0.75), house * wall * ss(0.72, 0.92, vnoise(u * 2.1, z * 0.22, st * 0 + 9, 52)) * 0.45), 0, 1)
        # steel decks: dark non-skid paint in bays, worn to bright metal where people walk; wooden decks: planks and pitch
        bay = np.floor(y / 4.6) + np.floor(x / 3.1) * 7; col *= np.where(steel, 0.9 + 0.2 * _hash(bay, bay * 0, bay * 0, 61), 1.0)[:, None]
        dk = np.minimum(_lines(y, 4.6, 0, gy), _lines(x, 3.1, 0, gx)); seamd = steel * up * (1 - np.clip(dk / w, 0, 1))
        col = mixc(col, col * 1.45, steel * ss(0.5, 0.75, fbm(x * 0.5, y * 0.16, z, 4, 62)) * 0.5); col = mixc(col, col * 0.62, (steel | (house & up)) * ss(0.55, 0.8, fbm(x * 0.4 + 9, y * 0.4, z, 4, 63)) * 0.55)
        rust = np.maximum(rust, steel * up * ss(0.66, 0.84, fbm(x * 0.8, y * 0.8, z, 4, 64)) * 0.45)
        pw = 0.2; pi = np.floor(x / pw); fx = np.abs(np.mod(x, pw) - pw / 2); caulk = wood * up * np.clip(1 - (pw / 2 - fx) / max(0.02, texel * 0.6), 0, 1)
        butt = np.abs(np.mod(y + _hash(pi, pi * 0, pi * 0, 65) * 7, 7) - 3.5); caulk = np.maximum(caulk, wood * up * (butt < max(0.025, texel * 0.6)))
        col = mixc(col, col * (0.72 + 0.56 * _hash(pi, np.floor((y + _hash(pi, pi * 0, pi * 0, 65) * 7) / 7), pi * 0, 66))[:, None], wood * up * 0.8); col = mixc(col, col * 0.45, caulk * 0.75)
        # hangar shutters, canvas, nets, oil and water on pipes
        slat = Z['shutter'] * (np.abs(np.mod(z, 0.24) - 0.12) < 0.035); col = mixc(col, col * 0.6, slat); h += Z['shutter'] * np.cos(z * 2 * np.pi / 0.24) * 0.5
        fold = Z['canvas'] * vnoise(x * 3, y * 6, z * 3, 71); col *= (1 - 0.35 * fold)[:, None]; h += fold * 0.8
        # waterline: boot topping, weed, a scum line; salt thrown over the bow; soot from the stacks
        wl = side & (z > 0.9) & (z < 2.8); grime = wl * (1 - np.clip((z - 0.9) / 1.9, 0, 1)) ** 1.6 * np.clip(0.45 + 1.1 * (fbm(y * 0.35, z * 1.5, x * 0.1, 3, 13) - 0.3), 0, 1)
        boot = hull & (z < 0.97); col = mixc(col, lin('#3f4a38'), boot * (z > -1.2) * ss(0.42, 0.75, fbm(y * 0.7, z * 1.2, x * 0.2, 4, 15)) * 0.6)
        bow = np.clip(1 - (y + L / 2) / (L * 0.26), 0, 1); salt = (side | house) * bow * ss(0.5, 0.82, fbm(y * 0.5, z * 0.8, x * 0.3, 4, 14)) * 0.5
        soot = np.zeros_like(x)
        for (fx_, fy, rx, ry, fz) in S['stacks']:
            d = np.hypot((x - fx_) / (rx + 1.4), (y - fy - 1.5) / (ry + 3.5)); soot = np.maximum(soot, painted * (d < 1.6) * np.clip(1.6 - d, 0, 1) * np.clip((z - fz + 3.6) / 4.5, 0, 1) * (0.35 + 0.9 * vnoise(np.arctan2(y - fy, x - fx_) * 4, z * 0.4, x * 0, 16)))
            soot = np.maximum(soot, (painted | steel) * up * (np.abs(x - fx_) < rx + 3) * (y > fy) * (y < fy + 26) * np.clip(1 - (y - fy) / 26, 0, 1) * ss(0.35, 0.7, n2) * 0.45)
        vert = ss(0.42, 0.85, fbm(y * 0.9 + x * 0.9, z * 0.06, x * 0.05, 3, 17)) * wall
        col *= (0.92 + 0.16 * n1)[:, None]; col = mixc(col, col * 0.8, vert * painted * 0.7); col = mixc(col, col * 0.66, drip * 0.6)
        col = mixc(col, col * 0.55, ss(0.45, 0.95, 1 - AOn) * 0.7); col = mixc(col, col * 0.72, np.maximum(weld * 0.7, np.maximum(seam, seamd) * 0.8))
        edgewear = ss(0.4, 0.8, E) * (painted | steel | Z['dark'] | Z['gun']); col = mixc(col, np.minimum(1, col * 1.5 + 0.02), edgewear * 0.4)
        col = mixc(col, lin('#3a4034'), grime * 0.6); col = mixc(col, lin('#c4c7c4'), np.clip(salt, 0, 1)); col = mixc(col, lin('#6b412a'), rust * 0.72); col = mixc(col, lin('#101316'), port); col = mixc(col, lin('#1a1918'), np.clip(soot, 0, 1) * 0.85)
        col *= (0.62 + 0.38 * AO)[:, None]
        rough = np.where(steel, 0.8, np.where(wood, 0.78, np.where(Z['canvas'] | Z['rope'] | Z['crew'], 0.92, rough))); rough = np.where(Z['dark'] | Z['gun'], 0.42, rough); metal = np.where(Z['dark'], 0.45, np.where(Z['gun'], 0.65, metal)); metal = np.where(Z['canvas'] | Z['rope'] | Z['crew'] | wood, 0.0, metal)
        rough = np.where(Z['glass'] | (port > 0.5), 0.12, np.where(Z['lamp'], 0.18, np.where(boot, 0.5, rough))); metal = np.where(Z['glass'], 0.6, metal)
        rough = rough + rust * (0.92 - rough) + np.clip(soot, 0, 1) * (0.9 - rough) + (n2 - 0.5) * 0.16; metal = metal * (1 - rust * 0.8)
        h += weld * 0.7 - seam * 0.8 - seamd * 0.4 - port * 1.2 - caulk * 0.6 - rust * 0.1 - chips * 0.25 + steel * up * (n3 - 0.5) * 0.35
        return dict(alb=np.clip(col, 0, 1), rough=np.clip(rough, 0.05, 1), metal=np.clip(metal, 0, 1), height=h * 0.9, ao=np.clip(0.35 + 0.65 * AO, 0, 1))
    return paint
