#!/usr/bin/env python3
"""Buildings of the City's that still stand inside one built by hand: seen as walls through walls, or as a second, brighter tower at night.

  OUT=roofs.json node tests/play.js tools/landmarks/doubles.js
  python3 -B tools/landmarks/doubles.py roofs.json          (from the game's folder; two minutes)

A line: share of the City's building that lies under our roofs, m2, our id and file, our height, the point the City's goes by (add it to the
landmark's cut), its height, its area. When the tiles are made anew and a building's middle moves, a cut misses it: run this then. A bridge
or a deck over a house is no fault."""
import sys, json, glob, os, collections, numpy as np, shapely, shapely.geometry as sg, warnings; warnings.filterwarnings('ignore'); sys.path.insert(0,'tools/landmarks'); import tile
from shapely.ops import unary_union; from shapely.strtree import STRtree; from scipy.spatial import cKDTree
D=json.load(open(sys.argv[1])); C=D['cuts']; CT=cKDTree([c[:2] for c in C]); CR=np.array([c[2] for c in C])
tri=[];own=[]
for id,f,T in D['roofs']:
    for t in T: tri.append(sg.Polygon([(t[1],t[2]),(t[3],t[4]),(t[5],t[6])])); own.append((id,f,t[0]))
tree=STRtree(tri); res=[]; nb=0
for tx in range(-7,9):
    for tz in range(-7,30):
        try: B=tile.bld(tx*256+128,tz*256+128,127.9)
        except Exception as e: print('tile',tx,tz,e); continue
        for d,c,W,Y,roofs,bi,bh,k in B:
            if k[0]!=tx or k[1]!=tz: continue
            nb+=1
            if any(np.hypot(C[i][0]-c[0],C[i][1]-c[1])<C[i][2] for i in CT.query_ball_point(c,12)): continue
            P=[]
            for y,rs in roofs:
                for r in (rs if isinstance(rs,(list,tuple)) and len(rs) and hasattr(rs[0],'__len__') and hasattr(rs[0][0],'__len__') else [rs]):
                    q=np.array(r)
                    if q.ndim==2 and len(q)>2: P.append(sg.Polygon(q[:,:2]).buffer(0))
            if not P: continue
            U=unary_union(P).buffer(-.6)
            if U.area<15: continue
            hit=collections.defaultdict(list)
            for i in tree.query(U,predicate='intersects'): hit[own[i][0]].append(i)
            for id,L in hit.items():
                X=unary_union([tri[i] for i in L]).buffer(0).intersection(U).area
                if X>25 and X>.25*U.area: res.append((round(X/U.area,2),round(X),id,own[L[0]][1].split('/')[-1],round(max(own[i][2] for i in L),1),[round(float(v),1) for v in c],float(bh[1]),round(U.area)))
print(nb,'city buildings;',len(res),'inside a hand-made one')
for r in sorted(res,key=lambda r:-r[1]): print(*r)
