# what stands round the Colosseum (s: its style), how the ground lies there (for rome.py), and where the map needs a hand.
# The map is turned by 19.71 degrees, so that the long axis of the Colosseum runs along x: up is roughly north, right is towards the
# Lateran. (0, 0) is the middle of the arena, and heights are above the old paving round the building, 23.3 m above the sea.
import math,zlib
WORLD=(-480,330,-300,290); ASL=23.3; ZERO=0.0; WL=-17.6      # the Tiber, far off
# ---- the Colosseum, from its published measures (amphi.js builds it): the half axes of its outer face, and an ellipse so many metres inside it
A,B_=94.0,78.0
def oval(d,n=120):
    r=[]
    for i in range(n):
        t=i/n*2*math.pi; x,y=A*math.cos(t),B_*math.sin(t); nx,ny=math.cos(t)/A,math.sin(t)/B_; l=math.hypot(nx,ny); r.append((round(x-nx/l*d,2),round(y-ny/l*d,2)))
    return r
ARENA=(41.6,25.0)      # half axes of the arena
def arena(d,n=96): return [(round((ARENA[0]+d)*math.cos(i/n*2*math.pi),2),round((ARENA[1]+d)*math.sin(i/n*2*math.pi),2)) for i in range(n)]
_r=lambda a,b,c,d:[(a,c),(b,c),(b,d),(a,d)]
# ---- the ground: known levels where the monuments stand; elsewhere rome.py reads the height model
VIASACRA=[(-480,-6.4),(-440,-4.6),(-400,-2.0),(-360,1.2),(-325,4.4),(-300,6.6),(-280,6.9),(-250,5.6),(-200,3.0),(-165,0.7),(-150,0.1),(-120,-0.2)]      # x, height: up from the Forum to the Arch of Titus and down again
HILL=[(x,y,h) for x,h in VIASACRA for y in (-64,)]+[(x,-88,h+0.6) for x,h in VIASACRA if x>-330]
HILL+=[(-120,y,-0.2) for y in (-90,-60,-30,0,30,55)]+[(-100,60,0.3),(-140,62,0.9),(-170,68,1.4),(-210,74,2.2),(-260,86,3.0),(-300,94,3.0),(-340,104,2.2),(-380,114,0.8),(-420,124,-0.8),(-470,134,-2.4)]      # the big square, and the wide road to the west
HILL+=[(-100,84,1.0),(-60,96,1.1),(-20,102,1.4),(20,103,1.8),(60,99,2.3),(100,88,2.8),(120,70,2.8),(130,40,2.9),(134,0,2.9),(134,-40,2.7),(120,-70,2.0),(90,-92,1.2),(40,-108,0.4),(0,-116,-0.3),(-50,-122,-0.9),(-90,-120,-0.9)]      # the road all round
HILL+=[(-60,122,7.6),(-20,127,8.6),(20,129,8.6),(60,126,7.8),(100,116,5.6),(135,104,4.0),(-90,118,4.0),(-110,140,6.5),(-60,140,9.6),(0,142,10.6),(60,142,10.4),(110,132,8.4)]      # the street above it on the north side
HILL+=[(-170,104,6.0),(-210,112,10.0),(-260,122,10.0),(-310,132,8.0),(-350,140,4.0),(-90,-160,-1.4),(-90,-220,-1.2),(-90,-290,1.6),(-120,-160,-1.2),(-120,-220,-0.8),(-120,-290,2.2),(-45,-160,-0.8),(-150,-130,0.6)]
HILL+=[(150,90,4.4),(200,96,5.2),(260,102,6.4),(320,108,7.6),(150,30,3.2),(200,30,3.6),(260,20,6.6),(320,10,9.4),(150,-60,2.9),(165,-90,4.0)]
HAND=[(-482,150,-100,135),(-160,-30,-302,-90)]      # where the list above speaks and the height model does not
VENUS=(-289,-141.5,-62,50); PLAT=8.0      # the platform of the Temple of Venus and Roma
MAXENTIUS=(-404,-314,6,100)
def _venus(x,y,h):
    import numpy as np; return np.interp(x,[-289,-255],[8.4,PLAT])
