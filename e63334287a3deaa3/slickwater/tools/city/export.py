# buildings + ground + props -> out/t/x_z.bin (256 m tiles).  python3 -B export.py
import sys, time, collections, os, glob
from multiprocessing import Pool
from common import *
from codec import enc
import mapbox_earcut as ec
Q=64.0
PROPS=['tree','hydrant','lamp','car','basket','newsstand','shelter','subway','mailbox','bags','news','meter','rack','bench','planter','link','sign','tank','cool','vent','ac','stack','dish','signal','stop']
SP=[('london planetree',0),('honeylocust',1),('callery pear',2),('pin oak',3),('ginkgo',4),('littleleaf linden',2),('norway maple',0),('red maple',3),('zelkova',1),('sophora',1),('willow oak',3),('cherry',5),('sweetgum',3),('elm',0)]
def species(n):
    n=n.lower()
    for s,k in SP:
        if s in n: return k
    return 1
BT=None
AN=pickle.load(open('anchor.pkl','rb'))                 # the point each building goes by (anchor.py)
def load():
    T=collections.defaultdict(list)
    for f in glob.glob('bt/*.pkl'):
        for b in pickle.load(open(f,'rb')): T[(int(b['cx']//256),int(b['cz']//256))].append(b)
    return T
def tri(rs):
    v=np.vstack(rs); e=np.cumsum([len(r) for r in rs]).astype(np.uint32); return v,ec.triangulate_float64(v,e)
def job(key):
    tx,tz=key; ox,oz=tx*256+128,tz*256+128; bl=BT.get(key,[]); g=None
    f='gt/%d_%d.pkl'%(tx//2,tz//2)
    if os.path.exists(f): g=pickle.load(open(f,'rb'))[0].get(key)
    if not bl and (not g or not g['poly']): return None
    q=lambda a:np.clip(np.round(a*Q),-32767,32767).astype(np.int16)
    bI,bH,bC,bX,wX,wY,wF,rY,rC,rK,rX,rI,sY,sC,sX,sI,pr=[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[]
    ids=[]
    bl=sorted(bl,key=lambda b:(round(b['cz']/40),b['cx']))
    for b in bl:
        nw=0; k=0
        for w in b['walls']:
            wX.append(((w[0]-ox),(w[1]-oz),(w[2]-ox),(w[3]-oz))); wY.append((w[4],w[5])); wF.append(w[6])
        nr=0
        for (y,rs),rk in zip(b['roofs'],b['rk']):
            rs=[np.asarray(r,float) for r in rs if len(r)>2]
            if not rs: continue
            if len(rs[0])>3 and np.allclose(rs[0][0],rs[0][-1]): rs=[r[:-1] for r in rs]
            v,t=tri(rs)
            if len(t)<3: continue
            # face up
            a,b_,c=v[t[0]],v[t[1]],v[t[2]]; 
            rY.append(y); rK.append(rk); rC.append((len(v),len(t))); rX.append(v-[ox,oz]); rI.append(t); nr+=1
        for y,X in b['sof']:
            for p in (X.geoms if hasattr(X,'geoms') else [X]):
                if p.geom_type!='Polygon' or p.area<1: continue
                v,t=tri([np.array(r.coords)[:-1] for r in [p.exterior,*p.interiors]]); 
                if len(t): sY.append(y); sC.append((len(v),len(t))); sX.append(v-[ox,oz]); sI.append(t)
        bI.append((b['style'],b['tint']&255,b['seed']&255,b['flags'],int(min(255,max(0,(b['fh']-2)*50))),int(min(255,b['gh']*10)),min(255,b['nf']),0)); an=AN.get((b['id'],round(b['cx']),round(b['cz'])),(b['cx'],b['cz'])); bX.append((an[0]-ox,an[1]-oz)); bH.append((min(65535,int(b['hm']*Q)),min(65535,int(b['h']*Q)))); bC.append((len(b['walls']),nr))
        for t in b['gear']:
            if t[0]=='cool': pr.append((PROPS.index('cool'),t[1],t[2],t[3],t[4],int(min(255,t[5][0]*10)),int(min(255,t[5][1]*10))))
            else: pr.append((PROPS.index(t[0]),t[1],t[2],t[3],t[4],int((t[5]-1)*255) if t[0]=='tank' else 0,b['seed']))
    gK,gC,gX,gI,cK,cX,mK,mX=[],[],[],[],[],[],[],[]; txt=[]
    if g:
        for k,a,v,t in sorted(g['poly'],key=lambda p:p[0]): gK.append((k,int(round(a*2.8))%252)); gC.append((len(v),len(t))); gX.append(v-[ox,oz]); gI.append(t)
        for w in g['wall']: cK.append(w[0]); cX.append((w[1]-ox,w[2]-oz,w[3]-ox,w[4]-oz))
        for m in sorted((m for m in g['mk'] if m[5]>.03),key=lambda m:m[0]): mK.append((m[0],int(min(255,m[5]*32)),int(m[6]*20)%256)); mX.append((m[1]-ox,m[2]-oz,m[3]-ox,m[4]-oz))
        for p in g['props']:
            k,x,z,a,v=p; v1=v2=0
            if k=='tree': v1=species(v[1]); v2=int(min(255,max(3,v[0])*5))
            elif k=='subway': v1=len(txt); txt.append(v)
            elif k=='car': v1=int(v)
            elif isinstance(v,(int,float)): v1=int(v)
            pr.append((PROPS.index(k),x,0.15 if k!='car' else 0,z,a,v1&255,v2))
    pr.sort(key=lambda p:p[0])
    A=dict(bI=(np.array(bI,np.uint8).reshape(-1,8),0),bH=(np.array(bH,np.uint16).reshape(-1,2),0),bC=(np.array(bC,np.uint16).reshape(-1,2),0),bX=(q(np.array(bX,float).reshape(-1,2)),0),
      wX=(q(np.array(wX,float).reshape(-1,4)),1),wY=(np.clip(np.round(np.array(wY,float).reshape(-1,2)*Q),0,65535).astype(np.uint16),1),wF=(np.array(wF,np.uint8),0),
      rY=(np.clip(np.round(np.array(rY,float)*Q),0,65535).astype(np.uint16),1),rC=(np.array(rC,np.uint16).reshape(-1,2),0),rK=(np.array(rK,np.uint8).reshape(-1,4),0),rX=(q(np.vstack(rX)) if rX else np.zeros((0,2),np.int16),1),rI=(np.concatenate(rI).astype(np.uint16) if rI else np.zeros(0,np.uint16),0),
      sY=(np.round(np.array(sY,float)*Q).astype(np.uint16),0),sC=(np.array(sC,np.uint16).reshape(-1,2),0),sX=(q(np.vstack(sX)) if sX else np.zeros((0,2),np.int16),1),sI=(np.concatenate(sI).astype(np.uint16) if sI else np.zeros(0,np.uint16),0),
      gK=(np.array(gK,np.uint8).reshape(-1,2),0),gC=(np.array(gC,np.uint16).reshape(-1,2),0),gX=(q(np.vstack(gX)) if gX else np.zeros((0,2),np.int16),1),gI=(np.concatenate(gI).astype(np.uint16) if gI else np.zeros(0,np.uint16),0),
      cK=(np.array(cK,np.uint8),0),cX=(q(np.array(cX,float).reshape(-1,4)),1),mK=(np.array(mK,np.uint8).reshape(-1,3),0),mX=(q(np.array(mX,float).reshape(-1,4)),1),
      pK=(np.array([p[0] for p in pr],np.uint8),0),pX=(np.array([(round((p[1]-ox)*Q),round(p[2]*32),round((p[3]-oz)*Q)) for p in pr]).clip(-32767,32767).astype(np.int16).reshape(-1,3),1),pA=(np.array([(int(round((p[4]%6.283185)*40.7))%256,p[5],p[6]) for p in pr],np.uint8).reshape(-1,3),0))
    o=enc(A,dict(txt=txt)); open('out/t/%d_%d.bin'%key,'wb').write(o)
    return key,len(o),len(bl),len(wX),sum(c[1]//3 for c in rC),sum(c[1]//3 for c in gC),len(mK),len(pr)
if __name__=='__main__':
    t=time.time(); BT=load(); print('loaded %.0fs'%(time.time()-t),flush=True)
    X=range(-8,19); Z=range(-21,28); keys=[(x,z) for x in X for z in Z]
    for f in glob.glob('out/t/*.bin'): os.remove(f)
    with Pool(4) as p: R=[r for r in p.imap_unordered(job,keys,chunksize=4) if r]
    s=sum(r[1] for r in R); print('tiles',len(R),'bytes %.1f MB'%(s/1e6),'max',max(r[1] for r in R),'buildings',sum(r[2] for r in R),'walls',sum(r[3] for r in R),'roof tris',sum(r[4] for r in R),'ground tris',sum(r[5] for r in R),'marks',sum(r[6] for r in R),'props',sum(r[7] for r in R),'%.0fs'%(time.time()-t))
    print(sorted(R,key=lambda r:-r[1])[:4])
    json.dump(sorted([list(r[0]) for r in R]),open('out/tiles.json','w'))
