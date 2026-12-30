# draw finished tiles: python3 -B drawt.py x0 z0 x1 z1 px/m out
import sys
from common import *
from PIL import Image, ImageDraw
x0,z0,x1,z1,s=[float(v) for v in sys.argv[1:6]]; W,H=int((x1-x0)*s),int((z1-z0)*s); im=Image.new('RGB',(W,H),(30,60,90)); d=ImageDraw.Draw(im,'RGBA')
P=lambda a:[((x-x0)*s,(z-z0)*s) for x,z in a]
COL=[(62,62,66),(158,156,150),(205,203,198),(120,108,96),(78,120,58),(176,170,150),(178,160,150),(84,84,96),(190,188,170),(150,118,84),(60,110,90),(180,150,104),(74,150,74),(190,96,70),(70,170,210),(50,96,120),(170,70,50),(168,130,90)]
MK={0:(255,255,255),1:(230,230,230),2:(250,200,40),4:(255,255,255),14:(220,220,255),5:(255,120,120),17:(0,0,0,30),16:(0,0,0),18:(0,0,0),19:(40,40,42),8:(120,255,255),9:(120,255,120),10:(255,120,255)}
PC=dict(tree=(20,160,40),hydrant=(255,0,0),lamp=(255,255,0),car=(60,120,255),basket=(0,200,0),newsstand=(255,120,0),shelter=(0,255,255),subway=(0,90,60),mailbox=(0,0,160),bags=(10,10,10),news=(255,100,180),meter=(120,0,120),rack=(100,100,100),bench=(150,75,0),planter=(120,160,60),link=(200,255,255),sign=(180,0,0))
import glob
for f in glob.glob('gt/*.pkl'):
    cx,cz=[int(v) for v in f[3:-4].split('_')]
    if (cx+1)*512<x0 or cx*512>x1 or (cz+1)*512<z0 or cz*512>z1: continue
    tiles,info=pickle.load(open(f,'rb'))
    for t in tiles.values():
        for k,a,v,tr in t['poly']:
            q=P(v)
            for i in range(0,len(tr),3): d.polygon([q[tr[i]],q[tr[i+1]],q[tr[i+2]]],fill=COL[k])
        for m in t['mk']: d.line(P([(m[1],m[2]),(m[3],m[4])]),fill=MK.get(m[0],(255,0,0)),width=max(1,int(m[5]*s)))
        for p in t['props']:
            x,z=(p[1]-x0)*s,(p[2]-z0)*s; r=1.2*s if p[0]=='tree' else .5*s
            if p[0]=='car':
                a=p[3]; c,n=math.sin(a),math.cos(a); L,w=2.3,.92; d.polygon(P([(p[1]+c*L+n*w,p[2]+n*L-c*w),(p[1]+c*L-n*w,p[2]+n*L+c*w),(p[1]-c*L-n*w,p[2]-n*L+c*w),(p[1]-c*L+n*w,p[2]-n*L-c*w)]),fill=(60,110,190))
            else: d.ellipse([x-r,z-r,x+r,z+r],fill=PC.get(p[0],(255,255,255)))
F=pickle.load(open('foot.w.pkl','rb')); bx=sg.box(x0,z0,x1,z1)
if len(sys.argv)<8:
    for f in F:
        if f[0].intersects(bx): d.polygon(P(f[0].exterior.coords),fill=(110,80,70,170),outline=(40,30,25))
im.save(sys.argv[6])