LAY=[(_r(*VENUS),_venus),(_r(-406,-312,2,101),2.6),(oval(-29),lambda x,y,d:d*(1-.25*(d>0))),(oval(-25),lambda x,y,d:d*(1-.5*(d>0))),(oval(-21.5),0.0),(arena(1.7),-6.1),(_r(152,262,40,82),-2.6)]      # the last: the gladiators' school, dug out below the street
# ---- what each outline is
def _in(q,b): return b[0]<q[0]<b[1] and b[2]<q[1]<b[3]
RUINS=[(-480,-137,-300,62),(-150,-84,-92,46),(150,262,38,84),(95,340,120,300),(-420,-300,60,100)]
HOUSES=[(-497,215),(-292,-182),(-294,-151),(-287,-134),(-246,-256),(-273,-163),(-243,-272),(222,252),(149,199),(149,180),(258,79),(198,158)]      # and what stands among the ruins and is none
BYHAND=[(-143,-110,14,42),(-130,-94,-108,-86),(-318,-298,-68,-52),(-405,-312,2,101),(-242,-216,-22,8),(-140,-108,-46,-26)]
def ruin(b):
    c=b['g'].centroid; q=(c.x,c.y); return not b['n'] and b.get('cls')!='roof' and any(_in(q,r) for r in RUINS) and not any(math.dist(q,h)<9 for h in HOUSES)
def hand(b):
    c=b['g'].centroid; return (c.x/(A+4))**2+(c.y/(B_+4))**2<1 or any(_in((c.x,c.y),f) for f in BYHAND)
def rnd(b,k=0): c=b['g'].centroid; return zlib.crc32(f'{c.x:.1f} {c.y:.1f} {k}'.encode())/4294967296
TABLE={'Basilica di Santa Francesca Romana':dict(s='romachurch',h=15.5,pitch=0.42,hand='francesca'),'Antiquarium Forense':dict(s='romacream',h=12.5,pitch=0.36),'Santi Cosma e Damiano':dict(s='romachurch',h=17,pitch=0.42),'San Lorenzo de’ Speziali in Miranda':dict(s='romachurch',h=20,pitch=0.4),
  'Torre dei Conti':dict(s='romabrick',roof='flat',h=29),'Torre degli Annibaldi':dict(s='romabrick',roof='flat',h=16),'Palazzo Manfredi':dict(s='romacream',roof='flat',h=21),'Chiesa di San Bonaventura':dict(s='romachurch',h=9.5,pitch=0.42),'San Sebastiano al Palatino':dict(s='romachurch',h=9,pitch=0.42),
  'Università Sapienza di Roma - Facoltà di Ingegneria':dict(s='romabrick',h=19,pitch=0.36),'Tempio di Romolo':dict(drop=True),'Sacello di Bacco':dict(drop=True),'Portico medievale':dict(drop=True)}
AT=[]
def default(b): return dict(notower=True,nobed=True,**look(b))      # no laser survey, so nothing to find towers in
PAINT=[('romaochre',30),('romapeach',20),('romacream',22),('romared',12),('romabrick',16)]
def look(b):
    if hand(b) or ruin(b): return dict(drop=True)
    g=b['g']; c=g.centroid; H=b['H']; a=g.area; r=rnd(b)*100
    if b['cls']=='roof' or a<12: return dict(drop=True)
    if a<45 or H<5.5: return dict(s='romacream',roof='flat',h=max(2.8,min(H,4.6)))
    if c.x>-137 and a>1500 and c.y>130: s='romabrick' if r<45 else 'romacream'
    else:
        s=PAINT[0][0]
        for k,w in PAINT:
            if r<w: s=k; break
            r-=w
    if rnd(b,2)<0.24: return dict(s=s,roof='flat',h=round(H,1))      # a terrace on the roof
    return dict(s=s,h=round(H,1),pitch=0.34)
