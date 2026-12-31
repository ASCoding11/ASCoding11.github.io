import os
import sys,json,re,collections,pickle; G=os.getcwd()+'/'
sys.path[:0]=[G+'tools/landmarks',G+'tools/city']; sys.dont_write_bytecode=True
import numpy as np, shapely, shapely.geometry as sg
from tile import bld; from common import polys
cuts=json.load(open('cuts.new.json')); C=np.array([c[:3] for c in cuts],float)
pl={}
for d in(105,106):
    for r in json.load(open('dl/pluto%d.json'%d)): pl[r['bbl'].split('.')[0]]=r
F=[]
for r in json.load(open('dl2/footall.json')):
    if 'the_geom' not in r: continue
    for q in polys(r['the_geom']): F.append((q,r))
T=shapely.STRtree([f[0] for f in F])
B=bld(1170,1665,1050); out=[]
for d,c,W,Y,roofs,bi,bh,k in B:
    x,z=c
    if not(860<z<2470 and 585<x<1760): continue
    P=[(y,sg.Polygon(p).buffer(0)) for y,p in roofs if len(p)>2]
    if not P: continue
    U=shapely.union_all([p.buffer(.08) for y,p in P]).buffer(-.08)
    best=max(((F[i][0].intersection(U).area,i) for i in T.query(U)),default=(0,0)); r=F[best[1]][1] if best[0]>5 else {}
    b=str(r.get('mappluto_bbl') or r.get('base_bbl') or ''); q=pl.get(b,{})
    m=np.hypot(C[:,0]-x,C[:,1]-z)<C[:,2]; by=cuts[int(np.argmax(m))][3] if m.any() else ''
    top=max(y for y,p in P)
    out.append(dict(x=round(float(x),1),z=round(float(z),1),H=round(float(top),1),A=round(U.area),form=int(bi[0]),mat=int(bi[1]) if len(bi)>1 else 0,by=by,addr=q.get('address',''),yr=int(r.get('construction_year') or q.get('yearbuilt') or 0),py=int(q.get('yearbuilt') or 0),fl=float(q.get('numfloors') or 0),cls=q.get('bldgclass',''),own=q.get('ownername',''),com=int(float(q.get('comarea') or 0)),un=int(float(q.get('unitsres') or 0)),alt=q.get('yearalter1','0'),hd=q.get('histdist',''),U=U,P=P,bbl=b,W=W,Y=Y))
pickle.dump(out,open('n/db2.pkl','wb')); o=[r for r in out if not r['by']]
print(len(out),'buildings',len(o),'ordinary',sum(1 for r in o if r['H']>30),'over 30 m')
