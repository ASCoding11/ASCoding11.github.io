# plan.py <out> x0 z0 x1 z1 px/m : the 2024 aerial and, beside it, the scan's heights over the sea, with the game's edges
import sys, json, numpy as np, importlib.util
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0,'tools/photos'); import air
S='/tmp/claude-0/s/401782281153/scratchpad'
sp=importlib.util.spec_from_file_location('fdrscan',S+'/dbg/fdrscan.py'); fs=importlib.util.module_from_spec(sp); sp.loader.exec_module(fs)
out,x0,z0,x1,z1,k=sys.argv[1],*map(float,sys.argv[2:7])
W,H=int((x1-x0)*k),int((z1-z0)*k)
A=np.asarray(air.picture(air.AIR['ny_2024'],x0,z0,x1,z1)); im=Image.fromarray(A).convert('RGB').resize((W,H),Image.LANCZOS)
p=fs.raw(x0,z0,x1,z1); x,y,z=p[:,0],p[:,1],p[:,2]
g=np.full((int((z1-z0)*2),int((x1-x0)*2)),np.nan); i=((z-z0)*2).astype(int).clip(0,g.shape[0]-1); j=((x-x0)*2).astype(int).clip(0,g.shape[1]-1)
o=np.argsort(y); g[i[o],j[o]]=y[o]; np.save(out[:-4]+'.npy',g)
lo,hi=1.0,9.5; t=np.clip((g-lo)/(hi-lo),0,1); t=np.nan_to_num(t)
c=np.stack([np.interp(t,[0,.25,.5,.75,1],[30,40,60,240,255]),np.interp(t,[0,.25,.5,.75,1],[40,120,200,200,60]),np.interp(t,[0,.25,.5,.75,1],[90,200,90,40,40])],-1).astype(np.uint8)
h=Image.fromarray(c).resize((W,H),Image.NEAREST)
J=json.load(open('assets/city/roads.json')); N=J['N']; f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',11)
for img in (im,h):
    d=ImageDraw.Draw(img)
    if len(sys.argv)<=7:
        for q,e in enumerate(J['E']):
            st=3 if e[3]==3 else 2; P=[(N[e[0]*4],N[e[0]*4+1])]
            for a in range(0,len(e[18]),st): P.append((P[-1][0]+e[18][a],P[-1][1]+e[18][a+1]))
            P.append((N[e[1]*4],N[e[1]*4+1])); P=[((a/10-x0)*k,(b/10-z0)*k) for a,b in P]
            if not any(0<a<W and 0<b<H for a,b in P): continue
            d.line(P,fill=(0,255,255) if e[4] else (255,0,255),width=1); m=P[len(P)//2] if len(P)>2 else ((P[0][0]+P[1][0])/2,(P[0][1]+P[1][1])/2); d.text(m,str(q),fill=(255,255,0),font=f,stroke_width=1,stroke_fill=(0,0,0))
    for a in range(int(x0//20*20),int(x1)+1,20): d.line([((a-x0)*k,0),((a-x0)*k,5)],fill=(255,255,255)); d.text(((a-x0)*k+2,4),str(a),fill=(255,255,255),font=f,stroke_width=1,stroke_fill=(0,0,0))
    for a in range(int(z0//20*20),int(z1)+1,20): d.line([(0,(a-z0)*k),(5,(a-z0)*k)],fill=(255,255,255)); d.text((6,(a-z0)*k-6),str(a),fill=(255,255,255),font=f,stroke_width=1,stroke_fill=(0,0,0))
o=Image.new('RGB',(W*2+6,H)); o.paste(im,(0,0)); o.paste(h,(W+6,0)); o.save(out,quality=88); print(o.size)
