import sys
from PIL import Image
# sheet.py out cols w h files...
o,c,w,h=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]); f=sys.argv[5:]; r=(len(f)+c-1)//c
im=Image.new('RGB',(w*c,h*r))
for i,k in enumerate(f):
    try: a=Image.open(k).convert('RGB')
    except Exception as e: print(k,e); continue
    a.thumbnail((w,h)); im.paste(a,((i%c)*w,(i//c)*h))
im.save(o,quality=85)
