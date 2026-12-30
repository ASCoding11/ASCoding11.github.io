import sys
from fetch import *
B = "latitude > %f AND latitude < %f AND longitude > %f AND longitude < %f" % (BOX[0], BOX[2], BOX[1], BOX[3])
G = {'hydro': 'pjs3-c3z5', 'openparks': 'y6ja-fw4f', 'openother': 'b7j8-z8a7', 'parking': '7cgt-uhhz', 'median': 'ees7-4ufv', 'plazas': 'ue2e-9jm2', 'transtruct': 'r9cu-9r7b', 'railstruct': 'dwer-xbgx',
     'pools': '6uj9-35vn', 'boardwalk': 'p9cw-7gsv', 'hydrostruct': '6hbv-tek4', 'misc': '92m5-3pwp', 'retain': 's2pi-ccum', 'cooling': 'x748-37q7', 'boro': 'gthc-hcne', 'dotplaza': 'k5k6-6jex', 'histdist': 'skyk-mpzq'}
P = {'shelters': 't4f2-8md7', 'newsstands': 'w9zq-xm8b', 'link': 's4kf-3yrf', 'baskets': '8znf-7b2c', 'racks': '592z-n7dk', 'seats': 'esmy-s8q5'}
def geomcol(ds):
    v = get('https://data.cityofnewyork.us/api/views/%s.json' % ds); return [c['fieldName'] for c in v['columns'] if c['dataTypeName'] in ('multipolygon', 'polygon', 'point', 'multiline', 'multilinestring', 'line', 'location')]
def g(k, ds):
    try:
        c = geomcol(ds)
        table(ds, k + '.ndjson', '~' + c[0], page=4000) if c else table(ds, k + '.ndjson', None, page=4000)
    except Exception as e: print(k, 'FAILED', repr(e)[:200], flush=True)
def pluto(): table('64uk-42ks', 'pluto.ndjson', None, B, 'bbl,bldgclass,landuse,numfloors,yearbuilt,histdist,landmark,zonedist1,overlay1,retailarea,comarea,officearea,resarea,ownername,lotarea,bldgarea,unitsres,address,latitude,longitude,yearalter1', page=20000)
def subway(): table('i9wp-a4ja', 'subway.ndjson', None, "entrance_latitude > %f AND entrance_latitude < %f AND entrance_longitude > %f AND entrance_longitude < %f" % (BOX[0], BOX[2], BOX[1], BOX[3]), page=5000, host='data.ny.gov')
from concurrent.futures import ThreadPoolExecutor as TP
with TP(5) as ex:
    fs = [ex.submit(g, k, v) for k, v in list(G.items()) + list(P.items())] + [ex.submit(pluto), ex.submit(subway)]
    for f in fs:
        try: f.result()
        except Exception as e: print('FAILED', repr(e)[:200])