NOPASS={'romaochre','romapeach','romacream','romared','romabrick','romachurch'}; NOWAY=[]
def walk(s,g):      # 0 small basalt setts in the streets, 3 rolled gravel on the hills and among the ruins, 4 the great flat stones of the Via Sacra
    c=g.centroid; q=(c.x,c.y)
    if q[0]<-137 and -90<q[1]<-44: return 4
    if q[0]<-137 and q[1]<62 or q[0]>-20 and q[1]<-130 and q[0]<215 or q[1]>128 and q[0]>95: return 3
    return 0
GRAVEL=3
NOTREE=[VENUS,(-406,-312,0,102),(-140,-84,-110,60),(-480,-270,-80,-50),(150,262,38,84),(-330,-285,-80,-40)]
def trees(t): return [q for q in t if not any(_in(q,b) for b in NOTREE) and (q[0]/(A+19))**2+(q[1]/(B_+19))**2>1]
# rows of umbrella pines and cypresses the map leaves out: from, to, how far apart, kind (0 umbrella pine, 1 cypress, 2 holm oak, 3 plane)
ROWS=[((-470,112),(-180,52),17,0),((-470,148),(-350,122),17,0),((-104,-128),(-100,-296),15,0),((-62,-150),(-66,-296),15,0),((-24,-134),(-12,-230),14,2),((60,-116),(150,-86),13,2),((112,96),(112,112),9,1),((-52,113),(74,118),16,2),
  ((150,118),(325,132),14,0),((-170,-112),(-178,-250),16,1),((-140,58),(-215,62),9,1),((10,-250),(150,-300),13,0)]
AR=dict(plaza='paved',pedestrian=None,park=None,grass='grass',garden='grass',parking='asphalt',vineyard='grass',forest=None,scrub=None,construction=None,pitch='track',school=None,wood=None,playground='bark')
def LEVEL(g,ground,z0):
    import numpy as np; b=np.array(g.exterior.coords); return round(float(ground(b[:,0],b[:,1]).min()-z0-0.2),2)
from shapely.geometry import Polygon as _P
CLEAR=_P(oval(-17.8))      # laid out by hand, paving and all
AREAS=[]
def areas(A_):      # the town is paved between its houses; what is neither town nor park keeps the grass
    from shapely.geometry import Polygon,box
    from shapely.ops import unary_union
    out=[]
    for a in A_:
        g=Polygon(a[1][0],a[1][1:]).buffer(0).difference(CLEAR.buffer(0.3))
        for p in getattr(g,'geoms',[g]):
            if p.geom_type=='Polygon' and p.area>4: out.append([a[0],_ring(p),*a[2:]])
    green=unary_union([Polygon(a[1][0],a[1][1:]).buffer(0) for a in out if a[0]=='grass']).buffer(-0.1); town=TOWN().difference(green).difference(CLEAR.buffer(0.3)).simplify(0.15)
    out+=[['town',_ring(p)] for p in getattr(town,'geoms',[town]) if p.geom_type=='Polygon' and p.area>4]; return out
_ring=lambda g:[[[round(x,1),round(y,1)] for x,y in r.coords[:-1]] for r in [g.exterior,*g.interiors]]
def TOWN():
    from shapely.geometry import Polygon,box
    from shapely.ops import unary_union
    W=box(WORLD[0],WORLD[2],WORLD[1],WORLD[3]); wild=[[(-480,-300),(-172,-300),(-152,-100),(-141,-62),(-141,50),(-300,58),(-300,100),(-406,104),(-480,112)],[(-2,-300),(-2,-130),(60,-122),(150,-92),(262,-262),(250,-300)],[(95,116),(330,132),(330,290),(110,290)],[(-172,-300),(-128,-300),(-128,-120),(-152,-100)]]
    return W.difference(unary_union([Polygon(w) for w in wild]))
