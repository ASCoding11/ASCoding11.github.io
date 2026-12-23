#!/usr/bin/env python3
"""
Balconies of the East Side's houses from the laser scan of 2017 (tools/photos/scan.py): points half a metre to three metres before a wall, storey after storey.

  python3 -B tools/landmarks/eastside/balconies.py es32e200 esThird471 ...       (needs what scan.py needs, and shapely and rasterio)

Prints each wall as a row of half metres ('#' something stands out there on most storeys) and the balconies it takes from it: middle on the wall, width, depth, from and to
which height. It finds about three quarters of what an eye sees on a plan of the points and now and then takes a tree, a neighbour or a bent outline for one: every find in
js/city/landmarks/eastsidebays.js was looked at, about thirty houses were thrown out and six put in by hand. Houses built after 2017 aren't in the scan.
"""
import sys, os, re, json, math
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../'); sys.path[:0] = [G + 'tools/photos', G + 'tools/landmarks']
import numpy as np, scan, shapely
from shapely.geometry import Polygon
from rasterio.features import rasterize
from affine import Affine
from tile import bld
D = {m[1]: json.loads(m[2]) for m in re.finditer(r'^  D\.(\w+) = (\{.*\});$', open(G + 'js/city/landmarks/eastsidedata.js').read(), re.M)}
ALL = [(Polygon(np.array(t[2]).reshape(-1, 2)).buffer(0), t[1]) for d in D.values() for t in d['t'] if t[0] < 1]
HM = rasterize(sorted(((g, float(y)) for b in bld(1400, 1350, 1650) for y, p in b[4] if len(p) > 2 for g in [Polygon(p).buffer(0)] if g.area > 1), key=lambda q: q[1]), out_shape=(4900, 3600), transform=Affine(.5, 0, 510, 0, .5, 130), dtype='float32')   # how high the neighbours are

def one(i):
    d=D[i]; out=[]
    try:
        q=np.concatenate([np.array(t[2]).reshape(-1,2) for t in d['t']]); P=scan.points(q[:,0].min()-4,q[:,1].min()-4,q[:,0].max()+4,q[:,1].max()+4)
        inn=[Polygon(np.array(t[2]).reshape(-1,2)).buffer(0) for t in d['t']]; top=max(t[1] for t in d['t'])
        hi=float(np.percentile(P[:,1],99.5)); 
        if hi<top*.7: return i,dict(gone=round(hi,1))
        for t in d['t']:
            y0,y1,f=t[:3]; p=np.array(f).reshape(-1,2); 
            if y1-max(y0,7)<12: continue
            c=Polygon(p).buffer(0)
            for a,b in zip(p,np.roll(p,-1,0)):
                l=math.hypot(*(b-a))
                if l<5: continue
                u=(b-a)/l; n=np.array([u[1],-u[0]]); m=(a+b)/2
                if c.contains(shapely.Point(*(m+n*.3))): n=-n
                r=P[:,[0,2]]-a; s=r@u; v=r@n; lo=max(y0+2,7)
                other=max([h for g,h in ALL if g.distance(c)>=0 and not g.equals(c) and g.intersects(shapely.LineString([a+n*1,b+n*1])) and g.intersection(shapely.LineString([a+n*1,b+n*1])).length>1] or [0]); lo=max(lo,other+1.5)
                if y1-lo<9: continue
                N=max(1,int(round((y1-lo)/2.95))); st=(y1-lo)/N; nb=max(1,int(l/.5)); C=[a+(b-a)*((e+.5)/nb) for e in range(nb)]
                def nbh(c,o): q=c+n*o; jj=int((q[1]-130)/.5); ii=int((q[0]-510)/.5); return float(HM[jj,ii]) if 0<=jj<HM.shape[0] and 0<=ii<HM.shape[1] else 0
                out_h=np.array([max(nbh(c,1.3),nbh(c,1.9)) for c in C])
                kk=(v>-1.1)&(v<1.5)&(P[:,1]>lo)&(P[:,1]<y1-1)&(s>.5)&(s<l-.5); hb=np.zeros(26); vb=((v[kk]+1.1)/.1).astype(int).clip(0,25); fz=((P[kk,1]-lo)/st).astype(int).clip(0,N-1); ss=(s[kk]*2).astype(int)
                for q in range(25): w_=(vb==q)|(vb==q+1); hb[q]=len(np.unique(ss[w_]*1000+fz[w_]))
                q0=[q for q in range(1,24) if hb[q]>=.6*hb.max() and hb[q]>=max(hb[q-1],hb[q+1])]; off=float((q0[0] if q0 else 10)*.1-1.0); v=v-off
                k=(v>.5)&(v<2.95)&(P[:,1]>lo)&(P[:,1]<y1-1)&(s>0)&(s<l); ub=(s[k]/l*nb).astype(int).clip(0,nb-1); fb=((P[k,1]-lo)/st).astype(int).clip(0,N-1); H=np.zeros((nb,N)); np.add.at(H,(ub,fb),1)
                far=(v>3.3)&(v<4.6)&(P[:,1]>lo)&(P[:,1]<y1-1)&(s>0)&(s<l); F=np.zeros((nb,N)); np.add.at(F,((s[far]/l*nb).astype(int).clip(0,nb-1),((P[far,1]-lo)/st).astype(int).clip(0,N-1)),1)
                fl=lo+np.arange(N)*st; own=fl[None,:]>out_h[:,None]+1; tot=own.sum(1); cov=np.where(tot>=3,((H>=2)&own).sum(1)/np.maximum(tot,1),0); fc=np.where(tot>=3,((F>=2)&own).sum(1)/np.maximum(tot,1),0)
                w='nesw'[int(round(math.atan2(n[0],-n[1])/(math.pi/2)))%4]; B=[]; e=0; good=(cov>=.45)&(fc<.35)
                while e<nb:
                    if not good[e]: e+=1; continue
                    g=e
                    while g+1<nb and (good[g+1] or (g+2<nb and good[g+2] and cov[g+1]>.3)): g+=1
                    if (g-e+1)*l/nb>=1.9:
                        m2=k&(s>=e*l/nb)&(s<(g+1)*l/nb); dep=float(np.percentile(v[m2],85)); ys=np.where((H[e:g+1]>=2).mean(0)>=.4)[0]
                        mid=a+u*((e+g+1)/2*l/nb); B.append(dict(at=[round(float(q),1) for q in mid],w=round((g-e+1)*l/nb,1),d=round(dep,1),y=[round(float(lo+ys.min()*st),1),round(float(lo+(ys.max()+1)*st),1)] if len(ys) else [lo,y1],c=round(float(cov[e:g+1].mean()),2),off=round(off,1)))
                    e=g+1
                out.append(dict(w=w,l=round(l,1),y=[round(lo),round(y1)],n=N,cov=[round(float(x),2) for x in cov],B=B))
        return i,out
    except Exception as e: return i,dict(err=repr(e))
if __name__ == '__main__':
    for i in sys.argv[1:]:
        print(i, D[i]['a'], D[i]['y']); o = one(i)[1]
        for e in (o if isinstance(o, list) else [o]): print('  ', e if 'cov' not in e else (e['w'], e['l'], e['y'], ''.join('.-+#'[min(3, int(x * 4))] for x in e['cov']), [(b['at'], b['w'], b['d'], b['y'], b['c']) for b in e['B']]))
