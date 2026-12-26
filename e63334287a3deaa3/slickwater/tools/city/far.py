# the skyline: every building outside the tiles near you, in the same wall format but with far fewer walls -> out/far.bin.  python3 -B far.py
# (run after style.py. 1,024 m squares, each packed like a tile, codec.py, but in 1/32 m from its middle; js/city/far.js draws them.
# The file: for each square i8 x, i8 z, u16 0, u32 length, then its arrays. bK: tile in the square * 4096 + number in the tile, bX: its middle)
import sys, time, collections, os, glob, pickle, struct
from multiprocessing import Pool
import numpy as np, shapely, shapely.affinity
from shapely.geometry import Polygon, MultiPolygon
from shapely.ops import unary_union
from shapely.strtree import STRtree
from PIL import Image, ImageDraw
from codec import enc
from export import tri, AN
Q=64.0; Q2=32.0; SQ=1024; X0,Z0,NX,NZ=-8,-21,27,49           # tiles of the map
SMALL={0,1,2,3,4,15,18,22,27,28,29,30,38}                           # styles of houses in rows: neighbours alike become one
def polys(g):
    if g is None or g.is_empty: return []
    if g.geom_type=='Polygon': return [g]
    return [p for p in getattr(g,'geoms',[]) if p.geom_type=='Polygon']
def clean(rs):
    rs=[np.asarray(r,float) for r in rs if len(r)>2]
    if not rs: return None
    p=Polygon(rs[0],[r for r in rs[1:] if len(r)>3 and Polygon(r).area>60]); return p if p.is_valid else p.buffer(0)
def tiers(b):
    """the building as a few prisms [(polygon, height)]: roofs of about the same height in one, small things (water tanks, stairs) in their neighbour"""
    R=[(float(y),p,tuple(k)) for (y,rs),k in zip(b['roofs'],b['rk']) for p in polys(clean(rs)) if p.area>.5]
    if not R: return []
    R.sort(key=lambda r:r[0]); gap=3.0 if b['h']<30 else 4.5 if b['h']<90 else 7.0; G=[]
    for y,p,k in R:
        if G and y-G[-1][0]<gap: G[-1][1].append((y,p,k))
        else: G.append([y,[(y,p,k)]])
    P=[]
    for _,l in G:
        a=sum(p.area for _,p,_ in l); h=sum(y*p.area for y,p,_ in l)/a; k=max(l,key=lambda q:q[1].area)[2]
        for p in polys(unary_union([p.buffer(.25,join_style=2) for _,p,_ in l]).buffer(-.25,join_style=2)): P.append([p,h,k])
    lo=40 if b['h']<30 else 70; P.sort(key=lambda p:p[0].area)
    while len(P)>1 and P[0][0].area<lo:
        s=P.pop(0); near=[q for q in P if q[0].distance(s[0])<.6]
        if near: q=max(near,key=lambda q:q[0].area); q[0]=max(polys(unary_union([q[0].buffer(.2,join_style=2),s[0].buffer(.2,join_style=2)]).buffer(-.2,join_style=2)) or [q[0]],key=lambda p:p.area)
        P.sort(key=lambda p:p[0].area)
    return [tuple(q) for q in P if q[0].area>8]
def cell(f):
    out=[]
    for b in pickle.load(open(f,'rb')):
        t=tiers(b)
        if t: out.append(dict(cx=b['cx'],cz=b['cz'],w=np.array([w[:7] for w in b['walls']],float).reshape(-1,7),id=b['id'],h=b['h'],hm=b['hm'],info=(b['style'],b['tint']&255,b['seed']&255,b['flags'],int(min(255,max(0,(b['fh']-2)*50))),int(min(255,b['gh']*10)),min(255,b['nf']),0),t=t))
    return out
def shape(p,low):
    """its outline from a kilometre away: a plain rectangle if it nearly is one, else without notches and small steps"""
    r=p.minimum_rotated_rectangle
    if r.geom_type=='Polygon' and p.area>(.80 if low else .9)*r.area:
        k=(p.area/r.area)**.5; return shapely.affinity.scale(r,k**.5,k**.5) if low else r
    w=3.2 if low else 2.4; q=Polygon(p.exterior,[i for i in p.interiors if Polygon(i).area>(400 if low else 200)]).buffer(w,join_style=2,mitre_limit=2).buffer(-w,join_style=2,mitre_limit=2)
    q=max(polys(q) or [p],key=lambda a:a.area); q=Polygon(q.exterior,[i for i in q.interiors if Polygon(i).area>(400 if low else 200)]); t=3.0 if low else 2.0; s=q.simplify(t)
    return max(polys(s if s.is_valid and not s.is_empty else q) or [p],key=lambda a:a.area)
