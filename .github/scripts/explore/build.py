# build.py PLACE OUTDIR : step 5 (see README.md here). Survey + map + hand notes (table_PLACE.py) -> the files a place loads:
# place.json (outlines, heights, roofs, walks, trees), ground.bin (the lie of the land), sky.bin (how much sky each spot sees).
# Run it in the folder that holds the downloaded data.
import os,sys,json,math,pickle,subprocess,gzip,numpy as np
from scipy import ndimage as nd
from shapely.geometry import Polygon,LineString,Point,box,MultiPolygon
from shapely.ops import unary_union,linemerge
from shapely import STRtree
from skimage.draw import polygon as skpoly
from common import *
import importlib
pl,outdir=sys.argv[1:3]; T=importlib.import_module('table_'+pl)
S=pickle.load(open(f'{pl}_b.pkl','rb')); B=S['B']; X0,X1,Y0,Y1=S['world']; Wb=box(X0,Y0,X1,Y1)
r=np.load(f'{pl}_ras.npz'); bx0,bx1,by0,by1,cs=r['b']; dem=r['dem']; dsm=r['dsm']; mult=r['mult']; H,W=dsm.shape
idx=nd.distance_transform_edt(np.isnan(dsm),return_distances=False,return_indices=True); D=dsm[tuple(idx)]
def ground(x,y): return nd.map_coordinates(dem,[(by1-np.asarray(y))-0.5,(np.asarray(x)-bx0)-0.5],order=1,mode='nearest')
Z0=getattr(T,'ZERO',None); Z0=float(ground([0.0],[0.0])[0]) if Z0 is None else float(Z0); print('origin ground',Z0)
def rc(x,y): return (by1-np.asarray(y))/cs,(np.asarray(x)-bx0)/cs
def rast(g,i0,j0,sh):
    m=np.zeros(sh,bool)
    for q,v in [(g.exterior,True)]+[(h,False) for h in g.interiors]:
        a=np.array(q.coords); i,j=rc(a[:,0],a[:,1]); rr,c=skpoly(i-i0,j-j0,sh); m[rr,c]=v
    return m
R1=lambda v:round(float(v),1); R2=lambda v:round(float(v),2)
def ring(c): return [[R2(x),R2(y)] for x,y in c]
def main_angle(g):
    # direction carrying the most wall length, modulo 90 degrees
    best={}
    a=np.array(g.exterior.coords)
    for p,q in zip(a[:-1],a[1:]):
        L=math.hypot(*(q-p)); t=round((math.degrees(math.atan2(q[1]-p[1],q[0]-p[0]))%90)/2)%45; best[t]=best.get(t,0)+L
    t=max(best,key=lambda k:best[k]+0.5*best.get((k+1)%45,0)+0.5*best.get((k-1)%45,0))
    # refine
    s=0;w=0
    for p,q in zip(a[:-1],a[1:]):
        L=math.hypot(*(q-p)); u=math.degrees(math.atan2(q[1]-p[1],q[0]-p[0]))%90; d=(u-t*2+45)%90-45
        if abs(d)<4: s+=d*L; w+=L
    return math.radians(t*2+(s/w if w else 0))
out=[]; roofin=[]; geoms=[]; MANS={}
def quad(ox,oy,deg,u,v):   # a rectangle in a frame turned to a compass heading: u runs along it, v to its left
    s_,c_=math.sin(math.radians(deg)),math.cos(math.radians(deg)); return [(ox+a*s_-b_*c_,oy+a*c_+b_*s_) for a,b_ in((u[0],v[0]),(u[1],v[0]),(u[1],v[1]),(u[0],v[1]))]
B2=[]
for b in B:
    for name,(ox,oy,deg,hw) in getattr(T,'CUT',[]):
        if b['n']==name:
            q=b['g'].difference(Polygon(quad(ox,oy,deg,(-hw,hw),(-hw,hw)))); parts=sorted([z for z in getattr(q,'geoms',[q]) if z.area>25],key=lambda z:-z.area); b=dict(b,g=parts[0]); B2+=[dict(b,g=z) for z in parts[1:]]
    B2.append(b)
