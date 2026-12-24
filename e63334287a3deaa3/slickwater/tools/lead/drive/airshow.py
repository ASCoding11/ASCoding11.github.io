import sys, json, numpy as np
sys.path.insert(0,'tools/city'); import drive
from PIL import Image, ImageDraw, ImageFont
S='/tmp/claude-0/s/401782281153/scratchpad/drive/'; name=sys.argv[1]; out=sys.argv[2]; blocks=[int(v) for v in sys.argv[3].split(',')]; plain=len(sys.argv)>4 and sys.argv[4]=='plain'; W=18.; PA,PC=8,16
M=np.load(S+name+'.npz')['M']; T=drive.tang(M); J=json.load(open(sys.argv[5] if len(sys.argv)>5 else 'assets/city/roads.json')); N=J['N']; L=json.load(open(S+'lines.json'))
def so(P):   # world -> (s,o)
    P=np.asarray(P,float); i=((P[:,None]-M[None,::4])**2).sum(-1).argmin(1)*4; i=np.clip(i,0,len(M)-1)
    for _ in range(3): u=((P-M[i])*T[i]).sum(1); i=np.clip(np.round(i+u).astype(int),0,len(M)-1)
    q=P-M[i]; return i+(q*T[i]).sum(1), -q[:,0]*T[i][:,1]+q[:,1]*T[i][:,0]
lanes=[]
for k,e in enumerate(J['E']):
    if not e[4] or e[3]==3: continue
    P=[(N[e[0]*4]/10,N[e[0]*4+1]/10)]; x,z=P[0][0]*10,P[0][1]*10
    for i in range(0,len(e[18]),2): x+=e[18][i]; z+=e[18][i+1]; P.append((x/10,z/10))
    P.append((N[e[1]*4]/10,N[e[1]*4+1]/10)); P=np.array(P)
    if not ((P[:,0]>M[:,0].min()-40)&(P[:,0]<M[:,0].max()+40)&(P[:,1]>M[:,1].min()-40)&(P[:,1]<M[:,1].max()+40)).any(): continue
    t=np.gradient(P,axis=0) if len(P)>2 else np.repeat(P[1:]-P[:1],2,0); t/=np.maximum(np.hypot(*t.T),1e-6)[:,None]
    for o in (e[16] or [])+(e[17] or []):
        q=P+np.c_[-t[:,1],t[:,0]]*o/100; l=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]; n=max(2,int(l[-1])); m=np.linspace(0,l[-1],n); lanes.append((k,np.c_[np.interp(m,l,q[:,0]),np.interp(m,l,q[:,1])]))
F=ImageFont.load_default(size=14); im=Image.new('RGB',(200*PA,(int(2*W*PC)+6)*len(blocks))); 
for n,a in enumerate(blocks):
    A=np.load(S+'air_%s_%d.npy'%(name,a)); A=np.clip((A.astype(float)-20)*1.25,0,255).astype(np.uint8); t=Image.fromarray(A); D=ImageDraw.Draw(t); px=lambda s,o:((s-a)*PA,(o+W)*PC)
    for s in range(a//10*10,a+200,10): D.line([px(s,-W),(px(s,0)[0],6 if s%50 else 14)],fill=(255,255,0))
    for s in range(a//50*50,a+200,50): D.text((px(s,0)[0]+3,4),'%d (%d,%d)'%(s,M[min(s,len(M)-1)][0],M[min(s,len(M)-1)][1]),fill=(255,255,0),font=F,stroke_width=2,stroke_fill=(0,0,0))
    for q in range(-15,16,5): D.line([(0,(q+W)*PC),(8,(q+W)*PC)],fill=(255,255,0)); D.text((10,(q+W)*PC-7),str(q),fill=(255,255,0),font=F,stroke_width=2,stroke_fill=(0,0,0))
    if not plain:
        for nm,k,h,P in L:
            if nm!=name: continue
            s,o=so(np.concatenate([np.linspace(P[i],P[i+1],12) for i in range(len(P)-1)])); q=[px(x,y) for x,y in zip(s,o) if a-3<x<a+203]
            if len(q)>1: D.line(q,fill=(255,40,40),width=1)
        for k,P in lanes:
            s,o=so(P); 
            for x,y in list(zip(s,o))[::2]:
                if a<x<a+200 and abs(y)<W: X,Y=px(x,y); D.line([(X,Y),(X+6,Y)],fill=(0,255,255))
            m=len(s)//2
            if a<s[m]<a+200 and abs(o[m])<W: D.text(px(s[m],o[m]),str(k),fill=(0,255,255),font=F,stroke_width=2,stroke_fill=(0,0,0))
    im.paste(t,(0,n*(int(2*W*PC)+6)))
im.save(out,quality=90); print(im.size)
