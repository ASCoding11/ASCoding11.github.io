# which roadbed is at street level, and every other ground layer, as world polygons -> layers.pkl
import time, collections
from common import *
from shapely import STRtree
t0=time.time(); BX=sg.box(-2300,-6100,4900,7300)
D=pickle.load(open('net.pkl','rb')); E=D['E']
G=[sg.LineString(e['l']) for e in E if e['c']=='g']
ids=set()
allc=[(l,a) for l,a in pickle.load(open('center.w.pkl','rb')) if a['rw_type'] in {'1','2','3','4','9','10'} and l[:,0].max()>-2300 and l[:,0].min()<4900 and l[:,1].max()>-6100 and l[:,1].min()<7300]
key=lambda l:(round(l[0][0],1),round(l[0][1],1),round(l[-1][0],1),round(l[-1][1],1),len(l))
gk={key(e['l']) for e in E if e['c']=='g'}
NG=[sg.LineString(l) for l,a in allc if key(l) not in gk and a['trafdir']!='NV' and not(a['from_level_code']=='13' and a['to_level_code']=='13')]
rb=[r for r in pickle.load(open('roadbed.w.pkl','rb')) if r[0].intersects(BX)]
P=np.array([r[0] for r in rb],object)
def lens(L):
    T=STRtree(L); a,b=T.query(P,predicate='intersects'); ln=shapely.length(shapely.intersection(P[a],np.array(L,object)[b])); S=np.zeros(len(P)); np.add.at(S,a,ln); return S,collections.defaultdict(list,{k:[L[j] for j in b[a==k]] for k in np.unique(a)})
sg_,lg=lens(G); sn,ln_=lens(NG); out=[]; st=collections.Counter()
land=[p for r in rows('boro.ndjson') for p in polys(r['the_geom']) if p.intersects(BX)]
land=shapely.union_all([p.intersection(BX) for p in land]); pier=[p for r in rows('hydrostruct.ndjson') for p in polys(r['the_geom']) if p.intersects(BX) and r['sub_code'] not in('282000','281000')]
land=shapely.union_all([land.simplify(.25)]+[p.simplify(.1) for p in pier]); shapely.prepare(land)
for i,p in enumerate(P):
    if sg_[i]>0 and sn[i]<4 or (sg_[i]+sn[i]==0): 
        if not land.intersects(p): st['water']+=1; continue
        out.append(p); st['keep']+=1
    elif sg_[i]<8 and sn[i]>12: st['drop']+=1
    else:
        g=shapely.union_all([l.intersection(p.buffer(1)) for l in lg[i]]); n=shapely.union_all([l.intersection(p.buffer(1)) for l in ln_[i]])
        q=p.intersection(g.buffer(11.5)).difference(n.buffer(4.6).difference(g.buffer(4.2))); st['cut']+=1
        for r in (q.geoms if hasattr(q,'geoms') else [q]):
            if r.geom_type=='Polygon' and r.area>12: out.append(r)
print(st,len(out),'%.0fs'%(time.time()-t0),flush=True)
def lay(f,fk,ok,o=None):
    L=[]
    for r in rows(f+'.ndjson'):
        g=r.get('the_geom')
        if g and (ok is None or r.get(fk) in ok):
            for p in polys(g):
                if p.intersects(BX): L.append(p)
    return L
Y={}
Y['road']=out
Y['median']=lay('median','sub_code',{'360010','360080','360060','360030','360050','360040','360070','360000'}); Y['medgrass']=lay('median','sub_code',{'360020'})
sw=[r for r in pickle.load(open('sidewalk.w.pkl','rb')) if r[0].intersects(BX)]
Y['walk']=[r[0] for r in sw if r[2]=='380000']; Y['path']=[r[0] for r in sw if r[2]=='380010']
Y['court']=lay('openparks','sub_code',{'491000','491010','491020','491030','491040','491060','491070'}); Y['play']=lay('openparks','sub_code',{'495000'})
Y['turf']=lay('openparks','sub_code',{'491050','492000','493000'}); Y['track']=lay('openparks','sub_code',{'496000'}); Y['diamond']=lay('openparks','sub_code',{'490000','490010','490020'}); Y['pool']=lay('openparks','sub_code',{'497000'})+lay('pools','sub_code',None)
Y['park']=lay('openparks','sub_code',{'498000','498500'}); Y['green']=lay('openother','sub_featur',{'251000','250000'}); Y['vacant']=lay('openother','sub_featur',{'252000'})
Y['plaza']=lay('plazas','sub_code',None)+[p for r in rows('dotplaza.ndjson') for p in polys(r['the_geom']) if p.intersects(BX)]; Y['parking']=lay('parking','sub_code',None); Y['board']=lay('boardwalk','sub_code',None); Y['pier']=pier
lake=[]
for r in rows('hydro.ndjson'):
    if r['sub_code']!='262000':
        for p in polys(r['the_geom']):
            if p.intersects(BX) and land.buffer(-15).contains(p.representative_point()): lake.append(p)
Y['lake']=lake; Y['land']=[g for g in land.geoms] if hasattr(land,'geoms') else [land]
Y['cross']=[r[0] for r in rb if r[2]=='350010']
for k,v in Y.items(): print(k,len(v),round(sum(p.area for p in v)),end=' | ')
pickle.dump(Y,open('layers.pkl','wb'),protocol=5); print('%.0fs'%(time.time()-t0))