B=B2
# a building of many heights, drawn on the map as one, is split into the parts its table gives: a rectangle in a frame, or a
# box cut out of its own outline, each with its own style, height and roof; None stands for whatever is left over
B2=[]
for b in B:
    ps=getattr(T,'PARTS',{}).get(b['n'])
    if not ps: B2.append(b); continue
    left=b['g']
    for i,(q,o) in enumerate(ps):
        if q is None: g=left.buffer(-0.4).buffer(0.4,join_style=2)
        elif len(q)==4 and not hasattr(q[0],'__len__'): g=b['g'].intersection(box(q[0],q[2],q[1],q[3]))
        else: g=Polygon(quad(*q[0],q[1],q[2],q[3]))
        left=left.difference(g.buffer(0.05))
        for z in getattr(g,'geoms',[g]):
            if z.geom_type=='Polygon' and z.area>12: B2.append(dict(b,g=z,n=b['n'] if o.get('named') else '',over=dict({'notower':True} if 'h' in o else {},**o)))
B=B2
# ramps: ground under steps modelled by hand
for ox,oy,deg,hw,prof in getattr(T,'RAMP',[]):
    s_,c_=math.sin(math.radians(deg)),math.cos(math.radians(deg)); jj,ii=np.meshgrid(np.arange(dem.shape[1]),np.arange(dem.shape[0])); X_=bx0+jj+.5-ox; Y_=by1-ii-.5-oy; u=X_*s_+Y_*c_; v=np.abs(-X_*c_+Y_*s_)
    k=np.clip(1-(v-hw)/1.0,0,1)*((u>=prof[0][0])&(u<=prof[-1][0])); dem=dem*(1-k)+k*(np.interp(u,[a for a,_ in prof],[z for _,z in prof])+Z0)
for bi,b in enumerate(B):
    g=b['g']; name=b['n']; ov=dict(T.default(b)); ov.update(T.TABLE.get(name,{})); ov.update(b.get('over',{}))
    for (nx,ny),o in T.AT:
        if g.contains(Point(nx,ny)): ov.update(o)
    if ov.get('drop'): continue
    base=b['g0']; ang=main_angle(g); fl=ov.get('fl',3.7)
    e=dict(s=ov['s'],p=[ring(g.exterior.coords[:-1])]+[ring(h.coords[:-1]) for h in g.interiors if Polygon(h).area>6],g=R2(base-Z0))
    if name or ov.get('name'): e['n']=name or ov['name']
    if b['new'] or 'h' in ov:
        eave=ov.get('h') or (b['nf'] or 4)*fl; pitched=ov.get('pitch') is not None; tan=ov.get('pitch') or 0; cap=None
    else:
        pitched=(b['flat']<0.55 and b['slope']>0.3 and b['p95']-b['eave']>1.2)
        if ov.get('roof')=='flat': pitched=False
        if ov.get('roof')=='pitch': pitched=True
        if pitched:
            eave=b['eave']; tan=ov.get('tan') or min(1.75,max(0.3,(b['p95']-eave)/max(2.0,min(b['inr'],9)*0.92))); cap=b['p95']+1.5-eave
        else:
            eave=b['eave'] if b['flat']<0.55 else b['med']; tan=0; cap=None
    e['h']=R1(max(2.6,eave)); 
    if pitched: e['t']=R2(tan); roofin.append(dict(id=str(len(out)),rings=[[*map(list,g.exterior.coords)]]+[[*map(list,h.coords)] for h in g.interiors if Polygon(h).area>6],gmin=3.5,gmax=ov.get('gmax',17),gable=ov.get('gable',True)));
    if cap and pitched: e['c']=R1(cap)
    if ov.get('hand'): e['hand']=ov['hand']
    if ov.get('mans') and not ov.get('hand'): MANS[len(out)]=ov['mans']
    if ov.get('nobed'): e['nobed']=1      # no shrubs round it
    if ov.get('open'): e['open']=1        # you can walk about inside: its walls are only where landmarks.js puts them
    e['fl']=fl
    # towers and raised blocks: what stands well above the roof the outline alone would give
    if not b['new'] and not ov.get('notower') and not ov.get('hand') and 'tw' not in ov:
        x0,y0,x1,y1=g.bounds; i0,i1=int((by1-y1)/cs)-2,int((by1-y0)/cs)+3; j0,j1=int((x0-bx0)/cs)-2,int((x1-bx0)/cs)+3; i0=max(i0,0);j0=max(j0,0)
        sub=D[i0:i1,j0:j1]; m=rast(g,i0,j0,sub.shape); dist=nd.distance_transform_edt(np.pad(m,1))[1:-1,1:-1]*cs
        ii,jj=np.mgrid[0:sub.shape[0],0:sub.shape[1]]; X=bx0+(jj+j0+.5)*cs; Y=by1-(ii+i0+.5)*cs
        z=sub+ground(X,Y)-base; roof=eave+(np.minimum(tan*dist,cap) if pitched else 0)
        mu=nd.uniform_filter((mult[i0:i1,j0:j1]>0.5).astype(float),5)
        res=(z-roof>(4.0 if pitched else 2.6))&m; res=nd.binary_opening(res,np.ones((3,3))); lab,n=nd.label(res)
        tw=[]
        for t in range(1,n+1):
            q=lab==t; A=q.sum()*cs*cs
            if A<14 or mu[q].mean()>0.3: continue
            top=np.percentile(z[q],70 if A<150 else 50); peak=np.percentile(z[q],98)
            c,s_=math.cos(ang),math.sin(ang); u=X[q]*c+Y[q]*s_; v=-X[q]*s_+Y[q]*c
            u0,u1,v0,v1=np.percentile(u,1)-.3,np.percentile(u,99)+.3,np.percentile(v,1)-.3,np.percentile(v,99)+.3
            fill=A/((u1-u0)*(v1-v0))
            if fill<0.6: continue
            P=[(uu*c-vv*s_,uu*s_+vv*c) for uu,vv in((u0,v0),(u1,v0),(u1,v1),(u0,v1))]
            tw.append(dict(p=ring(P),h=R1(top),k=R1(peak)))
        if tw: e['tw']=tw
    if 'tw' in ov: e['tw']=[dict(p=ring(quad(*q[0],q[1],q[2],q[3])),h=R1(q[4]),k=R1(q[5] if len(q)>5 else q[4]),**({'w':1} if len(q)>6 else {})) for q in ov['tw']]
    out.append(e); geoms.append(g)
