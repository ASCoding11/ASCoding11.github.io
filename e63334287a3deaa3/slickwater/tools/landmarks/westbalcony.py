#!/usr/bin/env python3
"""Where the West Side's newer towers have balconies: strips 1 to 2 m outside a wall where the laser scan of 2017 (tools/photos/scan.py) has points at more than half of all floors.
Writes balcony.json into the folder that westrows.py and westtowers.py work in: { address: [[level, outline, side, from, to, depth, the side's length] ...] }. Goes on where it stopped.
SCAN=<folder for the scan's pieces, about 200 MB> python3 -B westbalcony.py <folder>"""
import sys, os, json, numpy as np
here = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [here, os.path.join(here, '..', 'photos')]; import scan, plans, tile, shapely.geometry as sg
S = os.path.join(sys.argv[1], ''); out=json.load(open(S+'balcony.json')) if os.path.exists(S+'balcony.json') else {}
for w,a,cl,y,h,c in sorted(json.load(open(S+'left.json')),key=lambda t:-t[4]):
    if not (1946<=y<=2015) or h<40 or a in out or cl[0] not in 'RDCH': continue
    q=plans.near(c[0],c[1],40)[0][2]; lv=plans.plan(q,1.3,4.5,26); b=q['g'].bounds
    fh=[t for t in tile.bld(c[0],c[1],1) if np.hypot(*(t[1]-c))<.6]
    if not fh: continue
    fh=fh[0][5][4]/50+2
    try: P=scan.points(b[0]-3,b[1]-3,b[2]+3,b[3]+3)
    except Exception as e: print(a,'no scan',str(e)[:80]); continue
    R=[]
    for li,(y0,y1,G) in enumerate(lv):
        if y1-y0<12: continue
        for ri,r in enumerate(G):
            C=np.array(sg.polygon.orient(sg.Polygon(r.exterior),1).exterior.coords)[:-1]; ya=max(y0,8)+1; yb=y1-1.5; Q=P[(P[:,1]>ya)&(P[:,1]<yb)]; nf=max(1,int((yb-ya)/fh))
            for i in range(len(C)):
                p,e=C[i],C[(i+1)%len(C)]-C[i]; l=np.hypot(*e)
                if l<5: continue
                e=e/l; d=Q[:,[0,2]]-p; u=d@e; v=d@np.array([e[1],-e[0]]); m=(v>.55)&(v<2.2)&(u>0)&(u<l); n=int(l); 
                if n<4: continue
                H=np.zeros((n,nf)); ui=np.minimum((u[m]/l*n).astype(int),n-1); fi=np.minimum(((Q[m,1]-ya)/fh).astype(int),nf-1); np.add.at(H,(ui,fi),1); on=(H>0).mean(1)>.55
                k=0
                while k<n:
                    if on[k]:
                        j=k
                        while j+1<n and on[j+1]: j+=1
                        if j-k>=1:
                            s=m&(u>k*l/n)&(u<(j+1)*l/n); dep=float(np.percentile(v[s],92)); yy=Q[s,1]%fh; R.append([li,ri,i,round(k*l/n,1),round((j+1)*l/n,1),round(dep,1),round(l,1)])
                        k=j
                    k+=1
    out[a]=R; json.dump(out,open(S+'balcony.json','w')); print(a,y,cl,len(R),R[:5],flush=True)
