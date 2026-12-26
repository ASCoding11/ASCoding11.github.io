"""
Fronts that look at a wall, and sides on a street that were left blank.
  1. with the repo served on port 8971:
     Q=low node tests/play.js tools/landmarks/villages/blank.js | grep '^@@' | cut -c3- > fronts.json
  2. python3 -B tools/landmarks/villages/blank.py fronts.json
WALLED name, front, its middle, metres to the next building, metres from 8 m in front of it to the nearest road's line, its length: nobody can see this front.
BLANK  name, side of the outline, ...: more than 4.5 m of wall on a street without a front. A side that several houses share is reported too (theRow7, stMarks96): look before mending.
The Villages' own mended ones are in V.faces (js/city/landmarks/villagesseen.js).
"""
import sys,json,math;sys.path[:0]=['tools/landmarks','tools/city'];sys.dont_write_bytecode=True
from tile import bld
import shapely.geometry as sg, shapely
from shapely.strtree import STRtree
F=json.load(open(sys.argv[1]))
seen={};
for q in bld(500,3500,1900):
    k=(round(q[1][0],1),round(q[1][1],1))
    if k in seen: continue
    y0=min(y for y,p in q[4]) if q[4] else 0
    seen[k]=shapely.union_all([sg.Polygon(p).buffer(.05) for y,p in q[4] if len(p)>2])
G=list(seen.values());T=STRtree(G)
R=json.load(open('assets/city/roads.json'));N=R['N'];L=[]
for e in R['E']:
    pts=[(N[e[0]*4]/10,N[e[0]*4+1]/10)]
    x,z=N[e[0]*4],N[e[0]*4+1]
    q=e[17] if len(e)>18 else [];qq=e[18] if len(e)>18 else []
    b=(N[e[1]*4]/10,N[e[1]*4+1]/10);L.append(sg.LineString([pts[0],b]))
def hit(x,z,own):
    p=sg.Point(x,z);return any(G[i].contains(p) and G[i].intersection(own).area<.4*G[i].area for i in T.query(p))
TL=STRtree(L)
def openness(a,b,own):
    dx,dz=b[0]-a[0],b[1]-a[1];l=math.hypot(dx,dz)
    if l<3: return None
    r=[]
    for s in (1,-1):
        nx,nz=-dz/l*s,dx/l*s
        if own.contains(sg.Point((a[0]+b[0])/2+nx*.6,(a[1]+b[1])/2+nz*.6)): continue
        d=99
        for t in (.25,.5,.75):
            for k in range(1,16):
                if hit(a[0]+dx*t+nx*k,a[1]+dz*t+nz*k,own): d=min(d,k);break
        m=sg.Point((a[0]+b[0])/2+nx*8,(a[1]+b[1])/2+nz*8)
        return d,min(L[i].distance(m) for i in [TL.nearest(m)]),l
    return None
bad=[]
for id,P,fs in F:
    fs=[f for f in fs if f[0][0] is not None and f[1][0] is not None]
    P=[(P[i],P[i+1]) for i in range(0,len(P),2)];own=sg.Polygon(P).buffer(0)
    if own.is_empty: continue
    n=len(P);mid=[((f[0][0]+f[1][0])/2,(f[0][1]+f[1][1])/2) for f in fs]
    for i,f in enumerate(fs):
        o=openness(f[0],f[1],own)
        if o and o[0]<=2: bad.append(('WALLED',id,i,'%.0f,%.0f'%mid[i],o[0],'%.0f'%o[1],'%.1f'%o[2]))
    for i in range(n):
        a,b=P[i],P[(i+1)%n];m=((a[0]+b[0])/2,(a[1]+b[1])/2)
        if any(math.hypot(m[0]-q[0],m[1]-q[1])<1.5 for q in mid): continue
        o=openness(a,b,own)
        if o and o[2]>4.5 and o[0]>=15 and o[1]<7: bad.append(('BLANK',id,i,'%.0f,%.0f'%m,o[0],'%.0f'%o[1],'%.1f'%o[2]))
for b in sorted(bad): print(*b)
