"""The buildings of register.json (the city's own list) in Chelsea's part and the meatpacking district, written in the form chelsea-rows.py and chelsea-lofts.py read:
<folder>/lpc_z.json (houses) and <folder>/big_z.json (stores, lofts, markets, stables), both outside the repo. A building of its own landmark is left out as those two do it.
The order:  python3 -B chelsea-register.py <folder>;  python3 -B chelsea-rows.py <folder>;  python3 -B chelsea-lofts.py <folder>/big.json <folder>/big_z.json"""
import json, re, sys, os, numpy as np, shapely, shapely.geometry as sg
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, '..', 'city')]; from tile import bld
J = json.load(open(os.path.join(H, 'register.json'))); W = J['words']; B = bld(400, 1750, 1500); K = {(round(float(q[1][0]), 1), round(float(q[1][1]), 1)): q for q in B}
MINE = {"Ladies' Mile", 'Chelsea', 'Chelsea Extension', 'Madison Square North', 'Gramercy Park', 'Stuyvesant Square', 'West Chelsea', 'Gansevoort Market', 'Lamartine Place', 'East 17th Street / Irving Place', ''}
LOFTS = {"Ladies' Mile", 'Madison Square North', 'West Chelsea'}; HOUSE = re.compile(r'Row House|Mixed|Mansion|Store and Flats|Apartment B|Tenement|Town House|Dwelling|Residential|Flats|Multiple')
V = set()   # what the Villages made of the meatpacking district
for f in ('villagerows',): V |= {(float(a), float(b)) for a, b in re.findall(r'\["[^"]+",([-\d.]+),([-\d.]+),\[', open(os.path.join(H, '../../js/city/landmarks/%s.js' % f)).read())}
rows, big, no = [], [], 0
for x, z, d, name, addr, date, st, mat, kind, arch, h, m2 in J['rows']:
    d, st, mat, kind = W[d], W[st], W[mat], W[kind]
    if d not in MINE or not (-1500 < x < 1700 and 877 < z < 2850) or re.search('Vacant|Parking Lot$|Loading|Church(?! Parish House$)|Museum|Comfort', kind): continue
    if not d and (x > 584 and z < 1752 or z > 2520): continue   # the East Side above 23rd is Midtown East's
    q = K.get((x, z))
    if (x, z) in V: continue
    if not q: no += 1; continue
    g = shapely.union_all([sg.Polygon(p).buffer(.06) for y, p in q[4] if len(p) > 2]).buffer(-.05); g = max(getattr(g, 'geoms', [g]), key=lambda p: p.area)
    a = re.sub(r'\s+(\d+ \w+ \d+\w* Street)\b.*$', '', addr) if addr.count('Street') > 2 and '(' not in addr else addr
    o = dict(des_addres=a, block=str(int(9000 + (z // 78) * 40 + x // 90)), style_prim=st, style_sec='', mat_prim=mat, mat_sec='', build_type=kind, date_combo=date, build_nme=name, market=int(d == 'Gansevoort Market'), the_geom=dict(type='Polygon', coordinates=[[list(map(float, c)) for c in g.exterior.coords]]), ours=1)
    if d not in LOFTS and HOUSE.search(kind) and h < 27 and not (d == 'Gansevoort Market' and m2 > 330): rows.append(o)
    else: o['build_type'] = 'Register'; big.append(o)
json.dump(rows, open(sys.argv[1] + '/lpc_z.json', 'w')); json.dump(big, open(sys.argv[1] + '/big_z.json', 'w')); print(len(rows), 'houses,', len(big), 'others,', no, 'not in our tiles')
