# city_far.py PLACE OUTDIR : step 6 for a place with no laser survey, in place of far.py: a whole city out to the horizon (Paris from
# the Eiffel Tower, Cairo from the pyramids). The buildings come from the map, hundreds of thousands of them: near by each is kept,
# further off those that touch are drawn as one block with its courtyards, and what fills most of the view comes first. The ground is
# the Copernicus 30 m height model with the town taken off it. Writes far.json and far.webp for vista.js and build.js (beyond).
# FAR in the place's table: box, every, px, near, city, trees, town, skip; dem (the height model: file, its north and west edge, what to
# take off); and, where the map knows no heights or the open land is desert, height, look and open.
import sys,json,math,random,gzip,os,numpy as np
from scipy import ndimage as nd
from PIL import Image,ImageDraw
from shapely.geometry import Polygon,box,Point
from shapely.ops import unary_union
from shapely import STRtree
import shapely
from common import *
pl,out=sys.argv[1:3]; T=__import__('table_'+pl); q0=PLACE[pl]; FP=pl+'far'; PLACE[FP]=dict(q0,name=q0['name']+'far'); F=T.FAR; FX0,FX1,FY0,FY1=F['box']; WX0,WX1,WY0,WY1=T.WORLD; WL=T.WL; Lc=Loc(q0['lon'],q0['lat'],q0.get('up',0))
Wb=box(WX0,WY0,WX1,WY1); Fb=box(FX0,FY0,FX1,FY1); polys=lambda g:[p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and not p.is_empty]
# ---- ground: the low points of the height model round each spot, smoothed
gsx=F['every']; nx,ny=int((FX1-FX0)/gsx)+1,int((FY1-FY0)/gsx)+1; cs=25.0; W,H=int((FX1-FX0)/cs),int((FY1-FY0)/cs); X,Y=np.meshgrid(FX0+(np.arange(W)+.5)*cs,FY1-(np.arange(H)+.5)*cs)
df,dn,dw_,dz=F['dem']; cop=np.load(df); lon,lat=Lc.back(X,Y); dsm=nd.map_coordinates(cop,[(dn-lat)*3600,(lon-dw_)*3600],order=1,mode='nearest')-dz
low=nd.percentile_filter(dsm,12,size=11); dem=nd.gaussian_filter(low,3.0)
water=unary_union([p.buffer(0) for x in load(FP,'water') if x['class'] in('river','canal') for p in polys(x['g']) if p.area>9000]).intersection(Fb); outw=[p.simplify(5) for p in polys(water.difference(Wb)) if p.area>9000]
im=Image.new('L',(W,H)); dr=ImageDraw.Draw(im); [dr.polygon([((x-FX0)/cs,(FY1-y)/cs) for x,y in p.exterior.coords],fill=1) for p in polys(water)]; wet=np.array(im)>0; dw=nd.distance_transform_edt(~wet)*cs
dem=np.where(wet,WL+0.6,np.maximum(dem,WL+0.9)); dem=np.where(dw<60,np.minimum(dem,WL+0.6+dw*0.12),dem); dem=nd.gaussian_filter(dem,0.8)
def gz(x,y): return float(dem[min(H-1,max(0,int((FY1-y)/cs))),min(W-1,max(0,int((x-FX0)/cs)))])
# ---- buildings
hi=lambda x:x['height'] or ((x['num_floors'] or 0)*3.35+2.6 if x['num_floors'] else 0); MAT=dict(glass=2,metal=2,steel=2,concrete=4,brick=3); G=[]; HH=[]; X_=[]; parts={}
for x in load(FP,'building_part'):
    if x['building_id'] and not x.get('is_underground'): parts.setdefault(x['building_id'],[]).append(x)
for x in load(FP,'building'):
    if x.get('is_underground'): continue
    for p in polys(x['g']):
        a=p.area; c=p.centroid
        if a<45 or not Fb.contains(c) or Wb.intersects(c): continue
        d=math.hypot(c.x,c.y)
        if d>5500 and a<110 and hi(x)<12: continue
        if any(e.contains(c) if hasattr(e,'contains') else math.hypot(c.x-e[0],c.y-e[1])<e[2] for e in F['skip']): continue
        G.append(p.buffer(0)); HH.append(hi(x)); X_.append(x)
