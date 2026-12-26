# What every building in Manhattan looks like: its form (F.STYLES in js/city/facade.js) and its material (js/city/walls.js).
#   python3 -B looks.py <folder of the map pipeline> <all.pkl> [--no-photos]      -> looks.pkl, read by tools/city/style.py
# In this order: 1 picks.txt, set by hand for the buildings people know · 2 the register of the Landmarks Preservation Commission (material, style, kind of
# building, date) · 3 the facade inspections (what the walls are made of) · 4 the tax lot (class, year, floors) and what was usual in New York then.
# All of them are weighed against what the walls look like on photographs from the air (seen.txt), which overrule a wrong entry by hand as well.
# Where a record leaves a choice (which red, which trim), the building's number decides, the same way every time; rows built together stay alike.
import sys, os, re, pickle, math, collections, subprocess, json
HERE=os.path.dirname(os.path.abspath(__file__)); W=sys.argv[1] if len(sys.argv)>1 else '.'; ALL=sys.argv[2] if len(sys.argv)>2 else 'all.pkl'
F=dict(tenement=0,brownstone=1,castiron=2,loft=3,prewar=4,limestone=5,deco=6,postwar=7,project=8,intl=9,punched=10,glass=11,condo=12,civic=13,church=14,industrial=15,school=16,theatre=17,taxpayer=18,ribbon=19,concrete=20,hotel=21,rowhouse=22,grid=23,esb=24,chrysler=25,wtc=26,
  newlaw=27,arched=28,stores=29,roundarch=30,threepart=31,garment=32,daylight=33,stripe=34,slabs=35,bands=36,panels=37,firehouse=38,decks=39,decobrick=40,grand=41,newloft=42,bays=43)
MAT={n:i for i,n in enumerate(re.findall(r"^    '(\w+): ",open(HERE+'/../../js/city/walls.js').read(),re.M))}
TRIM={}; WALL={}
for l in open(HERE+'/../../js/city/walls.js'):
    m=re.match(r"    '(\w+): \w+ \| (#\w+) \| ([^|]+)\|",l)
    if m: WALL[m[1]]=m[2]; TRIM[m[1]]=m[3].split()
def hsh(i,k=0):
    v=((int(i)*2654435761+k*40503*7919)&0xffffffff); v^=v>>15; v=(v*2246822519)&0xffffffff; v^=v>>13; return ((v*3266489917)&0xffffffff)/4294967296
def pick(w,r):
    if isinstance(w,str): return w
    t=sum(w.values())*r
    for k,v in w.items():
        t-=v
        if t<=0: return k
    return k
def rgb(h): return tuple(int(h[i:i+2],16) for i in(1,3,5))
def near(mat,colour):   # which of a material's trims comes closest to a colour
    c=rgb(colour); return min(range(len(TRIM[mat])),key=lambda i:sum((a-b)**2 for a,b in zip(rgb(TRIM[mat][i]),c)))
