# contact sheets for judging colours by eye: sheet3.py <list.npy of building rows> <first> <count> out.jpg   every cell: the two sunlit flights that show the building best, white-balanced
import numpy as np, draw as D, sys, os
from PIL import Image, ImageDraw
S=D.S; YR=np.load(S+'years.npz')['y']; RES=dict(nj_2023=.3,ny_2015=.5,ny_2019=.6,ny_2021=.6,ny_2022=.6,nj_2025=.6,ny_2024=.6,nj_2022=.6); P={}
def pic(n):
    if n not in P:
        I=np.load(S+n+'.npy',mmap_mode='r'); s=np.asarray(I[::13,::13,:3]).reshape(-1,3).astype(np.float32); s=s[s.max(1)>0]; lo=np.quantile(s,.003,axis=0); m=s.max(1); t=s[(m>np.quantile(m,.93))&(m<250)]; hi=np.median(t,0); P[n]=(I,lo,hi,np.load(S+n+'_lean.npz')['blocks'])
    return P[n]
def crop(n,b,px,m=1.0):
    I,lo,hi,BK=pic(n); x,z,H=D.B[b,3],D.B[b,4],D.B[b,5]; k=np.argmin(np.hypot(BK[:,0]-x,BK[:,1]-z)); v=BK[k,2:6]; w=np.nonzero((D.WB==b)&((D.WF&12)>0))[0]
    if not len(w): w=np.nonzero(D.WB==b)[0]
    W=D.W[w]; U=np.concatenate([W[:,j]+v[0]+v[2]*W[:,i] for j in (0,2) for i in (4,5)]); V=np.concatenate([W[:,j+1]+v[1]+v[3]*W[:,i] for j in (0,2) for i in (4,5)]); cx,cz=(U.min()+U.max())/2,(V.min()+V.max())/2; h=max(9,max(np.ptp(U),np.ptp(V))/2+3)*m
    p=np.asarray(D.piece(I,cx,cz,h,RES[n]))[...,:3].astype(np.float32); p=np.clip((p-lo)/(hi-lo),0,1.1)**.8*232; im=Image.fromarray(np.clip(p,0,255).astype(np.uint8)).resize((px,px),Image.BICUBIC); d=ImageDraw.Draw(im); s=px/(2*h)
    for a in W:
        for j in (0,2):
            q=[((a[j]+v[0]+v[2]*y-cx+h)*s,(a[j+1]+v[1]+v[3]*y-cz+h)*s) for y in (a[4],a[5])]
        P4=[((a[j]+v[0]+v[2]*y-cx+h)*s,(a[j+1]+v[1]+v[3]*y-cz+h)*s) for j,y in ((0,a[4]),(2,a[4]),(2,a[5]),(0,a[5]),(0,a[4]))]; d.line(P4,fill=(255,60,200))
    return im
def best(names):
    q=[]
    for n in names:
        F=np.load(S+n+'_ft.npz')['ft']; f=F[(F[:,2]==1)&(YR[F[:,0].astype(int)]<int(n[3:]))]; q.append((n,{int(b):0 for b in f[:,0]})); 
        for r in f: q[-1][1][int(r[0])]=max(q[-1][1][int(r[0])],r[3]*min(1,r[4]/.3)*(2 if n!='nj_2023' else 1))
    return q
if __name__=='__main__':
    L=np.load(sys.argv[1])[int(sys.argv[2]):int(sys.argv[2])+int(sys.argv[3])]; names=[n for n in RES if os.path.exists(S+n+'_ft.npz')]; Q=best(names); px=200; cols=8; rows=(len(L)+cols//2-1)//(cols//2); o=Image.new('RGB',(cols*px,rows*(px+14)),(20,20,20)); d=ImageDraw.Draw(o)
    for i,b in enumerate(L):
        t=sorted(((q.get(int(b),0),n) for n,q in Q),reverse=True)[:2]; X=i%(cols//2)*2*px; Y=i//(cols//2)*(px+14); d.text((X+3,Y+1),'%d  h %.0f  %s'%(i+int(sys.argv[2]),D.B[b,5],' '.join(n for c,n in t if c)),fill=(255,230,120))
        for k,(c,n) in enumerate(t):
            if c: o.paste(crop(n,int(b),px-2),(X+k*px,Y+14))
    o.save(sys.argv[4],quality=90); print(o.size)