C=np.array([g.centroid.coords[0] for g in G]); D=np.hypot(C[:,0],C[:,1]); A=np.array([g.area for g in G]); HH=np.array(HH); ci=((FY1-C[:,1])/cs).astype(int).clip(0,H-1); cj=((C[:,0]-FX0)/cs).astype(int).clip(0,W-1)
# the ones the map gives no height: the middle of those round about, or what the height model sees
known=HH>3; s=np.bincount(ci[known]//6*2000+cj[known]//6,HH[known].clip(0,40),minlength=2000*(H//6+2)); n=np.bincount(ci[known]//6*2000+cj[known]//6,minlength=2000*(H//6+2)); near=np.where(n>4,s/np.maximum(n,1),0)[ci//6*2000+cj//6]; seen=(dsm-dem)[ci,cj]*1.35; inn=F['town'](C[:,0],C[:,1])
HH=np.where(known,HH,np.where(A<90,np.minimum(6,np.maximum(near*0.5,4)),np.where(near>0,np.minimum(near,np.maximum(seen*1.4,6)),np.clip(seen,5,30))))
if 'height' in F: HH=np.where(known,HH,F['height'](A,C[:,0],C[:,1],seen))
print('buildings',len(G),'with a height of their own',int(known.sum()),'heights',np.percentile(HH,[10,50,90]).round(1))
def style(x,h,k,town,a):
    if 'look' in F: return F['look'](x,h,k,a)
    m=MAT.get((x or {}).get('facade_material')); r=(k*7919)%100
    if h>46: return m or (2 if r<55 else 4)
    if a>2600 and h>18 and r<60: return m or (4 if r<35 else 1)
    if town: return m if m==3 else 7 if h>34 or r<13 else 5
    return m or (5 if r<22 and h>13 else 7 if r<70 else 3 if r<84 else 4)
def enc(p,z0,h,st,tol,yards):
    p=max(polys(p.simplify(tol).buffer(0)),key=lambda q:q.area,default=None)
    if p is None or p.area<25 or h<1: return None
    o=[round(z0*2),round(h*2),st]; u=v=0
    for i,r in enumerate([p.exterior]+[r for r in p.interiors if yards and Polygon(r).area>yards]):
        if i: o.append(None)
        for x,y in r.coords[:-1]: a,b=round(x*2),round(y*2); o+=[a-u,b-v]; u,v=a,b
    return o
NEAR=F['near']; L=[]; tall=(HH>40)|((HH>1.5*np.where(near>0,near,99))&(HH>30)); single=(D<NEAR)|tall
rank=lambda a,h,d:(a*260/d+1.4*h*math.sqrt(a))/(d*d)
for k in np.nonzero(single)[0]:
    x=X_[k]; g=G[k]; b=gz(*C[k]); d=D[k]; E=[]; tol=0.9 if d<900 else 1.4 if d<2500 else 3
    for q in (parts.get(x['id'],[]) if HH[k]>60 else []):
        z0=q['min_height'] or (q['min_floor'] or 0)*3.5; top=hi(q)
        if top>z0+2 and top>0.3*HH[k]: E+=[e for p in polys(q['g']) for e in [enc(p,b+z0,top-z0,style(q,HH[k],k,inn[k],A[k]),tol,0)] if e]
    e=E or [enc(g,b,HH[k],style(x,HH[k],k,inn[k],A[k]),tol,50)]
    if e[0]: L.append((rank(A[k],HH[k],d)*(3 if d<NEAR else 1),d,e))
rest=np.nonzero(~single)[0]; tile={}
for k in rest: tile.setdefault((int(C[k,0]//500),int(C[k,1]//500)),[]).append(k)
for t,ks in tile.items():
    d=min(D[k] for k in ks); g=1.0 if d<4500 else 3.0 if d<7500 else 6.0; U=unary_union([G[k].buffer(g,join_style=2) for k in ks]).buffer(-g,join_style=2); P=polys(U); tr=STRtree(P); hit=tr.query([Point(*G[k].representative_point().coords[0]) for k in ks],predicate='within'); w=np.zeros(len(P)); hh=np.zeros(len(P))
    for a,b in zip(*hit): w[b]+=A[ks[a]]; hh[b]+=A[ks[a]]*HH[ks[a]]
    for i,p in enumerate(P):
        if w[i]<=0 or p.area<(110 if d<4500 else 260 if d<7500 else 520): continue
        h=hh[i]/w[i]; c=p.representative_point(); e=enc(p,gz(c.x,c.y),h,style(None,h,int(abs(c.x)*3+abs(c.y)),bool(F['town'](c.x,c.y)),0),1.8 if d<3500 else 3 if d<6000 else 5,150 if d<3500 else 400 if d<6000 else 1e9)
        if e: L.append((rank(p.area,h,math.hypot(c.x,c.y)),math.hypot(c.x,c.y),[e]))
L.sort(key=lambda t:-t[0]); B=[]
for w,d,E in L:
    if len(B)>=F['city']: break
    B+=[(d,e) for e in E]
print('far blocks',len(B),'of',len(L),'how far',np.percentile([d for d,_ in B],[5,25,50,75,95,100]).round(),'numbers',sum(len(e) for _,e in B))
# ---- trees: those the town has listed along its streets, thinned with distance, and the woods and parks filled in
rn=random.Random(5); Tr=[]; cell=set(); away=lambda x,y:max(WX0-x,x-WX1,WY0-y,y-WY1)
for x in load(FP,'land'):
    if x['class']!='tree' or x['g'].geom_type!='Point': continue
    u,v=x['g'].x,x['g'].y; d=away(u,v)
    if d<0 or d>2600: continue
    gp=6 if d<350 else 9 if d<800 else 16 if d<1500 else 30; key=(gp,int(u//gp),int(v//gp))
    if key in cell or not Fb.contains(x['g']): continue
    cell.add(key); t={k:w for k,w in (x.get('source_tags') or [])}
    try: h=float(t.get('height') or 0)
    except ValueError: h=0
    Tr.append((d,round(u),round(v),round(h if 5<h<30 else rn.uniform(9,16))))
listed=STRtree([Point(t[1],t[2]) for t in Tr]); woods=[p.buffer(0) for k in('land_use','land') for x in load(FP,k) if x['class'] in('forest','wood','park','cemetery','garden','scrub','golf_course') for p in polys(x['g']) if p.area>1500]; thin=[p.buffer(0) for k in('land_use','land') for x in load(FP,k) if x['class'] in F.get('sparse',()) for p in polys(x['g'])]; thin=unary_union(thin) if thin else None
bt=STRtree(G)
for p in woods:
    c=p.centroid; d0=max(0,away(c.x,c.y))
    if d0>8500 or p.area<(1500 if d0<1500 else 9000): continue
    gp=11 if d0<900 else 16 if d0<2200 else 30 if d0<4500 else 60; gp=max(gp,38) if thin is not None and thin.contains(p.representative_point()) else gp; x0,y0,x1,y1=p.intersection(Fb).bounds if p.intersects(Fb) else (0,0,0,0); shapely.prepare(p)
    for u in np.arange(x0,x1,gp):
        for v in np.arange(y0,y1,gp):
            a,b=u+rn.uniform(-.5,.5)*gp,v+rn.uniform(-.5,.5)*gp; q=Point(a,b); d=away(a,b)
            if d<4 or rn.random()>0.72 or not p.contains(q) or water.contains(q): continue
            if d<1500 and (len(listed.query(q.buffer(7)) )>0 or len(bt.query(q,predicate='within'))>0): continue
            key=('w',int(a//(gp*.7)),int(b//(gp*.7)))
            if key in cell: continue
            cell.add(key); Tr.append((d,round(a),round(b),round(rn.uniform(12,21))))
Tr.sort(key=lambda t:t[0]); print('far trees',len(Tr),np.histogram([t[0] for t in Tr],[0,350,800,1500,2600,4500,9000])[0]); Tr=Tr[:F['trees']]
# ---- a picture of what lies on the ground: red asphalt, green paving, blue water, a little blue the woods
pm=F['px']; IW,IH=int((FX1-FX0)/pm),int((FY1-FY0)/pm); SS=2; ch=[Image.new('L',(IW*SS,IH*SS)) for _ in range(3)]; Dw=[ImageDraw.Draw(c) for c in ch]; pt=lambda r:[((x-FX0)/pm*SS,(FY1-y)/pm*SS) for x,y,*_ in r]
WD=dict(motorway=26,motorway_link=9,trunk=22,trunk_link=9,primary=17,secondary=14,tertiary=11,residential=9,unclassified=8,service=5,living_street=6)
Dw[1].rectangle([0,0,IW*SS,IH*SS],fill=0 if F.get('open') else 185)
if F.get('open'):      # desert: paved only where people live, thick where they live close together; fields and gardens count as woods
    bd=Image.new('L',(IW,IH)); db=ImageDraw.Draw(bd); [db.polygon([(a/SS,b/SS) for a,b in pt(g.exterior.coords)],fill=255) for g in G]; ch[1]=Image.fromarray((nd.gaussian_filter(np.asarray(bd).astype(np.float32),5)*2.4).clip(0,190).astype(np.uint8)).resize((IW*SS,IH*SS),Image.BILINEAR); Dw[1]=ImageDraw.Draw(ch[1])
for x in load(FP,'land_use')+load(FP,'land'):
    if x['class'] in('park','cemetery','golf_course','grass','garden','recreation_ground','pitch','forest','wood','meadow','farmland','village_green','flowerbed','scrub','grassland','allotments') or x['subtype'] in('park','golf','forest','agriculture'):
        for p in polys(x['g']): Dw[1].polygon(pt(p.exterior.coords),fill=70 if x['class'] in('park','garden','cemetery') and p.area<90000 else 0)
# woods: a quarter of the way up the blue (surfaces.js paints treetops there), with the clearings in them left out
GREEN=('forest','wood')+tuple(F.get('open') or ()); gr=sorted(((p,x['class']) for k in('land_use','land') for x in load(FP,k) if x['class'] in GREEN+('grass','meadow','pitch','recreation_ground','golf_course','grassland','track','parking','residential','sports_centre') for p in polys(x['g'])),key=lambda t:-t[0].area)
for p,c in gr: Dw[2].polygon(pt(p.exterior.coords),fill=68 if c in GREEN else 0)
seg=[x for x in load(FP,'segment') if x['g'].geom_type=='LineString' and not any((f or {}).get('values') and 'is_tunnel' in f['values'] for f in (x['road_flags'] or []))]
for x in seg:
    if x['subtype']=='rail': Dw[1].line(pt(x['g'].coords),fill=170,width=max(1,int(5/pm*SS))); continue
    w=WD.get(x['class'])
    if w: Dw[0].line(pt(x['g'].coords),fill=255,width=max(1,round(w/pm*SS)),joint='curve'); Dw[2].line(pt(x['g'].coords),fill=0,width=max(1,round(w/pm*SS)))
BR=[]
for x in seg:
    w=WD.get(x['class']); g=x['g']
    if not w or x['class']=='service' or not g.intersects(water): continue
    c=g.intersection(water.buffer(6)).intersection(Fb).difference(Wb.buffer(-20))
    for l in getattr(c,'geoms',[c]):
        if l.geom_type=='LineString' and l.length>50: l=l.simplify(2); BR.append([w,round(max(gz(*l.coords[0]),-0.5),1),round(max(gz(*l.coords[-1]),-0.5),1)]+[round(v) for q in l.coords for v in q[:2]])
print('bridges',len(BR)); [Dw[0].polygon(pt(p.exterior.coords),fill=0) for p in polys(water)]
for p in polys(water): Dw[2].polygon(pt(p.exterior.coords),fill=255); [Dw[2].polygon(pt(r.coords),fill=0) for r in p.interiors]
m=Image.merge('RGB',[c.resize((IW,IH),Image.BOX) for c in ch]); m.save(f'{out}/far.webp',quality=40,method=6)
sm=nd.map_coordinates(dem,[np.repeat(np.arange(ny)*gsx/cs-0.5,nx),np.tile(np.arange(nx)*gsx/cs-0.5,ny)],order=1,mode='nearest').reshape(ny,nx); dl=np.diff(np.round(sm*10).astype(int),axis=1,prepend=0)
json.dump(dict(box=[FX0,FX1,FY0,FY1],grid=[nx,ny,gsx],ground=dl.ravel().tolist(),b=[b for _,b in B],t=[v for t in Tr for v in t[1:4]],water=[[[[round(x),round(y)] for x,y in r.coords[:-1]] for r in [p.exterior,*p.interiors]] for p in outw],level=WL,br=BR),open(f'{out}/far.json','w'),separators=(',',':'))
print('far.json',os.path.getsize(f'{out}/far.json')//1024,'KB gz',len(gzip.compress(open(f'{out}/far.json','rb').read()))//1024,'far.webp',os.path.getsize(f'{out}/far.webp')//1024,m.size)
