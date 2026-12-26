# ground, markings and street furniture for one 512 m cell (four 256 m tiles) -> gt/cx_cz.pkl.  python3 -B work3.py [cx,cz ...]
import sys, time, collections, random
from multiprocessing import Pool
from common import *
from shapely import STRtree
import mapbox_earcut as ec
C=512; GR=.01
CL=dict(road=0,walk=1,curb=2,lot=3,grass=4,path=5,plaza=6,parking=7,median=8,pier=9,court=10,dirt=11,turf=12,play=13,pool=14,lake=15,track=16,board=17)
Y=pickle.load(open('layers.pkl','rb')); D=pickle.load(open('net.pkl','rb')); E=D['E']; ND=D['node']; DEG=D['deg']; DK=pickle.load(open('decks.pkl','rb'))
T={k:STRtree(v) for k,v in Y.items()}
GE=[i for i,e in enumerate(E) if e['c']=='g']; GL=np.array([sg.LineString(E[i]['l']) for i in GE],object); GT=STRtree(GL); GPOS={i:k for k,i in enumerate(GE)}
FT_=pickle.load(open('foot.w.pkl','rb')); FT_=[f[0] for f in FT_ if f[0].bounds[2]>-2300 and f[0].bounds[0]<4900 and f[0].bounds[3]>-6100 and f[0].bounds[1]<7300]; FTT=STRtree(FT_)
def pts(f): return pickle.load(open(f+'.w.pkl','rb'))
def ll(f,la='latitude',lo='longitude'):
    R=[r for r in rows(f+'.ndjson') if r.get(la) and r.get(lo)]; x,z=wll([float(r[lo]) for r in R],[float(r[la]) for r in R]); return [(float(x[i]),float(z[i]),R[i]) for i in range(len(R))]
PT=dict(trees=[(t[0],t[1],t[2],t[3]) for t in pts('trees') if t[4]=='Alive'],hyd=[(h[0],h[1]) for h in pts('hydrants')],bask=ll('baskets'),news=ll('newsstands'),shel=ll('shelters'),subw=ll('subway','entrance_latitude','entrance_longitude'),rack=ll('racks'),seat=ll('seats'))
PX={k:np.array([(q[0],q[1]) for q in v]) for k,v in PT.items()}
AREA={}
def uni(L): return shapely.union_all(shapely.set_precision(np.array(L,object),GR),grid_size=GR) if len(L) else sg.Polygon()
def near(k,B): return [Y[k][i] for i in T[k].query(B,predicate='intersects')]
def plist(g):
    if g.is_empty: return []
    if g.geom_type=='Polygon': return [g]
    if hasattr(g,'geoms'): return [q for h in g.geoms for q in plist(h)]
    return []
def po(g):
    p=plist(g); return p[0] if len(p)==1 else shapely.MultiPolygon(p)
def segs(g):
    out=[]
    for p in plist(g):
        for r in [p.exterior,*p.interiors]: a=np.array(r.coords); out.append(np.column_stack([a[:-1],a[1:]]))
    return np.vstack(out) if out else np.zeros((0,4))
def ray(S,p,d,mx=60):
    """distance from p along the unit vector d to the first boundary segment"""
    if not len(S): return None
    ex,ez=S[:,2]-S[:,0],S[:,3]-S[:,1]; den=d[0]*ez-d[1]*ex; ok=np.abs(den)>1e-9; qx,qz=S[:,0]-p[0],S[:,1]-p[1]
    with np.errstate(all='ignore'): t=(qx*ez-qz*ex)/den; u=(qx*d[1]-qz*d[0])/den
    h=t[ok&(u>=-1e-6)&(u<=1+1e-6)&(t>.02)&(t<mx)]; return float(h.min()) if len(h) else None
def orient(p):
    try:
        a=np.array(p.minimum_rotated_rectangle.exterior.coords); d=np.diff(a,axis=0)[:2]; l=np.hypot(*d.T); v=d[int(np.argmax(l))]; return math.degrees(math.atan2(v[1],v[0]))%90
    except Exception: return 0
def tri(p):
    rs=[np.array(r.coords)[:-1] for r in [p.exterior,*p.interiors]]; v=np.vstack(rs).astype(np.float64); e=np.cumsum([len(r) for r in rs]).astype(np.uint32); return v,ec.triangulate_float64(v,e)
