# Shared by the scripts here: where each place's map is centred, and reading the downloaded map files in metres from there.
import math,numpy as np,pyarrow.parquet as pq
from shapely import wkb
from shapely.ops import transform
R=6378137.0
class Loc:
    def __init__(s,lon0,lat0): s.mx=R*math.radians(lon0); s.my=R*math.log(math.tan(math.pi/4+math.radians(lat0)/2)); s.k=1/math.cos(math.radians(lat0))
    def f(s,x,y,z=None):
        x=np.asarray(x,float); y=np.asarray(y,float)
        return (R*np.radians(x)-s.mx)/s.k,(R*np.log(np.tan(np.pi/4+np.radians(y)/2))-s.my)/s.k
    def g(s,geom): return transform(lambda x,y,z=None:s.f(x,y),geom)
PLACE={'pr':dict(name='princeton',lon=-74.6594,lat=40.3487),'ch':dict(name='chicago',lon=-87.5997,lat=41.7886),'ma':dict(name='mall',lon=-77.0427,lat=38.8894),
  'li':dict(name='liberty',lon=-74.0445+1.0/84420,lat=40.6892+0.8/111050)}      # the map lies a metre north-east of the laser survey here: moved to match it
def load(pl,typ):
    q=PLACE[pl]; L=Loc(q['lon'],q['lat']); r=pq.read_table(f"{q['name']}_{typ}.parquet").to_pylist()
    for x in r: x['g']=L.g(wkb.loads(x['geometry']))
    return r
def nm(x): return (x['names'] or {}).get('primary') if x.get('names') else None
