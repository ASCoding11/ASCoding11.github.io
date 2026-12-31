# Pull NYC Open Data tables (Socrata) for one lon/lat box, page by page, as newline JSON.
import sys, json, urllib.request, urllib.parse, time, os
from concurrent.futures import ThreadPoolExecutor
BOX = (40.680, -74.050, 40.882, -73.905)  # south, west, north, east
def get(url, tries=6):
    for i in range(tries):
        try:
            with urllib.request.urlopen(url, timeout=180) as r: return json.load(r)
        except Exception as e:
            err = e; time.sleep(2 + 3 * i)
    raise err
def table(ds, out, geom=None, where=None, select=None, box=BOX, page=20000, host='data.cityofnewyork.us'):
    if os.path.exists(out) and os.path.getsize(out) > 100: print(out, 'have'); return
    w = []
    if geom: w.append('within_box(%s,%f,%f,%f,%f)' % (geom, box[2], box[1], box[0], box[3]) if geom[0] != '~' else 'intersects(%s,\'POLYGON((%f %f,%f %f,%f %f,%f %f,%f %f))\')' % (geom[1:], box[1], box[0], box[3], box[0], box[3], box[2], box[1], box[2], box[1], box[0]))
    if where: w.append(where)
    base = {'$where': ' AND '.join(w)} if w else {}
    if select: base['$select'] = select
    q = dict(base); q['$select'] = 'count(*)'
    n = int(list(get('https://%s/resource/%s.json?%s' % (host, ds, urllib.parse.urlencode(q)))[0].values())[0])
    def one(off):
        q = dict(base); q.update({'$limit': page, '$offset': off, '$order': ':id'})
        return get('https://%s/resource/%s.json?%s' % (host, ds, urllib.parse.urlencode(q)))
    t = time.time(); got = 0
    with ThreadPoolExecutor(4) as ex, open(out + '.tmp', 'w') as f:
        for rows in ex.map(one, range(0, n, page)):
            for r in rows: f.write(json.dumps(r, separators=(',', ':')) + '\n'); got += 1
    os.replace(out + '.tmp', out); print(out, got, 'of', n, '%.1fs' % (time.time() - t), os.path.getsize(out) // 1024, 'KB', flush=True)
if __name__ == '__main__':
    jobs = {
     'roadbed': lambda: table('i36f-5ih7', 'roadbed.ndjson', '~the_geom', page=3000),
     'sidewalk': lambda: table('52n9-sdep', 'sidewalk.ndjson', '~the_geom', page=3000),
     'center': lambda: table('inkn-q76z', 'center.ndjson', '~the_geom', page=5000),
     'foot': lambda: table('5zhs-2jue', 'foot.ndjson', '~the_geom', page=15000),
     'parks': lambda: table('enfh-gkve', 'parks.ndjson', '~multipolygon', page=1000),
     'trees': lambda: table('uvpi-gqnh', 'trees.ndjson', None, "latitude > %f AND latitude < %f AND longitude > %f AND longitude < %f" % (BOX[0], BOX[2], BOX[1], BOX[3]), 'latitude,longitude,tree_dbh,spc_common,status', page=50000),
     'hydrants': lambda: table('5bgh-vtsn', 'hydrants.ndjson', '~the_geom', page=20000),
    }
    for k in (sys.argv[1:] or jobs): 
        try: jobs[k]()
        except Exception as e: print(k, 'FAILED', repr(e)[:300], getattr(e, 'read', lambda: b'')()[:300] if hasattr(e, 'read') else '', flush=True)