STONES=dict(brownstone='#7a5747',limestone='#c4b79e',white='#d8d3c5',tan='#b9ab90',brick=None)
# ---- what brick, stone and iron were usual, by time and kind
RED=dict(red=6,darkred=3,orangered=2)
ROW1=dict(red=38,darkred=14,orangered=12,salmon=4,paintwhite=5,paintcream=4,paintgrey=4,paintred=7,paintpink=1,paintblue=1,brownred=5)
ROW2=dict(brownstone=42,brownlight=12,red=17,orangered=6,paintcream=4,paintwhite=3,paintgrey=4,darkred=5,stuccobeige=3,brownred=3)
ROW3=dict(brownstone=38,brownlight=14,red=13,limestone=9,buff=5,redsandstone=5,sandstone=4,darkred=6,brownred=4,tan=2)
TEN1=dict(red=38,darkred=15,orangered=8,brownred=11,maroon=4,buff=5,tan=4,brownstone=2,paintcream=3,paintwhite=2,paintred=4,paintgrey=2,salmon=2)
TEN2=dict(red=27,tan=13,buff=13,darkred=11,lightbrown=8,orangered=7,cream=5,brownred=6,brown=4,greybrick=2,paintcream=2,paintred=2)
APT1=dict(tan=20,buff=13,red=16,lightbrown=14,limegrey=4,darkred=6,brown=8,greybrick=6,cream=7,orangered=6)
APT2=dict(tan=18,lightbrown=14,red=18,brown=12,buff=11,orangered=9,darkred=5,brownred=5,cream=3,salmon=5)
APT3=dict(red=26,salmon=8,orangered=12,tan=14,whitebrick=10,lightbrown=8,greybrick=4,pinkbeige=5,buff=6,darkred=7)
APT4=dict(whitebrick=42,greyglazed=5,red=13,tan=10,lightbrown=7,pinkbeige=5,brown=5,orangered=5,buff=4,darkbrown=4)
APT5=dict(brown=18,red=16,darkred=10,tan=14,darkbrown=8,concretelight=8,precast=7,concrete=6,lightbrown=8,orangered=5)
APT6=dict(red=20,orangered=9,tan=16,lightbrown=9,buff=10,greybrick=6,pinkbeige=5,brown=6,cream=5,precast=5,limestone=4)
APT7=dict(greybrick=14,blackbrick=9,buff=9,tan=8,red=8,brown=7,cream=6,limestone=9,precast=7,zinc=7,paneldark=7,whitebrick=5,darkbrown=4)
LOFT1=dict(red=40,brownred=11,darkred=13,buff=4,brownstone=4,sandstone=3,limegrey=5,paintcream=4,paintwhite=3,paintgrey=4,paintred=3,orangered=6)
LOFT2=dict(buff=16,tan=16,limegrey=14,limestone=11,terracream=9,red=11,lightbrown=8,terrawhite=5,brown=5,orangered=5)
LOFT3=dict(tan=28,lightbrown=18,buff=14,brown=8,red=11,brownred=5,cream=6,greybrick=3,limegrey=3,orangered=4)
OFF20=dict(limestone=18,limegrey=16,tan=20,buff=12,lightbrown=10,cream=7,terracream=6,red=5,brown=6)
OFF50=dict(whitebrick=20,greybrick=16,tan=10,limegrey=14,limestone=10,cream=6,pinkbeige=5,greyglazed=8,buff=5,red=6)
PANEL=dict(aluminium=26,greyglass=16,blackmetal=14,steel=8,greenglass=9,blueglass=6,bronze=9,whitemetal=7,panelgrey=5)
DARK=dict(blackmetal=26,bronze=26,blackglass=20,bronzelight=8,aluminium=10,greyglass=10)
STONE8=dict(granite=16,granitelight=14,granitepink=14,granitered=7,granitemauve=12,precast=14,limestone=9,travertine=5,precastpink=5,concretelight=4)
GLASS=dict(blueglass=20,paleglass=16,clearglass=16,greyglass=14,aluminium=8,silvermirror=7,deepblue=6,greenglass=7,bluemirror=4,whitemetal=2)
IRON=dict(ironwhite=26,ironcream=26,irongrey=16,irontan=10,ironblue=5,ironblack=6,irongreen=4,ironbrown=4)
SCH1=dict(tan=24,buff=20,red=26,lightbrown=12,limegrey=8,brown=6,orangered=4)
SCH2=dict(red=26,orangered=10,tan=16,greyglazed=8,whitebrick=8,brown=10,buff=10,concretelight=8,lightbrown=4)
GLASSF={'intl','glass','slabs','panels','wtc'}
def era(y): return 'row1' if y<1850 else 0
# ---- the landmark register's words
def lpc_mat(t,y,kind):
    """a material's name in the register -> what it is here: a name, chances, or None (plain 'Brick', 'Masonry': the time decides)"""
    t=(t or '').lower()
    if not t or 'not determined' in t or t in('none','masonry','brick','brick veneer','textured brick','molded brick','pressed brick','rusticated brick','rock-faced brick','running-bond brick','faux brick','red clay tile'): return None
    if 'stucco' in t and 'brown' in t: return dict(brownstone=6,brownlight=4)
    if 'glazed' in t and 'brick' in t or 'white brick' in t or 'gray-white' in t: return 'whitebrick' if y>1945 else dict(cream=4,paintwhite=5,whitebrick=3)
    for a,b in(('black brick','blackbrick'),('dark brick','darkbrown'),('brown brick',dict(brown=6,lightbrown=4)),('gray',None),('buff',dict(buff=7,cream=2,tan=2)),('tan',dict(tan=8,lightbrown=2)),('beige',dict(buff=5,cream=4)),('blonde','cream'),('light brick',dict(buff=5,cream=4)),
      ('yellow',dict(ochre=5,buff=3)),('golden','ochre'),('orange',dict(orangered=7,salmon=2)),('red roman','orangered'),('flemish',RED),('english-bond',RED),('philadelphia',RED),('american bond',RED),('common bond',RED),('red brick',RED),('red tapestry',dict(orangered=4,brownred=5)),('rose-colored roman','salmon'),
      ('iron-spot',dict(lightbrown=5,brown=4,tan=3)),('roman brick',dict(tan=5,buff=5,lightbrown=3,orangered=3)),('grey tiffany','greybrick')):
        if a in t and ('brick' in t or a in('flemish',)):
            if b is None: return 'greybrick'
            return b
    if 'red sandstone' in t or 'longmeadow' in t or 'dorchester' in t and 0: return 'redsandstone'
    if 'sandstone' in t or 'ohio stone' in t or 'dorchester' in t: return 'sandstone'
    if 'brownstone' in t or 'brrown' in t: return dict(brownstone=7,brownlight=3)
    if 'limestone' in t: return dict(limestone=5,limegrey=5,limedark=1)
    if 'marble' in t: return 'marble' if 'rose' not in t and 'red' not in t else 'granitepink'
    if 'terra cotta' in t or 'terracotta' in t: return dict(terrawhite=4,terracream=4,terratan=2) if 'red' not in t else 'orangered'
    if 'cast iron' in t or t=='iron': return IRON
    if 'granite' in t: return 'granitepink' if 'pink' in t else 'granitered' if 'red' in t else 'graniteblack' if 'black' in t else 'granitelight' if 'white' in t or 'maine' in t else 'granite'
    if 'schist' in t or 'fieldstone' in t or 'rubble' in t or 'gneiss' in t: return 'limedark'
    if 'travertine' in t: return 'travertine'
    if 'cast stone' in t: return dict(limestone=4,precast=3,limegrey=3)
    if 'stucco' in t or t=='cement': return dict(stuccobeige=4,stuccogrey=3,stuccowhite=2,paintcream=1)
    if 'concrete' in t: return dict(concrete=4,concretelight=4) if 'block' not in t else 'paintgrey'
    if 'wood' in t or 'clapboard' in t: return dict(stuccowhite=4,stuccobeige=2,stuccogrey=3)
    if 'stone' in t or 'ashlar' in t:
        if kind=='row': return dict(brownstone=4,brownlight=3,limegrey=2,limestone=2,sandstone=1) if y>1845 else dict(brownstone=3,limegrey=2)
        if kind=='ten': return dict(brownstone=3,brownlight=2,limegrey=3,limestone=3,sandstone=2)
        return dict(limegrey=5,limestone=4,sandstone=2,marble=1,limedark=1)
    if 'glass' in t or 'aluminum' in t or 'metal' in t: return GLASS if y>1995 else PANEL
    return None
