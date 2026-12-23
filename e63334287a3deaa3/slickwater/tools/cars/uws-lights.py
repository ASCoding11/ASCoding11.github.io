# puts lights and stop signs on the junctions of the streets that were park drives until roads.json v2, by the rule of tools/city/graph.py
# run in this folder's grandparent (slickwater): python3 tools/cars/uws-lights.py assets/city/roads.json   (once; then raise VERSION in js/city/roads.js and delete this file)
import json,subprocess,sys,math
from collections import Counter,defaultdict
g=lambda r: json.loads(subprocess.check_output(['git','show',r+':./assets/city/roads.json']))
old,D=g('d2549d1f^'),json.load(open('assets/city/roads.json')); N,E=D['N'],D['E']; new={i for i,(a,b) in enumerate(zip(old['E'],E)) if a[3]==4 and b[3]!=4}
at=defaultdict(list)
for i,e in enumerate(E):
    at[e[0]].append((i,0))
    at[e[1]].append((i,1))
def line(e):
    st=3 if e[3]==3 else 2; x,z=N[e[0]*4],N[e[0]*4+1]; P=[(x/10,z/10)]; q=e[18]
    for k in range(0,len(q),st): x+=q[k]; z+=q[k+1]; P.append((x/10,z/10))
    return P+[(N[e[1]*4]/10,N[e[1]*4+1]/10)]
def heading(P,far=8):
    s=0
    for a,b in zip(P,P[1:]):
        l=math.dist(a,b)
        if s+l>=far: t=(far-s)/l; b=(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t); break
        s+=l
    d=(b[0]-P[0][0],b[1]-P[0][1]); l=math.hypot(*d) or 1; return d[0]/l,d[1]/l
c=Counter()
for n in sorted({E[i][k] for i in new for k in (0,1)}):
    if N[n*4+3]>0: c['had lights']+=1; continue
    arms=[a for a in at[n] if E[a[0]][3] in (0,1,2)]
    if len(arms)<3: continue
    H={}; wide={}
    for a in arms: P=line(E[a[0]]); H[a]=heading(P[::-1] if a[1] else P); wide[a]=(E[a[0]][5]+E[a[0]][6])/100
    main=max(arms,key=lambda a:wide[a]+(6 if abs(H[a][1])>.94 and wide[a]>11 else 0)); h=H[main]; G={a:1 if abs(H[a][0]*h[0]+H[a][1]*h[1])>.82 else 2 for a in arms}
    if 2 not in G.values(): continue
    big=max(wide.values())
    if big>=11.6 and any(E[a[0]][3]==0 for a in arms):
        e=E[main[0]]; one=1 if e[16] and not e[17] else -1 if e[17] and not e[16] else 0; t=[-v if main[1] else v for v in h]
        off=((t[0]*one*N[n*4]/10+t[1]*one*N[n*4+1]/10)/11.2)%90 if one else (round(N[n*4+1]/10/320)%2)*20.
        N[n*4+3]=round(off*10)+1; c['lights']+=1
        for a in arms: E[a[0]][9+a[1]]=G[a]
    else:
        c['stop']+=1
        for a in arms:
            if G[a]==2 or big<9.5: E[a[0]][9+a[1]]=3
D['v']=2; json.dump(D,open(sys.argv[1],'w'),separators=(',',':')); print(dict(c),len(new),'pieces')
