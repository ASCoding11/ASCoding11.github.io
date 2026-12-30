"""The whispering arch, under Grand Central: four ramps meet below a low vault of herringbone tile, and what you say to the wall in one corner is heard in the corner across.
Mission 10, 'dust-to-dust' (js/story/m10.js), ends here; js/rooms/arch.js. It stands at street level inside the terminal's own walls; nobody can tell.
The vault is a piece of a ball on four corners; each passage carries its edge on as a barrel."""
from kit import *; from stuff import *
AT = (897, 200, math.pi)
A, LEN, TOP, SPR = 4.5, 4.7, 4.35, 1.3          # half the chamber, a passage's length, the middle of the vault, where it leaves the corners
ZC = LEN + A + .2; BR = (2 * A * A + (TOP - SPR) ** 2) / (2 * (TOP - SPR)); PI = math.pi
BUFF, DEEP, STONE, DARK = '#dcc7a0', '#cdb288', '#b9ad95', '#3a3733'
def vy(x, z): return TOP - BR + np.sqrt(BR * BR - x * x - z * z)
def sheet(R, P, N, uv, surf, tint, **k):          # a grid whose front is the side its normals are on
    P, N, uv = [np.asarray(v, float) for v in (P, N, uv)]; i, j = P.shape[0] // 2, P.shape[1] // 2; i, j = min(i, P.shape[0] - 2), min(j, P.shape[1] - 2)
    if np.dot(np.cross(P[i, j + 1] - P[i, j], P[i + 1, j] - P[i, j]), N[i, j]) < 0: P, N, uv = P[:, ::-1], N[:, ::-1], uv[:, ::-1]
    return R.grid(P, N, uv, surf, tint, **k)

