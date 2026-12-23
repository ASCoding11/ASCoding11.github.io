# what each building on the west end of the National Mall is made of (s: its style) and where the survey needs a hand
def T_(names,d): return {n:dict(d) for n in names}
TABLE={}
M=dict(s='federal',roof='flat')              # white marble or limestone under a flat roof, 1910s to 1930s
TABLE.update(T_(['National Academy of Sciences','Federal Reserve','Federal Reserve Eccles Building','American Pharmacists Association','Bureau of the Fiscal Service','U.S. Bureau of Engraving and Printing'],M))
TABLE['Organization of American States']=dict(s='federal',roof='pitch'); TABLE['Organization of American States Annex']=dict(s='federal',roof='flat'); TABLE['Art Museum of the Americas']=dict(s='tilestucco',roof='pitch'); TABLE['Van Ness Mansion Stables']=dict(s='tilestucco',roof='pitch')
TABLE['United States Institute of Peace']=dict(s='limemodern',roof='flat'); TABLE['U.S. Holocaust Memorial Museum']=dict(s='limemodern',roof='flat'); TABLE['Sidney R. Yates Federal Building']=dict(s='brick',roof='pitch')
TABLE["Lockkeeper's House"]=dict(s='schisthouse',roof='pitch',h=4.4,pitch=0.9)
for n in ['Gift & Cafe','Lincoln Retail Refreshments & Gifts','Vietnam Veterans Memorial Information','National Park Service','World War II Memorial Information','Sylvan Theatre Comfort Station','Washington Monument Lodge','Survey Lodge Ranger Station']: TABLE[n]=dict(s='kiosk',roof='pitch',notower=True)
TABLE['Washington Monument Lodge']=dict(s='federal',roof='flat',h=4.6); TABLE['Survey Lodge Ranger Station']=dict(s='schisthouse',roof='pitch',notower=True)
for n in ['US Capitol East Gatehouse','US Capitol West Gatehouse']: TABLE[n]=dict(s='federal',h=4.6,roof='flat')
# modelled by hand (landmarks.js)
for n,h in {'Lincoln Memorial':'lincoln','Washington Monument':'wamo','Pacific Pavilion':'pavilion','Atlantic Pavilion':'pavilion','Freedom Wall':'freedom','DC War Memorial':'dcwar','John Paul Jones Memorial':'jones','Stone of Hope':'mlk','National Museum of African American History and Culture':'nmaahc','Sylvan Theatre':'sylvan','Second Infantry Division Memorial':'second'}.items(): TABLE[n]=dict(s='granite',hand=h,h=3)
AT=[((533,-890),dict(s='temple',hand='jefferson',h=3))]
DROP=[(27,-717),(-71,-672),(-18,-707),(-807,-104),(-589,-13),(-839,-17),(-442,-173),(-426,197),(866,149)]      # a building site, a plaza, a field of statues, a wall, an awning and the Roosevelt memorial's rooms, drawn as buildings
AT+=[(p,dict(drop=True)) for p in DROP]
AT+=[(p,dict(s='kiosk',roof='pitch',notower=True,h=3.2)) for p in [(-114,333),(-133,332),(728,-122),(437,-1021),(-583,-371)]]      # trees over a small roof: the survey takes the tree for the roof
TABLE['Vietnam Veterans Memorial Information']['h']=3.4
for d in TABLE.values(): d.update(nobed=True) if d.get('hand') else None
NOPASS={'federal','kiosk','limemodern','brick','tilestucco','schisthouse','granite','temple','concrete','brickmodern'}
def default(b):
    a=b['g'].area; c=b['g'].centroid
    if b.get('new') and not b.get('n') and a<1300: return dict(drop=True)                    # statues, tents and kiosks newer than the survey, their height not known
    if not (b.get('name') or b.get('n')) and any(x0<c.x<x1 and y0<c.y<y1 for x0,x1,y0,y1 in [(140,280,-62,62),(-200,-45,-420,-290),(-500,-355,150,215)]): return dict(drop=True)       # kerbs and walls drawn as buildings round the memorials
    if c.x>780 or c.y>340: return dict(s='federal',roof='flat')
    return dict(s='kiosk',roof='pitch' if a<400 else 'flat',notower=True)
