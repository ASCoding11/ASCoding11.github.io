"""Longspur's horse, step two: the pictures. The source's painted coat (one chestnut with a blaze and four white feet)
becomes pictures the game can colour as any coat:

  detail  R how light the hair is against a plain coat (0.5 = as the coat), G roughness, B the painted white of the face
  masks   R bare skin (muzzle, lips, nostrils, eyelids), G hoof horn, B the eye (1) and the tail's dock, where long
          hair grows (0.5), A unused (kept 1)
  normal  the source's normal map

Every texel knows where on the finished horse it lies (see `raster`), so masks are drawn from the shape, not by hand."""
import numpy as np
from scipy import ndimage as ndi
from PIL import Image
Image.MAX_IMAGE_PIXELS = None


def raster(uv, idx, S):
    """Which triangle covers each texel of an S x S picture, and where in it: (tri, bary). tri is -1 on empty texels."""
    tri = -np.ones((S, S), np.int32); bary = np.zeros((S, S, 3), np.float32); p = uv * S
    for f, (a, b, c) in enumerate(idx):
        A, B, C = p[a], p[b], p[c]; x0 = max(int(np.floor(min(A[0], B[0], C[0]) - 0.5)), 0); x1 = min(int(np.ceil(max(A[0], B[0], C[0]) + 0.5)), S - 1); y0 = max(int(np.floor(min(A[1], B[1], C[1]) - 0.5)), 0); y1 = min(int(np.ceil(max(A[1], B[1], C[1]) + 0.5)), S - 1)
        if x1 < x0 or y1 < y0: continue
        den = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1])
        if abs(den) < 1e-12: continue
        xs = np.arange(x0, x1 + 1) + 0.5; ys = np.arange(y0, y1 + 1) + 0.5; X, Y = np.meshgrid(xs, ys)
        l0 = ((B[1] - C[1]) * (X - C[0]) + (C[0] - B[0]) * (Y - C[1])) / den; l1 = ((C[1] - A[1]) * (X - C[0]) + (A[0] - C[0]) * (Y - C[1])) / den; l2 = 1 - l0 - l1
        m = (l0 >= -0.02) & (l1 >= -0.02) & (l2 >= -0.02)
        if not m.any(): continue
        sub = tri[y0:y1 + 1, x0:x1 + 1]; sb = bary[y0:y1 + 1, x0:x1 + 1]; inside = (l0 >= 0) & (l1 >= 0) & (l2 >= 0); m &= inside | (sub < 0)       # an edge texel may be claimed loosely, never taken from its true owner
        sub[m] = f; sb[m] = np.stack([l0[m], l1[m], l2[m]], -1)
    return tri, bary


def at(tri, bary, idx, v):
    """A per-vertex value at every covered texel (zeros elsewhere)."""
    v = np.asarray(v, np.float32); v2 = v if v.ndim > 1 else v[:, None]; out = np.zeros(tri.shape + (v2.shape[1],), np.float32); m = tri >= 0; f = idx[tri[m]]
    out[m] = (v2[f] * bary[m][:, :, None]).sum(1); return out if v.ndim > 1 else out[..., 0]


def spread(maps, filled):
    """Fill the empty texels of each map from the nearest filled one, so seams never show a border at any size."""
    i = ndi.distance_transform_edt(~filled, return_distances=False, return_indices=True); return [m[i[0], i[1]] for m in maps]


def free_blocks(tri, sizes, cell=64):
    """Empty squares of the picture (sides as fractions of it), for the eyes and the tail's dock, which the source has no paint for."""
    S = tri.shape[0]; n = S // cell; occ = (tri.reshape(n, cell, n, cell) >= 0).any((1, 3)); occ = ndi.binary_dilation(occ, iterations=1); out = []
    for sz in sizes:
        k = int(np.ceil(sz * n)); found = None
        for y in range(n - k + 1):
            for x in range(n - k + 1):
                if not occ[y:y + k, x:x + k].any(): found = (x, y); break
            if found: break
        x, y = found; occ[y:y + k, x:x + k] = True; out.append((x / n, y / n, k / n))
    return out


def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def eye_disc(n):
    """How light each point of the eye is: 0.5 the iris, dark the wide pupil and the rim. A horse's pupil lies level."""
    y, x = np.mgrid[0:n, 0:n]; x = (x + 0.5) / n * 2 - 1; y = (y + 0.5) / n * 2 - 1; r = np.hypot(x, y); a = np.arctan2(y, x); rng = np.random.default_rng(7)
    fib = ndi.gaussian_filter(rng.normal(size=(64, 256)), (6, 1.2)); fib /= abs(fib).max(); f = fib[np.clip((r * 63).astype(int), 0, 63), ((a / (2 * np.pi) + 0.5) * 255).astype(int)]
    iris = 0.5 + 0.2 * f + 0.12 * sstep(0.5, 0.25, r); pup = sstep(1.0, 0.82, np.hypot(x / 0.36, y / 0.19)); rim = sstep(0.56, 0.72, r)
    return np.clip(iris * (1 - pup * 0.93) * (1 - rim * 0.62), 0.02, 1)