def facing(W,x0,z0,x1,z1,L,h):
    """what the tile says of the walls that stand where this one does: towards a street, a yard or a neighbour's lot, with a cornice or not"""
    if not len(W): return 2
    dx,dz=(x1-x0)/L,(z1-z0)/L; ux,uz=W[:,2]-W[:,0],W[:,3]-W[:,1]; l=np.hypot(ux,uz)+1e-6; a=(W[:,0]-x0)*dx+(W[:,1]-z0)*dz; b=(W[:,2]-x0)*dx+(W[:,3]-z0)*dz; d=((W[:,0]+W[:,2])/2-x0)*dz-((W[:,1]+W[:,3])/2-z0)*dx
    k=((ux*dx+uz*dz)/l>.9)&(np.abs(d)<4.5); o=np.clip(np.minimum(b,L)-np.maximum(a,0),0,None)*np.clip(np.minimum(W[:,5],h+1)-W[:,4],0,None)*k
    if o.sum()<=0: return 2
    f=W[:,6].astype(int); t=[o[(f&3)==i].sum() for i in range(4)]; r=int(np.argmax(t)); g=[o[(f&12)==i].sum() for i in (0,4,8,12)]; r|=(0,4,8,12)[int(np.argmax(g))]
    return r|(64 if (o[((f&64)>0)&(np.abs(W[:,5]-h)<2.5)]>0).any() else 0)
