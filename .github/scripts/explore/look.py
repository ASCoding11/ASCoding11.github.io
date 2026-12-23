# look.py PLACE x0 x1 y0 y1 pixels-per-metre out.png [names] : a picture of the laser heights with the map's outlines on top, to check
# a building against the survey.
import sys,numpy as np
from PIL import Image,ImageDraw,ImageFont
from common import *
pl=sys.argv[1]; x0,x1,y0,y1=[float(v) for v in sys.argv[2:6]]; sc=float(sys.argv[6]); out=sys.argv[7]; labels=len(sys.argv)>8
r=np.load(f'{pl}_ras.npz'); b=r['b']; dsm=np.nan_to_num(r['dsm']); cs=b[4]
i0,i1=int((b[3]-y1)/cs),int((b[3]-y0)/cs); j0,j1=int((x0-b[0])/cs),int((x1-b[0])/cs)
a=dsm[i0:i1,j0:j1]; gy,gx=np.gradient(a); sh=np.clip(0.6+(gx-gy)*0.12,0.1,1); v=(np.clip(a/35,0,1)*0.6+0.4)*sh
im=Image.fromarray((np.stack([v,v,v],-1)*255).astype(np.uint8)).resize((int((x1-x0)*sc),int((y1-y0)*sc)),Image.LANCZOS); d=ImageDraw.Draw(im)
T=lambda c:[((x-x0)*sc,(y1-y)*sc) for x,y in c]
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',13)
for s in load(pl,'segment'):
    if s['g'].geom_type=='LineString': d.line(T(s['g'].coords),fill=(80,160,255) if 'foot' in str(s['class']) else (255,200,60) if s['class']!='steps' else (255,60,255),width=1)
for q in load(pl,'building'):
    for g in getattr(q['g'],'geoms',[q['g']]):
        d.line(T(g.exterior.coords),fill=(255,70,60),width=2)
        for h in g.interiors: d.line(T(h.coords),fill=(255,150,60),width=2)
    if labels and nm(q):
        c=q['g'].centroid; px=((c.x-x0)*sc,(y1-c.y)*sc); d.text(px,nm(q)[:22],fill=(120,255,120),font=f,anchor='mm')
im.save(out)
