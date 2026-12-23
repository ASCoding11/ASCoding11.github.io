"""Every house number of Manhattan and where its door is, for the search of the big map (js/atlas.js):

  assets/map/doors.bin    street, number and place of about 60,000 doors, packed (gzip; read together with houses.bin)

    mkdir -p WORK && cd WORK && python3 -B <here>/doors.py fetch     downloads the City's table of address points (once, slowly)
    python3 -B <here>/doors.py                                      run it in WORK; writes into the game's folder

Needs numpy, pyproj. Source: NYC Open Data, "AddressPoint" (uf93-f8nk): free to use, see credits/screens.md.

The file: u32 length of the names, u32 doors; the names (JSON: name, how many doors, name, how many ...); then the doors, sorted by street, side (even first) and number, in
planes: number, x and z in metres, each as the step from the door before (16 bits: all the low bytes, then all the high ones), and a byte: how much further the number goes, halved (12-16: 2).
"""
import glob, gzip, json, os, re, struct, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from more import OUT, street
def fetch():
    import urllib.parse, urllib.request
    for i in range(20):
        q = {'$limit': 10000, '$offset': i * 10000, '$order': 'objectid', '$where': "boroughcode='1'", '$select': 'the_geom,house_number,house_number_suffix,house_number_range,full_street_name,special_condition,bin'}
        u = 'https://data.cityofnewyork.us/resource/uf93-f8nk.json?' + urllib.parse.urlencode(q); r = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'map-builder/1.0'}), timeout=300).read(); n = len(json.loads(r)); open('a%d.json' % i, 'wb').write(r); print(i, n); time.sleep(4)
        if n < 10000: break
# not ours to name, or not a street anybody looks for
OUT_OF_IT = re.compile(r'EXPRESS PLZ|CHASE MANH|WESTERN UNION|INTREPID|HECKSCHER|^[A-Z] RD$|LOOP|ISLAND$|^(EAST|WEST|CENTER) DR$|PIERS$|HELL GATE|WORLD TRADE')
def named(s):
    s = re.sub(r'\s+', ' ', s.strip()).replace('MAC DOUGAL', 'MACDOUGAL').replace('LA GUARDIA', 'LAGUARDIA').replace('FRANKLIN D ROOSEVELT DR', 'FDR Drive').replace('DR M L KING JR BLVD', 'W 125 ST'); s = street(s)
    for a, b in (('Aly', 'Alley'), ('Plz', 'Plaza'), ('Grn', 'Green'), ('Square', 'Sq'), ('Of The', 'of the'), ('Cir', 'Circle'), ('Fdr', 'FDR'), ('St Lukes', "St Luke's"), ('Vlg', 'Village')): s = re.sub(r'\b%s\b' % a, b, s)
    return s
def main():
    import numpy as np
    from common import wll
    from more import houses
    top = min(h.bounds[1] for h in houses()) - 20; S = {}; n0 = 0      # (the map ends where its houses do)
    for f in sorted(glob.glob('a*.json')):
        for q in json.load(open(f)):
            n0 += 1; m = re.match(r'^(\d+)', q.get('house_number') or ''); s = q.get('full_street_name'); x = q.get('house_number_suffix') or ''
            if not m or not s or not q.get('the_geom') or OUT_OF_IT.search(s) or 'REAR' in x: continue
            n = int(m[1]); e = re.match(r'^(\d+)', q.get('house_number_range') or ''); e = int(e[1]) if e else n; e = e if n < e < n + 400 and (e - n) % 2 == 0 else n
            a, b = (float(v) for v in wll(*q['the_geom']['coordinates'])); D = S.setdefault(named(s), {}); r = (x != '', n - e, round(a), round(b))
            if b > top and n and (n not in D or r < D[n]): D[n] = r
    names = []; N = []; X = []; Z = []; E = []
    for s in sorted(k for k in S if S[k]):
        o = sorted(S[s], key=lambda n: (n % 2, n)); names += [s, len(o)]; N += o; X += [S[s][n][2] for n in o]; Z += [S[s][n][3] for n in o]; E += [-S[s][n][1] // 2 for n in o]
    def col(v): d = np.diff(np.array(v, np.int64), prepend=0) & 65535; return (d & 255).astype(np.uint8).tobytes() + (d >> 8).astype(np.uint8).tobytes()
    J = json.dumps(names, ensure_ascii=False, separators=(',', ':')).encode(); raw = struct.pack('<II', len(J), len(N)) + J + col(N) + col(X) + col(Z) + bytes(E)
    f = os.path.join(OUT, 'doors.bin'); open(f, 'wb').write(gzip.compress(raw, 9, mtime=0)); print(n0, 'points,', len(N), 'doors,', len(S), 'streets,', len(raw) >> 10, 'KB,', os.path.getsize(f) >> 10, 'KB packed'); return S

if __name__ == '__main__': fetch() if sys.argv[1:] == ['fetch'] else main()
