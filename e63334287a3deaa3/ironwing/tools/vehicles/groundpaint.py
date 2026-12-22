# Ironwing ground structures: what sun, rain, soot and boots did to them (numpy, called from texbake.bake).
# The ten structures are baked side by side, STEP metres apart; a texel's structure is read from its place. Zones come from kit.py.
import numpy as np
from texbake import vnoise, fbm, ss, lin, mixc, _hash, _lines

def ground_painter(kinds, step):
    def paint(P, N, C, ID, AO, E, AOn, texel):
        gx_ = P[:, 0]; which = np.clip(np.rint(gx_ / step), 0, len(kinds) - 1).astype(int); x, y, z = gx_ - which * step, P[:, 1], P[:, 2]; nx, ny, nz = N[:, 0], N[:, 1], N[:, 2]; is_ = lambda n: which == kinds.index(n)
        gz = np.sqrt(np.maximum(1e-4, 1 - nz ** 2)); Z = {n: ID == 'z_' + n for n in ('conc', 'corr', 'plank', 'canvas', 'earth', 'bag', 'paint', 'dark', 'glass', 'crew', 'char', 'wood', 'tank', 'pipe', 'gun', 'rope', 'target')}
        n1, n2, n3 = fbm(x * 0.16 + which * 9, y * 0.16, z * 0.16, 4, 3), fbm(x * 1.4, y * 1.4, z * 1.4 + which, 4, 5), fbm(x * 7, y * 7, z * 7, 3, 7); up, wall = nz > 0.6, np.abs(nz) < 0.6; t = max(0.03, texel)
        along = np.where(np.abs(nx) > np.abs(ny), y, x)      # the level direction across a wall
        col = C.copy(); h = np.zeros_like(x); rough = np.full_like(x, 0.72); metal = np.full_like(x, 0.08); rust = np.zeros_like(x)
        # corrugated iron: ridges, sheet joints, nail rows, rust from the joints down; the hangar's roof is camouflaged
        co = Z['corr']; hg = is_('hangar') & co; ridge = np.where(hg & (np.abs(ny) < 0.5), y, np.where(hg | (np.abs(ny) > np.abs(nx)), x, y)); wv = np.cos(ridge * 2 * np.pi / 0.36)
        arc = np.where(hg, np.arctan2(z, np.abs(x) + 1e-3) * 13, z); sheet = np.minimum(_lines(arc, 2.9, 0.2, np.ones_like(x)), _lines(ridge, 2.16, 0.0, np.ones_like(x)))
        col = np.where(co[:, None], col * (0.9 + 0.12 * wv)[:, None], col); h += co * wv * 0.8; seam = co * (1 - np.clip(sheet / t, 0, 1)); cell = _hash(np.floor(arc / 2.9), np.floor(ridge / 2.16), which, 31); col = np.where(co[:, None], col * (0.86 + 0.26 * cell)[:, None], col)
        camo = fbm(y * 0.09 + 4, z * 0.12 + np.sign(x) * 3, x * 0.07, 3, 41); roof = hg & (np.hypot(x, z) > 12.4) & (np.abs(ny) < 0.5)
        col = mixc(col, lin('#5f6a45') * (0.9 + 0.12 * wv)[:, None], roof * ss(0.5, 0.52, camo) * 0.85); col = mixc(col, lin('#6e5c42') * (0.9 + 0.12 * wv)[:, None], roof * (1 - ss(0.4, 0.42, camo)) * 0.85)
        rust = np.maximum(rust, co * ss(0.55, 0.85, vnoise(ridge * 2.4, arc * 0.25, which, 32)) * ss(0.35, 0.65, n2) * 0.8); rust = np.maximum(rust, seam * ss(0.4, 0.7, n3) * 0.7)
        # concrete: board marks, pour lines, damp rising, rain streaks under the sills, cracks
        cn = Z['conc']; pour = cn * wall * (1 - np.clip(_lines(z, 1.25, 0.1, gz) / t, 0, 1)); streak = ss(0.5, 0.85, vnoise(along * 3.4, z * 0.14, which, 51)) * wall; crack = cn * (1 - ss(0.008, 0.02 + t * 0.12, np.abs(fbm(x * 0.7, y * 0.7, z * 0.7 + 5, 4, 52) - 0.5)))
        col = np.where(cn[:, None], col * (0.86 + 0.28 * n1)[:, None] * (0.95 + 0.1 * n3)[:, None], col); col = mixc(col, col * 0.62, cn * streak * 0.7); col = mixc(col, lin('#5b5a45'), cn * wall * np.clip(1 - z / 1.3, 0, 1) * ss(0.3, 0.7, n2) * 0.65); col = mixc(col, col * 0.7, np.maximum(pour * 0.6, crack * 0.75)); h -= pour * 0.5 + crack * 0.5; h += cn * (n3 - 0.5) * 0.12
        # planks: boards of one tone each, gaps, grain, peeling paint
        pl = Z['plank'] | Z['wood']; deck = pl & (np.abs(nz) > 0.7); bw = 0.19; bc = np.where(deck, x, z); bi = np.floor(bc / bw); gap = pl * (1 - np.clip(np.abs(np.mod(bc, bw) - bw / 2 + 0) * -1 + bw / 2, 0, t * 0.5) / (t * 0.5)); run = np.where(deck, y, along)
        col = np.where(pl[:, None], col * (0.76 + 0.44 * _hash(bi, np.floor((run + _hash(bi, bi * 0, which, 61) * 3.6) / 3.6), which, 62))[:, None] * (0.86 + 0.28 * vnoise(run * 1.6, bc * 34, which, 63))[:, None], col); col = mixc(col, col * 0.4, gap * 0.8); h -= gap * 0.8; col = mixc(col, lin('#a39a84'), pl * wall * ss(0.6, 0.75, n2) * 0.35)
        # canvas and sandbags: weave and folds; earth: soil, stones, tufts of dry grass; burnt things: ash over black
        cl = Z['canvas'] | Z['bag'] | Z['crew'] | Z['rope']; col = np.where(cl[:, None], col * (0.82 + 0.36 * n3)[:, None], col); h += cl * (n3 - 0.5) * 1.2; col = mixc(col, col * 0.6, Z['bag'] * ss(0.5, 0.8, n2) * 0.5)
        ea = Z['earth']; col = np.where(ea[:, None], col * (0.7 + 0.6 * n3)[:, None], col); col = mixc(col, lin('#6f7a45'), ea * ss(0.48, 0.62, n2) * (0.55 + 0.4 * ss(0.4, 0.7, n1))); col = mixc(col, lin('#a29478'), ea * ss(0.7, 0.78, fbm(x * 4, y * 4, z * 4, 3, 71)) * 0.7); h += ea * (n3 - 0.5) * 1.6
        ch = Z['char']; col = np.where(ch[:, None], col * (0.6 + 0.9 * n3)[:, None], col); col = mixc(col, lin('#6e6963'), ch * up * ss(0.55, 0.75, n2) * 0.5); rust = np.maximum(rust, ch * ss(0.6, 0.8, fbm(x * 2, y * 2, z * 2, 3, 72)) * 0.4); h += ch * (n3 - 0.5)
        # painted steel: plate seams on the tank, chips on every edge, rust runs; the raft's rings
        st = Z['paint'] | Z['tank'] | Z['pipe'] | Z['dark']; tk = Z['tank']; ang = np.arctan2(y, x) * 7; pls = tk * wall * (1 - np.clip(np.minimum(_lines(z, 2.7, 0.24, gz), _lines(ang + np.floor(z / 2.7) * 1.3, 3.66, 0, np.ones_like(x))) / t, 0, 1)); col = mixc(col, col * 0.7, pls * 0.7); h += pls * 0.5
        chips = st * ss(0.3, 0.75, E) * ss(0.48, 0.66, n3); rust = np.maximum(rust, chips * 0.75); rust = np.maximum(rust, tk * wall * ss(0.62, 0.9, vnoise(along * 0 + ang * 2.2, z * 0.11, which, 81)) * ss(0.2, 0.8, 0.5 + n1 * 0.5) * 0.55); col = np.where(st[:, None], col * (0.86 + 0.26 * n2)[:, None], col)
        tg = Z['target'] & up; r = np.hypot(x, y); ringc = np.where((np.floor(r / 3.0) % 2 == 0)[:, None], lin('#d9d5c8'), lin('#cc5a2c')); onr = tg * (1 - ss(12.0, 12.0 + t, r)) * ss(0.3, 0.46, n2 * 0.6 + n3 * 0.4); bi = np.floor(x / 0.3); col = np.where(Z['target'][:, None], col * (0.75 + 0.45 * _hash(bi, np.floor(y / 4.2 + bi * 0.37), which, 91))[:, None], col); g2 = Z['target'] * (np.abs(np.mod(x, 0.3) - 0.15) > 0.15 - t * 0.35); col = mixc(col, ringc * (0.85 + 0.3 * n3)[:, None], onr * 0.92); col = mixc(col, col * 0.45, g2 * up * 0.8); h -= g2 * 0.6
        # soot over doors and burnt walls, dust from the ground up, darkness in the corners
        dead_ = (Z['conc'] | Z['corr'] | Z['plank']) * (C.mean(1) < 0.14); col = mixc(col, col * 0.45, dead_ * ss(0.4, 0.75, n2) * 0.8)
        dust = np.clip(1 - z / 1.1, 0, 1) * wall * (st | co | pl) * (0.4 + 0.6 * n2); col = mixc(col, lin('#8b7f62'), dust * 0.45)
        col = mixc(col, col * 0.5, ss(0.45, 0.95, 1 - AOn) * 0.6); edge = ss(0.4, 0.8, E) * (cn | pl | Z['gun']); col = mixc(col, np.minimum(1, col * 1.35 + 0.015), edge * 0.45); col = mixc(col, lin('#70452b') * (0.7 + 0.6 * n3)[:, None], np.clip(rust, 0, 1) * 0.75)
        col *= (0.6 + 0.4 * AO)[:, None]
        rough = np.where(cl | ea, 0.95, np.where(cn, 0.88, np.where(pl | Z['target'], 0.84, np.where(co, 0.6, np.where(Z['gun'], 0.4, np.where(Z['glass'], 0.12, rough)))))); rough = np.where(tk | Z['pipe'], 0.5, rough); metal = np.where(co, 0.3, np.where(Z['gun'], 0.65, np.where(Z['dark'], 0.4, np.where(Z['glass'], 0.6, np.where(cl | ea | cn | pl | ch, 0.0, metal)))))
        rough = rough + np.clip(rust, 0, 1) * (0.92 - rough); metal = metal * (1 - np.clip(rust, 0, 1) * 0.85)
        return dict(alb=np.clip(col, 0, 1), rough=np.clip(rough, 0.05, 1), metal=np.clip(metal, 0, 1), height=h * 0.8, ao=np.clip(0.35 + 0.65 * AO, 0, 1))
    return paint
