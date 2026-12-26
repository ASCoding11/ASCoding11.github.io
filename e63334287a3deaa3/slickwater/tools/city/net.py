# road network: ground streets and decks (bridges, viaducts), node heights, names.  -> net.pkl
import collections, time
from common import *
from lev import VEH
t0=time.time()
BX=(-2150,-5950,4750,7150)
H={5:0,9:0,13:0,15:3.2,17:6.6,18:8.0,19:9.0,21:12.0,22:0,23:14.0,25:17.5,26:18.5}
def cls(a,l):
    n=a['full_street_name'] or ''; f,g=a['from_level_code'],a['to_level_code']; zc=l[:,1].mean(); xc=l[:,0].mean()
    if f=='13' and g=='13': return 'g'
    if 'TRANSVERSE' in n: return 'g'
    if n=='FRANKLIN D ROOSEVELT DR' or n.startswith('FDR DR  VIAD'): 
        if zc<300 or '9' in (f,g): return 'g' if zc<6300 else 'u'
    if n=='HENRY HUDSON PKWY' and zc<-2190: return 'g'
    try: f,g=int(f or 13),int(g or 13)
    except: return 'g'
    if min(f,g)<13 or 22 in (f,g): return 'u'
    return 'd'
E=[]; N={}; node=[]
def nid(p):
    k=(round(p[0]*2),round(p[1]*2))
    for dx in (0,-1,1):
        for dz in (0,-1,1):
            if (k[0]+dx,k[1]+dz) in N: return N[(k[0]+dx,k[1]+dz)]
    N[k]=len(node); node.append([p[0],p[1]]); return N[k]
def num(v,d=0):
    try: return float(v)
    except: return d
def ln(l): return float(np.hypot(*(np.diff(l,axis=0).T)).sum())
skip=collections.Counter()
for l,a in pickle.load(open('center.w.pkl','rb')):
    if a['rw_type'] not in VEH: continue
    if l[:,0].max()<BX[0] or l[:,0].min()>BX[2] or l[:,1].max()<BX[1] or l[:,1].min()>BX[3]: continue
    if a['post_type'] in ('PATH',) or a['trafdir'] in ('NV',): skip[(a['rw_type'],a['trafdir'])]+=1; continue
    c=cls(a,l)
    if c=='u' or a['rw_type']=='8': skip[c+a['rw_type']]+=1; continue
    if ln(l)<.5: continue
    A_,B_=nid(l[0]),nid(l[-1]); 
    if A_==B_ and ln(l)<30: continue
    hf,ht=(0,0) if c=='g' else (H.get(int(a['from_level_code'] or 13),0),H.get(int(a['to_level_code'] or 13),0))
    E.append(dict(a=A_,b=B_,l=l,c=c,name=' '.join((a['full_street_name'] or '').split()),dir={'FT':1,'TF':-1,'TW':0}.get(a['trafdir'],0),rw=int(a['rw_type']),w=num(a['streetwidth'],30)*FT,n=int(num(a['number_travel_lanes'],1)) or 1,p=int(num(a['number_park_lanes'],0)),sp=int(num(a['posted_speed'],25)) or 25,boro=a['boroughcode'],bike=a['bike_lane'],hf=hf,ht=ht,L=ln(l)))
deg=collections.defaultdict(list)
for i,e in enumerate(E): deg[e['a']].append(i); deg[e['b']].append(i)
print('edges',len(E),'nodes',len(node),collections.Counter(e['c'] for e in E),skip)
# node heights: 0 where a ground street meets; else the level code; then limit the grade
Y=np.zeros(len(node)); fixed=np.zeros(len(node),bool)
for k,l in deg.items():
    if any(E[i]['c']=='g' for i in l): fixed[k]=True; continue
    Y[k]=max(E[i]['hf'] if E[i]['a']==k else E[i]['ht'] for i in l)
# the four East River bridges: deck height from the distance along the bridge axis
BR={'BROOKLYN':dict(p0=(1165,5235),p1=(2925,5800),t=[(0,0),(.06,3),(.25,17),(.34,31),(.5,39.5),(.66,31),(.80,16),(.94,3),(1,0)]),
    'MANHATTAN':dict(p0=(1560,4500),p1=(3180,5760),t=[(0,0),(.07,4),(.24,20),(.36,35),(.5,41),(.64,35),(.78,20),(.93,4),(1,0)]),
    'WILLIAMSBURG':dict(p0=(2160,3835),p1=(4350,3640),t=[(0,0),(.08,6),(.25,25),(.36,37),(.46,41),(.56,37),(.70,24),(.92,5),(1,0)]),
    'QUEENSBORO':dict(p0=(1500,-1195),p1=(3680,-1160),t=[(0,0),(.09,9),(.22,30),(.38,39.5),(.5,41),(.62,38),(.75,26),(.90,9),(1,0)])}
def bridge(n):
    if 'BRG' in n or 'BRIDGE' in n or 'BRDG' in n or ' BR ' in n:
        for k in BR:
            if k in n or (k=='QUEENSBORO' and 'KOCH' in n): return k
def prof(k,x,z):
    b=BR[k]; d=np.array(b['p1'],float)-b['p0']; L=np.hypot(*d); s=((x-b['p0'][0])*d[0]+(z-b['p0'][1])*d[1])/L/L
    a=np.array(b['t']); return float(np.interp(np.clip(s,0,1),a[:,0],a[:,1]))
for k,l in deg.items():
    if fixed[k]: continue
    bs={bridge(E[i]['name']) for i in l if E[i]['c']=='d' and E[i]['rw'] in (3,1)}-{None}
    if len(bs)==1 : Y[k]=prof(bs.pop(),*node[k])
for it in range(400):
    ch=0
    for e in E:
        if e['c']!='d': continue
        a,b,m=e['a'],e['b'],.068*e['L']
        d=Y[a]-Y[b]
        if d>m and not fixed[a]: Y[a]=Y[b]+m; ch+=1
        elif -d>m and not fixed[b]: Y[b]=Y[a]+m; ch+=1
    if not ch: break
print('grade passes',it,'deck km',sum(e['L'] for e in E if e['c']=='d')/1000,'max',Y.max())
nm=collections.Counter()
for e in E:
    if e['c']=='d': nm[e['name']]+=e['L']
print({k:round(v) for k,v in nm.most_common(60)})
pickle.dump(dict(E=E,node=np.array(node),Y=Y,fixed=fixed,deg=dict(deg)),open('net.pkl','wb'),protocol=5); print('%.0fs'%(time.time()-t0))
