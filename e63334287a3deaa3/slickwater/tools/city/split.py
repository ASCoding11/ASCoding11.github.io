# split footprints, 3D model and land-use rows into work cells with a margin, so each cell loads fast
import time
from common import *
t0=time.time(); CW,CH=1360,1350; XS=[-2100+CW*i for i in range(5)]; ZS=[-6400+CH*i for i in range(10)]; M=60
F=pickle.load(open('foot.w.pkl','rb')); G={}
for n in ('da12','da13','da10','da19'):
    for b in pickle.load(open(n+'.pkl','rb')): G[b['id']]=b
PL={}
for l in open('pluto.ndjson'):
    r=json.loads(l); PL[r['bbl'].split('.')[0]]=r
print('loaded %.0fs'%(time.time()-t0),flush=True)
for i,x in enumerate(XS):
    for j,z in enumerate(ZS):
        f=[q for q in F if x-M<(q[0].bounds[0]+q[0].bounds[2])/2<x+CW+M and z-M<(q[0].bounds[1]+q[0].bounds[3])/2<z+CH+M]
        if not f: continue
        g={q[1]:G[q[1]] for q in f if q[1] in G}; p={}
        for q in f:
            k=str(q[7]).split('.')[0]
            if k in PL: p[k]=PL[k]
        pickle.dump((x,z,x+CW,z+CH,f,g,p),open('cells/%d_%d.pkl'%(i,j),'wb'),protocol=5)
print('done %.0fs'%(time.time()-t0))
