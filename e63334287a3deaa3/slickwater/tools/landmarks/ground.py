"""What the ground is in a square of the map, from the tiles: python3 -B ground.py x z r [least m2]   kind, area, box, outline (simplified); and how many trees and lamps"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tile import load
import numpy as np
from shapely.geometry import Polygon, box
from shapely.ops import unary_union
KIND = 'road sidewalk curb lot grass path plaza parking median pier court dirt turf playground pool lake track boardwalk'.split()
x, z, r = map(float, sys.argv[1:4]); least = float(sys.argv[4]) if len(sys.argv) > 4 else 60; B = box(x - r, z - r, x + r, z + r); G = {}
for tx in range(int((x - r) // 256), int((x + r) // 256) + 1):
    for tz in range(int((z - r) // 256), int((z + r) // 256) + 1):
        try: t = load(tx, tz)
        except FileNotFoundError: continue
        o = [tx * 256 + 128, tz * 256 + 128]; v = 0
        for i in range(len(t['gK'])):
            n = int(t['gC'][i][0]); p = t['gX'][v:v + n] / 64. + o; v += n
            if n > 2: G.setdefault(int(t['gK'][i][0]), []).append(Polygon(p).buffer(0).intersection(B))
for k in sorted(G):
    u = unary_union([g.buffer(.05) for g in G[k]])
    for g in (getattr(u, 'geoms', [u])):
        if g.geom_type == 'Polygon' and g.area > least: s = g.simplify(1); print(KIND[k] if k < 18 else k, round(g.area), [round(q) for q in g.bounds], ' '.join('%.0f,%.0f' % c for c in list(s.exterior.coords)[:14]), 'holes %d' % len(s.interiors) if s.interiors else '')
