# what the picture makes of a wall's hex: for the houses of views.json, the hand-made wall colours (near_d.json) and the brick measured on the game's picture
import json,sys,os
sys.path.insert(0,'/tmp/claude-0/s/401782281153/scratchpad/brk'); from meas2 import brick
from PIL import Image
S='/tmp/claude-0/s/401782281153/scratchpad/'; V=json.load(open(S+'brk/'+sys.argv[1])); D=json.load(open(S+'near_d.json')); pre=sys.argv[2]
def lin(h): 
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]; return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]
lum=lambda c:.2126*c[0]+.7152*c[1]+.0722*c[2]
import collections
for i,o in enumerate(V):
    n,p=o['view'].split(':'); x,y,z,yaw,pi=map(float,p.split(',')); 
    b=[e for e in D if e[4]==o['hand']] if o['hand'] else []
    b=[e for e in b if abs(e[0]-x)<40 and abs(e[1]-z)<40]; b.sort(key=lambda e:(e[0]-x)**2+(e[1]-z)**2); C=collections.Counter()
    if b:
        for f in b[0][5].values():
            for h,(m,w) in f.items(): C[h]+=m
    q=S+'brk/_g.png'; f=pre+n+'.jpg'
    if not os.path.exists(f): continue
    im=Image.open(f).convert('RGB').crop((0,16,640,640)); im.save(q); g=brick(q,(.15,.05,.85,.8),1.35)
    red=[(h,a) for h,a in C.most_common(6) if lin(h)[0]/lin(h)[1]>1.45][:3]
    print('%2s %-20s %-9s'%(n,o['addr'][:20],o['mat']),'photo %.2f/%.2f'%(o['rg'],o['gb']),'| game',('%.2f/%.2f .%02d'%(g['rg'],g['gb'],round(g['lum']*100)) if g else '-'),'| hexes',' '.join('%s %.1f/%.1f .%03d'%(h,lin(h)[0]/lin(h)[1],lin(h)[1]/lin(h)[2],round(lum(lin(h))*1000)) for h,a in red),'(%d m off)'%(((b[0][0]-x)**2+(b[0][1]-z)**2)**.5) if b else '')
