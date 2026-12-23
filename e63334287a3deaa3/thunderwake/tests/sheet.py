import sys
from PIL import Image
p,cols,W=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); n=sys.argv[4:]
ims=[Image.open(f'{p}-{k}.png').convert('RGB') for k in n]; H=int(W*ims[0].height/ims[0].width); rows=-(-len(n)//cols)
im=Image.new('RGB',(W*cols,H*rows))
for i,a in enumerate(ims): im.paste(a.resize((W,H),Image.LANCZOS),((i%cols)*W,(i//cols)*H))
im.save(p+'-sheet.png')