H=None
def square(k):
    sx,sz,B=k; ox,oz=sx*SQ+SQ/2,sz*SQ+SQ/2; bI,bH,bC,bK,bX,wX,wY,wF,rY,rC,rK,rX,rI=[],[],[],[],[],[],[],[],[],[],[],[],[]
    for (tk,ix),b in B:
        nw=nr=0; top=0; low=b['h']<30
        for p,h,rk in b['t']:
            q=shape(p,low); vis=0
            for r,ring in enumerate([q.exterior,*q.interiors]):
                c=np.array(ring.coords); 
                if bool(shapely.is_ccw(ring))!=(r==0): c=c[::-1]       # outside on the same hand as in the tiles
                for (x0,z0),(x1,z1) in zip(c[:-1],c[1:]):
                    L=np.hypot(x1-x0,z1-z0)
                    if L<3: continue
                    n=max(1,int(L/2.5)); f=(np.arange(n)+.5)/n; nx,nz=(z1-z0)/L,-(x1-x0)/L; y0=1e9
                    X=x0+(x1-x0)*f; Zz=z0+(z1-z0)*f; hh=[]
                    for d in (2.0,4.0):
                        i=np.clip(((Zz+nz*d)-Z0*256).astype(int),0,H.shape[0]-1); j=np.clip(((X+nx*d)-X0*256).astype(int),0,H.shape[1]-1); hh.append(H[i,j]/16)
                    y0=float(np.minimum(hh[0],hh[1]).min())
                    if h-y0<(3.2 if low else 3.0): continue
                    if y0<4: y0=0.
                    wX.append((x0-ox,z0-oz,x1-ox,z1-oz)); wY.append((y0,h)); wF.append(facing(b['w'],x0,z0,x1,z1,L,h)|(128 if y0<1 else 0)); nw+=1; vis+=1
            v,t=tri([np.array(r.coords)[:-1] for r in [q.exterior,*q.interiors]])
            if len(t)>=3: rY.append(h); rK.append(rk); rC.append((len(v),len(t))); rX.append(v-[ox,oz]); rI.append(t); nr+=1; top=max(top,h)
        if nw+nr==0: continue
        bI.append(b['info']); bH.append((min(65535,int(b['hm']*Q)),min(65535,int(max(top,b['hm'])*Q)))); bC.append((nw,nr)); bK.append(((tk[1]-sz*4)*4+(tk[0]-sx*4))*4096+ix); an=AN.get((b['id'],round(b['cx']),round(b['cz'])),(b['cx'],b['cz'])); bX.append((an[0]-ox,an[1]-oz))
    if not bI: return None
    q=lambda a:np.clip(np.round(np.asarray(a,float)*Q2),-32767,32767).astype(np.int16)
    A=dict(bI=(np.array(bI,np.uint8).reshape(-1,8),0),bH=(np.array(bH,np.uint16),0),bC=(np.array(bC,np.uint16),0),bK=(np.array(bK,np.uint16),0),bX=(q(np.array(bX).reshape(-1,2)),0),
      wX=(q(np.array(wX).reshape(-1,4)),1),wY=(np.clip(np.round(np.array(wY).reshape(-1,2)*Q),0,65535).astype(np.uint16),1),wF=(np.array(wF,np.uint8),0),
      rY=(np.clip(np.round(np.array(rY)*Q),0,65535).astype(np.uint16),1),rC=(np.array(rC,np.uint16).reshape(-1,2),0),rK=(np.array(rK,np.uint8).reshape(-1,4),0),rX=(q(np.vstack(rX)),1),rI=(np.concatenate(rI).astype(np.uint16),0),
      sY=(np.zeros(0,np.uint16),0),sC=(np.zeros((0,2),np.uint16),0),sX=(np.zeros((0,2),np.int16),0),sI=(np.zeros(0,np.uint16),0))
    return sx,sz,enc(A,{}),len(bI),len(wX),sum(c[1]//3 for c in rC)
def main():
    global H; t0=time.time(); say=lambda *a:print('%4.0fs'%(time.time()-t0),*a,flush=True)
    with Pool(4) as p: L=[b for l in p.imap_unordered(cell,sorted(glob.glob('bt/*.pkl'),key=os.path.getsize)[::-1]) for b in l]
    say('buildings',len(L),'prisms',sum(len(b['t']) for b in L))
    # the numbers they have in the tiles (export.py's order), so that a building which a hand-made one replaces can be left out here too
    T=collections.defaultdict(list)
    for b in L: T[(int(b['cx']//256),int(b['cz']//256))].append(b)
    allb=collections.defaultdict(list)
    for f in glob.glob('bt/*.pkl'):
        for b in pickle.load(open(f,'rb')): allb[(int(b['cx']//256),int(b['cz']//256))].append((round(b['cz']/40),b['cx'],b['id']))
    num={}
    for k,l in allb.items():
        for i,q in enumerate(sorted(l,key=lambda q:q[:2])): num[(k,q[2])]=i
    # rows of small houses alike: one
    n=0
    for k,l in T.items():
        S=[b for b in l if len(b['t'])==1 and b['info'][0] in SMALL and b['h']<30 and b['t'][0][0].area<420]
        if len(S)>1:
            G=[b['t'][0][0] for b in S]; tr=STRtree(G); par=list(range(len(S)))
            def root(i):
                while par[i]!=i: i=par[i]
                return i
            size=[1]*len(S)
            for i,j in zip(*tr.query([g.buffer(.4) for g in G],predicate='intersects')):
                if i<j and S[i]['info'][0]==S[j]['info'][0] and abs(S[i]['t'][0][1]-S[j]['t'][0][1])<2.6:
                    a,b=root(i),root(j)
                    if a!=b and size[a]+size[b]<=5 and G[i].buffer(.4).intersection(G[j]).area>2: par[b]=a; size[a]+=size[b]
            C=collections.defaultdict(list)
            for i in range(len(S)): C[root(i)].append(S[i])
            for m in C.values():
                if len(m)<2: continue
                u=polys(unary_union([b['t'][0][0].buffer(.35,join_style=2) for b in m]).buffer(-.35,join_style=2)); 
                if len(u)!=1: continue
                a=[b['t'][0][0].area for b in m]; h=sum(b['t'][0][1]*w for b,w in zip(m,a))/sum(a); big=m[int(np.argmax(a))]; big['t']=[(u[0],h,big['t'][0][2])]; big['w']=np.vstack([b['w'] for b in m])
                for b in m:
                    if b is not big: b['t']=[]; n+=1
    say('joined',n)
    H=np.zeros((NZ*256,NX*256),np.uint16)
    for b in L:
        for p,h,_ in b['t']:
            x0,z0,x1,z1=p.bounds; j,i=int(np.floor(x0))-X0*256,int(np.floor(z0))-Z0*256; w,e=int(x1-x0)+3,int(z1-z0)+3
            if i<0 or j<0 or i+e>H.shape[0] or j+w>H.shape[1]: continue
            m=Image.new('L',(w,e)); d=ImageDraw.Draw(m); o=np.array([j+X0*256,i+Z0*256]); d.polygon([tuple(q) for q in np.array(p.exterior.coords)-o-.5],fill=1)
            for r in p.interiors: d.polygon([tuple(q) for q in np.array(r.coords)-o-.5],fill=0)
            a=H[i:i+e,j:j+w]; np.maximum(a,np.asarray(m,np.uint16)*np.uint16(max(0,min(65535,h*16))),out=a)
    say('heights')
    S=collections.defaultdict(list)
    for k,l in T.items():
        for b in l:
            if b['t']: S[(k[0]//4,k[1]//4)].append(((k,num[(k,b['id'])]),b))
    for l in S.values(): l.sort(key=lambda q:((q[0][0][1],q[0][0][0]),q[0][1]))
    with Pool(4) as p: R=[r for r in p.imap_unordered(square,[(k[0],k[1],v) for k,v in sorted(S.items(),key=lambda q:-len(q[1]))]) if r]
    R.sort(key=lambda r:(r[1],r[0])); body=b''.join(struct.pack('<bbHI',r[0],r[1],0,len(r[2]))+r[2] for r in R); open('out/far.bin','wb').write(body)
    say('squares',len(R),'%.2f MB'%(len(body)/1e6),'buildings',sum(r[3] for r in R),'walls',sum(r[4] for r in R),'roof tris',sum(r[5] for r in R),'most walls',max(r[4] for r in R))
if __name__=='__main__': main()
