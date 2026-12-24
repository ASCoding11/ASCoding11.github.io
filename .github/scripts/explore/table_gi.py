# The pyramids of Giza: how the ground lies (for giza.py), which outlines on the map are tombs, and what the town is built of.
# North is up the map and the middle of the Great Pyramid is (0, 0); heights are above its foot, which is 60 m above the sea.
import math,zlib
WORLD=(-1060,560,-1170,330); ASL=60.0
PYR=dict(khufu=(0,0,230.33,230.33,0.0,60),khafre=(-335.1,-354.0,215.25,215.25,10.1,46),menkaure=(-573.8,-741.4,102.2,104.6,13.2,34),   # x, y, sides, level of the foot, how far round it the height model sees the pyramid and not the ground
  g1a=(193.4,-33.7,49.5,49.5,-1.0,20),g1b=(193.4,-92.3,49.0,49.0,-1.2,20),g1c=(192.4,-143.8,46.2,46.2,-1.6,20),g3a=(-570,-840.5,44.0,44.0,11.6,18),g3b=(-617.5,-839.5,31.2,31.2,12.2,16),g3c=(-663,-841,31.6,31.6,12.8,16),g2a=(-333,-500.5,20.9,20.9,9.2,14))
B=lambda k,m=0:(PYR[k][0]-PYR[k][2]/2-m,PYR[k][0]+PYR[k][2]/2+m,PYR[k][1]-PYR[k][3]/2-m,PYR[k][1]+PYR[k][3]/2+m)
# the causeway from Khafre's upper temple down to the one in the valley: x, y, height
WAY=[(-107,-364,9.6),(-60,-376,4.4),(0,-389.5,-5.0),(60,-403.5,-10.6),(120,-417.5,-16.2),(180,-431.5,-21.4),(240,-445.5,-26.4),(300,-460,-31.0),(352,-472.5,-34.2),(374,-478,-35.2)]
# levelled by hand: a ring on the map and its height, or how(x, y, height so far). Rock faces and walls stand at the edges (rock.js)
rect=lambda a,b,c,d:[(a,c),(b,c),(b,d),(a,d)]
SPHINX=[(280.5,-450.5),(283,-408.5),(330,-404.5),(372,-403),(372,-468.5),(330,-463.5)]      # the pit round the Sphinx
PITS=[(141.0,64.0,7.4,52.0,-8.2),(141.5,-60.5,7.4,52.0,-8.2)]      # the boat pits east of the Great Pyramid: middle, width, length (north to south), floor
LAY=[(rect(-134,136,-132,134),0.0),(rect(115,170,-22,22),-0.25),(rect(*B('khafre',15.5)),10.1),(rect(-222,-100,-383,-325),10.0),(rect(*B('menkaure',9)),13.2),(rect(-526,-474,-768,-716),12.6),
  (rect(*B('g1a',4)),-1.0),(rect(*B('g1b',4)),-1.2),(rect(*B('g1c',4)),-1.6),(rect(*B('g3a',3)),11.6),(rect(*B('g3b',3)),12.2),(rect(*B('g3c',3)),12.8),
  (SPHINX,-40.0),([(371.5,-466),(371.5,-404),(424,-404),(424,-466)],-42.0),([(366,-520),(366,-468),(424,-466),(424,-520)],-42.0),([(422,-540),(422,-398),(452,-398),(452,-540)],-42.0)]
TERRACE=-42.0
WL=-43.0      # the Nile
# ---- what each outline is
def _in(q,b): return b[0]<q[0]<b[1] and b[2]<q[1]<b[3]
FIELDS=[(-830,-118,-135,268),(-460,-395,60,240),(-130,350,-705,-425),(-118,165,-203,-122),(118,402,-245,75),(436,560,-840,-625),(-460,-340,-840,-740),(-300,-100,-440,-420)]      # the cemeteries
NOTTOMB=[(-185,-138,130,186),(165,205,100,150),(-800,-690,-210,-140),(60,140,195,262),(-140,-90,195,330),(-250,-120,255,330)]
PITBOX=[(130,152,-92,-30),(130,152,30,95),(182,208,-64,-54),(162,182,-121,-115)]      # the boat pits are holes, whatever the map calls them
BYHAND=[B(k,14) for k in PYR]+[(-220,-100,-380,-325),(180,236,-770,-714),(285,372,-448,-418),(366,424,-520,-398),(355,397,-418,-378),(95,148,-672,-616),(-1062,-1000,-1170,-1100),(-590,-560,-680,-640)]+PITBOX
def tomb(b):
    c=b['g'].centroid; q=(c.x,c.y); return any(_in(q,f) for f in FIELDS) and not any(_in(q,f) for f in NOTTOMB)