json.dump(roofin,open('roofs_in.json','w')); subprocess.run(['node',os.path.join(os.path.dirname(os.path.abspath(__file__)),'roofs.mjs'),'roofs_in.json','roofs_out.json'],check=True)
RO=json.load(open('roofs_out.json'))
for k,f in RO.items(): out[int(k)]['r']=[[q['g'],[[*v] for v in q['v']]] for q in f]
for e in out:
    if 't' in e and 'r' not in e: del e['t']
# party walls: edges that touch a neighbour of at least the same height
tree=STRtree(geoms)
for k,e in enumerate(out):
    bl=[]
    for ri,rg in enumerate(e['p']):
        n=len(rg); a=sum(rg[i][0]*rg[(i+1)%n][1]-rg[(i+1)%n][0]*rg[i][1] for i in range(n)); sgn=1 if a>0 else -1
        for i in range(n):
            p,q=rg[i],rg[(i+1)%n]; L=math.hypot(q[0]-p[0],q[1]-p[1])
            if L<1.2: continue
            nx,ny=(q[1]-p[1])/L*sgn,-(q[0]-p[0])/L*sgn
            hit=0
            for f in (0.25,0.5,0.75):
                pt=Point(p[0]+(q[0]-p[0])*f+nx*0.7,p[1]+(q[1]-p[1])*f+ny*0.7)
                for o in tree.query(pt):
                    if o!=k and geoms[o].contains(pt) and out[o]['h']+out[o]['g']>e['h']+e['g']-2.5: hit+=1;break
            if hit>=2: bl.append([ri,i])
    if bl: e['bl']=bl
# mansard roofs (`mans` in the place's table: how far in and how far up the steep part goes): the outline drawn in along the street
# and the courtyards, but not where a building stands against its neighbour, and a low roof (roofs.mjs) on top of that
def drawn_in(rg,d,hole):
    n=len(rg); a=sum(rg[i][0]*rg[(i+1)%n][1]-rg[(i+1)%n][0]*rg[i][1] for i in range(n)); sg=(1 if a>0 else -1)*(-1 if hole else 1); o=[]
    for i in range(n):
        p0,p,p1=rg[i-1],rg[i],rg[(i+1)%n]; l0=math.dist(p0,p) or 1; l1=math.dist(p,p1) or 1; n0=(-(p[1]-p0[1])/l0*sg,(p[0]-p0[0])/l0*sg); n1=(-(p1[1]-p[1])/l1*sg,(p1[0]-p[0])/l1*sg); d0,d1=d[i-1],d[i]; D=n0[0]*n1[1]-n0[1]*n1[0]
        if abs(D)<0.26: m=(d0+d1)/2; o.append((p[0]+(n0[0]+n1[0])/2*m,p[1]+(n0[1]+n1[1])/2*m)); continue
        o.append((p[0]+(d0*n1[1]-d1*n0[1])/D,p[1]+(n0[0]*d1-n1[0]*d0)/D))
    return o
