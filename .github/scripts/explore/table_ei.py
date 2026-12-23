# what stands round the Eiffel Tower (s: its style), how the ground lies there (for paris.py), and where the map needs a hand.
# The map is turned: up is north-west, from the military school through the tower and over the river to the Palais de Chaillot.
# Heights are above the foot of the tower, which is 33.5 m above the sea; the Seine is held at 26.7 m.
import math,json
WORLD=(-336,336,-1010,832); WL=-6.8; QUAY=-4.1
# ---- the ground
LEFT=[(-360,164),(-241,164),(-83,168),(-59,170),(-58.9,162.6),(-23,162.6),(-22.9,170),(22.9,170),(23,162.6),(59,162.6),(59.1,170.8),(124,169.4),(294,169),(360,163)]
RIGHT=[(-360,289),(-292,298),(-73,320),(-19,325.5),(19,325.5),(60,331),(149,337),(243,345),(304,348),(360,335)]
HILL=[(x,y,z) for y,L in {330:[0.1]*9,352:[0.2]*9,372:[3,2.2,0.6,0.5,0.5,0.6,0.7,1.2,1.6]}.items() for x,z in zip((-350,-280,-200,-90,0,90,200,280,350),L)]
HILL+=[(-350,430,7),(-350,500,18),(-350,560,25),(-350,620,28),(-350,720,30),(-350,850,31),(-280,430,8),(-280,480,14),(-262,530,19),(-275,600,26),(-240,680,28.6),(-200,800,29),(-120,700,27.8),(-120,850,28.5),(-160,672,27),(-228,560,19.5),(-228,610,22.5),(-228,500,14),
  (0,690,24.6),(0,735,26.2),(0,850,27.2),(-60,700,25.6),(60,700,25.0),(120,720,24.9),(120,850,27),(200,690,22.6),(270,650,19.8),(350,600,16),(350,700,19.5),(350,850,23),(250,780,24.5),(160,664,22.6),(222,600,17.2),
  (240,540,12.6),(240,440,6),(240,390,2),(350,520,10.5),(350,440,5),(350,390,2)]
for s in (-1,1): HILL+=[(s*62,395,0.9),(s*62,407,2.6),(s*62,450,5.4),(s*62,500,8.6),(s*62,550,12.2),(s*62,578,13.5),(s*66,600,16.5),(s*100,400,1.9),(s*100,450,5.6),(s*100,500,9.4),(s*100,550,13.2),(s*100,600,17.6),(s*100,626,19),(s*150,400,2.2),(s*150,450,5.8),(s*150,500,9.8),(s*150,550,13.6),(s*150,598,17.8),(s*180,400,2),(s*180,450,5.8),(s*180,500,10),(s*182,548,13.8)]
PATH=lambda y:1.2+(y-400)*0.064      # the walks down either side of the long pool
def _bowl(x,y,z):      # lawns, down to the long pool; towards its upper end they keep low until close to the walk
    import numpy as np; p=PATH(y); i=np.minimum(np.where(p>2.7,2.7+0.22*(p-2.7),p),2.85); a=np.abs(x); st=14+12*np.clip((y-440)/64,0,1); return np.where(a<13.4,1.9,np.where(a<32,i+(p-i)*np.clip((a-st)/(32-st),0,1)**0.9,p))
