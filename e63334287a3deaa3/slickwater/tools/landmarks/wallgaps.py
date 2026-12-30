#!/usr/bin/env python3
"""Which roof edges in the city's tiles have no wall under them (holes you see from the street).
   python3 -B tools/landmarks/wallgaps.py [x0 x1 z0 z1] [out.json]     from the game's folder; metres; whole city without numbers (about 4 processes)
   An edge counts when the ground or a roof 3 m or more lower lies just outside it and no wall of the tile runs along it from there up to the roof.
   Prints the count, and for walls missing down to the ground their metres and buildings. out.json: [x, z, foot, roof, metres, tile x, tile z, building] each."""
import sys, os; sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, glob, os, re, json
from multiprocessing import Pool
from tile import load
from PIL import Image, ImageDraw
R=4 # px per m
def tile(k):
    tx,tz=k
    try: t=load(tx,tz)
    except Exception as e: return []
    if 'bI' not in t or len(t['bI'])==0: return []
    Hm=np.zeros((256*R+80,256*R+80),np.float32); rv=0; roofs=[]; b=0; cnt=0
    own=[]
    for bi in range(len(t['bC'])): own+= [bi]*int(t['bC'][bi][1])
    ys=t['rY'].reshape(-1)/64.
    for i in range(len(ys)):
        n=t['rC'][i][0]; p=t['rX'][rv:rv+n]/64.; rv+=n; roofs.append((ys[i],p,own[i]))
    ro=[]; 
    # heights through triangles (outlines may have holes)
    rv=0; ri=0
    for i in range(len(ys)):
        n,m=t['rC'][i]; X=t['rX'][rv:rv+n]/64.; I=t['rI'].reshape(-1)[ri:ri+m].reshape(-1,3); rv+=n; ri+=m
        im=Image.new('1',(Hm.shape[1],Hm.shape[0])); d=ImageDraw.Draw(im); q=(X+128)*R+40
        for a in I: d.polygon([tuple(q[a[0]]),tuple(q[a[1]]),tuple(q[a[2]])],fill=1)
        M=np.array(im); Hm[M]=np.maximum(Hm[M],ys[i])
        E={}
        for a in I:
            for u,v in ((a[0],a[1]),(a[1],a[2]),(a[2],a[0])): key=(min(u,v),max(u,v)); E.setdefault(key,[]).append((X[u],X[v],X[a].mean(0)))
        ro.append((ys[i],[e[0] for e in E.values() if len(e)==1],own[i]))
    W=t['wX']/64.; Y=t['wY']/64.; A=W[:,:2]; D=W[:,2:]-A; L=np.hypot(D[:,0],D[:,1])+1e-6; U=D/L[:,None]
    out=[]
    for y,es,b in ro:
        if y<4: continue
        for a,c,mid in es:
            l=np.hypot(*(c-a)); 
            if l<1.5: continue
            u=(c-a)/l; nn=np.array([u[1],-u[0]]); m=(a+c)/2
            if np.dot(nn,mid-m)>0: nn=-nn
            for f in ([.5] if l<8 else [.2,.5,.8]):
                p=a+(c-a)*f; q=p+nn*.8; ix,iz=int((q[0]+128)*R+40),int((q[1]+128)*R+40)
                if not(max(abs(q))<127): continue
                h=Hm[iz,ix]
                if h>y-3: continue
                r=p-A; al=(r*U).sum(1); pe=np.abs(r[:,0]*U[:,1]-r[:,1]*U[:,0]); par=np.abs(U@u)>.95
                ok=par&(pe<.5)&(al>-.3)&(al<L+.3)&(Y[:,1]>=y-1.5)&(Y[:,0]<=h+2.5)
                if not ok.any() : out.append((round(tx*256+128+p[0],1),round(tz*256+128+p[1],1),float(h),float(y),round(l*(1 if l<8 else 1/3),1),tx,tz,int(b)))
    return out
if __name__=='__main__':
    ks=[tuple(map(int,re.match(r'(-?\d+)_(-?\d+)',os.path.basename(f)).groups())) for f in glob.glob('assets/city/t/*.bin')]
    a=sys.argv[1:]; out=a.pop() if a and a[-1].endswith('.json') else None
    if len(a)>=4: x0,x1,z0,z1=map(float,a[:4]); ks=[k for k in ks if x0<=k[0]*256+256 and k[0]*256<=x1 and z0<=k[1]*256+256 and k[1]*256<=z1]
    with Pool(4) as P: r=[o for l in P.map(tile,ks,1) for o in l]
    if out: json.dump(r,open(out,'w'))
    g=[o for o in r if o[2]<1]; print(len(ks),'tiles; missing pieces',len(r),'to the ground',len(g),'metres',round(sum(o[4] for o in g)),'buildings',len(set(o[5:] for o in g)))