mans=[]; flatb=0
for k,e in enumerate(out):
    if k not in MANS: continue
    d0,rise=MANS[k]; bl={(r_,i) for r_,i in e.get('bl',[])}; g=geoms[k].buffer(0.02); ok=None
    for f in (1,0.7,0.45):
        rr=[drawn_in(rg,[0 if (ri,i) in bl else d0*f for i in range(len(rg))],ri>0) for ri,rg in enumerate(e['p'])]; q=Polygon(rr[0],rr[1:])
        if q.is_valid and g.contains(q) and q.area>0.3*g.area and all(math.dist(u,v)<4*d0 for ra,rb in zip(rr,e['p']) for u,v in zip(ra,rb)): ok=rr; break
    if not ok: e['h']=R1(e['h']+rise*0.72); flatb+=1; continue
    e['mz']=[R1(rise),[ring(c) for c in ok]]; mans.append(dict(id=str(k),rings=[[[R2(x),R2(y)] for x,y in c+[c[0]]] for c in ok],gable=False,stand=[[ok[r_][i],ok[r_][(i+1)%len(ok[r_])]] for r_,i in bl]))
if mans:
    json.dump(mans,open('roofs_in.json','w')); subprocess.run(['node',os.path.join(os.path.dirname(os.path.abspath(__file__)),'roofs.mjs'),'roofs_in.json','roofs_out.json'],check=True)
    for k,f in json.load(open('roofs_out.json')).items(): out[int(k)]['mr']=[[[*v] for v in q['v']] for q in f if not q['g']]
    print('mansards',len(mans),'too narrow for one',flatb)
# ways
WID=dict(motorway=12,trunk=12,primary=12.5,secondary=11,tertiary=9.5,residential=8.5,unclassified=7,living_street=6,service=4.6,track=3,footway=2.6,path=1.7,cycleway=3,steps=2.8,pedestrian=5,unknown=3)
ways=[]; steps=[]; passes=[]
btree=STRtree(geoms)
for s in load(pl,'segment'):
    g=s['g']
    if g.geom_type!='LineString' or s['subtype']!='road' or not g.intersects(Wb): continue
    fl=[v for f in (s['road_flags'] or []) if f['between'] is None for v in f['values']]
    lv=[f['value'] for f in (s['level_rules'] or []) if f['between'] is None]
    if 'is_indoor' in fl or 'is_tunnel' in fl or (lv and lv[0]<0): continue
    c=s['class']; w=WID.get(c,3)
    if any(g.distance(Point(x,y))<rr for x,y,rr in getattr(T,'NOWAY',[])): continue
    if s['subclass'] in('sidewalk','crosswalk'): w=2.2
    if s['subclass']=='driveway': w=3.4
    if s['subclass']=='parking_aisle': w=5.6
    for q in (s['width_rules'] or []):
        if q['between'] is None: w=q['value']
    surf=[q['value'] for q in (s['road_surface'] or [])]
    kind='f' if c in('footway','path','steps','cycleway','pedestrian') else 'r'
    mat=2 if kind=='r' else 0      # 0 bluestone, 1 concrete, 2 asphalt, 3 gravel, 4 brick
    if kind=='f':
        mat=T.walk(s,g)
        if 'gravel' in surf or 'unpaved' in surf: mat=getattr(T,'GRAVEL',3)
    gg=g.intersection(Wb)
    if hasattr(T,'CLEAR'): g=gg=gg.difference(T.CLEAR)      # ground laid out by hand, walks and all
    for q in getattr(gg,'geoms',[gg]):
        if q.geom_type!='LineString' or q.length<0.6: continue
        a=[[R1(x),R1(y)] for x,y in q.simplify(0.15).coords]
        ways.append([kind,mat,R1(w),1 if s['subclass']=='crosswalk' else 0,a])
        if c=='steps': steps.append([R1(w),a])
    if kind=='f' and c!='steps' and s['subclass']!='sidewalk' or c=='steps':
        for o in btree.query(g):
            if out[o]['h']<5: continue
            I=g.intersection(geoms[o])
            for q in getattr(I,'geoms',[I]):
                if q.geom_type=='LineString' and 3<q.length<34:
                    p0,p1=q.coords[0],q.coords[-1]; bd=geoms[o].exterior if not geoms[o].interiors else unary_union([geoms[o].exterior,*geoms[o].interiors])
                    if bd.distance(Point(p0))<0.3 and bd.distance(Point(p1))<0.3 and LineString([p0,p1]).length>0.9*q.length:
                        if any(o==z[0] and Point(p0).distance(LineString(z[1:]))<6 and Point(p1).distance(LineString(z[1:]))<6 for z in passes): continue
                        passes.append((int(o),(R2(p0[0]),R2(p0[1])),(R2(p1[0]),R2(p1[1]))))
