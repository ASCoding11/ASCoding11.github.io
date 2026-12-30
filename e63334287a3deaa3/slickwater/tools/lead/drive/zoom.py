# zoom.py <stretch> <out.jpg> s0 s1 rows [data.js]: the aerial strip, s0..s1 in `rows` rows, 1600 px wide; with drivedata's paint and barriers when given
import sys, json, re, numpy as np
from PIL import Image, ImageDraw, ImageFont
S='/tmp/claude-0/s/401782281153/scratchpad/drive/'; name,out=sys.argv[1:3]; s0,s1=map(int,sys.argv[3:5]); rows=int(sys.argv[5]); W=18.
sys.path.insert(0,'tools/city'); import drive
M=np.load(S+name+'.npz')['M']; T=drive.tang(M); F=ImageFont.load_default(size=15)
def so(P):
    P=np.asarray(P,float); i=((P[:,None]-M[None,::4])**2).sum(-1).argmin(1)*4; i=np.clip(i,0,len(M)-1)
    for _ in range(3): u=((P-M[i])*T[i]).sum(1); i=np.clip(np.round(i+u).astype(int),0,len(M)-1)
    q=P-M[i]; return i+(q*T[i]).sum(1), -q[:,0]*T[i][:,1]+q[:,1]*T[i][:,0]
draw=[]
if len(sys.argv)>6:
    t=open(sys.argv[6]).read(); J=json.loads(t[t.index('{'):t.rindex('}')+1])
    for q in J['paint']+[['w']+w[1:] for w in J['walls']]:
        if q[0]=='w': P=np.array(q[3:],float).reshape(-1,2).cumsum(0)/100; c=(255,60,60)
        else: P=np.array(q[2:],float).reshape(-1,2).cumsum(0)/100; c={36:(255,220,0),1:(0,255,255),0:(255,120,255),17:(60,60,200),37:(80,255,80)}.get(q[0],(255,255,255))
        if q[0]==17: continue
        lo,hi=M.min(0)-40,M.max(0)+40
        if not ((P>lo)&(P<hi)).all(1).any(): continue
        P=np.concatenate([np.linspace(P[i],P[i+1],max(2,int(np.hypot(*(P[i+1]-P[i]))/3)+2)) for i in range(len(P)-1)]); draw.append((c,*so(P)))
n=(s1-s0)/rows; pa=1600/n; pc=max(16,min(pa,22)); im=Image.new('RGB',(1600,int((2*W*pc+6)*rows)))
for r in range(rows):
    a=s0+n*r; b=a+n; cols=[]
    A=[]
    have=sorted(int(f.split('_')[-1][:-4]) for f in __import__('os').listdir(S) if f.startswith('air_%s_'%name)); st=[q for q in have if q<=a][-1]
    for q in [h for h in have if (h-st)%200==0 and h>=st and h<=b]: A.append((q,np.load(S+'air_%s_%d.npy'%(name,q))))
    big=np.concatenate([x for _,x in A],1); x0=(a-A[0][0])*8; big=np.clip((big.astype(float)-20)*1.25,0,255).astype(np.uint8)
    t=Image.fromarray(big).crop((int(x0),0,int(x0+n*8),big.shape[0])).resize((1600,int(2*W*pc)),Image.BICUBIC); D=ImageDraw.Draw(t); px=lambda s,o:((s-a)*pa,(o+W)*pc)
    for c,s,o in draw:
        q=[px(x,y) for x,y in zip(s,o) if a-4<x<b+4 and abs(y)<W]
        for i in range(len(q)-1):
            if abs(q[i][0]-q[i+1][0])<12*pa: D.line([q[i],q[i+1]],fill=c,width=1)
    for s in range(int(np.ceil(a/10)*10),int(b)+1,10): D.line([px(s,-W),(px(s,0)[0],12)],fill=(255,255,0)); D.text((px(s,0)[0]+3,2),str(s),fill=(255,255,0),font=F,stroke_width=2,stroke_fill=(0,0,0))
    for q in range(-16,17,2): D.line([(0,(q+W)*pc),(8,(q+W)*pc)],fill=(255,255,0)); D.text((10,(q+W)*pc-8),str(q),fill=(255,255,0),font=F,stroke_width=2,stroke_fill=(0,0,0))
    im.paste(t,(0,int(r*(2*W*pc+6))))
im.save(out,quality=88); print(im.size)