def at(l,s):
    """point and direction at distance s along polyline l"""
    d=np.hypot(*np.diff(l,axis=0).T); c=np.r_[0,np.cumsum(d)]; s=min(max(s,0),c[-1]); i=min(np.searchsorted(c,s,'right')-1,len(d)-1); i=max(i,0); t=(s-c[i])/max(d[i],1e-6); v=(l[i+1]-l[i])/max(d[i],1e-6); return l[i]+(l[i+1]-l[i])*t,v,c[-1]
def cell(c):
    t0=time.time(); cx,cz=c; x0,z0=cx*C,cz*C; B=sg.box(x0-30,z0-30,x0+C+30,z0+C+30); B2=sg.box(x0-170,z0-170,x0+C+170,z0+C+170); IN=sg.box(x0,z0,x0+C,z0+C)
    land=uni([p.intersection(B) for p in near('land',B)])
    if land.is_empty: return None
    R2=uni([p.intersection(B2) for p in near('road',B2)]).simplify(.04); med=uni([p.intersection(B2) for p in near('median',B2)]); mg=uni([p.intersection(B2) for p in near('medgrass',B2)]); M2=shapely.union(med,mg,grid_size=GR)
    M2=po(M2); R2=shapely.difference(po(R2),M2,grid_size=GR) if not M2.is_empty else R2
    R2=shapely.union_all([p for p in plist(R2) if p.area>3]) if not R2.is_empty else R2
    land=po(land); R=po(shapely.intersection(po(shapely.intersection(R2,B,grid_size=GR)),land,grid_size=GR)); out=[]; occ=R
    curb=shapely.difference(po(shapely.intersection(R.buffer(.17,quad_segs=2),land,grid_size=GR)),R,grid_size=GR) if not R.is_empty else sg.Polygon(); 
    def put(k,g,ang=None):
        nonlocal occ
        g=po(shapely.set_precision(po(g),GR))
        if g.is_empty: return
        h=po(shapely.difference(g,po(occ),grid_size=GR)); h=shapely.intersection(h,land,grid_size=GR)
        ps=[p for p in plist(h) if p.area>.05]
        if not ps: return
        occ=po(shapely.union(occ,shapely.MultiPolygon(ps),grid_size=GR))
        for p in ps: out.append((CL[k],ang if ang is not None else 0,p))
    for p in plist(R): out.append((0,0,p))
    put('curb',curb)
    for nm,k in (('median','median'),('medgrass','grass'),('lake','lake'),('pool','pool'),('court','court'),('diamond','dirt'),('track','track'),('turf','turf'),('play','play')):
        for p in near(nm,B): put(k,p.intersection(B),orient(p) if k in('court','play') else 0)
    for nm,k in (('walk','walk'),('path','path')):
        for p in near(nm,B): put(k,p.intersection(B),orient(p))
    for nm,k in (('plaza','plaza'),('board','board'),('parking','parking'),('park','grass'),('green','grass'),('vacant','lot'),('pier','pier')):
        for p in near(nm,B): put(k,p.intersection(B),orient(p) if k!='grass' else 0)
    rest=shapely.difference(land,po(occ),grid_size=GR)
    for p in plist(rest):
        if p.area>.05: out.append((3,0,p))
    walls=[]                                                       # curb faces (0) and the shore (1), lake edges (2)
    inner=lambda a:np.all((np.abs(a[:,[0,2]]-(x0-30))>.02)|(np.abs(a[:,[0]]-a[:,[2]])>.02),axis=1)&np.all((np.abs(a[:,[0,2]]-(x0+C+30))>.02)|(np.abs(a[:,[0]]-a[:,[2]])>.02),axis=1)&np.all((np.abs(a[:,[1,3]]-(z0-30))>.02)|(np.abs(a[:,[1]]-a[:,[3]])>.02),axis=1)&np.all((np.abs(a[:,[1,3]]-(z0+C+30))>.02)|(np.abs(a[:,[1]]-a[:,[3]])>.02),axis=1)
    S=segs(sg.polygon.orient(R) if R.geom_type=='Polygon' else shapely.MultiPolygon([sg.polygon.orient(p) for p in plist(R)])) if not R.is_empty else np.zeros((0,4))
    if len(S): walls.append((0,S[inner(S)]))
    SL=segs(shapely.MultiPolygon([sg.polygon.orient(p) for p in plist(land)])); 
    if len(SL): walls.append((1,SL[inner(SL)]))
    LK=[sg.polygon.orient(p) for k,_,p in out if k==CL['lake']]
    if LK: SK=segs(shapely.MultiPolygon(LK)); walls.append((2,SK[inner(SK)]))
    BS=segs(R2); X=[Y['cross'][i] for i in T['cross'].query(B2,predicate='intersects')]; XT=STRtree(X) if X else None
    # ---- edges: how wide the street really is, crosswalks, stop lines, lane lines
    mk=[]; ed={}; props=[]; info={}
    loc=[GE[k] for k in GT.query(B2,predicate='intersects')]
    def junction(n): return len([i for i in DEG[n] if E[i]['c']=='g' and E[i]['rw'] in(1,3,9,2)])
    def leave(i,end):
        """how far along edge i (from its end `end`) the crossing goes"""
        e=E[i]; l=e['l'] if end==0 else e['l'][::-1]; n=e['a'] if end==0 else e['b']; p=ND[n]
        if XT is not None:
            for k in XT.query(sg.Point(p).buffer(3),predicate='intersects'):
                Ln=sg.LineString(l); q=Ln.intersection(X[k].buffer(.3)); g=[h for h in (q.geoms if hasattr(q,'geoms') else [q]) if h.geom_type=='LineString']
                g=[h for h in g if h.distance(sg.Point(l[0]))<3.5]
                if g: return max(Ln.project(sg.Point(c)) for h in g for c in (h.coords[0],h.coords[-1]))
        w=0
        for j in DEG[n]:
            if j!=i and E[j]['c']=='g':
                a=at(l,1)[1]; m=E[j]['l'] if E[j]['a']==n else E[j]['l'][::-1]; b=at(m,1)[1]; s=abs(a[0]*b[1]-a[1]*b[0])
                if s>.35: w=max(w,E[j]['w']/2/s)
        return w+.6 if w else 0
    for i in loc:
        e=E[i]; l=e['l']; L=e['L']; own=x0<=at(l,L/2)[0][0]<x0+C and z0<=at(l,L/2)[0][1]<z0+C
        r={'dA':0,'dB':0,'xA':0,'xB':0}; street=e['rw'] in(1,3)
        for end,k in ((0,'A'),(1,'B')):
            n=e['a'] if end==0 else e['b']
            if junction(n)>=3 or (junction(n)==2 and street and any(at(E[j]['l'] if E[j]['a']==n else E[j]['l'][::-1],1)[1]@at(l if end==0 else l[::-1],1)[1]>-.5 for j in DEG[n] if j!=i and E[j]['c']=='g')): r['d'+k]=min(leave(i,end),L*.48)
        W=[]                                                       # measured half widths at three places
        for f in (.3,.5,.7):
            s=r['dA']+(L-r['dA']-r['dB'])*f; p,v,_=at(l,s); nl=np.array([v[1],-v[0]]); a,b=ray(BS,p,nl,32),ray(BS,p,-nl,32)      # nl: to the left of travel (y down)
            W.append((a,b))
        ok=[w for w in W if w[0] and w[1] and w[0]+w[1]<44]
        if ok: wl,wr=float(np.median([w[0] for w in ok])),float(np.median([w[1] for w in ok]))
        else: wl=wr=e['w']/2
        r['wl'],r['wr']=wl,wr
        if own: info[i]=r
        w=wl+wr; long=L-r['dA']-r['dB']; r['long']=long
        for end,k in ((0,'A'),(1,'B')):                            # crosswalk across this end
            n=e['a'] if end==0 else e['b']; P=ND[n]
            if not r['d'+k] or not street or junction(n)<3 or long<13 or e['name'].startswith(('FRANKLIN D','CENTRAL PARK')) : continue
            ll_=l if end==0 else l[::-1]; s=r['d'+k]+.5+1.75; p,v,_=at(ll_,s); nl=np.array([v[1],-v[0]]); a,b=ray(BS,p,nl,34),ray(BS,p,-nl,34)
            if not a or not b or a+b>36 or a+b<4: continue
            r['x'+k]=s+1.75; A_,B_=p+nl*a,p-nl*b
            if x0<=p[0]<x0+C and z0<=p[1]<z0+C:
                mk.append((4 if (w>8 or e['n']>1) else 14,A_[0],A_[1],B_[0],B_[1],3.4,0))
                props.append(('xw',A_[0],A_[1],B_[0],B_[1],n,i,end))
                into=(end==1 and e['dir']>=0) or (end==0 and e['dir']<=0)      # traffic arrives here
                if into:
                    q,v,_=at(ll_,s+1.75+1.3); a,b=ray(BS,q,nl,34),ray(BS,q,-nl,34)
                    if a and b and a+b<36:
                        # ll_ runs away from the junction, so arriving traffic drives against v: its right is nl's side
                        if e['dir']==0: c0=q+nl*(a-.25); c1=q-nl*((b-a)/2-.1)
                        else: c0=q+nl*(a-.25); c1=q-nl*(b-.25)
                        mk.append((5,c0[0],c0[1],c1[0],c1[1],.42,0))
        if not own or not street and e['rw'] not in(2,9): continue
        n=max(1,e['n']); s0,s1=(r['xA'] or r['dA'])+1.8,L-(r['xB'] or r['dB'])-1.8
        if s1-s0<9: continue
        pk=e['p'] if street else 0; 
        if street and pk==0 and w>(n*3.0+2.2): pk=1 if w<n*3+4.4 else 2
        pw=2.35; cw=w-pk*pw; 
        while cw/n<2.6 and pk>0: pk-=1; cw=w-pk*pw
        n=max(1,min(n,int(cw//2.55) or 1)); lw=cw/n
        if lw>4.6 and n<6 and e['dir']!=0: n=min(6,int(round(cw/3.35))); lw=cw/n
        pl=1 if pk==2 or (pk==1 and i%2) else 0; pr=pk-pl
        r.update(n=n,lw=lw,pl=pl,pr=pr,pw=pw,s0=s0,s1=s1)
        left=wl-pl*pw                                              # left edge of the moving lanes, measured from the centre line, left positive
        nf=n if e['dir']==1 else 0 if e['dir']==-1 else (n+1)//2; r['nf']=nf
        def line(kind,off,wd,a=s0,b=s1):
            cs=np.r_[0,np.cumsum(np.hypot(*np.diff(l,axis=0).T))]; ks=[a]+[c for c in cs if a+1<c<b-1]+[b]; ph=0
            q=[]; 
            for s in ks: p,v,_=at(l,s); q.append(p+np.array([v[1],-v[0]])*off)
            for u,v in zip(q[:-1],q[1:]): mk.append((kind,u[0],u[1],v[0],v[1],wd,ph%12)); ph+=float(np.hypot(*(v-u)))
        big=e['rw']==2 or n>=2
        for k in range(1,n):
            off=left-k*lw
            if e['dir']==0 and k==n-nf: line(2,off,.42)            # two way: yellow between directions (left lanes run the other way)
            else: line(1,off,.13)
        if n==1 and e['dir']==0 and w>8.5: line(2,left-lw/2,.42)
        if n>=2 and street and w>10:
            if pl: line(0,left,.1)
            if pr: line(0,left-n*lw,.1)
        if e['rw']==2: line(0,wl-.35,.14); line(0,-(wr-.35),.14)
        for k in range(n): line(17,left-(k+.5)*lw,min(lw*.62,2.1))   # oil and tyre wear down each lane
        if street and n>=3 and s1-s0>45 and e['dir']!=0:             # arrows by the stop line
            t=1 if e['dir']==1 else -1
            for k in range(n):
                p,v,_=at(l,s1-9 if t==1 else s0+9); q=p+np.array([v[1],-v[0]])*(left-(k+.5)*lw); d=v*t; kk=8
                lk=k if t==1 else n-1-k                              # lane from the driver's left
                if lk==0: kk=9
                elif lk==n-1: kk=10
                mk.append((kk,*(q-d*1.5),*(q+d*1.5),1.5,0))
        # parked cars
        if street:
            for side,has in ((1,pl),(-1,pr)):
                if not has: continue
                s=s0+3.5+((i*7919)%97)/97*2
                while s<s1-6:
                    p,v,_=at(l,s); nl=np.array([v[1],-v[0]]); q=p+nl*side*((wl if side>0 else wr)-1.12); h=int(abs(q[0]*31.7+q[1]*17.3))%100
                    # cars face the way traffic on that side goes
                    f=v if (e['dir']==1 or (e['dir']==0 and side<0)) else -v
                    if x0<=q[0]<x0+C and z0<=q[1]<z0+C: props.append(('car',q[0],q[1],math.atan2(f[0],f[1]),h))
                    s+=6.35+((i*31+int(s)*17)%10)/10*.9
    # ---- furniture
    rnd=random.Random(cx*7919+cz*104729); RS=segs(R2); used=[]
    def curbdir(p):
        k=GT.query_nearest(sg.Point(p),max_distance=45)
        if not len(k): return None
        i=GE[k[0]]; l=E[i]['l']; g=GL[k[0]]; s=g.project(sg.Point(p)); q,v,_=at(l,s); return q,v,i,s
    def free(p,r):
        for q in used:
            if (q[0]-p[0])**2+(q[1]-p[1])**2<(q[2]+r)**2: return False
        return True
    def add(k,x,z,yaw,v=0,r=.5,force=False):
        if not (x0<=x<x0+C and z0<=z<z0+C): return False
        if not force and not free((x,z),r): return False
        used.append((x,z,r)); props.append((k,float(x),float(z),float(yaw),v)); return True
    def inb(p): return len(FTT.query(sg.Point(p),predicate='within'))>0
    def snap(p,off=.75):
        """put street furniture on the pavement just behind the curb"""
        c=curbdir(p)
        if not c: return None
        q,v,i,s=c; d=np.array(p)-q; m=np.hypot(*d); d=np.array([v[1],-v[0]])*(1 if (d@np.array([v[1],-v[0]]))>=0 else -1); a=ray(BS,q,d,30)
        if a is None: return None
        r=q+d*(a+off); return (float(r[0]),float(r[1]),math.atan2(-d[0],-d[1]),v)
    def pick(k):
        a=PX[k]; return [PT[k][i] for i in np.nonzero((a[:,0]>=x0)&(a[:,0]<x0+C)&(a[:,1]>=z0)&(a[:,1]<z0+C))[0]]
    def toroad(p):
        """yaw that faces the street, the direction along it, and the distance to its curb"""
        c=curbdir(p)
        if not c: return None
        q,v,i,s=c; d=q-np.array(p); m=np.hypot(*d) or 1; d=d/m; t=ray(RS,p,d,30); return math.atan2(d[0],d[1]),v,t if t is not None else 9,d,i,s
    for q in props[:]:                                             # corners: signals, baskets, signs
        if q[0]!='xw': continue
        used.append((q[1],q[2],1.0)); used.append((q[3],q[4],1.0))
    for h in pick('hyd'): 
        t=snap(h,.55); 
        if t: add('hydrant',t[0],t[1],t[2],0,.35,True)
    for r_ in pick('shel'):
        t=snap(r_[:2],1.5); 
        if t: add('shelter',t[0],t[1],t[2],0,2.4)
    for r_ in pick('news'):
        t=snap(r_[:2],1.75); 
        if t: add('newsstand',t[0],t[1],t[2]+math.pi,0,2.2)
    for r_ in pick('subw'):
        ty=r_[2].get('entrance_type') or ''; t=toroad(r_[:2])
        if t and ('Stair' in ty) and t[2]<9:
            v=t[1]; add('subway',r_[0],r_[1],math.atan2(v[0],v[1]),(r_[2].get('daytime_routes') or '')+'|'+(r_[2].get('stop_name') or ''),2.6)
    for tr in pick('trees'):
        
        if not inb(tr[:2]): add('tree',tr[0],tr[1],rnd.random()*6.28,(tr[2],tr[3]),.7,True)
    for r_ in pick('rack')[::2]:
        t=snap(r_[:2],.8); 
        if t: add('rack',t[0],t[1],t[2],0,.6)
    for r_ in pick('seat'):
        t=snap(r_[:2],1.1)
        if t: add('bench',t[0],t[1],t[2]+math.pi,0,1)
    for r_ in pick('bask'):
        t=snap(r_[:2],.75); 
        if t: add('basket',t[0],t[1],t[2],0,.4)
    for i in info:                                                 # lamps, meters, boxes, bags, grates along each block
        e=E[i]; r=info[i]; l=e['l']
        if 's0' not in r or e['rw'] not in(1,2,3): continue
        s0,s1=r['s0'],r['s1']; W=r['wl']+r['wr']; sides=(1,-1)
        if W<7.5: sides=(1,) if i%2 else (-1,)
        for sd in sides:
            s=s0+(2 if sd>0 else 14)+3
            while s<s1:
                p,v,_=at(l,s); nl=np.array([v[1],-v[0]])*sd; a=ray(BS,p,nl,30)
                if a and a<26:
                    q=p+nl*(a+.62); add('lamp',q[0],q[1],math.atan2(-nl[0],-nl[1]),1 if W>14 else 0,.4)
                s+=33 if W>10 else 38
            if e['rw']!=1 or W<6: continue
            s=s0+rnd.random()*10
            while s<s1:
                p,v,_=at(l,s); nl=np.array([v[1],-v[0]])*sd; a=ray(BS,p,nl,30); s+=6+rnd.random()*20
                if not a or a>26: continue
                q=p+nl*(a+.62); yaw=math.atan2(-nl[0],-nl[1]); u=rnd.random()
                if u<.10: add('mailbox',q[0],q[1],yaw,0,.5)
                elif u<.22: add('meter',q[0],q[1],yaw,0,.3)
                elif u<.34: add('news',q[0],q[1],yaw,rnd.randrange(9),1.0)
                elif u<.60: q=p+nl*(a+.9); add('bags',q[0],q[1],yaw+rnd.random(),rnd.randrange(9),1.0)
                elif u<.66: add('planter',q[0],q[1],yaw,rnd.randrange(3),.8)
                elif u<.72: add('link',q[0],q[1],yaw,0,.7)
                elif u<.80: add('sign',q[0],q[1],yaw,rnd.randrange(6),.25)
        for k in range(int((s1-s0)/24)):                            # covers and patches in the road
            s=s0+rnd.random()*(s1-s0); p,v,_=at(l,s); nl=np.array([v[1],-v[0]]); o=rnd.uniform(-r['wr']+1.2,r['wl']-1.2); q=p+nl*o
            if x0<=q[0]<x0+C and z0<=q[1]<z0+C: mk.append((16 if rnd.random()<.6 else 18,q[0]-v[0]*.4,q[1]-v[1]*.4,q[0]+v[0]*.4,q[1]+v[1]*.4,.8,rnd.randrange(12)) if rnd.random()<.6 else (19,q[0]-v[0]*rnd.uniform(1,3),q[1]-v[1]*2,q[0]+v[0]*2,q[1]+v[1]*2,rnd.uniform(1.2,2.6),rnd.randrange(12)))
    # ---- cut into tiles, triangulate
    tiles={}
    for a in (0,1):
        for b in (0,1):
            tx,tz=cx*2+a,cz*2+b; bx=sg.box(tx*256,tz*256,tx*256+256,tz*256+256); pg=[]
            for k,ang,p in out:
                if not p.intersects(bx): continue
                q=p if bx.contains(p) else shapely.intersection(p,bx,grid_size=GR)
                for h in plist(q):
                    if h.area<.02: continue
                    v,t=tri(h)
                    if len(t): pg.append((k,ang,v,t))
            wl=[]
            for k,S in walls:
                m=(S[:,[0,2]].mean(1)>=tx*256)&(S[:,[0,2]].mean(1)<tx*256+256)&(S[:,[1,3]].mean(1)>=tz*256)&(S[:,[1,3]].mean(1)<tz*256+256); wl+=[(k,*s) for s in S[m]]
            ins=lambda x,z:tx*256<=x<tx*256+256 and tz*256<=z<tz*256+256
            tiles[(tx,tz)]=dict(poly=pg,wall=wl,mk=[m for m in mk if ins((m[1]+m[3])/2,(m[2]+m[4])/2)],props=[p for p in props if p[0]!='xw' and ins(p[1],p[2])],xw=[p for p in props if p[0]=='xw' and ins((p[1]+p[3])/2,(p[2]+p[4])/2)])
    pickle.dump((tiles,info),open('gt/%d_%d.pkl'%c,'wb'),protocol=5)
    return c,sum(len(t['poly']) for t in tiles.values()),sum(len(p[2]) for t in tiles.values() for p in t['poly']),sum(len(t['mk']) for t in tiles.values()),collections.Counter(p[0] for t in tiles.values() for p in t['props']),round(time.time()-t0,1)
def safe(c):
    import traceback
    try: return cell(c)
    except Exception as e: return (c,'FAILED',traceback.format_exc()[-700:])
if __name__=='__main__':
    t=time.time()
    if len(sys.argv)>1 and sys.argv[1]!='all': cs=[tuple(int(v) for v in a.split(',')) for a in sys.argv[1:]]
    else: cs=[(cx,cz) for cx in range(-5,10) for cz in range(-12,14)]
    print('ready %.0fs'%(time.time()-t),flush=True); n=0; V=0
    with Pool(4) as p:
        for r in p.imap_unordered(safe,cs):
            if not r: continue
            if r[1]=='FAILED' or len(cs)<12: print(r,flush=True)
            else: n+=1; V+=r[2]
    print('cells',n,'verts',V,'%.0fs'%(time.time()-t))
