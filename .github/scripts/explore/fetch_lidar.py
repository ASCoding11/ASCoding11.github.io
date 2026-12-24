# fetch_lidar.py SURVEY PLACE_lidar.npz lon0 lat0 x0 x1 y0 y1 [depth] : step 2. Downloads the laser points in a box round lon0,lat0 (metres
# east and north of it) from the US Geological Survey's public store (usgs.entwine.io lists the surveys; the data is public domain).
# With a depth it takes only the coarsest levels: enough for the land far beyond the edge (far.py).
import sys,json,math,io,numpy as np,laspy,urllib.request,ssl,time
from concurrent.futures import ThreadPoolExecutor
name,out=sys.argv[1:3]; lon0,lat0,x0,x1,y0,y1=[float(v) for v in sys.argv[3:9]]; deep=int(sys.argv[9]) if len(sys.argv)>9 else 99
U=f'https://s3-us-west-2.amazonaws.com/usgs-lidar-public/{name}/'
R=6378137.0; mx=R*math.radians(lon0); my=R*math.log(math.tan(math.pi/4+math.radians(lat0)/2)); k=1/math.cos(math.radians(lat0))
bx=[mx+x0*k,mx+x1*k,my+y0*k,my+y1*k]
def get(p,n=4):
    for i in range(n):
        try: return urllib.request.urlopen(U+p,timeout=60).read()
        except Exception as e: err=e; time.sleep(1+i)
    raise err
ept=json.loads(get('ept.json')); B=ept['bounds']; S=B[3]-B[0]
def hit(key):
    d,x,y,z=key; s=S/2**d; ax=B[0]+x*s; ay=B[1]+y*s
    return ax<bx[1] and ax+s>bx[0] and ay<bx[3] and ay+s>bx[2]
nodes={}
def walk(rootkey):
    h=json.loads(get('ept-hierarchy/%d-%d-%d-%d.json'%rootkey)); sub=[]
    for ks,c in h.items():
        key=tuple(int(v) for v in ks.split('-'))
        if not hit(key) or key[0]>deep: continue
        if c==-1:
            if key!=rootkey: sub.append(key)
        elif c>0: nodes[key]=c
    return sub
todo=[(0,0,0,0)]
with ThreadPoolExecutor(12) as ex:
    while todo: todo=[k for r in ex.map(walk,todo) for k in r]
print('nodes',len(nodes),'pts',sum(nodes.values()),'max depth',max(k[0] for k in nodes),flush=True)
def load(key):
    l=laspy.read(io.BytesIO(get('ept-data/%d-%d-%d-%d.laz'%key)))
    X=np.asarray(l.x);Y=np.asarray(l.y); m=(X>bx[0])&(X<bx[1])&(Y>bx[2])&(Y<bx[3])
    return np.stack([(X[m]-mx)/k,(Y[m]-my)/k,np.asarray(l.z)[m]],1).astype(np.float32),np.asarray(l.classification)[m].astype(np.uint8),np.asarray(l.return_number)[m].astype(np.uint8),np.asarray(l.number_of_returns)[m].astype(np.uint8),(np.asarray(l.intensity)[m]).astype(np.uint16)
t=time.time()
with ThreadPoolExecutor(16) as ex: r=list(ex.map(load,nodes))
P,C,RN,NR,I=[np.concatenate([q[i] for q in r]) for i in range(5)]
print(len(P),'pts',round(time.time()-t),'s',np.unique(C,return_counts=True),P.min(0),P.max(0))
np.savez(out,p=P,c=C,rn=RN,nr=NR,i=I)
