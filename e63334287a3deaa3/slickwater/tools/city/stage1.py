# lon/lat tables -> world-space shapes (pickled), once
import sys, time
from common import *
def dump(n, o): pickle.dump(o, open(n + '.w.pkl', 'wb'), protocol=5); print(n, len(o), flush=True)
def roadbed(): dump('roadbed', [(p, r.get('feat_code'), r.get('sub_code')) for r in rows('roadbed.ndjson') for p in polys(r['the_geom'])])
def sidewalk(): dump('sidewalk', [(p, r.get('feat_code'), r.get('sub_code')) for r in rows('sidewalk.ndjson') for p in polys(r['the_geom'])])
def parks(): dump('parks', [(p, r.get('signname'), r.get('typecategory'), r.get('gispropnum')) for r in rows('parks.ndjson') if 'multipolygon' in r for p in polys(r['multipolygon'])])
def foot():
    out = []
    for r in rows('foot.ndjson'):
        g = r.get('the_geom'); 
        if not g: continue
        for i, p in enumerate(polys(g)):
            out.append((p, r.get('doitt_id'), r.get('bin'), float(r.get('height_roof') or 0) * FT, float(r.get('ground_elevation') or 0) * FT, int(float(r.get('construction_year') or 0)), r.get('feature_code'), r.get('mappluto_bbl') or r.get('base_bbl')))
    dump('foot', out)
def center():
    out = []
    for r in rows('center.ndjson'):
        for l in r['the_geom']['coordinates']:
            out.append((ring(l), {k: r.get(k) for k in ('physicalid', 'full_street_name', 'stname_label', 'trafdir', 'rw_type', 'streetwidth', 'number_travel_lanes', 'number_park_lanes', 'posted_speed', 'from_level_code', 'to_level_code', 'boroughcode', 'bike_lane', 'truck_route_type', 'carto_display_level', 'segmentlength', 'post_type')}))
    dump('center', out)
def pts():
    a = [(float(r['latitude']), float(r['longitude']), int(r.get('tree_dbh') or 0), r.get('spc_common') or '', r.get('status') or '') for r in rows('trees.ndjson')]
    x, z = wll([q[1] for q in a], [q[0] for q in a]); dump('trees', [(float(x[i]), float(z[i]), q[2], q[3], q[4]) for i, q in enumerate(a)])
    h = [r['the_geom']['coordinates'] for r in rows('hydrants.ndjson') if r.get('the_geom')]; x, z = wll([q[0] for q in h], [q[1] for q in h]); dump('hydrants', list(zip(map(float, x), map(float, z))))
t = time.time(); globals()[sys.argv[1]](); print('%.0fs' % (time.time() - t))
