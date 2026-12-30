import os
# street edges of ordinary buildings: outline at the foot, which walls look at a street
import pickle,json,sys; G=os.getcwd()+'/'
import numpy as np, shapely, shapely.geometry as sg
db=pickle.load(open('n/db.pkl','rb')); U=[r['U'] for r in db]; T=shapely.STRtree(U)
R=json.load(open(G+'assets/city/roads.json')); N=np.array(R['N']).reshape(-1,4)/10; L=[];nm=[]
for q in R['E']:
    a,b=N[q[0]],N[q[1]]
    if 500<a[0]<2300 and 100<a[1]<2600 and isinstance(q[2],int) and 0<=q[2]<len(R['names']): L.append(sg.LineString([a[:2],*(a[:2]+np.cumsum(np.array(q[18]).reshape(-1,2)/10,axis=0) if q[18] and q[3]!=3 else []),b[:2]])); nm.append(R['names'][q[2]])
RT=shapely.STRtree(L)
def street(m,n,self):
    for d in range(2,34,2):
        p=sg.Point(m+n*d)
        if d<15 and any(i!=self and U[i].contains(p) for i in T.query(p)): return None
        for i in RT.query(p.buffer(2.2)):
            if L[i].distance(p)<2.2: return nm[i]
out=[]
for i,r in enumerate(db):
    g=max(getattr(r['U'],'geoms',[r['U']]),key=lambda p:p.area); g=sg.polygon.orient(g.buffer(.5,join_style=2).buffer(-1,join_style=2).buffer(.5,join_style=2) if g.area>60 else g,1)
    if g.is_empty or g.geom_type!='Polygon': g=sg.polygon.orient(max(getattr(r['U'],'geoms',[r['U']]),key=lambda p:p.area),1)
    c=np.array(g.simplify(.35).exterior.coords)[:-1]; E=[]
    for k in range(len(c)):
        a,b=c[k],c[(k+1)%len(c)]; l=np.hypot(*(b-a))
        if l<2.6: continue
        n=np.array([b[1]-a[1],a[0]-b[0]])/l; s=street((a+b)/2+n*.2,n,i)
        if s: E.append([round(float(v),2) for v in (*b,*a)]+[s])      # b first: left end as seen from outside
    r['E']=E; out.append(E)
pickle.dump(db,open('n/db.pkl','wb')); json.dump([[r['x'],r['z'],r['E']] for r in db],open('n/edges.json','w')); print(sum(map(len,out)),'street edges')