print('ways',len(ways),'steps',len(steps),'passages',[(out[o].get('n'),out[o]['s'],round(math.dist(a,b))) for o,a,b in passes])
for o,a,b in passes:
    if out[o]['s'] not in T.NOPASS: out[o].setdefault('ps',[]).append([*a,*b])
for w in getattr(T,'WAYS',[]): ways.append(w)
# areas; open water that a place's table gives a level to lies flat there, and the ground is shaped to meet it (below)
areas=[]; big=[]
AR=dict(pitch='turf',grass='grass',park='grass',parking='asphalt',plaza='paved',pedestrian='paved',garden='bed',track='track',playground='bark',swimming_pool='water',pond='water',water='water',river='water',reflecting_pool='water',fountain='water',shrubbery='bed',bunker='sand',sand='sand',wood='wood',scrub='wood',construction='dirt',basin='water',reservoir='water',bridge=None); AR.update(getattr(T,'AR',{}))
for typ in('land_use','infrastructure','land','water'):
    for s in load(pl,typ):
        k=AR.get(s['class']); g=s['g']
        if not k or g.geom_type not in('Polygon','MultiPolygon') or not g.intersects(Wb): continue
        g=g.buffer(0).intersection(Wb)
        for q in getattr(g,'geoms',[g]):
            if q.geom_type!='Polygon' or q.area<4: continue
            if k=='water' and any(q.buffer(-0.5).contains(Point(x,y)) for x,y in getattr(T,'DRY',[])): continue
            q=q.simplify(0.25); areas.append(['grass' if k=='bed' and q.area>260 else k,[ [[R1(x),R1(y)] for x,y in rr.coords[:-1]] for rr in [q.exterior,*q.interiors]]])
            if k=='water' and hasattr(T,'LEVEL'): z=T.LEVEL(q,ground,Z0); up=isinstance(z,tuple); z=z[0] if up else z; areas[-1]+=[R2(z)] if z is not None else []; big.append((q,z)) if z is not None and not up else None   # (level,) stands for a raised basin: the ground stays as it is
areas=[a for i,a in enumerate(areas) if a not in areas[:i]]+T.AREAS   # some ponds are listed twice
if hasattr(T,'areas'): areas=T.areas(areas)
for x,y,r,w in getattr(T,'JOIN',[]):   # sheets of water the map keeps a few metres apart, under a bridge: the smaller one runs on to the other
    c=Point(x,y).buffer(r); L_=sorted([(i,Polygon(a[1][0],a[1][1:])) for i,a in enumerate(areas) if a[0]=='water' and len(a)>2 and Polygon(a[1][0]).intersects(c)],key=lambda e:e[1].area); U_=unary_union([g for _,g in L_]); fill=U_.buffer(w,join_style=2).buffer(-w-0.2,join_style=2).buffer(0.2).difference(U_.buffer(-0.05)).intersection(c)
    i,g=L_[0]; g=unary_union([g,fill.buffer(0.15)]).difference(unary_union([o for _,o in L_[1:]])); g=max(getattr(g,'geoms',[g]),key=lambda e:e.area).simplify(0.2); areas[i][1]=[[[R1(u),R1(v)] for u,v in rr.coords[:-1]] for rr in [g.exterior,*g.interiors]]; big.append((g,areas[i][2]))
