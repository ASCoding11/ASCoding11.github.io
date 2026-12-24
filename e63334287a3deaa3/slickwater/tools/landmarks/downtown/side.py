"""The old buildings of downtown that stand in no historic district: the City's tax lots (PLUTO, 64uk-42ks: address, year, storeys, class) and footprints (5zhs-2jue) and the wall colours read
off the aerial photos (tools/looks/seen.txt) -> records of the same form as the landmark commission's, for   SIDE=1 rows.py <folder> <cuts.json>  -> downtownside.js.
The City knows no style and no material: the colour is measured where a flight saw the wall, the rest follows from year, height and class and is our guess.
python3 -I side.py <folder with pluto.json and foot.json> <folder for lpc_Side.json>"""
import json, sys, os, re, hashlib, collections
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H, '..', '..', 'looks')]
import numpy as np, seen
HOW = {'deep': 'darkred maroon brownred', 'rust': 'orangered salmon', 'red': 'red', 'umber': 'brown darkbrown brownstone brownlight', 'buff': 'tan ochre lightbrown', 'sand': 'sandstone pinkbeige buff', 'lime': 'limestone cream terracream', 'grey': 'limegrey granite', 'ash': 'greybrick', 'white': 'whitebrick terrawhite paintwhite', 'pale': 'marble granitelight paintcream'}
IX = {c: [seen.NAMES.index(m) for m in t.split() if m in seen.NAMES] for c, t in HOW.items()}; USED = sorted(i for v in IX.values() for i in v)
R = [(xy, a, b) for n, xy, a, b in seen.rows()]
def colour(x, z, tall):   # -> (one of our wall colours, how sure) or None when no flight saw it
    d, a, b = min(((np.hypot(p[0] - x, p[1] - z), a, b) for p, a, b in R), key=lambda q: q[0])
    if d > 5 or not (a or b): return None
    l = seen.loglik(a, b, tall)[USED]; p = np.exp(l - l.max()); p /= p.sum(); k = {c: float(sum(p[USED.index(i)] for i in v)) / len(v) ** .5 for c, v in IX.items()}; c = max(k, key=k.get); return c, bool(a)
if __name__ == '__main__':
    P = {q['bbl'].split('.')[0]: q for q in json.load(open(sys.argv[1] + '/pluto.json')) if 'bbl' in q}
    out, no = [], collections.Counter()
    for f in json.load(open(sys.argv[1] + '/foot.json')):
        q = P.get(f.get('mappluto_bbl', '').split('.')[0]); y = int(float((q or {}).get('yearbuilt') or 0))
        if not q or 'the_geom' not in f: no['no lot'] += 1; continue
        if q.get('histdist') and re.search('Tribeca|Seaport|Stone Street|SoHo|Fraunces', q['histdist']): no['in a district'] += 1; continue
        if not 1790 < y < 1946: no['of our own time' if y else 'no year'] += 1; continue
        if q.get('bldgclass', 'V')[0] in 'GMNQTUVWYZ' or not re.search(r'\d', q.get('address', '')): no['garage, church, school, public'] += 1; continue
        h = int.from_bytes(hashlib.md5(q['address'].encode()).digest()[:4], 'big'); c = q['bldgclass'][0]
        st = 'Greek Revival' if y < 1850 else 'Italianate' if y < 1877 else 'Neo-Grec' if y < 1888 else 'Romanesque Revival' if y < 1899 and h % 3 == 0 else 'Renaissance Revival'
        out.append(dict(the_geom=f['the_geom'], des_addres=q['address'].title().replace('Fdr', 'FDR'), date_combo=str(y), style_prim=st, build_type='Tenement' if c == 'C' and y > 1862 else 'Office' if c == 'O' else 'Store and Lofts', mat_prim='Brick', mat_sec='0', mat_third='0', mat_four='0', mat_other='0', bin=f.get('bin', '')))
    json.dump(out, open(sys.argv[2] + '/lpc_Side.json', 'w'))
    print(len(out), 'records; left out:', dict(no))