_r=lambda a,b,c,d:[(a,c),(b,c),(b,d),(a,d)]; _two=lambda a,b,c,d,h:[(_r(a,b,c,d),h),(_r(-b,-a,c,d),h)]
# the terraces themselves are slabs (trocadero.js); the ground is kept a little under them, and well back from their edges
LAY=[(_r(-46,46,401.5,546),_bowl),(_r(-46,46,392,401.5),0.9),(_r(-31,31,503.6,516),1.9),(_r(-30.4,30.4,515,545),8.1),(_r(-17.6,17.6,503.6,522),1.9),(_r(-13.4,13.4,503.6,526.2),1.9),(_r(-46,46,545.5,571.5),10.8),(_r(-43,43,571.5,588.5),10.8),
  *_two(46,54.6,405,571.5,lambda x,y,z:3.5+(y-407)*0.0528),*_two(43.5,56,571.4,576.5,12.0),*_two(43.5,56,576.5,601,15.2),(_r(-54.5,54.5,601.5,617.4),22.0),(_r(-41,41,589.5,602),22.0),*_two(27.5,70,617.4,634,22.3),(_r(-27.5,27.5,619.5,630.5),23.1),(_r(-27.5,27.5,632,690),24.4)]
MOUNDS=[(-84,44,20,2.6),(84,46,20,2.4),(-92,-52,14,1.3),(104,-32,16,1.9),(-120,40,14,1.4),(122,8,12,1.3)]      # the little hills round the ponds beside the tower
# which way the map's names for trees go: 0 maple and plane, 1 elm and lime, 2 oak and chestnut, 3 small, 4 needles
GENUS={**dict.fromkeys(('Platanus','Acer','Liquidambar','Liriodendron','Paulownia','Catalpa'),0),**dict.fromkeys(('Aesculus','Quercus','Juglans','Pterocarya','Fagus','Castanea','Ailanthus'),2),**dict.fromkeys(('Prunus','Malus','Crataegus','Cercis','Magnolia','Morus','Pyrus','Lagerstroemia','Koelreuteria','Ficus','Diospyros','Ilex','Laburnum','Parrotia','Olea'),3),**dict.fromkeys(('Taxus','Pinus','Cedrus','Sequoia','Sequoiadendron','Abies','Picea','Cupressus','Chamaecyparis','Taxodium','Metasequoia','Calocedrus','Thuja','X','Araucaria','Ginkgo'),4)}
# ---- the buildings
TABLE={'Tour Eiffel':dict(s='granite',hand='tower',h=3,open=True),'Palais de Chaillot':dict(s='chaillot',roof='flat',h=24,hand='chaillot'),'Hôtel Mercure':dict(s='limemodern',roof='flat',h=44),'Pullman':dict(s='limemodern',roof='flat',h=30),'Centre émetteur TDF de la Tour Eiffel':dict(drop=True),
  'Le Carrousel de la Tour Eiffel':dict(s='kiosk',hand='carousel',h=3),'La Bonbonnière de Marie':dict(s='kiosk',hand='kiosk',h=3),'Kiosque à musique':dict(s='kiosk',hand='bandstand',h=3,open=True),'Marionnettes du Champ-de-Mars':dict(s='kiosk',roof='pitch',h=3.4),'Bateaux parisiens':dict(drop=True),'Champ de Mars Tour Eiffel':dict(s='classic',h=5),'Aquarium de Paris':dict(drop=True),
  'Cavalerie':dict(s='classic',h=10.5,mans=(1.5,4.4)),'Artillerie':dict(s='classic',h=10.5,mans=(1.5,4.4)),'Manège du Commandant Louis Bossut':dict(s='classic',h=8,mans=(3,3.5)),"Palais d'Iéna":dict(s='limemodern',roof='flat',h=17),'Consulat du Bangladesh':{}}
