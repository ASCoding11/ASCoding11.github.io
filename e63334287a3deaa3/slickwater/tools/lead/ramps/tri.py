import sys, numpy as np
sys.path.insert(0,'/tmp/claude-0/s/401782281153/scratchpad/dbg')
from fdrscan import raw
from PIL import Image, ImageDraw, ImageFont
F=ImageFont.load_default(size=13)
P=raw(1790,400,1840,520); im=Image.new('RGB',(1300,1150),(20,20,26)); d=ImageDraw.Draw(im)
def view(x0,x1,z0,z1,ox,oy,k,ax,t,y0=0,y1=17):
    m=(P[:,0]>x0)&(P[:,0]<x1)&(P[:,2]>z0)&(P[:,2]<z1); Q=P[m]; h=Q[:,0 if ax=='x' else 2]; a=x0 if ax=='x' else z0; c=(Q[:,2]-z0)/(z1-z0) if ax=='x' else (Q[:,0]-x0)/(x1-x0)
    for u,y,cc in zip(h,Q[:,1],c):
        X=ox+(u-a)*k; Y=oy+(y1-y)*k; v=int(cc*255); d.rectangle([X,Y,X+1,Y+1],fill=(255,v,255-v))
    d.text((ox,oy-16),t,fill=(255,255,0),font=F)
    for g in range(0,18,4): d.line([ox-6,oy+(y1-g)*k,ox,oy+(y1-g)*k],fill=(200,200,200)); d.text((ox-24,oy+(y1-g)*k-8),str(g),fill=(200,200,200),font=F)
    b=x1 if ax=='x' else z1
    for g in range(int(a),int(b)+1,5): d.text((ox+(g-a)*k,oy+y1*k),str(g),fill=(200,200,200),font=F)
view(1795,1835,420,430,40,30,14,'x','z 420..430 looking north (x right), colour z')
view(1795,1835,444,454,640,30,14,'x','z 444..454')
view(1795,1835,468,478,40,300,14,'x','z 468..478')
view(1795,1835,492,502,640,300,14,'x','z 492..502')
view(1816,1828,415,515,40,570,12,'z','east side x 1816..1828, z along')
view(1793,1806,415,515,40,840,12,'z','west side x 1793..1806, z along')
im.save('/tmp/claude-0/s/401782281153/scratchpad/shots/tri.png')
