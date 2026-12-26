import json, math, pickle, numpy as np, pyproj
import shapely, shapely.geometry as sg, shapely.ops as so
FT = 0.3048
A = math.radians(29.009)
O = (988250.0, 215400.0)     # EPSG:2263 feet, Times Square: the world's (0, 0)
SA, CA = math.sin(A), math.cos(A)
_t = pyproj.Transformer.from_crs(4326, 2263, always_xy=True)
# The table of footprints (5zhs-2jue) comes in another datum than the City's 3D model, its curbs and the laser scan, which agree to 10 cm: metres to add to an outline taken from it (the same all over the island)
FOOT = (.5516, .7433)
def w2263(x, y):
    """state plane feet -> world metres: +X crosstown (east), +Z downtown (south), so uptown is -Z"""
    dx = (np.asarray(x) - O[0]) * FT; dy = (np.asarray(y) - O[1]) * FT
    return dx * CA - dy * SA, -(dx * SA + dy * CA)
def wll(lon, lat):
    x, y = _t.transform(lon, lat); return w2263(np.asarray(x), np.asarray(y))
def ring(r):
    a = np.asarray(r, dtype=np.float64); x, z = wll(a[:, 0], a[:, 1]); return np.column_stack([x, z])
def rows(f):
    for l in open(f): yield json.loads(l)
def polys(geom):
    out = []
    for p in geom['coordinates'] if geom['type'] == 'MultiPolygon' else [geom['coordinates']]:
        rs = [ring(r) for r in p]; q = sg.Polygon(rs[0], [h for h in rs[1:] if len(h) >= 4])
        if not q.is_valid: q = q.buffer(0)
        if not q.is_empty: out += list(q.geoms) if q.geom_type == 'MultiPolygon' else [q]
    return out
