"""assets/streets/sheds.json: buildings with scaffolding over the sidewalk, one point each.   python3 sheds.py <folder> [YYYY-MM-DD]    (numpy, pyproj)
From NYC Open Data, rbx6-tga4 (DOB NOW: Build - Approved Permits): sidewalk sheds in Manhattan whose permit runs on the given day (today if left out).
Only the place is taken: no names, no addresses. { v: 1, day: ..., P: [x, z, ...] } dm"""
import datetime, json, os, sys, urllib.parse, urllib.request
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '..', 'city')); G = os.path.join(H, '..', '..', 'assets', 'streets', 'sheds.json')
from common import wll
D = sys.argv[1]; day = sys.argv[2] if len(sys.argv) > 2 else datetime.date.today().isoformat(); F = os.path.join(D, 'sheds.%s.json' % day)
if not os.path.exists(F):
    w = "work_type='Sidewalk Shed' AND borough='Manhattan' AND permit_status='Permit Issued' AND expired_date>'%s' AND issued_date<='%s'" % (day, day)
    q = urllib.request.Request('https://data.cityofnewyork.us/resource/rbx6-tga4.json?' + urllib.parse.urlencode({'$select': 'bin,latitude,longitude', '$where': w, '$limit': 50000}), headers={'User-Agent': 'street-model-research/1.0'})
    open(F, 'wb').write(urllib.request.urlopen(q, timeout=120).read())
L = json.load(open(F)); B = {}
for r in L:
    if r.get('latitude') and r.get('bin'): B[r['bin']] = (float(r['longitude']), float(r['latitude']))
x, z = wll([v[0] for v in B.values()], [v[1] for v in B.values()]); P = sorted((round(float(a) * 10), round(float(b) * 10)) for a, b in zip(x, z))
json.dump({'v': 1, 'day': day, 'P': [v for p in P for v in p]}, open(G, 'w'), separators=(',', ':')); print(len(L), 'permits,', len(B), 'buildings,', os.path.getsize(G) // 1024, 'KB')