def trim_of(t):
    t=(t or '').lower()
    if 'brownstone' in t: return 'brownstone'
    if 'limestone' in t or 'cast stone' in t or 'granite' in t: return 'limestone'
    if 'marble' in t or 'white' in t: return 'white'
    if 'terra cotta' in t: return 'white'
    if 'stone' in t: return 'tan'
    return None
SMALL=re.compile(r'row house|town house|dwelling|residence|residential structure|mansion|free-standing|combined row|altered row|parsonage|rectory|single-family|semi-attached|double house|wood frame house|studio$|fraternity|community house',re.I)
FLATS=re.compile(r'tenement|flats|apartment|multiple dwelling|lodging|boarding|garden apartments|housing complex|dormitory|residential hotel',re.I)
LOFTS=re.compile(r'loft|store|warehouse|factory|commercial|countinghouse|workshop|mixed-use|manufactur|market|cold storage|exchange|freight',re.I)
def by_register(o,h):
    """form and materials out of the landmark register: (form, material chances, trim) or None"""
    l=o['lpc']; 
    if not l: return None
    t=l.get('build_type') or ''; s=(l.get('style_prim') or '').lower(); y=0
    for k in('date_low','date_combo','date_high'):
        m=re.search(r'(1[6-9]\d\d|20\d\d)',str(l.get(k) or ''))
        if m: y=int(m[1]); break
    if not y: y=o['yr'] or 1890
    if o['yr'] and o['yr']>=y+60 and o['yr']>1945: y=o['yr']      # (built anew since)
    hm=o['hm']; f=o['nf'] or hm/3.4; a=o['a']; wide=o['front']; mod=y>1950 or any(k in s for k in('modern','contemporary','post-modern','international'))and y>1945
    if re.search('church|synagogue|chapel|seminary',t,re.I) and hm>8 and a>150: form='church'
    elif re.search('fire station',t,re.I): form='firehouse'
    elif re.search('theat',t,re.I): form='theatre'
    elif re.search('taxpayer|gas station|parking lot|vacant|restaurant',t,re.I) or hm<7.5 and a<600 and not SMALL.search(t): form='taxpayer'
    elif re.search('court|post office|police|museum|library|bank$|exchange|public bath|gatehouse|monument|armory|park ',t,re.I) and f<7: form='civic'
    elif re.search('school|college|university|institution',t,re.I): form='school'
    elif mod: return None
    elif re.search('stable|garage|carriage',t,re.I): form='industrial' if a>380 else 'arched'
    elif re.search('hotel|club',t,re.I) and f>6: form='grand'
    elif re.search('office',t,re.I) and f>5: form='grand' if y<1912 and h(31)<.35 else 'threepart' if y<1916 else 'limestone' if h(31)<.5 else 'garment' if y<1928 else 'decobrick'
    elif SMALL.search(t) or not(FLATS.search(t) or LOFTS.search(t)) and f<5.6 and wide<9: form='row'
    elif FLATS.search(t) and not LOFTS.search(t.replace('Commercial','').replace('Store','')): form='flats'
    elif LOFTS.search(t): form='lofts'
    else: form='flats' if f<7 else 'grand'
    kind='row' if form=='row' else 'ten' if form=='flats' else 'big'
    m1,m2,m3=l.get('mat_prim'),l.get('mat_sec'),l.get('mat_third'); mat=lpc_mat(m1,y,kind)
    if mat is None and re.search('steel|frame|metal|not determined|glass block|tile|terrazzo',(m1 or '').lower()): mat=lpc_mat(m2,y,kind) if m2 else None
    trim=trim_of(m2) or trim_of(m3)
    if form=='row':
        if mat is None: mat=ROW1 if y<1852 else dict(red=40,darkred=14,orangered=10,brownred=8,paintcream=4,paintwhite=4,paintgrey=4,paintred=6,tan=4,buff=3) if y<1905 else dict(red=40,darkred=12,orangered=10,tan=8,lightbrown=6,paintwhite=5,stuccobeige=5)
        names=set(mat) if isinstance(mat,dict) else {mat}
        form='limestone' if names&{'limestone','marble'} and y>1885 and not names&{'brownstone'} else 'brownstone' if names&{'brownstone','sandstone','redsandstone'} else 'rowhouse'
        if form=='rowhouse' and y>1880 and 'romanesque' in s: form='arched'
        if trim is None and y<1885: trim='brownstone' if h(32)<.6 else 'limestone'
    elif form=='flats':
        if mat is None: mat=TEN1 if y<1901 else TEN2 if f<7.5 else APT1 if y<1920 else APT2
        form=('arched' if any(k in s for k in('romanesque','queen anne')) or h(33)<.33 else 'tenement') if y<1902 and f<8 else 'newlaw' if y<1935 and f<7.6 else 'grand' if y<1916 else 'decobrick' if 'deco' in s or 'moderne' in s or y>1931 else 'prewar'
        if trim is None and y<1890: trim='brownstone' if h(32)<.45 else None
    elif form=='lofts':
        names=set(mat) if isinstance(mat,dict) else {mat}
        if mat is IRON: form='castiron'
        elif y<1868: form='stores'
        elif 'romanesque' in s or 'round arch' in s: form='roundarch' if hm>13 else 'stores'
        elif y<1890: form='stores' if f<5.6 or wide<9 and h(33)<.6 else 'roundarch' if h(33)<.45 else 'loft'
        elif y<1918: form='threepart' if f>5.5 or 'renaissance' in s or 'beaux' in s else 'loft'
        elif y<1935: form='garment' if f>7 else 'daylight' if h(33)<.3 else 'loft'
        else: form='decobrick' if f>6 else 'taxpayer'
        if mat is None: mat=LOFT1 if y<1893 else LOFT2 if y<1915 else LOFT3
        # an iron front behind a brick name: the register gives stores on SoHo's streets iron as the second material
        if form in('stores','loft','roundarch') and re.search('cast iron',(m2 or '').lower()) and 'soho' in (l.get('hist_dist') or '').lower() and 1866<y<1893 and h(34)<.35: form='castiron'; mat=IRON
    elif mat is None: mat={'church':dict(brownstone=3,limedark=3,limegrey=3,red=3,sandstone=2),'firehouse':dict(red=6,limestone=3,orangered=2),'theatre':dict(tan=3,buff=3,terracream=3,red=2),'taxpayer':dict(red=3,tan=3,stuccobeige=3,paintwhite=2,paintgrey=2,limestone=2),'civic':dict(limestone=5,limegrey=4,red=2,buff=1),
      'school':SCH1,'industrial':LOFT1,'arched':TEN1,'grand':APT1 if y<1920 else APT2}.get(form) or (LOFT2 if y<1915 else OFF20)
    return form,mat,trim,y
