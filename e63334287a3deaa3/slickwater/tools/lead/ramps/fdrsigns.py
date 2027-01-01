# overhead signs on the raised drive, seen along the road: off from the roadway's middle (right positive) against metres above its deck
import sys, math, numpy as np
sys.path.insert(0,'/tmp/claude-0/s/401782281153/scratchpad/dbg')
from fdrscan import raw
import importlib.util as iu
def mod(n):
    s=iu.spec_from_file_location(n+'_game','tools/city/'+n+'.py'); m=iu.module_from_spec(s); s.loader.exec_module(m); return m
fdr=mod('fdr'); Line=mod('fdrramps').Line
from PIL import Image, ImageDraw, ImageFont
G=[(10792,250.9),(10792,480.7),(10792,768.3),(10792,1363.8),(10793,1132.3),(10793,898),(10796,836.5),(10797,551.3),(10793,2432.1),(10793,2202.8),(10793,1313.4),(10793,1914.8)]
F=ImageFont.load_default(size=13); k=16; W=36*k; H=13*k; im=Image.new('RGB',(W*2+10,(H+24)*((len(G)+1)//2)),(20,20,26)); d=ImageDraw.Draw(im)
for n,(e,s0) in enumerate(G):
    L=Line(fdr.LINES[e]); x,z,y=L.at(s0); w=L.way(s0,3); P=raw(x-26,z-26,x+26,z+26); al=(P[:,0]-x)*w[0]+(P[:,2]-z)*w[1]; of=-(P[:,0]-x)*w[1]+(P[:,2]-z)*w[0]; m=(np.abs(al)<2.2); q=(np.abs(al)<6)&(np.abs(of)<4.5); h=np.median(P[q,1]); of,al,up=of[m],al[m],P[m,1]-h
    ox=(n%2)*(W+10); oy=(n//2)*(H+24)+20; d.text((ox+4,oy-17),'%d s %.0f (%.0f, %.0f) looking along; road at %.1f over the sea'%(e,s0,x,z,h),fill=(255,255,0),font=F)
    for o,u,a in zip(of,up,al):
        X=(o+22)*k; Y=(11.5-u)*k
        if 0<=X<W and 0<=Y<H: c=int(np.clip((a+2.2)/4.4*255,0,255)); d.rectangle([ox+X,oy+Y,ox+X+1,oy+Y+1],fill=(255,c,255-c))
    for g in range(-20,15,5): d.line([ox+(g+22)*k,oy+H-6,ox+(g+22)*k,oy+H],fill=(200,200,200)); d.text((ox+(g+22)*k+2,oy+H-16),str(g),fill=(200,200,200),font=F)
    for g in range(0,12,2): d.line([ox,oy+(11.5-g)*k,ox+6,oy+(11.5-g)*k],fill=(200,200,200)); d.text((ox+8,oy+(11.5-g)*k-8),str(g),fill=(200,200,200),font=F)
im.save('/tmp/claude-0/s/401782281153/scratchpad/shots/fdrsigns.png'); print(im.size)
