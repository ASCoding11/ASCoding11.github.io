"""SoHo's fronts: storeys, bays and material of every building out of the landmark commission's report (LP-0768), joined to the
commission's open data (outline, address, date, materials) and to our tiles -> a list to build from.
  python3 -B iron.py <folder> [out.json]     the folder holds
    soho.txt     pdftotext -layout of https://s-media.nyc.gov/agencies/lpc/lp/0768.pdf
    lpc*.json    rows of https://data.cityofnewyork.us/resource/gpmc-yuvp.json (Individual Landmarks and Historic Districts Building Database)"""
import json, re, sys, os, glob, collections, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H, '..'), os.path.join(H, '..', '..', 'city')]
from common import polys
from tile import bld
IN = sys.argv[1]
def records():
    L = open(IN + '/soho.txt', errors='replace').read().replace('\f', '\n').split('\n'); out = []; i = 0; ID = re.compile(r"(?<![\w#.])(\d{3})\s?-\s?(\d+[\d/, .]*)(?=\s|$)")
    heads = [(n, [m for m in ID.finditer(l)]) for n, l in enumerate(L)]; heads = [(n, m) for n, m in heads if m and m[0].start() < 60 and len(re.sub(r'[\s\d/,.\-]', '', L[n])) < 14 and not re.match(r'\s*-\s*\d+\s*-', L[n])]
    for a, (n, m) in enumerate(heads):
        end = min(heads[a + 1][0] if a + 1 < len(heads) else len(L), n + 34); cut = None
        if len(m) > 1: cut = m[1].start()
        elif m[0].start() > 28: cut = m[0].start()
        body = L[n + 1:end]; cols = [[], []]
        for l in body:
            if cut is None: cols[0].append(l); continue
            best = cut; gaps = [g for g in re.finditer(r'\s{2,}', l) if abs(g.end() - cut) < 9]
            if gaps: best = min(gaps, key=lambda g: abs(g.end() - cut)).end()
            elif len(l) > cut and not l[:cut].strip(): best = 0
            cols[0].append(l[:best]); cols[1].append(l[best:])
        for c, q in enumerate(m[:2]):
            t = '\n'.join(s.strip() for s in cols[1 if (len(m) == 1 and cut) else c]); out.append((q.group(1), q.group(2), t, n + 1))
    return out
FIX = str.maketrans('OolIiS', '000115')
def num(s): s = re.sub(r'[^0-9]', '', s.translate(FIX)); return int(s) if s else None
def parse(t):
    s = re.search(r"(\d+|[0-9lISO]{1,2})[\s-]*[~·.]?\s*st[o0]r[a-z0-9]*[\s;:,.()a-z0-9]{0,60}?([\dlISO]{1,2})[\s-]*[~·.]?\s*b[a;~]", t.replace('\n', ' '), re.I)
    o = {}
    if s: o['st'], o['bays'] = num(s.group(1)), num(s.group(2))
    else:
        s = re.search(r'(\d+)\s*st[o0]r', t, re.I); o['st'] = int(s.group(1)) if s else None; s = re.search(r'(\d+)\s*bays', t, re.I); o['bays'] = int(s.group(1)) if s else None
    s = re.search(r'Fa[cg]ade?\s*:?(.*?)(?=\n?\s*\d+\s*st[o0]r|Comm|$)', t, re.S | re.I); o['fac'] = re.sub(r'\s+', ' ', s.group(1)).strip(' .:') if s else ''
    a = re.search(r'Arch[a-z]*\s*:?\s*(.*)', t); o['arch'] = a.group(1).strip() if a else ''; o['no'] = [int(x) for x in re.findall(r'\d+', t.split('\n')[0].replace("I", "1"))][:4]
    b = re.search(r'(\d+)\s*bays[^,;.\n]{0,4}\s*(?:on|\()\s*([A-Z][a-z]+)', t); o['side'] = [int(b.group(1)), b.group(2)] if b else None; s2 = re.search(r',\s*(\d+)\s*(?:bays\s*)?on\s*([A-Z][a-z]+)', t.replace('\n', ' ')); o['side'] = [int(s2.group(1)), s2.group(2)] if s2 else o['side']
    return o
if __name__ == '__main__':
    R = [dict(block=b, lot=l, line=n, **parse(t)) for b, l, t, n in records()]; print(len(R), 'records', sum(1 for r in R if r['st'] and r['bays']), 'with storeys and bays')
    P = [x for f in sorted(glob.glob(IN + '/lpc*.json')) for x in json.load(open(f))]; P = [x for x in P if 'SoHo' in x['hist_dist']]; print(len(P), 'buildings in the open data'); by = collections.defaultdict(list)
    for r in R: by[r['block']].append(r)
    B = bld(860, 4000, 700); import shapely, shapely.geometry as sg; U = []
    for q in B: U.append(shapely.union_all([sg.Polygon(p).buffer(.05) for y, p in q[4] if len(p) > 2]))
    T = shapely.STRtree(U); out = []
    for x in P:
        g = shapely.union_all(polys(x['the_geom'])); c = [(U[i].intersection(g).area, i) for i in T.query(g)]; i = max(c)[1] if c and max(c)[0] > .35 * g.area else None
        rng = [tuple(int(v) for v in re.findall(r'\d+', a)[:2]) for a in re.findall(r'\d+(?:-\d+)?(?= )', x['des_addres'])]; lots = str(int(x['lot'])); hit = None
        for r in by[x['block']]:
            for a in rng:
                lo, hi = a[0], a[-1]
                if r['no'] and r['no'][0] == lo and (r['st'] or r['bays']): hit = r; break
            if hit: break
        if not hit: hit = next((r for r in by[x['block']] if lots in re.findall(r'\d+', r['lot']) and r['st']), None)
        k = B[i][7] if i is not None else None
        out.append(dict(addr=x['des_addres'], date=x['date_combo'], arch=x['arch_build'], mat=[x[m] for m in ('mat_prim', 'mat_sec', 'mat_third') if x.get(m, '0') != '0'], style=x['style_prim'], tile=[int(v) for v in k] if k else None, h=round(float(B[i][6][0]), 1) if k else None, c=[round(g.centroid.x, 1), round(g.centroid.y, 1)], st=hit and hit['st'], bays=hit and hit['bays'], side=hit and hit['side'], fac=hit and hit['fac'], line=hit and hit['line']))
    print(sum(1 for o in out if o['tile']), 'found in the tiles;', sum(1 for o in out if o['bays']), 'with bays; cast iron', sum(1 for o in out if 'Cast Iron' in o['mat'][:1]), 'of them with bays', sum(1 for o in out if 'Cast Iron' in o['mat'][:1] and o['bays']))
    if len(sys.argv) > 2: json.dump(out, open(sys.argv[2], 'w'), indent=0)