def hand(b): c=b['g'].centroid; return any(_in((c.x,c.y),f) for f in BYHAND)
def rnd(b,k=0): c=b['g'].centroid; return zlib.crc32(f'{c.x:.1f} {c.y:.1f} {k}'.encode())/4294967296
def height(b):      # the map has no heights for the town: four to six floors of brick on the bigger plots, less on the small ones
    a=b['g'].area; c=b['g'].centroid; r=rnd(b)
    if c.x<430: return 3.2+1.6*r if a<260 else 4.2+3.0*r      # huts, ticket halls and offices on the plateau
    if a<35: return 2.8+0.8*r
    n=(1+3*r if a<80 else 2+4.4*r if a<400 else 2+3*r); return round(n)*3.05+0.9
TABLE={}; AT=[]
def default(b): return dict(notower=True,nobed=True,**look(b))
def look(b):
    if hand(b) or tomb(b): return dict(drop=True)
    c=b['g'].centroid; h=b['H']; r=rnd(b,1); a=b['g'].area
    if a<9 or b.get('cls')=='roof': return dict(drop=True)
    if c.x<430: return dict(s='gizahut',roof='flat',h=h)
    return dict(s='cairobrick' if r<0.62 else 'cairoplaster' if r<0.9 else 'cairopaint',roof='flat',h=h,fl=3.05)
NOPASS={'gizahut','cairobrick','cairoplaster','cairopaint'}; NOWAY=[(0,0,150)]
def walk(s,g): return 4      # trodden sand
GRAVEL=4
NOTREE=[(-1000,430,-1100,200)]
def trees(t): return t
AR=dict(bunker='sandpit',water_hazard='water',pedestrian='paved',plaza='paved',grass='turf',park=None,garden='turf',parking='asphalt',golf_course=None,scrub=None,forest=None,sand=None)
AREAS=[]
def areas(A):
    r=[[-1060,-1170],[560,-1170],[560,330],[-1060,330]]; return [a for a in A if a[0]!='sandpit']
def EXTRA(load):
    from shapely.geometry import Polygon,box
    from common import nm
    W=box(WORLD[0],WORLD[2],WORLD[1],WORLD[3]); tombs=[]; walls=[]; seen=[]
    for x in load('gi','building'):
        for g in getattr(x['g'],'geoms',[x['g']]):
            if g.geom_type!='Polygon' or not W.contains(g.centroid): continue
            g=g.buffer(0).simplify(0.35); b=dict(g=g)
            if g.geom_type!='Polygon' or g.area<5 or hand(b) or not tomb(b): continue
            if any(s.intersection(g).area>0.5*g.area for s in seen if s.intersects(g)): continue
            seen.append(g); a=g.area; h=(1.3+1.2*rnd(b) if a<60 else 2.2+1.8*rnd(b) if a<250 else 3.2+2.4*rnd(b) if a<900 else 5.2+1.6*rnd(b)); c=g.exterior.coords[:-1]
            if g.exterior.is_ccw is False: c=c[::-1]
            e=dict(p=[[round(u,2),round(v,2)] for u,v in c],h=round(h,2)); n=nm(x)
            if n: e['n']=n
            tombs.append(e)
    for x in load('gi','infrastructure'):
        if x['class'] not in('wall','retaining_wall','fence') or not x['g'].intersects(W): continue
        for l in getattr(x['g'],'geoms',[x['g']]):
            l=l.exterior if l.geom_type=='Polygon' else l
            if l.geom_type in('LineString','LinearRing') and l.length>4: walls.append([x['class'][0],[[round(u,1),round(v,1)] for u,v in l.simplify(0.3).coords]])
    print('tombs',len(tombs),'walls',len(walls)); return dict(tombs=tombs,walls=walls)

# ---- Cairo out to the horizon (city_far.py). The map knows the height of hardly any of its buildings: small plots, low; big ones, up to
# twelve floors; taller where the height model sees something standing out
def _height(a,x,y,seen):
    import numpy as np; r=np.modf(np.abs(np.sin(x*12.9898+y*78.233)*43758.5453))[0]; r2=np.modf(np.abs(np.sin(x*3.71+y*9.17)*9358.5453))[0]; west=(x<-600)&(y<4000)
    n=np.where(a<70,2+3*r,np.where(a<160,3+5*r,np.where(a<420,4+8*r*r2**0.3,np.where(a<1500,4+9*r**1.5,2+4*r)))); n=np.where(west,np.minimum(n,2+3*r),n); return np.maximum(np.round(n)*3.05+0.9,np.where(seen>24,np.minimum(seen*1.25,115),0))
def _look(x,h,k,a):      # brick, plaster, paint; glass and concrete for the towers
    r=(k*7919)%100; return (2 if r<30 else 4 if r<70 else 9) if h>46 else 4 if a>3000 else 8 if r<60 else 9 if r<88 else 13
FAR=dict(dem=('gcop2.npy',30.5,31,60.0),box=(-7400,13400,-8700,9700),every=100,px=8,near=2300,city=17000,trees=2500,sparse=('golf_course','farmland','park'),town=lambda x,y:x>-1e9,skip=[(-1500,1650,420)],height=_height,look=_look,open=('farmland','orchard','park','garden','golf_course'))
