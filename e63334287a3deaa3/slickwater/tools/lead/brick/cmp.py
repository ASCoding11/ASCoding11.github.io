# photo beside game for the same houses, and the brick's colour on both.   cmp.py <views.json> <prefix of the game's pictures> <out sheet>
import sys,json,os,numpy as np
from PIL import Image,ImageDraw
sys.path.insert(0,'/tmp/claude-0/s/401782281153/scratchpad/brk'); from meas2 import brick
V=json.load(open(sys.argv[1])); T=[]; W,H=250,250; cols=4; rows=(len(V)+cols-1)//cols; sh=Image.new('RGB',(cols*(2*W+12),rows*(H+30)),(20,20,20)); d=ImageDraw.Draw(sh)
for i,o in enumerate(V):
    p=sys.argv[2]+str(i)+'.jpg'
    if not os.path.exists(p): continue
    im=Image.open(p).convert('RGB'); im=im.crop((0,16,im.width,im.height)); q='/tmp/claude-0/s/401782281153/scratchpad/brk/_g.png'; im.save(q); g=brick(q,(.15,.05,.85,.8),1.35)
    x,y=(i%cols)*(2*W+12),(i//cols)*(H+30); a=Image.open(o['file']).convert('RGB'); a.thumbnail((W,H)); sh.paste(a,(x,y)); b=im.copy(); b.thumbnail((W,H)); sh.paste(b,(x+W+2,y))
    t='%d %s %s%s  %.2f/%.2f .%02d | '%(i,o['addr'][:20],o['mat'],' H' if o['hand'] else '',o['rg'],o['gb'],round(o['lum']*100)); 
    if g: t+='%.2f/%.2f .%02d'%(g['rg'],g['gb'],round(g['lum']*100)); T.append((o['mat'],o['rg'],o['gb'],o['lum'],o['lum']/o['white'],g['rg'],g['gb'],g['lum'],g['lum']/g['white'],bool(o['hand'])))
    d.text((x+2,y+H+2),t,fill=(255,255,255))
sh.save(sys.argv[3],quality=88); A=np.array([r[1:9] for r in T],float); print(len(T),'photo R/G %.2f G/B %.2f lum %.3f /white %.2f | game R/G %.2f G/B %.2f lum %.3f /white %.2f'%tuple(np.median(A,0)))