# ---- the facade inspections (every building over six floors): what its walls were said to be made of
def inspected(o):
    c=collections.Counter()
    for q in o['fisp'] or []:
        for p in set(re.split(r'[;,/]| AND ',((q.get('exterior_wall_type_s_') or '')+';'+(q.get('exterior_wall_material_s_') or '')).upper())):
            p=p.strip()
            if p and p!='OTHER': c[p]+=1
    n=len([1 for q in o['fisp'] or [] if q.get('exterior_wall_type_s_')]) or 1
    return {k:v/n for k,v in c.items()}
# ---- everything else: class, year and size of the tax lot
def usual(o,h):
    c=(o['cls'] or '')+'  '; k=c[0]; y=o['yr'] or 0; hm=o['hm']; H=o['h']; f=o['nf'] or hm/3.4; a=o['a']; w=o['front']; own=(o['own'] or '').upper(); q=inspected(o); r=h(41); r2=h(42); x,z=o['cx'],o['cz']; res=float(o.get('units') or 0)>0
    glassy=max(q.get('CURTAIN WALL',0),q.get('METAL & GLASS',0),q.get('GLASS',0)); brick=max(q.get('BRICK MASONRY',0),q.get('MASONRY CAVITY WALL',0)); conc=max(q.get('CONCRETE',0),q.get('CONCRETE FRAME',0)); lime=q.get('STONE LIMESTONE',0); stone=max(q.get('NATURAL STONE',0),lime,q.get('STONE MARBLE',0)); terra=q.get('TERRA COTTA',0); panel=max(q.get('METAL SIDING',0),q.get('PANELS',0))
    if 'HOUSING AUTH' in own and y>1933: return 'project',dict(red=30,darkred=12,orangered=12,brownred=10,lightbrown=8,brown=6,tan=4)
    if k=='M' and a<420 and y<1946 and f>=(2.5 if c[1] in '349' else 4.5): k='C'      # (a parsonage, a convent, a house with a chapel in it: built as a house)
    if k in 'DRHSC' and y==0: y=1900 if f<7 else 1925
    if k in 'AB':
        if y>1990: return ('newloft',APT7)
        return ('rowhouse',ROW1) if y<1852 and y>0 else mixrow(ROW2 if y<1880 else ROW3,h)
    if k=='R' and y<1946 and y>0 and not res: k='O'
    if k in 'CS' or k=='R' and f<=7.5 and y<1946:
        if y>1990: return 'newloft' if r<.5 else 'condo',APT7
        if y>1945: return 'postwar',APT3 if y<1958 else APT4 if y<1972 else APT5
        if f<=4.6 and w<9 and hm<15.5: return mixrow(ROW1 if y<1852 else ROW2 if r<.5 else ROW3,h)
        if y<1902: return 'arched' if r<.3 else 'tenement',TEN1
        return ('newlaw' if w>9.5 or r<.45 else 'tenement'),TEN2
    if k in 'DR':
        if y<1946:
            if f<7.6: return 'newlaw',TEN2
            if k=='R' and (y<1918 and r<.75 or terra>.5 and r<.5) : return ('threepart',LOFT2) if a>280 else ('loft',LOFT2)
            if y<1912: return 'grand',APT1
            if y>1929: return ('decobrick' if r<.7 else 'prewar'),APT2
            return ('prewar' if r<.75 else 'grand'),(OFF20 if lime>.4 and r2<.5 else APT1 if y<1920 else APT2)
        if y<1958: return 'postwar',APT3
        if y<1972: return ('concrete',dict(concrete=4,concretelight=4,precast=3)) if conc>.6 and brick<.3 and r<.7 else ('postwar',APT4)
        if y<1993: return ('concrete',dict(concrete=4,concretelight=4,precast=3)) if conc>.6 and brick<.3 and r<.5 else ('glass',DARK) if glassy>.6 and brick<.2 else ('bays' if r<.5 else 'postwar',APT5)
        if y<2007: return ('slabs' if r<.5 else 'glass',GLASS) if glassy>.5 and brick<.4 else ('condo' if r<.6 else 'bays',APT6)
        if brick>.4 and glassy<.4: return ('condo' if r<.5 else 'newloft'),APT7
        return ('slabs' if r<.55 else 'glass' if r<.8 else 'newloft'),(GLASS if r<.8 else APT7)
    if k=='O' or k in 'ZT' and hm>25:
        if y<1893 and y: return 'stores' if f<6 else 'roundarch',LOFT1
        if y<1917: return ('threepart' if r<.5 else 'limestone' if r<.75 else 'grand'),(dict(limestone=4,limegrey=4,terracream=2) if stone>.5 else LOFT2)
        if y<1932: return ('limestone' if lime>.4 or r<.2 else 'garment' if r<.65 else 'decobrick' if y>1926 else 'threepart'),(OFF20 if lime<.4 else dict(limestone=5,limegrey=5))
        if y<1946: return 'deco' if hm>40 else 'decobrick',OFF20
        if y<1962: return ('panels',PANEL) if glassy>.5 or panel>.5 or r<.25 else ('ribbon',OFF50)
        if y<1976: return ('intl',DARK) if glassy>.5 and r<.6 else ('panels',PANEL) if glassy>.3 or r<.3 else ('stripe',dict(limestone=3,travertine=2,granite=3,granitelight=3,concretelight=2,marble=2)) if stone>.3 or r<.5 else ('concrete',dict(concrete=3,concretelight=4,precast=4)) if conc>.5 else ('intl',DARK)
        if y<1996: return ('glass',GLASS) if glassy>.6 and stone<.3 else ('bands' if r<.45 else 'punched',STONE8)
        return ('glass',GLASS) if glassy>.2 or r<.8 else ('punched',STONE8)
    if k=='L' or k=='K' and hm>=13:
        if y>1945: return ('ribbon',OFF50) if y<1975 else ('newloft',APT7)
        if z>3300 and y<1885 or y<1880: return 'stores',LOFT1
        if y<1896: return ('roundarch' if r<.35 else 'loft' if r<.7 else 'stores'),LOFT1
        if y<1916: return ('threepart' if f>5.5 or r<.5 else 'loft'),LOFT2
        return ('garment' if f>7.5 else 'daylight' if r<.35 else 'loft'),LOFT3
    if k=='H':
        if y<1946: return ('grand' if y<1927 or r<.4 else 'prewar' if r<.75 else 'decobrick'),(OFF20 if lime>.5 else APT1 if y<1920 else APT2)
        if y<1966: return 'ribbon' if r<.4 else 'postwar',APT4
        if y<1993: return ('glass',DARK) if glassy>.5 else ('hotel' if r<.6 else 'bays',APT5)
        return ('glass' if r<.6 else 'slabs',GLASS) if glassy>.4 else ('hotel' if r<.6 else 'punched',dict(greybrick=4,tan=5,buff=4,precast=4,paneldark=4,panelgrey=4,brown=3,red=2,stuccobeige=3,zinc=3))
    if k=='K': return 'taxpayer' if y<1990 else 'newloft',dict(red=14,tan=14,buff=9,stuccobeige=12,paintwhite=9,paintgrey=8,paintdark=5,limestone=8,brownred=6,whitebrick=5,panelgrey=4,paintcream=6)
    if k=='G':
        if hm<8.5: return 'taxpayer',dict(red=5,brownred=4,tan=4,paintwhite=3,paintgrey=3)
        return ('decks',dict(concrete=5,concretelight=4,red=3,tan=3,whitebrick=2)) if y>1950 else ('industrial',LOFT1 if y<1912 else LOFT3)
    if k in 'EFTU':
        return ('daylight' if y>1910 and r<.5 and hm>10 else 'industrial'),(LOFT1 if y<1905 else LOFT3 if y<1950 else dict(red=5,tan=4,concrete=3,panelgrey=3,buff=3,whitebrick=2))
    if k=='W' or k in 'IN':
        if y and y<1946: return ('school' if hm<30 else 'prewar' if r<.7 else 'limestone'),SCH1
        if y<1980: return ('ribbon' if r<.45 else 'concrete' if conc>.5 or r<.6 else 'school'),SCH2
        return ('glass',GLASS) if glassy>.4 or y>2003 and r<.5 else ('condo' if hm<40 else 'bands',dict(APT6,granitelight=6,precast=8))
    if k=='Y' and c[1]=='1': return ('firehouse',dict(red=5,limestone=3,orangered=2,brownred=2)) if y<1945 else ('condo',SCH2)
    if k in 'YP': return ('civic',dict(limestone=5,limegrey=4,red=3,buff=2,granitelight=2)) if y<1948 else ('glass',GLASS) if y>1996 else ('concrete',dict(concretelight=4,concrete=3,precast=3,red=2))
    if k=='J': return 'theatre',dict(tan=4,buff=4,terracream=4,red=3,limestone=2,lightbrown=3)
    if k=='M': return ('church',dict(brownstone=3,limedark=3,limegrey=3,red=4,sandstone=2,tan=2)) if a>170 and hm>9 else ('rowhouse',ROW2) if hm<17 else ('school',SCH1)
    if hm<9: return ('taxpayer' if a<900 else 'industrial'),dict(red=5,tan=4,buff=3,paintgrey=3,concrete=2,paintwhite=2)
    if y and y<1946: return ('prewar',APT2) if hm>24 else ('tenement',TEN1)
    return ('glass',GLASS) if y>1996 or hm>90 else ('punched',STONE8) if hm>30 else ('industrial',SCH2)
