"""Which of the ordinary houses (plain.py) that the City's records call pale are brick red in the government's aerial photos (tools/photos/air.py) -> aircolours.json, which plain.py reads.
    python3 -B tools/landmarks/villages/aircolours.py <folder outside the repo for the pictures>        then run plain.py again (east and west)
Tried on fronts south of 59th Street whose brick the landmarks commission's register names: of 27 fronts looking east that came out as clearly red (rg >= .012; several share a building) 26 are red or
orange brick.
That was too kind: of the 21 houses it changed that were later measured in eight flights (tools/looks), 13 are red, 3 brown and 5 tan or buff. So plain.py uses it only for houses which that measurement leaves out. The other way round it says nothing: red and pale houses alike come out pale, so no house is made pale by it. Fronts looking west in the 2019 flight: no better than chance, left out."""
import collections, json, math, os, re, sys, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(H, '..', '..', '..', ''); S = sys.argv[1]
sys.path[:0] = [G + 'tools/photos', G + 'tools/landmarks']; import air
os.makedirs(S, exist_ok=True)
MEM={}
def big(f,x0,z0,x1,z1,name):      # 200 m pieces, each fetched once
    i,j=int(((x0+x1)/2)//200),int(((z0+z1)/2)//200); k=(name,i,j)
    if k not in MEM:
        p=os.path.join(S, '%s_%d_%d.npy' % k)
        if not os.path.exists(p): np.save(p,ORIG(f,i*200-60,j*200-60,i*200+260,j*200+260))
        MEM[k]=np.load(p)
        if len(MEM)>60: MEM.pop(next(iter(MEM)))
    a=MEM[k]; r=f['res']; u=int(round((x0-(i*200-60))/r)); v=int(round((z0-(j*200-60))/r)); h=int((z1-z0)/r)+1; w=int((x1-x0)/r)+1
    c=a[max(0,v):v+h,max(0,u):u+w]; return c if c.shape[:2]==(h,w) else np.zeros((h,w,3),np.uint8)
ORIG=air.picture
def front(name,a,b,h,low=.55):
    f=air.AIR[name]; v=air.lean(f,(a[0]+b[0])/2,(a[1]+b[1])/2)
    if v is None: return None
    L=math.hypot(b[0]-a[0],b[1]-a[1]); k=(-(b[1]-a[1])/L,(b[0]-a[0])/L); ln=-(v[2]*k[0]+v[3]*k[1])/f['res']
    if ln<low: return None
    air.picture=lambda f,x0,z0,x1,z1: big(f,x0,z0,x1,z1,name); p,_=air.upright(f,tuple(a),tuple(b),min(4.5,h*.35),h-2,4)
    if p is None: return None
    n=p.shape[1]; p=p[:,int(n*.1):max(int(n*.9),2)].reshape(-1,3); s=p.sum(1); green=(p[:,1]>p[:,0]*1.02)&(p[:,1]>p[:,2]*1.05); ok=~green&(s>120)
    if ok.mean()<.35: return None
    q=p[ok]; s=q.sum(1); w=q[s>=np.percentile(s,35)]; m=np.median(w,0); d='NESW'[max(range(4),key=lambda t:k[0]*[0,1,0,-1][t]+k[1]*[-1,0,1,0][t])]
    return dict(f=name,ln=round(float(ln),2),d=d,rb=float((m[0]-m[2])/m.sum()),rg=float((m[0]-m[1])/m.sum()),l=float(m.sum()/3),ok=round(float(ok.mean()),2))
OLD = os.path.join(H, 'aircolours.json'); fix = json.load(open(OLD)) if os.path.exists(OLD) else {}; cnt=collections.Counter(); wasred=[0,0]
for fn in('villageplain','villageplainwest'):
    s=open(G+'js/city/landmarks/%s.js'%fn).read(); rows,rest=s.split('V.MOREBLOCKS',1)
    items=[(m,False) for m in re.finditer(r'\["([^"]*)",(-?[\d.]+),(-?[\d.]+),(\[[^\]]*\]),([\d.]+),"(\w+)","(\w+)",\d+,\d+,[^\[]*\[([\d,]+)\]',rows)]+[(m,True) for m in re.finditer(r'\["([^"]*)",(-?[\d.]+),(-?[\d.]+),(\[[^\]]*\]),([\d.]+),"(\w+)","(\w+)",\d+,\[([\d,]+)\]',rest)]
    for m,blk in items:
        P=np.array(json.loads(m[4])).reshape(-1,2); J=[int(v) for v in m[8].split(',')]; J=J if blk else [J[0]]+J[1::2]; g=None
        for j in J:
            a,b=P[j],P[(j+1)%len(P)]
            if np.hypot(*(b-a))<4.5: continue
            nn=np.array([-(b-a)[1],(b-a)[0]])
            if nn@((a+b)/2-P.mean(0))<0: a,b=b,a
            for f in('nj_2023','ny_2022'):
                try: q=front(f,a,b,float(m[5]))
                except Exception as e: cnt['err '+str(e)[:40]]+=1; continue
                if q and q['d']=='E' and q['ok']>=.6 and (g is None or q['rg']>g['rg']): g=q
        cnt['all']+=1
        if not g: continue
        cnt['seen']+=1; red=g['rg']>=.012; cnt[(m[6],red)]+=1
        if red and m[6] in('tan','buff','white','cream','grey','pink'): fix['%s,%s'%(m[2],m[3])]='deep' if g['f']=='nj_2023' and g['l']<108 else 'red'
print(cnt); print(len(fix),collections.Counter(fix.values())); json.dump(fix, open(os.path.join(H, 'aircolours.json'), 'w'), indent=0, sort_keys=True)