pts=[]
for s in load(pl,'infrastructure'):
    if s['g'].geom_type=='Point' and Wb.contains(s['g']) and s['class'] in('artwork','bench','fountain','bicycle_parking','fire_hydrant','post_box','bus_stop','flagpole','traffic_signals'): pts.append([s['class'],R1(s['g'].x),R1(s['g'].y)]+([nm(s)] if nm(s) else []))
# trees: not on roads or inside new buildings
allg=unary_union([g.buffer(1.0) for g in geoms]); roads=unary_union([LineString(w[4]).buffer(w[2]/2+0.75) for w in ways if len(w[4])>1]); wat=[Polygon(a[1][0],a[1][1:]).buffer(0) for a in areas if a[0] in('turf','water','asphalt','track')]
from shapely import prepared
pg,prd=prepared.prep(allg),prepared.prep(roads); pw=prepared.prep(unary_union(wat)) if wat else None
tr=[]; shr=[]
for x,y,h,rad in json.load(open(f'{pl}_trees.json')):
    p=Point(x,y)
    if pg.contains(p) or (pw and pw.contains(p)): continue
    if prd.contains(p):
        # a crown over a road: its trunk stands beside it
        ok=False
        for t in range(12):
            a=t*math.pi/6; 
            for d in (0.8,1.5,2.4,3.4):
                p2=Point(x+math.cos(a)*d,y+math.sin(a)*d)
                if not prd.contains(p2) and not pg.contains(p2): x,y=R1(p2.x),R1(p2.y); ok=True;break
            if ok:break
        if not ok: continue
    (tr if h>4.2 else shr).append([x,y,h,rad])
tr=T.trees(tr)
if hasattr(T,'shrubs'): shr=T.shrubs(shr,load)
print('trees',len(tr),'shrubs',len(shr),'areas',len(areas),'buildings',len(out),'towers',sum(len(e.get('tw',[])) for e in out))
print([ (e.get('n'),[(t['h'],t['k']) for t in e['tw']]) for e in out if 'tw' in e and e.get('n')])
# ground: 2 m grid, centimetres, row by row from the north, each number the change from the one before
gs=2.0; nx=int((X1-X0)/gs)+1; ny=int((Y1-Y0)/gs)+1
gx,gy=np.meshgrid(X0+np.arange(nx)*gs,Y1-np.arange(ny)*gs); smooth=nd.gaussian_filter(dem,1.0)
Z=nd.map_coordinates(smooth,[(by1-gy)-0.5,(gx-bx0)-0.5],order=1,mode='nearest')-Z0
def dist_in(g,P):   # metres inside (+) or outside (-) an outline, for the points of the grid near it
    import shapely; shapely.prepare(g); d=shapely.distance(P,g.boundary); return np.where(shapely.contains(g,P),d,-d)
import shapely
def near_(g,m): x0,y0,x1,y1=g.bounds; return np.nonzero((gx>x0-m)&(gx<x1+m)&(gy>y0-m)&(gy<y1+m))
for ring_,how in getattr(T,'FLAT',[]):   # building sites and the like: smoothed over, from the ground round them, or laid level
    g=Polygon(ring_); I=near_(g,0); P=shapely.points(gx[I],gy[I]); m=shapely.contains(g,P); J=(I[0][m],I[1][m])
    if how is not None: Z[J]=how(gx[J],gy[J],Z[J]) if callable(how) else how; continue
    b_=np.array(g.buffer(2).exterior.segmentize(4).coords); h_=ground(b_[:,0],b_[:,1])-Z0; w=1/((gx[J][:,None]-b_[:,0])**2+(gy[J][:,None]-b_[:,1])**2)**1.5; Z[J]=(w*h_).sum(1)/w.sum(1)