def mixrow(w,h):
    m=pick(w,h(43)); return ('limestone' if m in('limestone','marble') else 'brownstone' if m in('brownstone','brownlight','sandstone','redsandstone') else 'rowhouse'),m
# ---- by hand
def picks():
    P={}
    for n,l in enumerate(open(HERE+'/picks.txt')):
        l=l.split('#')[0].strip()
        if not l: continue
        q=l.split(); d=dict(form=q[1],mat=q[2]); assert d['form'] in F and d['mat'] in MAT,('picks.txt',n+1,l)
        for e in q[3:]:
            if e in('bal','keep','nocor','noshop','shop'): d[e]=1
            elif e[0]=='t' and e[1:].isdigit(): d['trim']=int(e[1:])
            elif e[0]=='d' and e[1:].isdigit(): d['dark']=int(e[1:])
            elif '=' in e: a,b=e.split('='); d[a]=float(b)
            else: raise SystemExit('picks.txt line %d: what is %s?'%(n+1,e))
        for i in q[0].split(','): P[int(i)]=d
    return P
# ---- what the photographs from the air say (seen.txt, seen.py)
WALLS=dict(red=26,darkred=7,orangered=8,salmon=3,brownred=6,tan=14,buff=11,lightbrown=7,brown=6,darkbrown=3,cream=6,greybrick=4,whitebrick=5,greyglazed=2,pinkbeige=2,limestone=8,limegrey=7,terracream=3,terrawhite=2,concretelight=2,concrete=2,precast=3,paintwhite=3,paintcream=3,paintgrey=2,paintred=2,brownstone=3,brownlight=2,granite=2,granitelight=2,blackbrick=1,ochre=2)
def import_seen(A):
    if '--no-photos' in sys.argv or not os.path.exists(HERE+'/seen.txt'): return {}
    sys.path.insert(0,HERE); import seen; global SEEN; SEEN=seen; return seen.read({o['id'] for o in A if o['hm']>30})
