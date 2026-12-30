# sections of a building: the outline of everything that stands higher than h, for each level
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tile import bld
from shapely.geometry import Polygon
from shapely.ops import unary_union
def rings(g):
    gs=[g] if g.geom_type=='Polygon' else list(getattr(g,'geoms',[])); return [q for q in gs if q.geom_type=='Polygon' and q.area>1]
def sect(x,z,r,n,tol=.7,step=2.5):
    for d,c,W,Y,roofs,bi,bh,k in bld(x,z,r)[:n]:
        print('=== %s c %.1f,%.1f style %d top %.1f'%(k,c[0],c[1],bi[0],bh[1]))
        P=[(y,Polygon(p).buffer(0)) for y,p in roofs if len(p)>2]; lv=sorted({round(y,1) for y,_ in P}); last=0; prev=None; out=[]
        for y in lv:
            if y-last<step and last: continue
            u=unary_union([p.buffer(.12) for h,p in P if h>last+step*.8]).buffer(-.12)
            s=u.simplify(tol)
            out.append((last,y,s)); last=y
        for a,b,s in out:
            print(' above %.1f to %.1f:'%(a,b))
            for q in rings(s): print('    [%d m2] '%q.area+' '.join('%.1f,%.1f'%t for t in list(q.exterior.coords)[:-1]) + (' HOLES '+str([[(round(a,1),round(b,1)) for a,b in h.coords[:-1]] for h in q.interiors if Polygon(h).area>4]) if any(Polygon(h).area>4 for h in q.interiors) else ''))
if __name__=='__main__':
    a=sys.argv; sect(float(a[1]),float(a[2]),float(a[3]),int(a[4]),float(a[5]) if len(a)>5 else .7)
