# 5. how likely a spot is under leaves (0 to 255): the flights together, weighed by what counted street trees and bare road look like in each -> trees/veg.npy, cnt.npy (flights that see it); the same from the last four alone -> vegn.npy, cntn.npy (is it still there?)
import os, sys; WORK = os.environ.get('WORK', '/tmp/scan') + '/'; HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.join(HERE, '..', '..', '..', ''); sys.path[:0] = [HERE]
import numpy as np, json, sys, time; from veg import *
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
ALL=dict(nj_2023=1.,nj_2025=1.,ny_2024=1.,ny_2015=.5,ny_2022=1.,ny_2021=.8,ny_2019=.6,nj_2022=1.); NOW=dict(nj_2023=1.,nj_2025=1.,ny_2024=1.,ny_2022=1.)
GX,GZ,GW,GH=-1792,-5376,6656,12544
KG=np.fromfile(S+'gcache/ground.bin',np.uint8).reshape(GH,GW); TG=np.fromfile(S+'gcache/tall.bin',np.uint8).reshape(GH,GW)
def cls(x,z): return KG[np.clip((np.asarray(z)-GZ).astype(int),0,GH-1),np.clip((np.asarray(x)-GX).astype(int),0,GW-1)]
def tall(x,z): return TG[np.clip((np.asarray(z)-GZ).astype(int),0,GH-1),np.clip((np.asarray(x)-GX).astype(int),0,GW-1)]
def odds(FL,E,pos,neg):
    tot=np.zeros((H,W),np.float32); cnt=np.zeros((H,W),np.uint8); lum=np.zeros((H,W),np.float32)
    for n,wt in FL.items():
        N=np.load(S+'trees/nd_%s.npy'%n); L=np.load(S+'trees/lu_%s.npy'%n); hp=np.zeros((256,64)); hn=np.zeros((256,64))
        for P,h in ((pos,hp),(neg,hn)):
            a=N[P[:,1],P[:,0]].astype(int); l=L[P[:,1],P[:,0]].astype(int); m=a>-128; np.add.at(h,(a[m]+128,l[m]>>2),1)
        hp=gaussian_filter(hp,(5,2.5)); hn=gaussian_filter(hn,(5,2.5)); hp/=hp.sum(); hn/=hn.sum(); fp=hp/(hp.sum(0,keepdims=True)+1e-9); fn=hn/(hn.sum(0,keepdims=True)+1e-9); O=np.log((fp+2e-4)/(fn+2e-4))
        nd=np.arange(-128,128)[:,None]; mp=(fp*nd).sum(0); mn=(fn*nd).sum(0); few=(hp.sum(0)<2e-3)|(hn.sum(0)<2e-3)      # (the middle of leaves and of paving at each brightness)
        for l in range(64):
            j=np.clip(l,np.where(~few)[0].min(),np.where(~few)[0].max()); O[:,l]=O[:,j]; i0=int(np.clip(mn[j]+128,1,254)); i1=int(np.clip(mp[j]+128,1,254))
            if i1>i0: O[:i0,l]=min(O[i0,l],-.3); O[i1:,l]=np.maximum(O[i1:,l],O[i1,l]); O[i0:i1,l]=np.maximum.accumulate(O[i0:i1,l])
            else: O[:,l]=0
        O=np.clip(O,-2.5,2.5).astype(np.float32); ok=N>-128; tot+=np.where(ok,O[N.astype(int)+128,L>>2]*wt,0); cnt+=ok; md=np.median(L[ok][::97]); lum+=np.where(ok,L/md,0); a=O[N[pos[:,1],pos[:,0]].astype(int)+128,L[pos[:,1],pos[:,0]]>>2]; b=O[N[neg[:,1],neg[:,0]].astype(int)+128,L[neg[:,1],neg[:,0]]>>2]; a=a[N[pos[:,1],pos[:,0]]>-128]; b=b[N[neg[:,1],neg[:,0]]>-128]; print(n,'odds at trees',np.percentile(a,[10,25,50,90]).round(2),'elsewhere',np.percentile(b,[10,50,75,90]).round(2),flush=True)
    p=1/(1+np.exp(-tot)); np.save(S+'trees/veg'+E+'.npy',np.clip(p*255,0,255).astype(np.uint8)); np.save(S+'trees/cnt'+E+'.npy',cnt); np.save(S+'trees/lum'+E+'.npy',np.clip(lum/np.maximum(cnt,1)*100,0,255).astype(np.uint8))
    a=p[pos[:,1],pos[:,0]]; b=p[neg[:,1],neg[:,0]]; print('all: at big census trees',np.percentile(a,[5,10,25,50]).round(2),'elsewhere paved',np.percentile(b,[50,75,90,95,99]).round(2))
if __name__=='__main__':
    T=trees(); T=T[(T[:,0]>X0+20)&(T[:,0]<X1-20)&(T[:,1]>Z0+20)&(T[:,1]<Z1-20)]; K=cKDTree(T[:,:2]); rng=np.random.default_rng(1)
    big=T[T[:,3]>.22]; off=rng.normal(0,.8,(len(big)*3,2)); pos=((np.repeat(big[:,:2],3,0)+off-[X0,Z0])/R).astype(int)
    C=rng.uniform([X0+5,Z0+5],[X1-5,Z1-5],(3000000,2)); c=cls(C[:,0],C[:,1]); C=C[c==0]; d=K.query(C)[0]; C=C[d>10]; neg=((C-[X0,Z0])/R).astype(int); print(len(pos),len(neg))
    odds(ALL,'',pos,neg); odds(NOW,'n',pos,neg)
