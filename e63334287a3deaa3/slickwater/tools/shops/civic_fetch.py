# Which houses are churches, schools, firehouses and police stations (they have no shops): the lots from the City's PLUTO (NYC Open Data 64uk-42ks, building classes M, W, Y1, Y2)
# and the outlines of the buildings on them (5zhs-2jue). Run:  python3 -I tools/shops/civic_fetch.py <work>   (writes <work>/civ/civic.json, longitude and latitude)
import json, sys, time, urllib.parse, urllib.request
W = sys.argv[1]; H = 'https://data.cityofnewyork.us/resource/'
def get(ds, **q):
    u = H + ds + '.json?' + urllib.parse.urlencode({'$' + k: v for k, v in q.items()})
    for i in range(5):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'open-data-client'}), timeout=120))
        except Exception as e: err = e; time.sleep(3 * (i + 1))
    raise err
lots = get('64uk-42ks', select='bbl,bldgclass', where="borough='MN' AND (bldgclass like 'M%' OR bldgclass like 'W%' OR bldgclass in ('Y1','Y2'))", limit=20000)
C = {str(int(float(l['bbl']))): l['bldgclass'] for l in lots}; ids = sorted(C); out = []
for i in range(0, len(ids), 80):
    for r in get('5zhs-2jue', select='mappluto_bbl,the_geom', where="mappluto_bbl in (%s)" % ','.join("'%s'" % b for b in ids[i:i + 80]), limit=5000):
        b = str(int(float(r['mappluto_bbl'])))
        for p in r['the_geom']['coordinates']: out.append([C[b], p[0]])
    time.sleep(0.5)
json.dump(out, open(W + '/civ/civic.json', 'w')); print(len(ids), 'lots', len(out), 'buildings')