AT=[((-90,-1000),dict(s='classic',hand='ecole',h=11,mans=(1.3,4.4))),((16.1,458.8),dict(drop=True)),((18.6,542.2),dict(drop=True)),((0,-348),dict(drop=True)),((-65,-745),dict(drop=True))]
def _in(q,b): return b[0]<q[0]<b[1] and b[2]<q[1]<b[3]
PARKS=[(-122,122,-880,-72),(-128,128,-70,105),(-75,75,330,585),(-190,190,350,560),(-200,200,170,345)]
def default(b): return dict(notower=True,nobed=True,**look(b))      # no laser survey, so nothing to find towers in
def look(b):
    g=b['g']; c=g.centroid; q=(c.x,c.y); H=b['H']; a=g.area
    if any(_in(q,p) for p in PARKS) and a<700: return dict(drop=True) if a>60 or a<9 else dict(s='kiosk',hand='kiosk',h=3)
    if a<45 or H<6: return dict(s='annexe',roof='flat',h=max(2.8,min(H,4.5)))
    old=(int(c.x*7)*31+int(c.y*7)*17)%100; tall=H>=17
    if a>1400 and (b['nf'] or 0)>=9 and old<50: return dict(s='limemodern',roof='flat',h=H-0.5)
    if tall and old<7: return dict(s='plain30s',roof='flat',h=H-1)
    if tall: return dict(s='haussmann' if old<78 else 'hausbrick',h=round(H-5.3,1),mans=(1.55,4.5))
    return dict(s='haussmann',h=round(max(5,H-3.6),1),mans=(1.3,3.4))
NOPASS={'haussmann','hausbrick','plain30s','limemodern','classic','chaillot','annexe','kiosk','granite'}; NOWAY=[]
def walk(s,g):      # gravel in the park and round the tower, stone and asphalt in the streets
    c=g.centroid; q=(c.x,c.y); 
    if -880<q[1]<-66 and abs(q[0])<131 or -66<q[1]<104 and abs(q[0])<174: return 4
    if q[1]>345 and 74<abs(q[0])<230 and q[1]<612: return 4
    return 0
NOTREE=[(-32,32,-60,64),(-64,-28,-64,-28),(28,64,-64,-28),(-64,-28,28,64),(28,64,28,64),(-46,46,392,590),(-43,43,585,632),(-27,27,630,692),(-20,20,166,330),(-19,19,-600,-75),(-30,30,-362,-334)]
def trees(t): return [q for q in t if not any(_in(q,b) for b in NOTREE)]
def LEVEL(g,ground,z0):
    c=g.centroid
    if g.area>20000: return WL
    if abs(c.y)<60 and g.area>1000: return -0.75
    if g.area>1000: return (2.6,)      # the long pool, which is built by hand
    if abs(c.x)<30 and 390<c.y<416: return (1.35,)
    if 10<abs(c.x)<30 and 518<c.y<533: return (8.15,)
    if abs(c.x)<30 and -360<c.y<-335: return (0.75,)
    import numpy as np; b=np.array(g.exterior.coords); return round(float(ground(b[:,0],b[:,1]).min()-z0-0.25),2)
DRY=[]
AR={'river':None,'flowerbed':'bed','plaza':'gravelled','pedestrian':'paved','track':'gravelled','pitch':'gravelled','playground':'gravelled','parking':'asphalt','barracks':None,'pond':'water','garden':'grass'}
GRAVEL=4      # walks of the kind place.js names (walk): rolled gravel here, in place of brick
AREAS=[]
def areas(A):      # the river as one sheet with the bridge's piers in it; the wide gravel of the park, the paving under the tower
    from shapely.geometry import Polygon,box
    from shapely.ops import unary_union
    from common import load
    river=unary_union([p for x in load('ei','water') if x['class']=='river' for p in getattr(x['g'],'geoms',[x['g']]) if p.geom_type=='Polygon']).intersection(box(WORLD[0],WORLD[2],WORLD[1],WORLD[3])).simplify(0.4); river=max(getattr(river,'geoms',[river]),key=lambda g:g.area)
    ring=lambda g:[[[round(x,1),round(y,1)] for x,y in r.coords[:-1]] for r in [g.exterior,*g.interiors]]
    river=unary_union([p for x in load('ei','water') if x['class']=='river' for p in getattr(x['g'],'geoms',[x['g']]) if p.geom_type=='Polygon']).intersection(box(WORLD[0],WORLD[2],WORLD[1],WORLD[3])).simplify(0.4); river=max(getattr(river,'geoms',[river]),key=lambda g:g.area)
    ring=lambda g:[[[round(x,1),round(y,1)] for x,y in r.coords[:-1]] for r in [g.exterior,*g.interiors]]
    # what is mapped as grass, planting or water stays so; the rest of a park is gravel, and the rest of the town is paved
    W=box(WORLD[0],WORLD[2],WORLD[1],WORLD[3]); get=lambda ks,ts:unary_union([p.buffer(0) for t in ts for x in load('ei',t) if x['class'] in ks for p in getattr(x['g'],'geoms',[x['g']]) if p.geom_type=='Polygon'])
    parks=get({'park'},('land_use',)).intersection(W); green=get({'grass','garden','flowerbed','scrub','shrubbery','wood','meadow','village_green'},('land_use','land')).buffer(-0.15); play=get({'playground'},('land_use',))
    def put(k,g): return [[k,ring(p)] for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and p.area>3]
    out=[a for a in A if a[0] not in('gravelled','grass','wood')]+put('gravelled',parks.union(play).difference(green).difference(river).simplify(0.15))+put('town',W.difference(parks).difference(green).difference(river.buffer(1)).simplify(0.15))
    out=[a for a in out if not(a[0]=='water' and len(a)>2 and a[2]==WL)]; out.append(['water',ring(river),WL])
    return out
