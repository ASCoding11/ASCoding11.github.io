# what stands on Liberty Island (s: its style), and where the survey needs a hand. Heights here are above the ground at the
# middle of the map, which is 4.89 m above the survey's sea level; the harbor lies at -5.64.
import math
TABLE={}
BR=dict(s='brickmodern',roof='flat',notower=True,nobed=True)
for n,h in {'Crown Cafe':7.4,'Gift Pavilion':5.8,'Liberty Island Information Center':6.0}.items(): TABLE[n]=dict(BR,h=h)
TABLE['Generator Building']=dict(BR,h=9.4)
for n,h in {'Statue of Liberty':'liberty','Statue of Liberty Museum':'museum','Screening Building':'tent'}.items(): TABLE[n]=dict(s='granite',hand=h,h=3,nobed=True,open=True)
TABLE['Lockers']=dict(drop=True); TABLE['Audio Tour Pavilion']=dict(s='kiosk',roof='pitch',h=3.0,notower=True,nobed=True)
AT=[((-215,79),dict(s='granite',hand='landing',h=3,open=True)),((-197,128),dict(BR,h=4.0)),((-215,169),dict(BR,h=6.0)),((-184,140),dict(BR,h=3.4))]
AT+=[(p,dict(drop=True)) for p in [(-54,4),(-60,-31),(-71,-9),(-50,-37),(-136,61)]]      # fences and shelters whose height nobody has measured
for d in TABLE.values(): d.update(nobed=True) if d.get('hand') else None
NOPASS={'brickmodern','kiosk','granite'}
def default(b): return dict(s='kiosk',roof='pitch',h=3.2,notower=True,nobed=True)
def walk(s,g): return 1
NOTREE=[(-101,-93,148,158),(-40,34,-44,56),(-124,-110,108,122),(-228,-190,196,212)]
_in=lambda q,b:b[0]<q[0]<b[1] and b[2]<q[1]<b[3]
def trees(t):      # none on the statue, nor where the museum's steps and glass hall have been built since
    s,c=math.sin(math.radians(123)),math.cos(math.radians(123)); z=lambda q:(-c*(q[0]+133.5)+s*(q[1]-177.7),s*(q[0]+133.5)+c*(q[1]-177.7))
    return [q for q in t if q[2]<26 and not any(_in(q,b) for b in NOTREE) and not(-17<z(q)[0]<31 and -30<z(q)[1]<13)]
WL=-5.64
def LEVEL(g,ground,z0): return WL
# the star of Fort Wood, read off the survey: metres to the right of someone looking the statue in the face (u) and towards
# them (v), from the middle of the pedestal
CX,CY,DEG=-3.69,5.07,146.7
STAR=[(0.5,51.6),(-17.8,33.4),(-34,36.2),(-33.7,17.9),(-46.9,10.3),(-35.7,-0.6),(-46.6,-11.7),(-33.4,-17.5),(-33.8,-33.6),(-17,-33.5),(-11,-46.5),(-2.6,-38.4),(3.2,-38.4),(10.7,-46.5),(17.1,-33.7),(33.4,-33),(33,-17.2),(45,-11.2),(35.2,-0.7),(46,10.3),(33.3,17.8),(33.4,37),(18,34)]
def XY(u,v): s,c=math.sin(math.radians(DEG)),math.cos(math.radians(DEG)); return (CX-c*u+s*v,CY+s*u+c*v)
_star=[XY(u,v) for u,v in STAR]
def _at(ox,oy,deg): s,c=math.sin(math.radians(deg)),math.cos(math.radians(deg)); return lambda x,z:(ox-c*x+s*z,oy+s*x+c*z)
MUSEUM=_at(-133.5,177.7,123)      # the museum (2019) is newer than the survey: x to the right of its great stair, z back towards the flag (around.js)
FLAT=[(_star,-0.5),([MUSEUM(*q) for q in [(-49,-28.6),(-43,-41),(-37.5,-38.5),(-31.5,-51.5),(-9,-50.5),(-7,-43.5),(2,-43),(8,-29.5),(18.5,-24),(23.5,-22),(24,-13),(28.5,8),(8,8),(8,8.2),(-13,8.2),(-14.5,2),(-27.5,-10.5),(-38,-19)]],-0.42)]
_q=lambda ox,oy,u0,u1,v0,v1:[(ox-math.cos(math.radians(DEG))*u+math.sin(math.radians(DEG))*v,oy+math.sin(math.radians(DEG))*u+math.cos(math.radians(DEG))*v) for u,v in((u0,v0),(u1,v0),(u1,v1),(u0,v1))]
def shrubs(S,load):      # the clipped hedges on the map, a bush every 65 cm
    out=[]
    for x in load('li','infrastructure'):
        if x['class']!='hedge': continue
        for l in getattr(x['g'],'geoms',[x['g']]):
            l=l.exterior if l.geom_type=='Polygon' else l
            if l.geom_type in('LineString','LinearRing') and -270<l.centroid.x<130: out+=[[round(p.x,1),round(p.y,1),0.95,0.52] for p in (l.interpolate(i*0.65) for i in range(int(l.length/0.65)+1))]
    return out