def told(o,mat,trust,h,form,S,fam,A):
    """the record's chances times what the photographs show; None (or the name by hand) where they show nothing of this building or it is glass and metal"""
    one=mat if isinstance(mat,str) else None
    if not S or form in GLASSF or form in('castiron','church') and one is None or one in GLASS or one in PANEL or one in DARK or not fam: return one
    import numpy as np
    own=S.get(o['id']); others=[S[A[i]['id']] for i in fam if A[i]['id']!=o['id']]
    if own is None and not others: return one
    w=mat if isinstance(mat,dict) else {mat:1}; w={k:v for k,v in w.items() if k not in GLASS and k not in SEEN.GLASS} or w; t=sum(w.values()); u=sum(WALLS.values()); names=list(dict.fromkeys(list(w)+list(WALLS)))
    l=(own if own is not None else 0)+(sum(others)*min(.6,1.2/len(others)) if others else 0)          # (a row built together: the neighbours count for one more look)
    c={k:trust*w.get(k,0)/t+(1-trust)*WALLS.get(k,0)/u for k in names}; q=np.array([l[SEEN.NAMES.index(k)] for k in names]); q=np.exp(q-q.max()); c={k:c[k]*float(v) for k,v in zip(names,q)}
    if one and c[one]>=.5*max(c.values()): return one
    e=2 if own is not None and SEEN.LIT.get(o['id']) else .4; b=collections.Counter()          # (which colour it is: the likeliest nearly always; which brick of that colour: the dice as before)
    for k,v in c.items(): b[SEEN.KIND.get(k,k)]+=v
    t=sum(b.values()) or 1; c={k:v*(b[SEEN.KIND.get(k,k)]/t)**e for k,v in c.items()}
    return pick(c,h(51))
