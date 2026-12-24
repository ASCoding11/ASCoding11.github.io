# The Taj Mahal: the levels of the ground (for taj.py), the garden's plan, and what the town round it is built of.
# The middle of the tomb is (0, 0) and up the map is north along the garden's own middle line. Heights are above the garden's walks,
# which are 157 m above the sea. The whole complex was laid out as one drawing, so it is built from the published measures and not
# from the map, which has the tomb, the pool and the gate a few metres out of line with each other.
import math,zlib
from shapely.geometry import Polygon,Point,box
from shapely.ops import unary_union
WORLD=(-480,480,-660,760); ASL=157.0; ZERO=0.0      # heights are not measured from the ground under the middle of the map, as they are elsewhere, but from the garden's walks
rect=lambda a,b,c,d:[(a,c),(b,c),(b,d),(a,d)]      # x from a to b, y from c to d
WL=-11.2      # the Yamuna
TERRACE=1.25; PLINTH=7.2; BANK=-7.6
TY0,TY1=-57.4,54.5; HX=150.42; GY0=-353.7; CY=(TY0+GY0)/2      # the terrace, half the width of the whole, the foot of the garden, its middle
GATE=(-387.7,GY0); FY0=-511.2; FORE=0.3      # the Great Gate, the far side of the forecourt, the forecourt's level
CLEAR=box(-HX-2.5,FY0-1,HX+2.5,TY1+7)
LAWN=-0.32      # the lawns lie below the walks
# levelled by hand, in order: a ring and its height, or how(x, y, height so far)
LAY=[(rect(-HX-4,HX+4,FY0-4,TY0),0.0),(rect(-HX-1,HX+1,FY0-1,GATE[0]+2),FORE-0.05),(rect(-HX-4,HX+4,TY0-1,TY1-2.5),TERRACE-0.35)]
# ---- the garden: a cross of water, and four quarters of four lawns each
CH=2.3; BED=(4.5,9.5); WALK=(9.5,15.0); LANE=(75.2,81.0); TANK=17.6      # half the water, the beds beside it, the walk, the lanes between the lawns, half the platform in the middle
HG=(HX-2.4,(TY0-GY0)/2); EDGE=7.0      # half the garden each way, and the walk round its edge
def lawns():
    o=[]
    for sx in (1,-1):
        for sy in (1,-1):
            for i in (0,1):
                for j in (0,1):
                    x0,x1=(WALK[1],LANE[0]) if i==0 else (LANE[1],HG[0]-EDGE); y0,y1=(WALK[1],LANE[0]-0.4) if j==0 else (LANE[1]-0.4,HG[1]-EDGE); g=box(x0,y0,x1,y1)
                    if i==0 and j==0: g=g.difference(box(0,0,TANK+7.4,TANK+7.4))
                    o.append(Polygon([(sx*x,CY+sy*y) for x,y in g.exterior.coords[:-1]]))
    return o
def beds():      # the strips of star-shaped beds on both sides of the water
    o=[]; a=TANK+6.2
    for sx in (1,-1):
        for sy in (1,-1): o+=[Polygon([(sx*x,CY+sy*y) for x,y in rect(BED[0],BED[1],a,HG[1]-EDGE+0.6)]),Polygon([(sx*x,CY+sy*y) for x,y in rect(a,HG[0]-EDGE-8.0,BED[0],BED[1])])]
    return o
