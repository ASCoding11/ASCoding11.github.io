"""Lanes that run beside their road: the City's centre line sometimes lies on a median or an island for bikes, and lanes counted from it then run over
the curb. This looks at every piece of street as the game sees it (roads.json, and paint.json on top as js/city/paint.js lays it), measures how much of
each lane lies on the roadway of the tiles, and divides the roadway anew where a lane lies off it. Pieces with no roadway at all are closed to traffic.
  node -e "require('./tools/yards/ground.js')('<cache>')"      the ground as one picture, a metre a cell (a minute; only after the tiles changed)
  python3 -B tools/city/lanes.py <cache> [write]               without write: only what it would do"""
import json,math,collections,sys,os
import numpy as np
A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','assets',''); C=sys.argv[1]; WRITE='write' in sys.argv[2:]
g=json.load(open(C+'/ground.json')); K=np.fromfile(C+'/ground.bin',np.uint8).reshape(g['H'],g['W']); X0,Z0=g['X0'],g['Z0']
D=json.load(open(A+'city/roads.json')); PA=json.load(open(A+'streets/paint.json')); E=D['E']; nm=D['names']; N=np.array(D['N']).reshape(-1,4)/10; REC={q[0]:q for q in PA['R']}
OFF=np.arange(-32,32.01,.5); DRV=np.zeros(256,bool); DRV[[0,2,7]]=True      # road, curb, parking
CLOSE={'W 33 St':(-139,962),'Hudson Blvd E':(-944,675),'E 24 St':(1494,1667),'Ryders Alley':(1161,5590),'Freeman Alley':(1431,3805),'Broadway Alley':(1154,1471)}      # a plaza, a street not built yet, one that ends in a yard, alleys no car fits through
def pts(e):
    st=3 if e[3]==3 else 2; x,z=D['N'][e[0]*4],D['N'][e[0]*4+1]; L=[(x/10,z/10)]
    for k in range(0,len(e[18]),st): x+=e[18][k]; z+=e[18][k+1]; L.append((x/10,z/10))
    L.append(tuple(N[e[1]][:2])); return np.array(L)
def at(p):
    i=np.floor(p[...,0]-X0).astype(int); j=np.floor(p[...,1]-Z0).astype(int); ok=(i>=0)&(j>=0)&(i<g['W'])&(j<g['H']); r=np.full(i.shape,255); r[ok]=K[j[ok],i[ok]]; return r
def cross(e):
    """the class under every half metre from 32 m left to 32 m right of the middle, at every metre and a half along it"""
    P=pts(e); d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; L=d[-1]; tr=9. if L>27 else max(1.,L*.25); s=np.arange(tr,max(tr+.1,L-tr),1.5); f=lambda s:np.column_stack([np.interp(s,d,P[:,0]),np.interp(s,d,P[:,1])])
    t=f(np.clip(s+.5,0,L))-f(np.clip(s-.5,0,L)); t/=np.maximum(1e-6,np.hypot(*t.T))[:,None]; n=np.column_stack([-t[:,1],t[:,0]]); q=f(s); return np.stack([at(q+n*o) for o in OFF]),L,P
share=lambda c,o:DRV[c[[int(np.argmin(abs(OFF-(o+k)))) for k in (-1.,0.,1.)]]].mean()
def runs(p,lo,wide=2.4):
    r=[]; a=None
    for i,v in enumerate(np.r_[p,0]):
        if v>=lo and a is None: a=i
        elif v<lo and a is not None:
            if (i-a)*.5>=wide: r.append((float(OFF[a]-.25),float(OFF[i-1]+.25)))
            a=None
    return r
