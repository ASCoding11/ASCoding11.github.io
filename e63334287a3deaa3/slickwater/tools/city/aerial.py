# The real place from above, in the game's own metres: an aerial photo (New York State's 2024 orthophoto, free to use) turned so that it lies like
# the game's map: x to the right, z downwards, with a ruler every 10 or 50 m. For finding where a stair, a fountain, a kiosk or a roof really stands.
#   python3 -B aerial.py <x> <z> <metres across> <out.jpg> [year]        years: 2024 (default), 2022, 2020, 2018 ...   needs numpy and Pillow
# Look and measure, don't ship: no picture from here goes into the game.
import sys, math, io, subprocess
import numpy as np
from PIL import Image, ImageDraw
X,Z,M,OUT=float(sys.argv[1]),float(sys.argv[2]),float(sys.argv[3]),sys.argv[4]; YR=sys.argv[5] if len(sys.argv)>5 else '2024'
FT=.3048; A=math.radians(29.009); SA,CA=math.sin(A),math.cos(A); O=(988250.,215400.)
def plane(x,z): return O[0]+(x*CA-z*SA)/FT,O[1]+(-x*SA-z*CA)/FT       # game metres -> New York state plane feet
PX=1400; R=M*.7072/FT+20; cx,cy=plane(X,Z); n=int(min(2400,2*R*2)); s=2*R/n
u='https://orthos.its.ny.gov/arcgis/rest/services/wms/%s/MapServer/export?bbox=%.1f,%.1f,%.1f,%.1f&bboxSR=2263&imageSR=2263&size=%d,%d&format=jpg&f=image'%(YR,cx-R,cy-R,cx+R,cy+R,n,n)
b=subprocess.run(['curl','-s','-m','120','-A','map-tools/1.0',u],capture_output=True).stdout; im=np.asarray(Image.open(io.BytesIO(b)).convert('RGB'))
g=(np.arange(PX)+.5)/PX*M-M/2; gx,gz=np.meshgrid(X+g,Z+g); px,py=plane(gx,gz); j=np.clip(((px-(cx-R))/s).astype(int),0,n-1); i=np.clip((((cy+R)-py)/s).astype(int),0,n-1)
o=im[i,j].astype(float); o=255*(o/255)**.72; o=Image.fromarray(o.clip(0,255).astype(np.uint8)); d=ImageDraw.Draw(o); st=10 if M<=160 else 50 if M<=700 else 100
for v in range(int(math.ceil((X-M/2)/st)),int((X+M/2)//st)+1):
    p=(v*st-X+M/2)/M*PX; d.line([(p,0),(p,14)],fill=(255,230,0),width=2); d.text((p+3,2),str(v*st),fill=(255,230,0))
for v in range(int(math.ceil((Z-M/2)/st)),int((Z+M/2)//st)+1):
    p=(v*st-Z+M/2)/M*PX; d.line([(0,p),(14,p)],fill=(255,230,0),width=2); d.text((16,p-6),str(v*st),fill=(255,230,0))
o.save(OUT,quality=88); print(OUT,'%.2f m a pixel'%(M/PX))
