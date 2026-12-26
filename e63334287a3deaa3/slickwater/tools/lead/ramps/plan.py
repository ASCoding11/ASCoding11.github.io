# from straight above, coloured by height over the sea, streets of roads.json over it: plan.py x0 z0 x1 z1 out.png [px per metre] [top height to show]
import sys, json, math, numpy as np
sys.path.insert(0,'/tmp/claude-0/s/401782281153/scratchpad/dbg'); a=sys.argv[1:]; sys.argv=sys.argv[:1]
from fdrscan import raw
from PIL import Image, ImageDraw, ImageFont
x0,z0,x1,z1=map(float,a[:4]); out=a[4]; k=float(a[5]) if len(a)>5 else 2; top=float(a[6]) if len(a)>6 else 60
c=.5; W=int((x1-x0)/c); H=int((z1-z0)/c); Z=np.full((H,W),-9.)
for zz in np.arange(z0,z1,100):
    for xx in np.arange(x0,x1,100):
        P=raw(xx,zz,min(xx+100,x1),min(zz+100,z1)); P=P[P[:,1]<top]
        i=((P[:,0]-x0)/c).astype(int); j=((P[:,2]-z0)/c).astype(int); m=(i>=0)&(j>=0)&(i<W)&(j<H); np.maximum.at(Z,(j[m],i[m]),P[m,1])
np.save(out.rsplit('.',1)[0]+'.npy',Z)
stops=[(-9,(20,20,30)),(-.5,(40,60,110)),(1,(90,90,90)),(3,(130,130,130)),(5,(150,140,110)),(6.5,(120,170,110)),(8,(60,190,90)),(9.2,(40,200,200)),(10.5,(60,120,255)),(12,(150,90,255)),(13.5,(255,80,220)),(15.5,(255,70,70)),(20,(255,170,40)),(30,(255,255,120)),(60,(255,255,255))]
hs=np.array([s[0] for s in stops]); cs=np.array([s[1] for s in stops],float); im=np.stack([np.interp(Z,hs,cs[:,i]) for i in range(3)],-1)
gy,gx=np.gradient(np.clip(Z,-2,60)); sh=np.clip(1-(gx*.35+gy*.2),.55,1.35); im=np.clip(im*sh[...,None],0,255).astype(np.uint8)
im=Image.fromarray(im).resize((int(W*c*k),int(H*c*k)),Image.NEAREST); d=ImageDraw.Draw(im); F=ImageFont.load_default(size=11)
R=json.load(open('/home/user/ASCoding11.github.io/e63334287a3deaa3/slickwater/assets/city/roads.json')); N=np.array(R['N']).reshape(-1,4)
for i,e in enumerate(R['E']):
    A,B=N[e[0]],N[e[1]]; st=3 if e[3]==3 else 2; q=np.array(e[18],float).reshape(-1,st) if e[18] else np.zeros((0,st)); P=[(A[0]/10,A[1]/10)]; x,z=A[0],A[1]
    for r in q: x+=r[0]; z+=r[1]; P.append((x/10,z/10))
    P.append((B[0]/10,B[1]/10)); P=np.array(P)
    if P[:,0].max()<x0 or P[:,0].min()>x1 or P[:,1].max()<z0 or P[:,1].min()>z1: continue
    d.line([((p[0]-x0)*k,(p[1]-z0)*k) for p in P],fill=(255,255,255) if e[3]!=3 else (0,0,0),width=1)
    m=P[len(P)//2] if len(P)>2 else P.mean(0); d.text(((m[0]-x0)*k+2,(m[1]-z0)*k-6),str(i),fill=(255,255,0),font=F,stroke_width=1,stroke_fill=(0,0,0))
for g in np.arange(math.ceil(x0/50)*50,x1,50): d.line([((g-x0)*k,0),((g-x0)*k,6)],fill=(255,255,255)); d.text(((g-x0)*k+2,2),'%d'%g,fill=(255,255,255),font=F)
for g in np.arange(math.ceil(z0/50)*50,z1,50): d.line([(0,(g-z0)*k),(6,(g-z0)*k)],fill=(255,255,255)); d.text((8,(g-z0)*k-6),'%d'%g,fill=(255,255,255),font=F)
im.save(out); print(im.size)
