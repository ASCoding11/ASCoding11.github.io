# a period style, floor heights, shop fronts and roof gear for each building -> bt/<cell>.pkl.  python3 -B style.py cell...
import sys, collections, time
from multiprocessing import Pool
from common import *
from shapely import STRtree
S=dict(TENEMENT=0,BROWNSTONE=1,CASTIRON=2,LOFT=3,PREWAR=4,LIMESTONE=5,DECO=6,POSTWAR=7,PROJECT=8,INTL=9,PUNCHED=10,GLASS=11,MODCONDO=12,CIVIC=13,CHURCH=14,INDUSTRIAL=15,SCHOOL=16,THEATRE=17,TAXPAYER=18,RIBBON=19,CONCRETE=20,HOTEL=21,ROWHOUSE=22,GRID=23,ESB=24,CHRYSLER=25,WTC=26)
OFFICE={'INTL','PUNCHED','GLASS','RIBBON','DECO','LIMESTONE','CONCRETE','CIVIC','ESB','CHRYSLER','WTC','CASTIRON','LOFT','INDUSTRIAL','SCHOOL'}
D=pickle.load(open('net.pkl','rb')); GE=[e for e in D['E'] if e['c']=='g' and e['rw'] in(1,2,3)]; GT=STRtree([sg.LineString(e['l']) for e in GE])
Y=pickle.load(open('layers.pkl','rb')); RT=STRtree(Y['road'])
COOL=collections.defaultdict(list)
for r in rows('cooling.ndjson'):
    if r.get('the_geom'): COOL[str(r.get('bin') or '').split('.')[0]].append(r['the_geom'])
def yr(p): 
    try: return int(float(p.get('yearbuilt') or 0))
    except: return 0
# hand picks: (x, z) near the middle, then style and tint; tiers for towers newer than the 3D survey: [(scale, up to height)] and a spire
PICK=[(502,922,'ESB',0,None),(599,5626,'GLASS',2,[(1,68),(.86,329)]),(610,5704,'GLASS',3,[(1,20),(.9,298)]),
 (-124,-1015,'GLASS',4,[(1,98),(.62,300),(.55,392),(.44,440),(.3,472)]),(783,191,'GLASS',5,[(1,40),(.90,120),(.80,205),(.68,280),(.52,345),(.34,392),(.05,427)]),(792,-929,'GRID',0,[(1,426)]),
 (-898,1054,'GLASS',6,[(1,60),(.92,150),(.84,240),(.74,320),(.5,365),(.28,387)]),(-893,923,'PUNCHED',2,[(1,52),(.84,150),(.70,230),(.52,308)]),(-888,830,'GLASS',1,[(1,42),(.86,130),(.76,220),(.66,314)]),
 (335,-684,'GLASS',7,[(1,60),(.82,150),(.62,235),(.34,320)]),(-120,-1086,'PUNCHED',1,[(1,56),(.72,130),(.62,220),(.50,300),(.36,370),(.2,435)]),(-616,998,'GLASS',0,[(1,30),(.95,304)]),(-610,1082,'GLASS',2,[(1,30),(.95,275)]),
 (548,129,'GLASS',3,[(1,48),(.8,150),(.66,281)]),(684,5342,'MODCONDO',2,[(1,60),(.8,200),(.6,280)]),(-1026,1148,'GLASS',4,[(1,276)]),(618,5853,'GLASS',5,[(1,40),(.8,274)]),(695,1153,'GLASS',1,[(1,38),(.7,245)]),(1112,-380,'GLASS',0,[(1,40),(.82,244)])]