def make():
    R = Room('arch', at=AT, h=TOP, name='The whispering arch'); R.hole = dict(w=.02, h=.02); E = A + LEN; R.inside = (np.array([-E + .05, .05, ZC - E + .05]), np.array([E - .05, TOP - .05, ZC + E - .05])); m = SURF['subway'][0]; u = np.linspace(-A, A, 25)
    with R.frame(0, 0, ZC):
        # ---- the vault: tiles laid slantwise, so that they cross in the middle
        X, Z = np.meshgrid(u, u); Y = vy(X, Z); N = -np.stack([X, Y - (TOP - BR), Z], -1) / BR; sheet(R, np.stack([X, Y, Z], -1), N, np.stack([X + Z, X - Z], -1) * .7071 / m, 'subway', BUFF, ts=.12)
        for q in range(4):
            with R.frame(0, 0, 0, q * PI / 2):
                # the passage: the same curve carried on, a rib where they meet, walls of marble below a stone string
                z0, z1 = A, A + LEN; y = vy(u, A); d = np.gradient(y, u); n = np.stack([d, -np.ones_like(u), 0 * u], -1); n /= np.linalg.norm(n, axis=1, keepdims=True); s = np.concatenate([[0], np.cumsum(np.hypot(np.diff(u), np.diff(y)))])
                zs = np.linspace(z0, z1, 5); sheet(R, np.stack([np.stack([u, y, 0 * u + z], -1) for z in zs]), np.stack([n] * 5), np.stack([np.stack([s, 0 * s + z], -1) / m for z in zs]), 'subway', DEEP)
                for a, b, dy, no in ((z0 - .22, z0 + .22, .1, None), (z0 - .22, z0 - .22, 0, -1), (z0 + .22, z0 + .22, 0, 1)):   # the rib: its under side and its two cheeks
                    if no is None: sheet(R, np.stack([np.stack([u, y - dy, 0 * u + z], -1) for z in (a, b)]), np.stack([n] * 2), np.stack([np.stack([s, 0 * s + z], -1) for z in (a, b)]), 'plaster', STONE)
                    else: sheet(R, np.stack([np.stack([u, y - q_, 0 * u + a], -1) for q_ in (.1, -.12)]), np.broadcast_to((0, 0, no), (2, len(u), 3)), np.stack([np.stack([s, 0 * s + q_], -1) for q_ in (0, .2)]), 'plaster', STONE)
                for x in (-1, 1):
                    c = [(x * A, 0, z0), (x * A, 0, z1), (x * A, SPR, z1), (x * A, SPR, z0)]; R.quad(*(c if x > 0 else [c[1], c[0], c[3], c[2]]), 'marble', '#cbbfa6')
                    R.box(x * (A - .02), 0, (z0 + z1) / 2, .06, .2, LEN, 'granite', DARK, bevel=.008); R.box(x * (A - .02), SPR - .07, (z0 + z1) / 2, .09, .1, LEN, 'plaster', STONE, bevel=.012)
                    R.solid(x * (A + .15), 0, (z0 + z1) / 2, .3, 3, LEN, 0, 'stone')
                # its end: a shutter down for the night in a stone frame, and the lamp before it
                yy = vy(u, A); sheet(R, np.stack([np.stack([u, 0 * u, 0 * u + z1], -1), np.stack([u, yy, 0 * u + z1], -1)]), np.broadcast_to((0, 0, -1), (2, len(u), 3)), np.stack([np.stack([u, 0 * u], -1), np.stack([u, yy], -1)]) / m, 'subway', '#d8cdb4')
                R.box(0, 0, z1 - .06, 3.2, 2.35, .06, 'shutter', '#6f7a78'); R.solid(0, 0, z1 + .1, 2 * A, 3.2, .3, 0, 'metal')
                for x in (-1, 1): R.box(x * 1.7, 0, z1 - .08, .22, 2.45, .16, 'granite', '#57524a', bevel=.01)
                R.box(0, 2.35, z1 - .08, 3.62, .24, .16, 'granite', '#57524a', bevel=.01)
                zl = z0 + 2.5; yl = float(vy(0, A)); R.tube([(0, yl, zl), (0, yl - .3, zl)], .012, 'brass', '#a57c3a', n=6); R.lathe([(0, 0), (.09, .02), (.15, .1), (.15, .16), (.09, .24), (.04, .26)], 0, yl - .55, zl, 'paint', '#ffe2b0', 18, glow=3.4)
                R.spot((0, yl - .62, zl), (0, -1, 0), 6.4, '#ffe6c0', 88, .9, r=.14); R.spot((0, yl - .45, zl), (0, .5, -1), 2.6, '#ffe6c0', 88, .9, r=.14)
            # ---- the corner between two passages: what you talk to. A flat face of marble set across it, with a seat of stone at its foot and a lamp behind its cap
            with R.frame(A - .02, 0, A - .02, 0) if q == 0 else R.frame(*((A - .02) * np.array([(1, 0, 1), (1, 0, -1), (-1, 0, -1), (-1, 0, 1)][q]))):
                yaw = PI / 4 + q * PI / 2; R.box(0, 0, 0, 1.15, SPR + .02, .5, 'marble', '#d3c8b0', yaw=yaw, bevel=.012, solid='stone'); R.box(0, 0, 0, 1.25, .2, .6, 'granite', DARK, yaw=yaw, bevel=.01); R.box(0, SPR, 0, 1.27, .1, .62, 'plaster', STONE, yaw=yaw, bevel=.02)
            sx, sz = [(1, 1), (1, -1), (-1, -1), (-1, 1)][q]; p = A - .42; R.spot((sx * p, SPR + .14, sz * p), (-sx * .55, 1, -sz * .55), 3.0, '#ffddaa', 85, .9, r=.12)
            k = A - 1.0; R.point(('jonah', 'marlow', 'mara', 'fourth')[q], sx * k, 0, sz * k, math.atan2(sx, sz), kind='stand')
        # ---- the floor: terrazzo, a star of darker stone in the middle, worn paths across
        E = A + LEN; R.poly([(-A, -E), (A, -E), (A, -A), (E, -A), (E, A), (A, A), (A, E), (-A, E), (-A, A), (-E, A), (-E, -A), (-A, -A)], 0, 'terrazzo', '#a59a86')
        a = np.arange(16) * PI / 8; R.poly([((1.5 if i % 2 == 0 else .62) * math.sin(t), (1.5 if i % 2 == 0 else .62) * math.cos(t)) for i, t in enumerate(a)], .004, 'granite', '#4a453e')
        for r0, r1 in ((1.62, 1.74), (2.0, 2.06)):
            t = np.linspace(0, 2 * PI, 49); sheet(R, np.stack([np.stack([r * np.sin(t), 0 * t + .004, r * np.cos(t)], -1) for r in (r0, r1)]), np.broadcast_to((0, 1, 0), (2, 49, 3)), np.stack([np.stack([t * r, 0 * t + r], -1) for r in (r0, r1)]), 'granite', '#4a453e')
        R.point('middle', 0, 0, 0, PI, kind='stand'); R.point('up', 0, 0, -A - 2.6, PI, kind='stand'); R.point('in', 0, 0, -A - 2.2, 0, kind='stand')
        R.solid(0, -.2, 0, 2 * E, .2, 2 * E, 0, 'stone')
    return R
