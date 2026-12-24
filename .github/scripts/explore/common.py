# Shared by the scripts here: where each place's map is centred, and reading the downloaded map files in metres from there.
import math,numpy as np,pyarrow.parquet as pq
from shapely import wkb
from shapely.ops import transform
R=6378137.0
class Loc:      # up: the compass direction that runs up the map (0 is north), for a place that is laid out on a slant
    def __init__(s,lon0,lat0,up=0): s.mx=R*math.radians(lon0); s.my=R*math.log(math.tan(math.pi/4+math.radians(lat0)/2)); s.k=1/math.cos(math.radians(lat0)); s.c=math.cos(math.radians(up)); s.s=math.sin(math.radians(up))
    def f(s,x,y,z=None):
        x=np.asarray(x,float); y=np.asarray(y,float); e=(R*np.radians(x)-s.mx)/s.k; n=(R*np.log(np.tan(np.pi/4+np.radians(y)/2))-s.my)/s.k
        return e*s.c-n*s.s,e*s.s+n*s.c
    def back(s,x,y):      # from the map to longitude and latitude
        x=np.asarray(x,float); y=np.asarray(y,float); e=x*s.c+y*s.s; n=-x*s.s+y*s.c
        return np.degrees((e*s.k+s.mx)/R),np.degrees(2*np.arctan(np.exp((n*s.k+s.my)/R))-np.pi/2)
    def g(s,geom): return transform(lambda x,y,z=None:s.f(x,y),geom)
PLACE={'pr':dict(name='princeton',lon=-74.6594,lat=40.3487),'ch':dict(name='chicago',lon=-87.5997,lat=41.7886),'ma':dict(name='mall',lon=-77.0427,lat=38.8894),
  'li':dict(name='liberty',lon=-74.0445+1.0/84420,lat=40.6892+0.8/111050),      # the map lies a metre north-east of the laser survey here: moved to match it
  'ei':dict(name='eiffel',lon=2.2944985,lat=48.8582605,up=314.24),      # up the map is north-west, along the line from the military school through the tower to the Trocadéro
  'gi':dict(name='giza',lon=31.134212,lat=29.979170),      # the middle of the Great Pyramid
  'ta':dict(name='taj',lon=78.0420990,lat=27.1750132,up=359.72)}      # the middle of the tomb; the whole complex is turned a quarter of a degree
PLACE['ro']=dict(name='roma',lon=12.4923246,lat=41.8902448,up=19.71)      # the middle of the Colosseum, turned so that its long axis runs along x
def load(pl,typ):
    q=PLACE[pl]; L=Loc(q['lon'],q['lat'],q.get('up',0)); r=pq.read_table(f"{q['name']}_{typ}.parquet").to_pylist()
    for x in r: x['g']=L.g(wkb.loads(x['geometry']))
    return r
def nm(x): return (x['names'] or {}).get('primary') if x.get('names') else None
