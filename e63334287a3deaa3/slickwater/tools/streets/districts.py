"""assets/streets/old.json: the historic districts of Manhattan, where street signs are brown and (in most) the lamps old.
  python3 -I districts.py <geojson>     (shapely, pyproj, numpy)     the file: https://data.cityofnewyork.us/resource/skyk-mpzq.geojson?$limit=2000
From NYC Open Data, Historic Districts (Landmarks Preservation Commission): those in force. { P: [[x, z, x, z ...] ...] } in m, rounded, corners closer than 4 m left out."""
import json, os, sys
import numpy as np, shapely, shapely.geometry as sg
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '..', 'city'))
from common import wll
P = []; names = []
for f in json.load(open(sys.argv[1]))['features']:
    p = f['properties']
    if p.get('borough') != 'MN' or p.get('status_of_') != 'DESIGNATED' or p.get('current_') == 'No': continue
    for c in f['geometry']['coordinates']: x, z = wll(*np.asarray(c[0], float)[:, :2].T); P.append(sg.Polygon(np.column_stack([x, z])).buffer(0)); names.append(p['area_name'])
U = shapely.unary_union(P).buffer(6).buffer(-2).simplify(4); L = [g for g in getattr(U, 'geoms', [U]) if g.area > 1500]      # (districts reach to the middle of their streets: 4 m more takes the corners in)
o = {'v': 1, 'P': [[int(round(v)) for q in list(g.exterior.coords)[:-1] for v in q] for g in L]}
t = os.path.join(H, '..', '..', 'assets', 'streets', 'old.json'); json.dump(o, open(t, 'w'), separators=(',', ':')); print(len(set(names)), 'districts,', len(L), 'outlines,', round(sum(g.area for g in L) / 1e6, 2), 'km2,', os.path.getsize(t) // 1024, 'KB'); print(sorted(set(names)))