def walk(s,g): return 1
_in=lambda q,b:b[0]<q[0]<b[1] and b[2]<q[1]<b[3]
NOTREE=[(149,262,-60,60),(610,682,-28,44),(487,580,-937,-798),(-493,-428,120,214),(-436,-355,150,214),(-160,-118,-372,-332),(-80,-58,-212,-189),(-411,-384,-199,-173),(-462,-406,-190,-146),(-677,-606,-54,27),(-610,-478,-36,10),(-507,-489,322,344),(-832,-798,-116,-60),(-830,-800,34,82),(318,340,-1116,-1098)]
FDR=[(73,-764),(62.8,-760.2),(45.3,-749),(33,-743.8),(21.6,-733.3),(16.8,-725.2),(6.6,-723.4),(-6.5,-711.3),(-25.6,-714.1),(-36,-705),(-47.6,-698.5),(-53,-693),(-63.3,-681),(-72.6,-680.6),(-79.4,-674.3),(-84,-660),(-97,-642),(-116,-629)]      # the back walls of the Franklin Roosevelt Memorial
_plaza=[(-90,-634),(-72,-651),(-52,-668),(-33,-675),(-9,-694),(4,-705),(18,-715),(31,-706),(42,-717),(47,-727),(62,-741),(74,-749)]
def fdr_floor(x): import numpy as np; return np.interp(x,[-112,-70,-45,-20,0,30,55,75],[.62,.55,.32,.38,.42,.02,-.40,-.42])
def trees(t):
    from shapely.geometry import LineString,Point; w=LineString(FDR).buffer(2.2); w2=[Point(x,y).buffer(r) for x,y,r in [(54,-753,10),(28,-737,9),(28,-717,10),(2,-715,11),(-44,-689,11),(-71,-671,8),(-30,-703,8)]]
    return [q for q in t if q[2]<34 and not any(_in(q,b) for b in NOTREE) and not (-130<q[0]<90 and -780<q[1]<-600 and (w.contains(Point(q[0],q[1])) or any(c.contains(Point(q[0],q[1])) for c in w2)))]
def LEVEL(g,ground,z0):            # still water: how high it stands, from the survey, for anything bigger than a fountain
    if -130<g.centroid.x<90 and -780<g.centroid.y<-650 and g.area<300: return (float(fdr_floor(g.centroid.x))+0.27,)
    if g.area<1000: return None
    if g.area>400000 or g.centroid.x>800 and g.centroid.y<-600: return -0.27      # the Potomac, the Tidal Basin and its outlet: one level, so they meet under the bridges
    c=g.buffer(-3); p=[c.representative_point()]+[q for q in [g.centroid] if c.contains(q)]
    import numpy as np; x0,y0,x1,y1=c.bounds; r=np.random.default_rng(1); P=[(x,y) for x,y in zip(r.uniform(x0,x1,900),r.uniform(y0,y1,900)) if c.contains(type(p[0])(x,y))]
    h=ground([q[0] for q in P],[q[1] for q in P])-z0; return float(np.median(h))
# ---- the city beyond the edge (far.py). skip: what landmarks.js models by hand out there [x, y, how far round it]
def _style(x,y,h,a,k):             # 0 white stone, 1 modern stone, 2 glass, 3 brick, 4 concrete
    r=(k*7919)%100/100
    if x<-1500: return 2 if h>45 and r<0.6 else 4 if r<0.45 else 3 if r<0.75 else 1
    if y<520 and x>700 or a>9000 and x>400: return 0 if r<0.8 else 1
    if h<13: return 3 if r<0.7 else 0
    return 0 if r<0.25 else 1 if r<0.55 else 2 if r<0.68 else 3 if r<0.82 else 4
FAR=dict(box=(-3400,3500,-3400,2700),origin=2.3365,nobridge=lambda x,y: -1500<x<-700 and -500<y<0,water=-0.27,style=_style,skip=[(2912,55,120),(537,921,48),(1445,-60,55),(1267,511,45),(-2595,-912,45)],
  urban=[[(-560,480),(500,480),(500,760),(880,760),(880,1150),(3500,1150),(3500,2700),(-900,2700),(-900,480)],[(880,470),(2300,470),(2300,130),(880,130)],[(900,-120),(2250,-120),(2250,-700),(900,-700)],[(2350,1100),(3500,1100),(3500,-1500),(2350,-1500)],[(-3400,900),(-2300,900),(-1700,300),(-1700,1300),(-3400,2000)]])