def classify(b,rnd,W):
    p=b['pl']; c=(p.get('bldgclass') or '')+' '; k=c[0]; y=yr(p); h=b['hm']; hd=(p.get('histdist') or '').lower(); own=(p.get('ownername') or '').upper(); lu=p.get('landuse') or ''; a=b['poly'].area
    nf=float(p.get('numfloors') or 0); f=nf or h/3.4
    if y==0: y=b['yr'] or 0
    r=rnd()
    iron=any(s in hd for s in('soho','noho','tribeca',"ladies'",'ladies')); vill=any(s in hd for s in('greenwich','brooklyn heights','cobble','mark','fort greene','vinegar','dumbo','south street','stuyvesant','charlton','macdougal','sullivan','boerum','east village','chelsea'))
    if 'HOUSING AUTH' in own and y>1933: return 'PROJECT'
    if k in 'AB': return 'MODCONDO' if y>1990 else ('ROWHOUSE' if (vill and r<.6) or r<.22 else 'BROWNSTONE')
    if k=='C' or (k=='S' and f<=7.5) or (k=='R' and f<=6.5 and 0<y<1946):
        if y>1990: return 'MODCONDO'
        if y>1946: return 'POSTWAR'
        if iron and h>15: return 'CASTIRON' if r<.6 else 'LOFT'
        if f<=4.6 and W<9: return 'ROWHOUSE' if (vill and r<.62) or r<.2 else 'BROWNSTONE' if r<.85 else 'TENEMENT'
        return 'TENEMENT'
    if k in 'DRS':
        if y and y<1946: return ('CASTIRON' if r<.45 else 'LOFT') if iron and f<14 else ('DECO' if y>1927 and h>75 and r<.5 else 'PREWAR')
        if y and y<1980: return 'POSTWAR' if r<.86 else 'CONCRETE'
        if y and y<1998: return 'POSTWAR' if r<.62 else 'PUNCHED' if r<.8 else 'GLASS'
        return ('GLASS' if r<.74 else 'PUNCHED' if r<.85 else 'MODCONDO') if h>58 else ('MODCONDO' if r<.78 else 'GLASS')
    if k=='O' or k=='Z' and h>30:
        if y and y<1920: return ('CASTIRON' if r<.4 else 'LOFT') if iron else 'LIMESTONE' if r<.58 else 'LOFT'
        if y and y<1946: return 'DECO' if h>66 and r<.8 else 'LIMESTONE' if r<.5 else 'LOFT'
        if y and y<1963: return 'RIBBON' if r<.62 else 'INTL' if r<.85 else 'POSTWAR'
        if y and y<1980: return 'INTL' if r<.66 else 'PUNCHED' if r<.88 else 'CONCRETE'
        if y and y<1999: return 'PUNCHED' if r<.6 else 'GLASS'
        return 'GLASS' if h>22 or r<.5 else 'MODCONDO'
    if k=='L': return ('CASTIRON' if (iron and r<.62) or (y and y<1896 and r<.4) else 'LOFT') if y<1946 else 'RIBBON'
    if k=='H':
        if y and y<1946: return 'LIMESTONE' if r<.45 else 'PREWAR' if r<.8 else 'LOFT'
        return ('HOTEL' if y<1992 or r<.5 else 'GLASS')
    if k=='K':
        if h<11.5: return 'TAXPAYER'
        if y and y<1946: return 'LOFT' if r<.45 else 'LIMESTONE' if r<.75 else 'TENEMENT'
        return 'GLASS' if y>1985 or r<.3 else 'RIBBON'
    if k in 'EFGTU': 
        if k=='G' and y>1955 and h>9: return 'CONCRETE'
        return 'INDUSTRIAL' if h<60 else 'CONCRETE'
    if k=='W': return 'SCHOOL' if h<38 else ('LIMESTONE' if y<1946 else 'GLASS' if y>1998 else 'CONCRETE')
    if k in 'YP': return 'CIVIC' if y<1950 else ('GLASS' if y>1996 else 'CONCRETE')
    if k in 'IN': return ('CIVIC' if h<28 else 'PREWAR') if y and y<1948 else ('GLASS' if y>1998 else 'CONCRETE' if r<.6 else 'PUNCHED')
    if k=='J': return 'THEATRE'
    if k=='M': return 'CHURCH' if a>170 and h>9 and c[:2] in('M1','M9','M2') else ('ROWHOUSE' if h<17 else 'CIVIC')
    if h<9: return 'TAXPAYER' if a<900 else 'INDUSTRIAL'
    if y and y<1946: return 'PREWAR' if h>24 else 'TENEMENT'
    return 'GLASS' if (y>1996 or h>90) else 'PUNCHED' if h>30 else 'INDUSTRIAL'