def house(form,mat): return 'brownstone' if mat in('brownstone','brownlight','sandstone','redsandstone') else 'limestone' if mat in('limestone','marble') and form!='rowhouse' else 'rowhouse' if form!='limestone' or mat not in('limegrey','terracream','stuccobeige','cream','buff','concretelight','marble','limestone') else form
def main():
    A=pickle.load(open(ALL,'rb')); P=picks() if os.path.exists(HERE+'/picks.txt') else {}
    # rows built together: neighbours of one year, height and width
    from shapely import STRtree
    import numpy as np
    G=[o['poly'] for o in A]; T=STRtree(G); par=list(range(len(A)))
    def root(i):
        while par[i]!=i: par[i]=par[par[i]]; i=par[i]
        return i
    for o in A:
        e=o['poly'].minimum_rotated_rectangle; c=list(e.exterior.coords) if e.geom_type=='Polygon' else [(0,0),(8,0),(8,8)]; s=sorted((math.dist(c[0],c[1]),math.dist(c[1],c[2]))); o['front']=o.get('front') or s[0]
    small=[i for i,o in enumerate(A) if o['hm']<24 and o['a']<420]; ss=set(small)
    ii,jj=T.query([G[i].buffer(.35) for i in small],predicate='intersects')
    for a,j in zip(ii,jj):
        i=small[a]
        if j<=i or j not in ss: continue
        p,q=A[i],A[j]; same=(p['lpc'] and q['lpc'] and p['lpc'].get('arch_build') not in(None,'Not determined') and p['lpc'].get('arch_build')==q['lpc'].get('arch_build') and p['lpc'].get('date_combo')==q['lpc'].get('date_combo'))
        if same and abs(p['hm']-q['hm'])<1.5 or p['yr']==q['yr'] and (p['cls'] or '-')[0]==(q['cls'] or '-')[0] and abs(p['hm']-q['hm'])<.45 and abs(p['front']-q['front'])<.4: par[root(j)]=root(i)
    # housing estates: towers of one owner and year that stand together are of one brick
    big=[i for i,o in enumerate(A) if o['hm']>=20 and (o['yr'] or 0)>1933 and (o['own'] or '') and (o['cls'] or ' ')[0] in 'CDR']; by=collections.defaultdict(list)
    for i in big: by[A[i]['own'],A[i]['cls'][0]].append(i)
    for l in by.values():
        for n,i in enumerate(l):
            for j in l[:n]:
                p,q=A[i],A[j]
                if abs(p['yr']-q['yr'])<3 and abs(p['cx']-q['cx'])+abs(p['cz']-q['cz'])<260: par[root(j)]=root(i)
    L={}; cnt=collections.Counter(); src=collections.Counter(); seen=import_seen(A); fam=collections.defaultdict(list); told_n=0
    for i,o in enumerate(A):
        if o['id'] in seen: fam[root(i)].append(i)
    for i,o in enumerate(A):
        g=A[root(i)]['id']; h=lambda k,g=g: hsh(g,k); own=lambda k: hsh(o['id'],k); d=P.get(o['id']); trim=None; y=o['yr']
        if d: form,mat=d['form'],d['mat']; src['hand']+=1; mat=told(o,mat,.93,h,form,seen,fam[root(i)],A); told_n+=mat!=d['mat']
        else:
            d={}; r=by_register(o,h) 
            if r: form,mat,trim,y=r; src['register']+=1
            else: form,mat=usual(o,h); src['inspected' if o['fisp'] else 'tax lot']+=1
            if form in('brownstone',) and isinstance(mat,dict): mat={k:v for k,v in mat.items() if k in('brownstone','brownlight','sandstone','redsandstone','limegrey','stuccobeige','stuccogrey')} or 'brownstone'
            dice=pick(mat,h(51)); mat=told(o,mat,.96 if r else .85,h,form,seen,fam[root(i)],A) or dice; told_n+=mat!=dice
            if form in GLASSF and mat not in GLASS and mat not in PANEL and mat not in DARK: mat=pick(GLASS,h(51))
            if mat!=dice and form in('rowhouse','brownstone','limestone') and o['hm']<24: form=house(form,mat)
        t=d.get('trim'); 
        if t is None and trim and MAT[mat]<MAT['limestone']: t=near(mat,STONES[trim])
        if t is None: t=int(h(52)*4)
        dk=d.get('dark'); dk=int(h(53)*4) if dk is None else dk
        bal=d.get('bal') if P.get(o['id']) else 1 if form in('postwar','bays','condo','slabs','concrete') and (o['cls'] or ' ')[0] in 'DR' and o['hm']>24 and h(54)<(0 if y<1955 else .22 if y<1965 else .42 if y<2000 else .3) else 0
        L[o['id']]=dict(form=F[form],mat=MAT[mat],trim=t,dark=dk,bal=bal,keep=d.get('keep',0),nocor=d.get('nocor',0),shop=1 if d.get('shop') else -1 if d.get('noshop') else 0,fh=d.get('fh'),gh=d.get('gh'),y=y); cnt[form,mat]+=1
    pickle.dump(L,open(W+'/looks.pkl','wb'),protocol=5); print(len(L),dict(src),'another material than without the photographs:',told_n)
    f=collections.Counter(); m=collections.Counter()
    for (a,b),n in cnt.items(): f[a]+=n; m[b]+=n
    print(f.most_common()); print(m.most_common())
if __name__=='__main__': main()