def EXTRA(load):
    import math; g=json.load(open('ei_genus.json')); from shapely.geometry import box; W=box(WORLD[0],WORLD[2],WORLD[1],WORLD[3]); lamps=[]; bench=[]; hedge=[]; fence=[]; wall=[]
    for x in load('ei','infrastructure'):
        q=x['g']
        if q.geom_type=='Point' and W.contains(q):
            if x['class']=='street_lamp': lamps+=[round(q.x,1),round(q.y,1)]
            if x['class']=='bench': bench+=[round(q.x,1),round(q.y,1)]
        k={'fence':fence,'wall':wall,'retaining_wall':wall,'hedge':hedge}.get(x['class'])
        if k is None or not q.intersects(W): continue
        for l in getattr(q,'geoms',[q]):
            l=l.exterior if l.geom_type=='Polygon' else l
            if l.geom_type in('LineString','LinearRing') and l.length>2: k.append([[round(a,1),round(b,1)] for a,b in l.simplify(0.2).coords])
    return dict(genus={k:GENUS.get(v,1) for k,v in g.items()},lamps=lamps,seats=bench,hedges=hedge,fences=fence,walls=wall)

# ---- far off (city_far.py). town: inside the old city, roughly; skip: landmarks that skyline.js models by hand
def _at(lon,lat): from common import Loc,PLACE; q=PLACE['ei']; x,y=Loc(q['lon'],q['lat'],q['up']).f(lon,lat)[:2]; return float(x),float(y)
def _town(x,y):
    import numpy as np; a=math.radians(314.24); e=np.asarray(x)*math.cos(a)+np.asarray(y)*math.sin(a); n=-np.asarray(x)*math.sin(a)+np.asarray(y)*math.cos(a); return ((e-3520)/5700)**2+((n+190)/4700)**2<1
MARKS=dict(arc=(2.29503,48.87379,48),montparnasse=(2.32200,48.84213,45),sacre=(2.34308,48.88668,60),invalides=(2.31255,48.85506,34),notredame=(2.34990,48.85296,75),pantheon=(2.34612,48.84622,58),grandpalais=(2.31253,48.86618,125),defense=(2.23610,48.89265,75),madeleine=(2.32452,48.87005,55),opera=(2.33163,48.87197,90))
FAR=dict(dem=('cop.npy',49,2,33.5),box=(-9600,9600,-9600,9600),every=100,px=8,near=1500,city=15000,trees=9500,town=_town,skip=[(*_at(o,a),r) for o,a,r in MARKS.values()])