# where landmarks.js builds the steps and floors itself, the ground is let down out of their way
import numpy as _n
_box=lambda x0,x1,y0,y1:[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
_down=lambda d:(lambda x,y,z:z-d)
FLAT=[(_box(-676.5,-618,-53,25.2),lambda x,y,z:_n.minimum(z,7.6)),(_box(-619,-608,-28.5,1),8.0),(_box(-609.5,-561.5,-33.5,7.2),_down(0.6)),(_box(-527,-495.5,-35,8),_down(0.6))]

FLAT=[(_box(-617.5,-594,2,42),None),(_box(-617.5,-602,-62,-30),None),(_box(-690,-600,25.6,34),None)]+FLAT
_c=lambda x,y,r,a0=0,a1=360,n=48:[(x+r*_n.cos(_n.radians(a0+(a1-a0)*i/n)),y+r*_n.sin(_n.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
_west=[(153.6,22.1),(155.9,28.9),(157.5,33.2),(159.4,37.5),(161.5,41.5),(164.1,45.4),(167,48.5),(170.8,51.7),(174.6,54),(179.1,55.8),(184.5,57.3)]; _east=[(191.6,57.4),(196.4,56.5),(200.6,55.1),(204.8,53),(208.6,50.4),(212.1,47),(215.7,42.2),(218.7,36.8),(221.1,31.3),(223.9,23.4)]
_sw=[(154.3,-22.9),(156.9,-29.5),(159.3,-35.2),(162.2,-40.8),(165.6,-45.7),(170,-50),(175.1,-53.4),(180.8,-55.7),(186.8,-56.9)]; _se=[(193.9,-56.8),(199.5,-55.5),(205.2,-53),(210.2,-49.4),(214.4,-45),(217.7,-40),(220.4,-34.3),(222.7,-28.6),(224.7,-22)]
_oval=_west+_east+_se[::-1]+_sw[::-1]
def _wwii(x,y,z): return _n.where((_n.abs(x-189)<22)&(_n.abs(y)<36),z,-1.75)
FLAT+=[(_oval,_wwii),(_box(224,259,-16.6,18.2),_down(0.5)),(_c(646,8.4,33),9.8)]
FLAT+=[(_c(532.4,-892.3,30),4.0),(_box(508,558,-866,-852),3.4),(_box(501,565,-854,-838),_down(0.8)),(_box(503,563,-836,-824.6),_down(0.5)),(_c(-69,-200.4,8.5),1.0)]
JOIN=[(160,-1085,75,9),(828,-738,50,16)]      # x, y, how far round it, half the widest gap
# walls that hold up a bank: the line of the wall, which side is high (1 left, -1 right), how far behind it the ground is let down, the height of its foot
RETAIN=dict(viet=([(-487.2,156.4),(-433.8,209.7),(-359.8,196.6)],1,2.7,None),mlkn=([(-168.6,-306.5),(-157.8,-322.5),(-148.0,-335.9),(-141.5,-334.2),(-135.1,-329.0),(-128.1,-324.7),(-122.5,-321.9),(-116.7,-319.6),(-109.5,-317.2),(-101.9,-315.3),(-94.6,-314.2),(-87.2,-313.7),(-80.5,-313.9),(-74.2,-314.7),(-68.3,-315.7)],1,2.7,None),
  mlks=([(-181.5,-327.5),(-170.2,-333.9),(-154.6,-343.2),(-155.9,-349.2),(-158.8,-353.4),(-161.9,-359.5),(-165.2,-365.9),(-167.7,-372.0),(-169.8,-378.2),(-171.4,-385.8),(-172.2,-391.3),(-172.8,-397.6),(-172.9,-404.1),(-172.3,-411.0)],-1,2.7,None),
  jin=([(503.0,-858.3),(500.2,-860.7),(497.2,-864.1),(493.9,-868.8),(490.8,-875.0),(489.2,-881.0),(488.2,-887.1),(488.0,-892.4),(488.3,-896.6),(489.9,-905.2),(491.8,-909.6),(494.6,-915.3),(497.6,-920.0),(503.5,-926.0),(512.0,-931.9),(515.9,-933.2),(515.8,-936.7),(549.5,-936.4),(549.5,-933.8),(552.2,-933.2),(556.8,-930.5),(562.4,-925.9),(566.3,-922.0),(570.1,-917.0),(573.4,-911.1),(575.7,-905.0),(576.9,-900.0),(577.6,-894.8),(577.7,-889.8),(577.1,-884.8),(576.1,-879.5),(574.0,-873.5),(571.6,-868.9),(569.1,-865.0),(566.2,-862.1),(562.6,-859.8)],1,2.7,None),
  joe=([(561.6,-949.5),(567.4,-946.0),(573.4,-941.5),(579.1,-936.2),(585.2,-929.3),(589.4,-922.1),(592.3,-915.5),(594.8,-908.1),(596.0,-901.9),(596.6,-895.3),(596.6,-888.5),(595.8,-881.5),(594.4,-874.5),(592.5,-868.6),(589.5,-862.2),(585.0,-854.6),(580.9,-849.5),(576.4,-844.8),(573.7,-842.3),(573.6,-835.1)],1,2.2,None),
  jow=([(491.7,-835.6),(491.9,-842.6),(486.8,-847.3),(482.3,-852.5),(477.6,-859.6),(474.7,-864.8),(472.1,-871.3),(470.2,-878.1),(469.1,-883.9),(468.8,-890.0),(469.0,-896.8),(470.0,-904.1),(471.4,-910.4),(473.9,-917.0),(477.0,-923.4),(481.1,-929.8),(486.3,-935.9),(491.9,-941.2),(497.3,-945.1),(504.2,-949.2)],1,2.2,None),
  wwnw=(_west,1,2.2,-1.75),wwne=(_east,1,2.2,-1.75),wwsw=(_sw,-1,2.2,-1.75),wwse=(_se[::-1],1,2.2,-1.75),wwn=([(223.9,23.6),(258.9,24.4)],1,2.2,None),wws=([(224.5,-22.2),(259.8,-21.8)],-1,2.2,None))
def EXTRA(load):
    import math; from shapely.geometry import Polygon; P=[]
    for q in load('ma','building'):
        g=q['g']; c=g.centroid
        if g.geom_type=='Polygon' and g.area<4 and 140<c.x<240 and abs(c.y)<62: r=list(g.minimum_rotated_rectangle.exterior.coords); a,b=max(((r[i],r[i+1]) for i in range(4)),key=lambda e:math.dist(*e)); P.append([round(c.x,2),round(c.y,2),round(math.degrees(math.atan2(b[1]-a[1],b[0]-a[0])),1)])
    S=[]
    for q in load('ma','infrastructure'):
        g=q['g']; c=g.centroid
        if q.get('class') in('artwork','monument','memorial') and -462<c.x<-410 and -186<c.y<-160: S.append([round(c.x,2),round(c.y,2)])
    print('pillars',len(P),'soldiers',len(S)); return dict(walls={k:[[round(float(x),2),round(float(y),2)] for x,y in v[0]] for k,v in RETAIN.items()},pillars=P,soldiers=S)
AREAS=[['paved',[[list(p) for p in _box(*b)]]] for b in [(-676,-618.5,-52.5,24.6),(-619,-562,-33.6,7.1),(-498,-479.5,-36,15),(-619,-561,-28,1)]]
_A=lambda k,r:[k,[[[round(float(x),2),round(float(y),2)] for x,y in r[:-1]]]]
AREAS+=[_A('paved',_c(646,8.4,38)),_A('paved',_c(532.4,-892.3,31)),_A('paved',_c(-396.5,-185.4,11)),_A('paved',_c(-69,-200.4,11))]
AREAS+=[['paved',[[[x,y] for x,y in _oval]]],['paved',[[[-156.4,-345.8],[-146.8,-335.4],[-127,-347],[-119,-357],[-124.5,-366],[-137.5,-367.5],[-153.5,-354]]]]]
AREAS+=[['paved',[[[x,y] for x,y in FDR+_plaza[::1]]]]]
FLAT+=[(_c(-497.7,333.6,5.4),5.05)]; AREAS+=[_A('paved',_c(-497.7,333.6,5.8))]
FLAT+=[([(96,-767),(73,-768),(61,-763),(44,-751.5),(31.5,-746),(19.5,-734.5),(14.5,-727.5),(5.6,-725.5),(-7,-714),(-26,-717.5),(-37,-708),(-49,-700.5),(-55,-694.5),(-64,-683),(-73,-683.5),(-82.5,-675),(-86.5,-660),(-99,-643),(-118,-631)]+_plaza,lambda x,y,z:fdr_floor(x))]
