# Where was this photograph taken? Name things in it whose place in the game is known, get back the camera; then read off where everything else is.
# (needs numpy and scipy; look at the photo, never put it into the repo)
#
#   import sys; sys.path.insert(0, 'tools/photos'); from solve import Photo
#   p = Photo((1659, 2212),                              # the picture's size in dots
#             edges=[(1628.3, 24.8, (980.6, 0)), ...],   # a building's standing corner (x, z) and a dot on it, better two dots for each corner
#             points=[(1628.3, 111.8, 9.6, (1236, 52.8)), ...],   # a corner whose height is known as well (x, y, z)
#             start=[1652, 30, 283, 42, 0, 1600],        # a guess: x, z, yaw (degrees: 0 uptown, 90 east), pitch, roll, focal length in dots
#             wide=250)                                  # how far the focal length may lie from the guess; near.py says how wide the lens was: F = long side / 2 / tan(angle / 2)
#   print(p)                       the camera, for tools/photos/pairs.json (its `fov` is the angle of the picture's HEIGHT, not of its long side), and how many degrees each thing is off
#   p.onx((px, py), x)  -> y, z    where that dot lies on a wall that runs up- and downtown at x
#   p.onz((px, py), z)  -> x, y    on a wall that runs crosstown at z
#   p.flat((px, py), y) -> x, z    on the ground or a roof at height y
#
# Four edges and two heights are enough when they lie well apart. Trust it when everything is off by less than half a degree; one that is off by more is usually
# not the corner you took it for. Outlines and heights come from tools/landmarks/tile.py and scan.py.
import numpy as np
from scipy.optimize import least_squares

class Photo:
    def __init__(s, size, edges=(), points=(), start=(0, 0, 0, 0, 0, 1600), eye=1.6, wide=None):
        s.W, s.H = size; s.eye = eye; q0 = [start[0], start[1], *np.radians(start[2:5]), start[5]]
        def off(q):
            o = []
            for x, z, p in edges:
                d = s.ray(p, q); az = np.arctan2(d[0], -d[2]); t = np.arctan2(x - q[0], -(z - q[1])); o.append(((az - t + np.pi) % (2 * np.pi) - np.pi) * np.hypot(d[0], d[2]))
            for x, y, z, p in points:
                v = np.array([x - q[0], y - eye, z - q[1]]); o += list(s.ray(p, q) - v / np.linalg.norm(v))
            return np.array(o)
        res = lambda q: np.append(off(q) * 60, (q[5] - start[5]) / wide if wide else 0); best = None
        for a in (-.3, 0, .3):
            for b in (-.1, 0, .1):
                q = list(q0); q[2] += a; q[3] += b; r = least_squares(res, q, x_scale=[5, 5, .1, .1, .05, 200])
                if best is None or r.cost < best.cost: best = r
        s.q = best.x; s.off = np.degrees(off(s.q))
    def ray(s, p, q=None):
        x, z, yaw, pitch, roll, F = s.q if q is None else q; a = (p[0] - s.W / 2) / F; b = (s.H / 2 - p[1]) / F; c, n = np.cos(roll), np.sin(roll); a, b = a * c - b * n, a * n + b * c
        f = np.array([np.sin(yaw), 0, -np.cos(yaw)]); r = np.array([np.cos(yaw), 0, np.sin(yaw)]); up = np.array([0, 1, 0]); d = f * np.cos(pitch) + up * np.sin(pitch) + a * r + b * (up * np.cos(pitch) - f * np.sin(pitch))
        return d / np.linalg.norm(d)
    def onx(s, p, x): d = s.ray(p); t = (x - s.q[0]) / d[0]; return round(s.eye + t * d[1], 1), round(s.q[1] + t * d[2], 1)
    def onz(s, p, z): d = s.ray(p); t = (z - s.q[1]) / d[2]; return round(s.q[0] + t * d[0], 1), round(s.eye + t * d[1], 1)
    def flat(s, p, y=0): d = s.ray(p); t = (y - s.eye) / d[1]; return round(s.q[0] + t * d[0], 1), round(s.q[1] + t * d[2], 1)
    def __str__(s):
        q = s.q; return 'camera x %.1f z %.1f yaw %.1f pitch %.1f roll %.1f, fov %.1f (long side %.1f degrees, F %.0f)\noff by (degrees): %s' % (q[0], q[1], np.degrees(q[2]) % 360, np.degrees(q[3]), np.degrees(q[4]), 2 * np.degrees(np.arctan(s.H / 2 / q[5])), 2 * np.degrees(np.arctan(max(s.W, s.H) / 2 / q[5])), q[5], ' '.join('%.2f' % v for v in s.off))