LAY+=[([*g.exterior.coords[:-1]],LAWN) for g in lawns()+beds()]
# ---- the forecourt's lawns, and the courts either side
FL=[(16,76,-433,-397),(12,76,-505,-450)]; FLAWN=[rect(s*a if s>0 else -b,b if s>0 else -a,c,d) for a,b,c,d in FL for s in (1,-1)]
COURT=[(92.5,139.5,-428.5,-376.5),(92,130,-503,-456)]; CLAWN=[rect(s*a if s>0 else -b,b if s>0 else -a,c,d) for a,b,c,d in COURT for s in (1,-1)]
AREAS=[['grass',[[[round(x,2),round(y,2)] for x,y in g.exterior.coords[:-1]]]] for g in lawns()+beds()]+[['grass',[[[x,y] for x,y in r]]] for r in FLAWN+CLAWN]
# ---- the water: four arms, the pool in the middle on its raised platform, and a small tank before the mosque and its twin
ARM=(TANK+1.2,HG[1]-EDGE+0.4,HG[0]-EDGE-8.4); POOL=8.6; BATH=(74.0,82.0,-5.5,5.5)      # where the arms begin, how far they go up and down the garden, and across it; half the pool
WATER=[(rect(-CH,CH,*sorted((CY+s*ARM[0],CY+s*ARM[1]))),-0.14) for s in (1,-1)]+[(rect(*sorted((s*ARM[0],s*ARM[2])),CY-CH,CY+CH),-0.14) for s in (1,-1)]+[(rect(-POOL,POOL,CY-POOL,CY+POOL),1.02)]+[(rect(*sorted((s*BATH[0],s*BATH[1])),*BATH[2:]),TERRACE-0.16) for s in (1,-1)]
AREAS+=[['water',[[[round(x,2),round(y,2)] for x,y in r]],z] for r,z in WATER]
LAY+=[(rect(a-0.7,b+0.7,c-0.7,d+0.7),z-1.3) for r,z in WATER if abs(z)<0.5 or z>1.05 for a,b,c,d in [(r[0][0],r[1][0],r[0][1],r[2][1])]]
_in=box(-HX,FY0,HX,TY1).difference(unary_union([g.buffer(0) for g in lawns()+beds()]+[Polygon(r) for r in FLAWN+CLAWN]))      # stone everywhere else inside the walls
AREAS=[['paved',[[[round(x,2),round(y,2)] for x,y in r.coords[:-1]] for r in [_in.exterior,*_in.interiors]]]]+AREAS
LAY+=[(rect(-19,19,373,411),-6.6)]      # round the dry pool across the river
# ---- the town: brick and plaster, two to four floors, packed close
def rnd(b,k=0): c=b['g'].centroid; return zlib.crc32(f'{c.x:.1f} {c.y:.1f} {k}'.encode())/4294967296
def hand(b): return CLEAR.contains(b['g'].centroid)
def height(b):
    a=b['g'].area; c=b['g'].centroid; r=rnd(b); r2=rnd(b,5); far=c.y>250 or abs(c.x)>230 and c.y>-420
    n=1 if a<24 else 1+round(1.2*r) if far else 1+round(2.2*r) if a<60 else 2+round(2*r) if a<260 else 1+round(3*r*r2**0.4+0.4); return min(n,3 if c.y>-545 and a<400 and c.y<-500 else 6)*3.05+0.9
TABLE={}; AT=[]; NOPASS={'agrabrick','agraplaster','agrablue','agrapink','agrawhite'}
def default(b): return dict(notower=True,nobed=True,**look(b))
def look(b):
    if hand(b): return dict(drop=True)
    a=b['g'].area; r=rnd(b,1)
    if a<9 or b.get('cls')=='roof': return dict(drop=True)
    return dict(s='agrabrick' if r<0.3 else 'agraplaster' if r<0.55 else 'agrawhite' if r<0.75 else 'agrapink' if r<0.88 else 'agrablue',roof='flat',h=b['H'],fl=3.05)