def paint(body, src_dir, S=2048):
    """Returns dict(detail, masks, normal: uint8 arrays; eye, dock: (u, v, size) blocks of the picture)."""
    uv, idx, pos = body['uv'], body['idx'], body['pos']; names = body['names']; tri, bary = raster(uv, idx, S); filled = tri >= 0
    P = at(tri, bary, idx, pos); isl = np.zeros((S, S), np.int32); isl[filled] = body['island'][idx[tri[filled], 0]]; inside = np.zeros((S, S), bool); inside[filled] = body['inside'][idx[tri[filled]]].any(1)
    alb = np.asarray(Image.open(src_dir + '/BASE_BODY_baseColor.png').convert('RGB').resize((S, S), Image.LANCZOS), np.float32) / 255
    mr = Image.open(src_dir + '/BASE_BODY_metallicRoughness.png').convert('RGB').resize((S, S), Image.LANCZOS); rough = np.asarray(mr, np.float32)[..., 1] / 255
    nrm = np.asarray(Image.open(src_dir + '/BASE_BODY_normal.png').convert('RGB').resize((S, S), Image.LANCZOS)).copy()
    lum = alb @ np.array([0.3, 0.59, 0.11], np.float32); x, y, z = P[..., 0], P[..., 1], P[..., 2]
    # ---- hooves: under the coronet, which runs higher at the toe than at the heel
    hoof = np.zeros((S, S), np.float32)
    for n in ('hofL', 'hofR', 'hhfL', 'hhfR'):
        j = body['joints'][names.index(n)]; near = filled & (np.hypot(x - j[0], z - j[2]) < 0.14) & (y < 0.14); cor = 0.052 + 0.40 * (z - j[2]); hoof = np.maximum(hoof, sstep(cor + 0.004, cor - 0.004, y) * near)
    # ---- bare skin: the muzzle (fading back along the face), the lips' and nostrils' insides, the eyelids' rims
    ih = names.index('head'); a, b = body['bones'][ih]; fwd = (b - a) / np.linalg.norm(b - a); head = filled & (y > 1.2) & (z > 0.45); tip = (pos[(pos[:, 1] > 1.2) & (pos[:, 2] > 0.45)] @ fwd).max(); back = tip - P @ fwd
    wob = ndi.gaussian_filter(np.random.default_rng(3).normal(size=(S, S)).astype(np.float32), S / 90) * (S / 90) * 2.2
    skin = sstep(0.115, 0.045, back + wob * 0.03) * head; big = [k for k in np.unique(isl[filled]) if (isl[filled] == k).sum() < S * S * 0.006]      # small pieces of the picture: nostrils
    for k in big:
        m = (isl == k) & filled
        if m.any() and y[m].min() > 1.2 and z[m].min() > 0.9: skin[m] = 1
    skin[inside] = 1
    for lp in body['sockets']:
        c = lp.mean(0); d = np.linalg.norm(P - c, axis=-1); r0 = np.linalg.norm(lp - c, axis=1).max(); skin = np.maximum(skin, sstep(r0 + 0.012, r0 + 0.002, d) * filled)
    # ---- the painted white of the face (the source's blaze), and what counts as "not plain coat" when levelling the paint
    whiteness = sstep(0.5, 0.72, alb.min(-1)); blaze = whiteness * head * (~inside)
    plain = filled & (whiteness < 0.05) & (skin < 0.05) & (hoof < 0.05) & (y > 0.75); Lc = float(np.median(lum[plain]))
    local = ndi.gaussian_filter(lum, S / 170); other = np.maximum.reduce([whiteness, skin, hoof]); ref = Lc * (1 - other) + local * other
    detail = np.clip(lum / np.maximum(ref, 0.02), 0.3, 1.7) ** 0.85; detail[inside] = 0.2
    for k in big:
        m = (isl == k) & filled
        if m.any() and y[m].min() > 1.2 and z[m].min() > 0.9: detail[m] = np.minimum(detail[m], 0.45)
    # white socks painted on the source's legs are levelled to plain coat (the game draws its own markings); keep their hair grain only
    legs = filled & (y < 0.8); detail[legs] = np.clip(lum[legs] / np.maximum(local[legs], 0.02), 0.6, 1.4)
    detail, rough, skin, hoof, blaze = spread([detail, rough, skin, hoof, blaze], filled); nrm = spread([nrm], filled)[0]; eye = np.zeros((S, S), np.float32)
    # ---- room for the eyes and the tail's dock
    (ex, ey, es), (dx, dy, ds) = free_blocks(tri, [0.07, 0.05]); n = int(es * S); x0, y0 = int(ex * S), int(ey * S)
    detail[y0:y0 + n, x0:x0 + n] = eye_disc(n) * 2; eye[y0:y0 + n, x0:x0 + n] = 1; rough[y0:y0 + n, x0:x0 + n] = 0.06; skin[y0:y0 + n, x0:x0 + n] = 0; hoof[y0:y0 + n, x0:x0 + n] = 0; blaze[y0:y0 + n, x0:x0 + n] = 0; nrm[y0:y0 + n, x0:x0 + n] = (128, 128, 255)
    n = int(ds * S); x0, y0 = int(dx * S), int(dy * S); g = 1 + ndi.gaussian_filter(np.random.default_rng(5).normal(size=(n, n)), (3, 0.7)) * 0.5
    detail[y0:y0 + n, x0:x0 + n] = g; eye[y0:y0 + n, x0:x0 + n] = 0.5; rough[y0:y0 + n, x0:x0 + n] = 0.8; skin[y0:y0 + n, x0:x0 + n] = 0; hoof[y0:y0 + n, x0:x0 + n] = 0; blaze[y0:y0 + n, x0:x0 + n] = 0; nrm[y0:y0 + n, x0:x0 + n] = (128, 128, 255)
    u8 = lambda a: np.clip(a * 255 + 0.5, 0, 255).astype(np.uint8)
    return dict(detail=np.dstack([u8(detail / 2), u8(rough), u8(blaze)]), masks=np.dstack([u8(skin), u8(hoof), u8(eye)]), normal=nrm, eye=(ex, ey, es), dock=(dx, dy, ds), coat=Lc)
