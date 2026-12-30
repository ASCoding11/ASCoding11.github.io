import sys; from PIL import Image; import numpy as np
im=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float)
for a in sys.argv[2:]:
    n,x,y,r=a.split(','); x,y,r=int(x),int(y),int(r); c=im[max(0,y-r):y+r+1,max(0,x-r):x+r+1].reshape(-1,3); m=np.median(c,0); print('%-14s #%02x%02x%02x'%(n,*m.astype(int)), 'lum %.2f'%(m@[.2126,.7152,.0722]/255))