def walk(s,g): return 1
GRAVEL=1
def LEVEL(g,ground,z0): return WL-z0 if g.area>9000 else None
def areas(A):      # nothing the map says about the complex itself; bare earth along the river, in the lanes and round the houses
    A=[[a[0],[[[round(x,2),round(y,2)] for x,y in r] for r in a[1]],*a[2:]] for a in A]; mine=[a for a in A if a in AREAS]; out=[]
    for a in A:
        if a in mine: continue
        g=Polygon(a[1][0],a[1][1:]).buffer(0)
        if a[0]=='water' and (len(a)<3 or g.area<9000): continue
        if g.intersects(CLEAR):
            if a[0]=='water': g=g.difference(box(-HX-3,FY0,HX+3,TY1+9))
            else: g=g.difference(CLEAR)
            for q in getattr(g,'geoms',[g]):
                if q.geom_type=='Polygon' and q.area>20: out.append([a[0],[[[round(x,1),round(y,1)] for x,y in r.coords[:-1]] for r in [q.exterior,*q.interiors]],*a[2:]])
        else: out.append(a)
    return out+mine+DIRT
# sand and mud on both banks of the river
DIRT=[['dirt',[r]] for r in ([[-480,58],[-300,64],[-150,79],[0,95],[157,119],[290,152],[480,215],[480,120],[290,100],[200,60],[157,56.5],[-157,56.5],[-300,40],[-480,30]],[[-480,268],[-300,234],[-175,220],[-90,223],[110,255],[175,281],[225,310],[300,358],[480,481],[480,560],[300,440],[165,372],[140,345],[-139,345],[-260,362],[-480,372]])]
def trees(t): return t
def EXTRA(load):
    w=[]
    for x in load('ta','infrastructure'):
        if x['class'] not in('wall','fence') or x['g'].intersects(CLEAR.buffer(8)) or not x['g'].intersects(box(WORLD[0],WORLD[2],WORLD[1],WORLD[3])): continue
        for l in getattr(x['g'],'geoms',[x['g']]):
            l=l.exterior if l.geom_type=='Polygon' else l
            if l.geom_type in('LineString','LinearRing') and l.length>4: w.append([x['class'][0],[[round(u,1),round(v,1)] for u,v in l.simplify(0.4).coords]])
    print('walls',len(w)); return dict(walls=w)
# ---- Agra out to the horizon (city_far.py)
def _height(a,x,y,seen):
    import numpy as np; r=np.modf(np.abs(np.sin(x*12.9898+y*78.233)*43758.5453))[0]; r2=np.modf(np.abs(np.sin(x*3.71+y*9.17)*9358.5453))[0]
    n=np.where(a<70,1+1.6*r,np.where(a<160,1.6+2*r,np.where(a<420,2+2.6*r,np.where(a<1500,2+3.4*r*r2,1+3*r)))); return np.round(n)*3.05+0.9
def _look(x,h,k,a): r=(k*7919)%100; return 4 if a>3000 else 8 if r<40 else 9 if r<68 else 13
FORT=Polygon([(-1766,194),(-1765,312),(-1803,312),(-1812,331),(-1817,444),(-1810,462),(-1776,473),(-1782,482),(-1801,478),(-1807,546),(-1816,553),(-1845,664),(-1854,799),(-1865,850),(-1862,903),(-1907,898),(-1917,931),(-1937,921),(-2042,944),(-2058,926),(-2150,883),(-2176,867),(-2245,818),(-2269,816),(-2267,795),(-2316,738),(-2339,733),(-2337,647),(-2358,647),(-2359,662),(-2372,670),(-2400,650),(-2392,626),(-2402,547),(-2350,542),(-2363,465),(-2341,458),(-2287,386),(-2287,364),(-2261,360),(-2177,316),(-2163,287),(-2108,271),(-1982,148),(-1922,162),(-1896,174),(-1812,171),(-1805,197)])      # Agra Fort, built by hand (agra.js)
FAR=dict(dem=('tajdem.npy',28,77,157.0),box=(-7600,7600,-7600,7600),every=100,px=8,near=1500,city=9000,trees=9000,town=lambda x,y:x>-1e9,skip=[FORT,Point(-2568,795).buffer(60),Point(-1099,1983).buffer(45)],height=_height,look=_look,open=('farmland','orchard','park','garden','golf_course'))