def EXTRA(load):
    from shapely.geometry import box
    from shapely.geometry.polygon import orient
    W=box(WORLD[0],WORLD[2],WORLD[1],WORLD[3]); ruins=[]; walls=[]; hedge=[]; fence=[]; rd=lambda c:[[round(u,2),round(v,2)] for u,v in c]
    for x in load('ro','building'):
        for g in getattr(x['g'],'geoms',[x['g']]):
            if g.geom_type!='Polygon' or not W.contains(g.centroid) or g.area<0.8: continue
            g=g.buffer(0).simplify(0.15); b=dict(g=g,n='',cls=x['class'])
            if g.geom_type!='Polygon' or hand(b) or x['class'] in('temple','church') or not ruin(b): continue
            g=orient(g); thin=g.area/g.length; h=(0.5+1.1*rnd(b) if g.area<14 else 1.0+1.8*rnd(b) if g.area<60 else 2.2+3.4*rnd(b)) if thin<3 else 0.8+rnd(b)
            ruins.append(dict(p=[rd(r.coords[:-1]) for r in [g.exterior,*g.interiors]],h=round(h,2)))
    for x in load('ro','infrastructure'):
        q=x['g']; k={'fence':fence,'wall':walls,'retaining_wall':walls,'hedge':hedge}.get(x['class'])
        if k is None or not q.intersects(W): continue
        for l in getattr(q,'geoms',[q]):
            l=l.exterior if l.geom_type=='Polygon' else l
            if l.geom_type in('LineString','LinearRing') and l.length>2 and not l.intersects(CLEAR) and not any(_in((l.centroid.x,l.centroid.y),f) for f in BYHAND): k.append(([x['class'][0]] if k is walls else [])+[rd(l.simplify(0.2).coords)] if k is walls else rd(l.simplify(0.2).coords))
    # the walls under the arena, as the map has them; the eastern end, hidden below the new floor, is taken to match the western one
    from shapely.affinity import translate,scale
    from shapely.ops import unary_union
    hy=[]
    for x in load('ro','building_part'):
        c=x['g'].centroid
        if x['height']==3 and abs(c.x)<12 and abs(c.y)<9 and len(getattr(x['g'],'geoms',[x['g']]))>8: hy.append(x['g'].buffer(0))
    west=translate(unary_union(hy),0,0.6); under=scale(west.intersection(box(-60,-40,-20.6,40)),-1,1,origin=(0,0)); hy=unary_union([west,under]).simplify(0.12); hypo=[]
    for g in getattr(hy,'geoms',[hy]):
        if g.area>0.5: g=orient(g); hypo.append([rd(r.coords[:-1]) for r in [g.exterior,*g.interiors]])
    print('under the arena',len(hypo),'walls, points',sum(len(r) for h in hypo for r in h)); print('ruins',len(ruins),'walls',len(walls),'hedges',len(hedge),'fences',len(fence)); return dict(hypo=hypo,ruins=ruins,walls=walls,hedges=hedge,fences=fence)

# ---- far off (city_far.py). skip: what skyline.js models by hand
def at(lon,lat): from common import Loc,PLACE; q=PLACE['ro']; x,y=Loc(q['lon'],q['lat'],q['up']).f(lon,lat)[:2]; return float(x),float(y)
MARKS=dict(vittoriano=(12.48306,41.89470,75),peter=(12.45390,41.90217,150),lateran=(12.50570,41.88590,75),maggiore=(12.49845,41.89755,55),pantheon=(12.47686,41.89862,34),forum=(12.48530,41.89245,0))
FORUM=[(-530,-30,55),(-585,0,60),(-650,20,62),(-700,30,48),(-640,-50,40),(-560,-70,30),(-782,52,38)]      # and the Roman Forum beyond the edge of the ground, and the town hall above it
def _look(x,h,k,a):      # painted plaster and brick under tiled roofs; concrete and glass for what is tall or very big
    r=(k*7919)%100
    if h>48: return 4 if r<70 else 2
    if a>5200 or h>30: return 14 if r<34 else 16 if r<72 else 18
    return 14 if r<30 else 15 if r<48 else 16 if r<72 else 17 if r<82 else 18
FAR=dict(look=_look,dem=('rcop.npy',42,12,23.3),box=(-8600,8600,-7600,7600),every=100,px=8,near=1500,city=15000,trees=9500,town=lambda x,y:x>-1e9,skip=[(*at(o,a),r) for o,a,r in MARKS.values() if r]+FORUM,open=('farmland','orchard','park','garden','golf_course','cemetery'))