FH=dict(TENEMENT=3.05,BROWNSTONE=3.35,CASTIRON=4.1,LOFT=3.8,PREWAR=3.1,LIMESTONE=3.75,DECO=3.6,POSTWAR=2.9,PROJECT=2.75,INTL=3.75,PUNCHED=3.8,GLASS=3.9,MODCONDO=3.25,CIVIC=4.4,CHURCH=5,INDUSTRIAL=4.1,SCHOOL=4.0,THEATRE=5,TAXPAYER=4,RIBBON=3.7,CONCRETE=3.7,HOTEL=3.0,ROWHOUSE=3.15,GRID=4.75,ESB=3.66,CHRYSLER=3.75,WTC=4.0)
GH=dict(TENEMENT=3.9,BROWNSTONE=3.6,CASTIRON=5.0,LOFT=5.0,PREWAR=4.2,LIMESTONE=5.6,DECO=5.6,POSTWAR=3.8,PROJECT=3.0,INTL=6.0,PUNCHED=6.0,GLASS=5.6,MODCONDO=4.2,CIVIC=5.0,CHURCH=5,INDUSTRIAL=5.0,SCHOOL=4.2,THEATRE=5.5,TAXPAYER=4.3,RIBBON=5.0,CONCRETE=4.8,HOTEL=4.8,ROWHOUSE=3.5,GRID=9,ESB=9,CHRYSLER=8,WTC=20)
CORN={'TENEMENT','BROWNSTONE','CASTIRON','LOFT','PREWAR','LIMESTONE','CIVIC','ROWHOUSE','SCHOOL'}
def hsh(i,k=0): return ((int(i)*2654435761+k*40503*7919)&0xffffffff)/4294967296
def run(cell):
    t0=time.time(); B=pickle.load(open('st2/'+cell+'.pkl','rb')); out=[]; cnt=collections.Counter()
    for b in B:
        poly=b['poly']; a=poly.area
        if a<9 and b['h']<6: continue
        id_=int(b['id'] or 0); n=[0]
        def rnd(): n[0]+=1; return hsh(id_,n[0])
        c=poly.centroid; pick=next((q for q in PICK if (q[0]-c.x)**2+(q[1]-c.y)**2<30**2 and b['h']>90),None)
        if pick and pick[4] and b['src']!='m' or (pick and pick[4] and abs(b['h']-pick[4][-1][1])>25):
            e=sg.polygon.orient(poly.simplify(.6),1.0); m=np.array(e.exterior.coords)[:-1]; cc=np.array([c.x,c.y]); W=[]; RO=[]; y=0
            for s,y1 in pick[4]:
                q=cc+(m-cc)*s
                for i in range(len(q)): W.append((*q[i],*q[(i+1)%len(q)],y,y1,1 if y==0 else 2,y==0))
                RO.append((y1,[q])); y=y1
            b['walls']=W; b['roofs']=RO; b['h']=pick[4][-1][1]
        ar=[(sg.Polygon(r[0],r[1:]).buffer(0).area if len(r[0])>2 else 0,y) for y,r in b['roofs']]; big=[y for s,y in ar if s>.3*a]; b['hm']=hm=max(big) if big else b['h']
        F=[w for w in b['walls'] if w[6]==1 and w[7]]; wid=max([math.hypot(w[2]-w[0],w[3]-w[1]) for w in F],default=8)
        nm=pick[2] if pick else classify(b,rnd,wid); 
        if nm=='CASTIRON' and hm>32: nm='LOFT'
        p=b['pl']; ret=float(p.get('retailarea') or 0); cl=(p.get('bldgclass') or ' '); ov=(p.get('overlay1') or '')+(p.get('zonedist1') or '')
        nf=float(p.get('numfloors') or 0); fh=FH[nm]; gh=GH[nm]; top=1.1 if nm in CORN else .7
        shop=nm not in('PROJECT','CHURCH','CIVIC','SCHOOL','WTC','GRID') and (ret>0 or cl[0] in 'KS' or cl[:2] in('RK','RC','RM','RX') or nm=='TAXPAYER' or (ov[:2] in('C1','C2') and hsh(id_,77)<.55) or (ov[:2] in('C4','C5','C6') and hsh(id_,77)<.7 and nm!='BROWNSTONE'))
        if shop: gh=max(gh,4.2)
        if nf>=2 and hm>gh+4:
            f=(hm-gh-top)/max(1,nf-1)
            if .74*fh<f<1.36*fh: fh=f
            else: n_=max(1,round((hm-gh-top)/fh)); fh=(hm-gh-top)/n_
        elif hm>gh+3: n_=max(1,round((hm-gh-top)/fh)); fh=(hm-gh-top)/n_
        fh=min(max(fh,2.45),6.6); fl=0
        if shop: fl|=1
        # which street each front faces: 2 avenue or wide street, 1 side street
        W=b['walls']; ix=[i for i,w in enumerate(W) if w[6]==1 and w[7]]; fr={}
        if ix:
            P=[sg.Point((W[i][0]+W[i][2])/2,(W[i][1]+W[i][3])/2) for i in ix]; q=GT.query_nearest(P,max_distance=60,all_matches=False)
            for a_,g in zip(*q):
                e=GE[g]; w=W[ix[a_]]; L=math.hypot(w[2]-w[0],w[3]-w[1]); d=(w[2]-w[0])/max(L,1e-6),(w[3]-w[1])/max(L,1e-6); l=e['l']; k=l[-1]-l[0]; k=k/max(np.hypot(*k),1e-6); par=abs(d[0]*k[0]+d[1]*k[1])
                fr[ix[a_]]=(2 if e['w']>13.2 or 'AVE' in e['name'] or e['name']=='BROADWAY' else 1) if par>.6 else 3
        av=any(v==2 for v in fr.values()); FE=-1
        if nm=='TENEMENT' and hsh(id_,5)<.82 or nm=='CASTIRON' and hsh(id_,5)<.45 or nm=='LOFT' and hm<30 and hsh(id_,5)<.42:
            cand=[(math.hypot(W[i][2]-W[i][0],W[i][3]-W[i][1]),i) for i in fr if fr[i]!=3 and W[i][5]>hm-3 and W[i][5]-W[i][4]>9]
            cand=[q for q in cand if q[0]>4.2]; 
            if cand: FE=max(cand)[1]
        portal=False
        if b['h']>8:
            q=[Y['road'][i] for i in RT.query(poly,predicate='intersects')]; X=shapely.union_all([r.intersection(poly) for r in q]) if q else None
            portal=X is not None and X.area>14 and X.area>.03*a and X.area<.75*a
        wl=[]
        for i,w in enumerate(W):
            L=math.hypot(w[2]-w[0],w[3]-w[1]); y0,y1=w[4],w[5]; f=w[6]; k=f&3
            if portal and y0<5.4 and X.distance(sg.Point((w[0]+w[2])/2,(w[1]+w[3])/2))<.6:
                y0=5.4
                if y1<6: continue
            v=fr.get(i,0)
            if v==2: k|=4
            elif v==1: k|=8 
            if shop and w[7] and y0<1 and (v==2 or (v==1 and not av)): k|=16
            if i==FE: k|=32
            if nm in CORN and f==1 and y1>hm-1.2 and L>1.0: k|=64
            if y0<1: k|=128
            wl.append((w[0],w[1],w[2],w[3],y0,y1,k))
        gear=[]
        big=max(ar,key=lambda q:q[0]) if ar else None
        if hm>22 and hm<150 and (yr(p) or 1930)<1948 and nm in('LOFT','PREWAR','LIMESTONE','CASTIRON','DECO','TENEMENT') and hsh(id_,9)<.62:
            j=max(range(len(ar)),key=lambda j:ar[j][1] if ar[j][0]>26 else -1); y,rs=b['roofs'][j]
            if ar[j][0]>26: 
                q=sg.Polygon(rs[0],rs[1:]).buffer(0); q2=q.buffer(-2.4); q=(q2 if not q2.is_empty else q); g=q.representative_point(); gear.append(('tank',g.x,y,g.y,hsh(id_,10)*6.28,1+hsh(id_,11)*.35))
        for g in COOL.get(str(b['bin'] or '').split('.')[0],[])[:14]:
            for q in polys(g):
                if q.area<2.5 or not poly.buffer(1).contains(q.centroid): continue
                m=np.array(q.minimum_rotated_rectangle.exterior.coords) if q.minimum_rotated_rectangle.geom_type=='Polygon' else None
                if m is None: continue
                g_=q.centroid; y=max([y for y,rs in b['roofs'] if sg.Polygon(rs[0],rs[1:]).buffer(.3).contains(g_)],default=None)
                if y is None: continue
                d1,d2=m[1]-m[0],m[2]-m[1]; gear.append(('cool',g_.x,y,g_.y,math.atan2(d1[0],d1[1]),(float(np.hypot(*d1)),float(np.hypot(*d2)))))
        if hsh(id_,12)<.5 and hm<60 and big and big[0]>50 and nm in('TENEMENT','LOFT','PREWAR','POSTWAR','CASTIRON','ROWHOUSE','BROWNSTONE','TAXPAYER','INDUSTRIAL','MODCONDO'):
            y,rs=b['roofs'][ar.index(big)]; q=sg.Polygon(rs[0],rs[1:]).buffer(0).buffer(-1.6)
            if not q.is_empty:
                x0,z0,x1,z1=q.bounds
                for t in range(1+int(hsh(id_,13)*4)):
                    g=sg.Point(x0+(x1-x0)*hsh(id_,20+t),z0+(z1-z0)*hsh(id_,40+t))
                    if q.contains(g): gear.append((('vent','ac','stack','dish')[int(hsh(id_,60+t)*3.6)],g.x,y,g.y,math.atan2(q.bounds[2]-x0,1)+int(hsh(id_,80+t)*4)*1.5708,1))
        sof=[(5.4,X)] if portal else []
        out.append(dict(id=id_,cx=c.x,cz=c.y,style=S[nm],nm=nm,tint=(pick[3] if pick else int(hsh(id_,3)*8)),seed=int(hsh(id_,4)*256),fh=fh,gh=gh,nf=int(nf or 0),h=b['h'],hm=hm,flags=fl|(2 if portal else 0),walls=wl,roofs=b['roofs'],sof=sof,gear=gear,poly=poly,yr=yr(p),src=b['src'])); cnt[nm]+=1
    pickle.dump(out,open('bt/'+cell+'.pkl','wb'),protocol=5); return cell,len(out),cnt,round(time.time()-t0,1)
if __name__=='__main__':
    cs=sys.argv[1:] or open('cells.txt').read().split(); T=collections.Counter(); t=time.time()
    with Pool(4) as p:
        for r in p.imap_unordered(run,cs): T+=r[2]
    print(sum(T.values()),T,'%.0fs'%(time.time()-t))
