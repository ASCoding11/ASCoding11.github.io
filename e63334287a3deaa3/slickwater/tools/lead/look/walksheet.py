# walksheet.py <folder> <out.jpg> <cols> <w> <h> index…   (names from tour.json)
import sys, json
from PIL import Image, ImageDraw
d,o,c,w,h=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5]); I=[int(a) for a in sys.argv[6:]]
V=[v for v in json.load(open('/tmp/claude-0/s/401782281153/scratchpad/snap/p/e63334287a3deaa3/slickwater/tests/tour.json')) if 'at' in v]
import os
s=Image.new('RGB',(c*w,((len(I)+c-1)//c)*h)); D=ImageDraw.Draw(s)
for k,i in enumerate(I):
    f='%s/v%d.jpg'%(d,i)
    if not os.path.exists(f): continue
    x,y=k%c*w,k//c*h; s.paste(Image.open(f).convert('RGB').resize((w,h),Image.LANCZOS),(x,y)); t='%d %s'%(i,V[i]['name']); D.rectangle((x,y,x+6*len(t)+8,y+13),fill=(0,0,0)); D.text((x+3,y+1),t,fill=(255,255,255))
s.save(o,quality=88); print(o,s.size)
