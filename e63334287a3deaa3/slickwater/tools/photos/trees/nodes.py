# 1. which pieces of the laser scan of New York of 2017 (NOAA Digital Coast, data set 9306, EPT, public) lie over Manhattan south of 60th Street -> lidar/nodes.json. Needs lidar/ept.json (the same address, ept.json) and gcache/ (tools/yards/ground.js)
import os, sys; WORK = os.environ.get('WORK', '/tmp/scan') + '/'; HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.join(HERE, '..', '..', '..', ''); sys.path[:0] = [HERE]
import json,sys,math,urllib.request,os
import numpy as np
from concurrent.futures import ThreadPoolExecutor
B='https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/entwine/geoid18/9306/'; D=WORK+'lidar/'; J=json.load(open(D+'ept.json')); b=J['bounds']; os.makedirs(D+'h',exist_ok=True)
from rasterio.warp import transform
def get(k):
    f=D+'h/'+k+'.json'
    if not os.path.exists(f):
        r=urllib.request.Request(B+'ept-hierarchy/'+k+'.json',headers={'User-Agent':'map-tools/1.0'}); d=urllib.request.urlopen(r,timeout=40).read(); open(f,'wb').write(d)
    return json.load(open(f))
A=math.radians(29.009)
def utm(x,z):   # the game's metres -> UTM 18N
    X=988250+(x*math.cos(A)-z*math.sin(A))/.3048; Y=215400+(-x*math.sin(A)-z*math.cos(A))/.3048; a=transform('EPSG:2263','EPSG:26918',[X],[Y]); return a[0][0],a[1][0]
def back(E,N):
    X,Y=transform('EPSG:26918','EPSG:2263',list(E),list(N)); X=(np.array(X)-988250)*.3048; Y=(np.array(Y)-215400)*.3048; return X*math.cos(A)-Y*math.sin(A), -X*math.sin(A)-Y*math.cos(A)
if __name__=='__main__':
    KG=np.fromfile(WORK+'gcache/ground.bin',np.uint8).reshape(12544,6656); GX,GZ=-1792,-5376
    box=[(-1500,-1300),(2900,-1300),(2900,7200),(-1500,7200)]; P=[utm(*p) for p in box]; print(P)
    land=(KG!=255); Z0,Z1=-1300,7168
    def hit(k):
        d,x,y,z=map(int,k.split('-')); s=(b[3]-b[0])/2**d; e0,n0=b[0]+x*s,b[1]+y*s; m=max(2,int(s/40)+1); g=[(e0+(i+.5)*s/m,n0+(j+.5)*s/m) for i in range(m) for j in range(m)]; X,Zz=back([q[0] for q in g],[q[1] for q in g]); r=s/m*.75
        for x_,z_ in zip(X,Zz):
            if x_<-1500-r or x_>2900+r or z_<Z0-r or z_>Z1+r: continue
            i0,i1=max(0,int(x_-r-GX)),int(x_+r-GX)+1; j0,j1=max(0,int(z_-r-GZ)),int(z_+r-GZ)+1
            if land[j0:j1:3,i0:i1:3].any(): return True
        return False
    out={}; todo=['0-0-0-0']
    while todo:
        with ThreadPoolExecutor(16) as ex: L=list(ex.map(get,todo))
        nx=[]
        for h in L:
            for k,v in h.items():
                if not hit(k): continue
                if v==-1: nx.append(k)
                else: out[k]=v
        todo=nx; print(len(out),'nodes',len(nx),'more files',flush=True)
    json.dump(out,open(D+'nodes.json','w')); dd={}
    for k,v in out.items(): d=int(k.split('-')[0]); a=dd.setdefault(d,[0,0]); a[0]+=1; a[1]+=v
    for d in sorted(dd): print(d,'%.1f m'%((b[3]-b[0])/2**d),dd[d][0],'%.1f M'%(dd[d][1]/1e6))
