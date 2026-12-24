# how far each lane of an edge is from the drive's walls: lanewalls.py <edge> [step]
import json, math, re, sys
G='/home/user/ASCoding11.github.io/e63334287a3deaa3/slickwater/'
D=json.load(open(G+'assets/city/roads.json')); N=D['N']; E=D['E']
src=open(G+'js/city/drivedata.js',encoding='utf8').read()
a=src.index('D.walls = ')+10; b=src.index('];',a)+1; W=json.loads(re.sub(r',\s*\]',']',src[a:b].strip().replace("'",'"')))
walls=[]
for w in W:
    x,z=w[3],w[4]; P=[(x/100,z/100)]
    for i in range(5,len(w)-1,2): x+=w[i]; z+=w[i+1]; P.append((x/100,z/100))
    walls.append((w[0],w[1],w[2],P))
def pts(e):
    a,b=e[0],e[1]; x,z=N[a*4],N[a*4+1]; P=[(x/10,z/10)]; I=e[18]; k=3 if e[3]==3 else 2
    for i in range(0,len(I),k): x+=I[i]; z+=I[i+1]; P.append((x/10,z/10))
    P.append((N[b*4]/10,N[b*4+1]/10)); return P
def near(p,P):
    best=(1e9,None)
    for (ax,az),(bx,bz) in zip(P,P[1:]):
        dx,dz=bx-ax,bz-az; l=dx*dx+dz*dz or 1e-9; t=max(0,min(1,((p[0]-ax)*dx+(p[1]-az)*dz)/l)); qx,qz=ax+dx*t,az+dz*t; d=math.hypot(p[0]-qx,p[1]-qz)
        if d<best[0]: best=(d,(qx,qz))
    return best
for a in sys.argv[1:]:
    i=int(a); e=E[i]; P=pts(e); L=sum(math.dist(p,q) for p,q in zip(P,P[1:]))
    print('edge',i,D['names'][e[2]],'kind',e[3],'ok',e[4],'w',e[5]/100,e[6]/100,'len %.0f'%L,'f',e[16],'r',e[17],'beside',e[19] if len(e)>19 else 0,'setback',e[9:15],'from',P[0],'to',P[-1])
    s=0; out={}
    for (p,q) in zip(P,P[1:]):
        l=math.dist(p,q); n=max(1,int(l/2))
        ux,uz=(q[0]-p[0])/l,(q[1]-p[1])/l
        for k in range(n+(q==P[-1])):
            t=min(l,k*l/n); c=(p[0]+ux*t,p[1]+uz*t)
            for o in e[16]+e[17]:
                pt=(c[0]-uz*o/100,c[1]+ux*o/100)
                for j,w in enumerate(walls):
                    d,qv=near(pt,w[3])
                    if d<float(__import__("os").environ.get("LIM","1.25")): out.setdefault((o,j),[]).append((round(s+t,1),round(d,2),round(pt[0],1),round(pt[1],1)))
        s+=l
    for k,v in out.items(): print('  lane',k[0],'wall',k[1],walls[k[1]][0],walls[k[1]][1],'at',v[0],'…',v[-1],'nearest',min(v,key=lambda r:r[1]))