def areas(A):      # the plaza round the flag and the long walk from it to the fort are laid in brick, the walks along the shore in stone
    from shapely.geometry import Polygon
    from shapely.ops import unary_union
    P=lambda a:Polygon(a[1][0],a[1][1:]).buffer(0); out=[]; ring=lambda g:[[[round(x,1),round(y,1)] for x,y in r.coords[:-1]] for r in [g.exterior,*g.interiors]]
    mall=Polygon(_q(-99.8,154,-27,27,18,126)).union(Polygon(_q(-99.8,154,-60,60,-34,18)).intersection(unary_union([P(a) for a in A if a[0]=='paved' and abs(P(a).centroid.x+99.8)<1 and abs(P(a).centroid.y-154)<1])))
    for a in A:
        if a[0]!='paved': out.append(a); continue
        g=P(a)
        for k,q in(('brick',g.intersection(mall)),('paved',g.difference(mall))): out+=[[k,ring(p)] for p in getattr(q,'geoms',[q]) if p.geom_type=='Polygon' and p.area>1]
    return out
AREAS=[]
def EXTRA(load):
    from shapely.geometry import Point; W=[p for x in load('li','water') if x['class']=='river' for p in getattr(x['g'],'geoms',[x['g']]) if p.geom_type=='Polygon' for p in p.interiors if Point(-100,100).within(__import__('shapely').Polygon(p))]
    shore=[[round(x,2),round(y,2)] for x,y in W[0].simplify(0.3).coords[:-1]]; pits=[]; wall=[]; fence=[]; dock=[]
    for x in load('li','land_use'):
        g=x['g']
        if x['class']=='flowerbed': r=list(g.minimum_rotated_rectangle.exterior.coords); c=g.centroid; pits.append([round(c.x,2),round(c.y,2)])
        if x['class']=='pedestrian' and abs(g.centroid.x+247)<2: dock=[[round(a,2),round(b,2)] for a,b in g.exterior.simplify(0.2).coords[:-1]]
    for x in load('li','infrastructure'):
        g=x['g']; k={'retaining_wall':wall,'wall':wall,'fence':fence}.get(x['class'])
        if k is None: continue
        for l in getattr(g,'geoms',[g]):
            l=l.exterior if l.geom_type=='Polygon' else l
            if l.geom_type in('LineString','LinearRing') and l.length>1.5 and -270<l.centroid.x<130: k.append([[round(a,2),round(b,2)] for a,b in l.simplify(0.15).coords])
    print('shore',len(shore),'pits',len(pits),'walls',len(wall),'fences',len(fence),'dock',len(dock)); return dict(shore=shore,pits=pits,walls=wall,fences=fence,dock=dock)
# ---- what can be seen across the water, for far.py: twenty kilometres of New York and New Jersey
def _style(x,y,h,a,k):      # 0 pale stone with pilasters, 1 pale stone, 2 glass, 3 brick, 4 concrete
    r=((k*2654435761)>>7)%100; tower=h>170; new=x<1500 or (3300<x<4300 and 6500<y<7600)      # Jersey City and the Hudson Yards went up lately, in glass
    if tower: return 2 if r<(85 if new else 52) else 1 if r<82 else 4
    if h>55: return 2 if r<(62 if new else 26) else 1 if r<62 else 3 if r<86 else 4
    return 3 if r<56 else 1 if r<80 else 4 if r<94 else 2
def _land(x,y):      # New Jersey, which the survey leaves out: low by the water, with Bergen Hill behind
    import numpy as np; t=np.clip((y+4500)/14000,0,1); lx=-5200+4800*t; return -1.7+(20+26*t)*np.exp(-((x-lx)/(620+200*t))**2)
def _grove(load,fp,bare,water):      # trees in the parks there, scattered
    import random; from shapely.geometry import Point,box; from shapely import prepared; R=random.Random(9); out=[]; near=box(-3600,-3800,2600,4200)
    for x in load(fp,'land_use')+load(fp,'land'):
        if x['class'] not in('park','golf_course','garden','cemetery','forest','wood','scrub','shrub','grass'): continue
        for p in getattr(x['g'],'geoms',[x['g']]):
            if p.geom_type!='Polygon': continue
            p=p.buffer(0).intersection(near)
            if p.is_empty or p.area<900: continue
            q=prepared.prep(p); x0,y0,x1,y1=p.bounds; dense=x['class'] in('forest','wood')
            for i in range(int((x1-x0)*(y1-y0)/(190 if dense else 620))):
                a,b=R.uniform(x0,x1),R.uniform(y0,y1)
                if q.contains(Point(a,b)) and bare(a,b) and not water.contains(Point(a,b)): out.append((round(a),round(b),round(R.uniform(8,16))))
    return out[:5200]
_box=lambda x,y,b:b[0]<x<b[1] and b[2]<y<b[3]
SPANS=[(-1700,1200,-9900,-8600),(3400,4720,1180,2520),(4040,5060,900,3060),(4900,7080,2300,3220)]      # the Verrazzano-Narrows, Brooklyn, Manhattan and Williamsburg bridges, built in skyline.js
FAR=dict(box=(-9000,10400,-10400,10000),origin=4.8879,water=WL,city=11000,px=10,every=100,shore=6,style=_style,land=_land,grove=_grove,lift=0,
    skip=[(2642.7,2644.9,60),(422,1106,60),(2815,2553,60)],      # One World Trade Center and the immigration station are built by hand; the tower next to it on the map is not there yet
    nobridge=lambda x,y:any(_box(x,y,b) for b in SPANS),urban=[[(-9000,-10400),(10400,-10400),(10400,10000),(-9000,10000)]],
    lawn=[[(-1900,-900),(-300,-900),(120,1500),(-300,1900),(-1500,1500)]])      # the park on the New Jersey shore