def pack(a,b,side,most,park):
    w=b-a; pk=2.3 if park and w>=5.3 else 0.; n=max(1,min(most,4,int((w-pk+.4)//3.))); lw=min(3.6,(w-pk)/n); return [a+lw*(k+.5) for k in range(n)] if side>0 else [b-lw*(k+.5) for k in range(n)]
done=[]; left=collections.Counter(); closed=[]
for i,e in enumerate(E):
    if e[4]!=1 or e[3] in (3,4): continue
    q=REC.get(i); fl,rl=(q[3],q[4]) if q else (e[16],e[17]); lanes=[o/100 for o in fl+rl]
    if not lanes: continue
    c,L,P=cross(e); m=P.mean(0); w=CLOSE.get(nm[e[2]])
    if w and math.hypot((P[0,0]+P[-1,0])/2-w[0],(P[0,1]+P[-1,1])/2-w[1])<16: closed.append(i); continue
    old=min(share(c,o) for o in lanes)
    if old>=.78: continue
    if ((c==254).mean(1)>.3)[abs(OFF)<9].any() or nm[e[2]].endswith('Bridge'): left['under something']+=1; continue      # the picture shows what stands over it
    r0=(c==0).mean(1); best=None; pl,pr=e[7]&1,e[7]&2
    for lo in (.85,.7,.55):
        R=[r for r in runs(r0,lo) if r[0]<15 and r[1]>-15]
        if fl and rl:
            mid=[r for r in R if r[0]<-1.6 and r[1]>1.6]; rt=[r for r in R if -1.7<r[0]<9]; lf=[r for r in R if -9<r[1]<1.7]
            if mid: a,b=mid[0]; h=(a+b)/2 if b-a<16 else 0.; f,r,out=pack(h,b,1,max(1,len(fl)),pr),pack(a,h,-1,max(1,len(rl)),pl),(a,b)
            elif rt and lf: f,r,out=pack(*rt[0],1,3,pr),pack(*lf[-1],-1,3,pl),(lf[-1][0],rt[0][1])
            else: continue
        else:
            m0=float(np.mean(lanes)); R=[r for r in R if r[0]-4<m0<r[1]+4]
            if not R: continue
            a,b=min(R,key=lambda r:max(0,r[0]-m0,m0-r[1])-.05*min(12,r[1]-r[0])); w=b-a; a1=a+(2.2 if pl and w>8 else 0); b1=b-(2.2 if pr and w>6 else 0); n=max(1,min(len(lanes),int((b1-a1+.4)//3.))); lw=min(3.6,(b1-a1)/n); h=n*lw/2; o=min(max(m0,a1+h),b1-h)
            l=sorted([o+(k-(n-1)/2)*lw for k in range(n)],reverse=lanes[0]>lanes[-1]); f,r=(l,[]) if fl else ([],l); out=(a,b)
        v=min(share(c,o) for o in f+r)
        if best is None or v>best[0]+.03: best=(v,f,r,out)
    if best is None or best[0]<.8 or best[0]<old+.12 or e[3]!=0 and len(best[1]+best[2])<len(lanes)-2: left['no better']+=1; continue
    v,f,r,(a,b)=best; done.append((i,old,v,L,m,[o/100 for o in fl],[o/100 for o in rl],f,r)); cm=lambda l:[int(round(o*100)) for o in l]
    al=f+r; e[5],e[6]=int(round(100*max(-a,1.4-min(al)))),int(round(100*max(b,1.4+max(al)))); e[16],e[17]=cm(f),cm(r)
    room=lambda side:(b-max(al)-1.5>=2.) if side>0 else (min(al)-1.5-a>=2.); e[7]=(1 if pl and room(-1) else 0)|(2 if pr and room(1) else 0)
    # what is painted there (paint.py says what the kinds are): lines between the lanes, wear in them; strips for buses and bikes stay where no lane runs over them
    B=[]; keep=[u for u in (q[7] if q else []) if u[0]>=20 and u[0]!=27 and min(abs(u[1]/100-o) for o in al)>u[2]/200+1.1]
    for l,way in ((sorted(f),1),(sorted(r),-1)): B+=[[1,int(round(50*(u+w))),13,0] for u,w in zip(l,l[1:])]+[[17,int(round(100*u)),192,way] for u in l]
    if f and r and min(f)-max(r)<4.6: B.append([2,int(round(50*(min(f)+max(r)))),42,0])
    elif f and r: B+=[[0,int(round(100*(min(f)-1.65))),10,0],[0,int(round(100*(max(r)+1.65))),10,0]]
    if e[7]&1: B.append([0,int(round(100*(a+2.4))),10,0])
    if e[7]&2: B.append([0,int(round(100*(b-2.4))),10,0])
    if e[3] in (1,2): B+=[[0,int(round(100*max(a+.3,min(al)-1.75))),12,0],[0,int(round(100*min(b-.3,max(al)+1.75))),12,0]]
    if q and any(u[0]==27 for u in q[7]): B.append([27,cm(f or r)[0],100,1 if f else -1])
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; mx,mz=(np.interp(d[-1]/2,d,P[:,k]) for k in (0,1))
    new=[i,int(round(mx*10)),int(round(mz*10)),cm(f),cm(r),int(round(100*(a+1.18))) if e[7]&1 else 0,int(round(100*(b-1.18))) if e[7]&2 else 0,B+keep]
    if q: q[:]=new
    else: PA['R'].append(new)
# closed pieces, and what would be a dead end without them
import scipy.sparse as sp, scipy.sparse.csgraph as cg
for i in closed: E[i][4]=0
s=[];t=[]
for e in E:
    if e[3]==4 or e[4]!=1: continue
    if e[16]: s.append(e[0]); t.append(e[1])
    if e[17]: s.append(e[1]); t.append(e[0])
_,lab=cg.connected_components(sp.csr_matrix((np.ones(len(s)),(s,t)),(len(N),len(N))),directed=True,connection='strong'); big=collections.Counter(lab).most_common(1)[0][0]; also=[i for i,e in enumerate(E) if e[4]==1 and e[3]!=4 and not(lab[e[0]]==big and lab[e[1]]==big)]
print('moved',len(done),'pieces; left as they are',dict(left),'; closed',[(i,nm[E[i][2]]) for i in closed],'and with them',[(i,nm[E[i][2]]) for i in also][:20],len(also))
d=lambda l:' '.join('%.1f'%v for v in l)
for i,old,v,L,m,a,b,f,r in done:
    if m[1]>-1160 and m[0]<2750 and L>18: print('%5d %-20s %6.0f,%6.0f %4.0f m %s %.2f > %.2f   f %s | r %s  ->  f %s | r %s   curbs %.1f %.1f parked %d'%(i,nm[E[i][2]][:20],*m,L,'*' if i in REC else ' ',old,v,d(a),d(b),d(f),d(r),E[i][5]/100,E[i][6]/100,E[i][7]))
PA['R'].sort(key=lambda q:q[0])
if WRITE:
    for i in also: E[i][4]=0
    open(A+'city/roads.json','w').write(json.dumps(D,separators=(',',':'),ensure_ascii=False)); open(A+'streets/paint.json','w').write(json.dumps(PA,separators=(',',':'),ensure_ascii=False)); print('written')
