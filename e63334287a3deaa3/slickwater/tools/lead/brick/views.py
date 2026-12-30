# camera places for the same houses in the game: out in the street before their front, looking at its middle.   views.py <out.txt> <how many>
import sys,json,math,pickle
G='/home/user/ASCoding11.github.io/e63334287a3deaa3/slickwater/'
sys.path.insert(0,G+'tools/landmarks'); import tile, numpy as np
S='/tmp/claude-0/s/401782281153/scratchpad/'; M=json.load(open(S+'brk/meas2.json')); near=json.load(open(S+'near_c.json')); A={a['id']:a for a in pickle.load(open(S+'lk/all.pkl','rb'))}
J=json.load(open(G+'assets/city/roads.json')); N=np.array(J['N'],float).reshape(-1,4)/10.; P=[]
for e in J['E']:
    if e[3] not in (0,) : continue
    x,z=N[e[0]][:2]; pts=[(x,z)]; q=e[18] or []; 
    for i in range(0,len(q),2): x+=q[i]/10.; z+=q[i+1]/10.; pts.append((x,z))
    pts.append(tuple(N[e[1]][:2]))
    for a,b in zip(pts,pts[1:]):
        n=max(1,int(math.hypot(b[0]-a[0],b[1]-a[1])/3)); P+=[(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n) for i in range(n+1)]
from scipy.spatial import cKDTree
P=np.array(P); T=cKDTree(P); used=set(); out=[]; want=set('red darkred orangered brownred'.split())
for r in sorted(M,key=lambda r:-r['share']):
    if r['mat'] not in want or r['id'] in used or r['lum']<.12 or r['rg']>2.95: continue
    a=A[r['id']]; q=tile.bld(a['cx'],a['cz']); 
    if not q or q[0][0]>2: continue
    d,c,W,Y,roofs,bi,bh,k=q[0]; best=None
    for w,y in zip(W,Y):
        l=math.hypot(w[2]-w[0],w[3]-w[1])
        if l<3.5 or y[0]>6: continue
        mx,mz=(w[0]+w[2])/2,(w[1]+w[3])/2; nx,nz=(w[3]-w[1])/l,-(w[2]-w[0])/l
        if nx*(mx-c[0])+nz*(mz-c[1])<0: nx,nz=-nx,-nz
        s=T.query((mx+nx*10,mz+nz*10))[0]
        if s<6 and (best is None or s-l*.2<best[0]): best=(s-l*.2,mx,mz,nx,nz,l)
    if not best: continue
    s,mx,mz,nx,nz,l=best; h=float(bh[0]); D=min(15.,max(11.,h*.75)); x,z=mx+nx*D,mz+nz*D; yaw=math.degrees(math.atan2(-nx,nz)); pit=math.degrees(math.atan2(h*.52-3.2,D)); used.add(r['id'])
    hand=[n for n in near if abs(n[0]-a['cx'])<3 and abs(n[1]-a['cz'])<3]
    out.append(dict(r,view='%d:%.1f,3.2,%.1f,%.1f,%.1f'%(len(out),x,z,yaw,pit),hand=hand[0][4] if hand else '',h=h))
    if len(out)>=int(sys.argv[2]): break
json.dump(out,open(sys.argv[1],'w')); print(len(out)); print(' '.join('"%s"'%o['view'] for o in out))