for pts,side,deep,foot in getattr(T,'RETAIN',{}).values():   # walls that hold up a bank (built in landmarks.js): the ground is let down to the wall's foot, from a little in front of it to `deep` metres behind it, and the wall's own cap covers the gap
    l=LineString(pts); I=near_(l.buffer(deep+1),0); P=np.stack([gx[I],gy[I]],1); s_=shapely.line_locate_point(l,shapely.points(P)); a_=shapely.get_coordinates(shapely.line_interpolate_point(l,np.maximum(s_-0.05,0))); b_=shapely.get_coordinates(shapely.line_interpolate_point(l,np.minimum(s_+0.05,l.length))); t_=b_-a_; t_/=np.linalg.norm(t_,axis=1,keepdims=True)+1e-9; n_=np.stack([-t_[:,1],t_[:,0]],1)*side; q_=(a_+b_)/2; d_=((P-q_)*n_).sum(1); off=np.abs(((P-q_)*t_).sum(1)); m=(d_>-1.7)&(d_<deep)&(off<0.6)
    J=(I[0][m],I[1][m]); Z[J]=(ground(q_[m,0]-n_[m,0]*3.2,q_[m,1]-n_[m,1]*3.2)-Z0) if foot is None else foot
by_={}
for g,z in big: by_.setdefault(z,[]).append(g.buffer(0.1))
for g,z in [(g,z) for z,l in by_.items() for u in [unary_union(l)] for g in getattr(u,'geoms',[u])]:      # sheets at one level that touch are one: no bank between them
    I=near_(g,8); d=dist_in(g,shapely.points(gx[I],gy[I])); h_=Z[I]; Z[I]=np.where(d>0,z-np.minimum(d*0.7,1.4),np.where(d>-6,np.clip(h_,z+np.minimum(-d*0.15,0.25),np.maximum(z+0.3,z-d*0.9)),h_))
q=np.round(Z*100).astype(np.int32)
dl=np.diff(np.concatenate([np.zeros((ny,1),int),q],1),axis=1); dl[:,0]=np.diff(np.concatenate([[0],q[:,0]])); assert abs(dl).max()<32767
# sky seen from the ground on a 4 m grid (0-255)
f=4; Dm=nd.maximum_filter(np.where(nd.binary_dilation(np.zeros_like(D,bool)),0,D),3)[::4,::4]; tz=nd.zoom(dem,2,order=1)[:H,:W][::4,::4]; full=np.clip(D,0,70)
bmask=np.zeros((H,W),bool)
for g in geoms: bmask|=rast(g,0,0,(H,W))
hh=np.where(bmask,full,full*0.55)  # trees let about half the light by
top=(nd.zoom(dem,2,order=1)[:H,:W]+hh)[::4,::4]; base=tz; csz=cs*4; svf=np.zeros_like(top)
for a in range(16):
    th=a/16*2*math.pi; mxs=np.zeros_like(top)
    for dist in (3,5,8,12,17,24,34,48,68):
        di,dj=-math.sin(th)*dist/csz,math.cos(th)*dist/csz
        sh=nd.shift(top,(-di,-dj),order=1,mode='nearest'); mxs=np.maximum(mxs,(sh-base-1.0)/dist)
    svf+=1-np.sin(np.arctan(np.maximum(mxs,0)))**2
svf/=16; mx,my=int((X1-X0)/4)+1,int((Y1-Y0)/4)+1
gx,gy=np.meshgrid(X0+np.arange(mx)*4.0,Y1-np.arange(my)*4.0)
sky=nd.map_coordinates(nd.gaussian_filter(svf,0.7),[(by1-gy)/csz-0.5,(gx-bx0)/csz-0.5],order=1,mode='nearest'); sky8=np.clip(np.round(sky*255),0,255).astype(np.uint8)
open(f'{outdir}/ground.bin','wb').write(gzip.compress(dl.astype('<i2').tobytes(),9)); open(f'{outdir}/sky.bin','wb').write(gzip.compress(sky8.tobytes(),9))
doc=dict(**(T.EXTRA(load) if hasattr(T,'EXTRA') else {}),world=[X0,X1,Y0,Y1],grid=[nx,ny,gs],sky=[mx,my,4],buildings=out,ways=ways,steps=steps,areas=areas,points=pts,trees=[v for t in tr for v in t],shrubs=[v for t in shr for v in t])
js=json.dumps(doc,separators=(',',':'),ensure_ascii=False); open(f'{outdir}/place.json','w').write(js)
import os
print('place.json',len(js)//1024,'KB gz',len(gzip.compress(js.encode()))//1024,'ground',os.path.getsize(f'{outdir}/ground.bin')//1024,'sky',os.path.getsize(f'{outdir}/sky.bin')//1024)
