# 3. all points -> pictures of the game's ground, half a metre a cell (what each holds: ras.py). The ground first (2 m), then heights above it. 40 minutes on 3 cores
import os, sys; WORK = os.environ.get('WORK', '/tmp/scan') + '/'; HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.join(HERE, '..', '..', '..', ''); sys.path[:0] = [HERE]
import sys; from ras import *; from scipy.ndimage import gaussian_filter, minimum_filter
NS=17; SH=H//NS; GR=2.; GW,GH=int((X1-X0)/GR),int((Z1-Z0)/GR)
def boxes():
    f=D+'boxes.json'
    if os.path.exists(f): return json.load(open(f))
    J=json.load(open(D+'ept.json')); b=J['bounds']; N=json.load(open(D+'nodes.json')); o={}
    for k in N:
        d,x,y,z=map(int,k.split('-')); s=(b[3]-b[0])/2**d; e=np.array([b[0]+x*s,b[0]+x*s+s]*2); n=np.array([b[1]+y*s]*2+[b[1]+y*s+s]*2); gx,gz=game(e,n); o[k]=[gx.min(),gx.max(),gz.min(),gz.max()]
    json.dump(o,open(f,'w')); return o
@njit(cache=True)
def lowest(g,x,z,y,c,x0,z0,r,w,h):
    for i in range(len(x)):
        if c[i]!=2 and c[i]!=9: continue
        a=int((x[i]-x0)/r); b=int((z[i]-z0)/r)
        if 0<=a<w and 0<=b<h and y[i]<g[b,a]: g[b,a]=y[i]
@njit(cache=True)
def put(top,low,nn,mul,it,itn,x,z,y,c,rn,nr,inten,dt,x0,z0,r,w,h,gz0,gr):
    for i in range(len(x)):
        if c[i]==7 or c[i]==18 or c[i]==9 or c[i]==40 or c[i]==41 or c[i]==45: continue
        a=int((x[i]-x0)/r); b=int((z[i]-z0)/r)
        if not(0<=a<w and 0<=b<h): continue
        u=(x[i]-x0)/gr-.5; v=(z[i]-gz0)/gr-.5; iu=min(max(int(u),0),dt.shape[1]-2); iv=min(max(int(v),0),dt.shape[0]-2); fu=min(max(u-iu,0.),1.); fv=min(max(v-iv,0.),1.)
        g=(dt[iv,iu]*(1-fu)+dt[iv,iu+1]*fu)*(1-fv)+(dt[iv+1,iu]*(1-fu)+dt[iv+1,iu+1]*fu)*fv; q=y[i]-g
        if q>560 or q<-30: continue
        if q>top[b,a]: top[b,a]=q
        if q<low[b,a]: low[b,a]=q
        if nn[b,a]<65000: nn[b,a]+=1
        if nr[i]>1: mul[b,a]+=1
        if rn[i]==1: it[b,a]+=inten[i]; itn[b,a]+=1
def ground(j):
    BX=boxes(); z0=Z0+j*SH*R; z1=z0+SH*R; h=int(SH*R/GR); g=np.full((h,GW),1e9,np.float32)
    for k,q in BX.items():
        if q[1]<X0 or q[0]>X1 or q[3]<z0 or q[2]>z1 or not os.path.exists(D+'n/'+k+'.laz'): continue
        x,z,y,c,*_=read(k); lowest(g,x,z,y.astype(np.float32),c,X0,z0,GR,GW,h)
    return j,g
def strip(j):
    BX=boxes(); DT=np.load(D+'dtm.npy',mmap_mode='r'); z0=Z0+j*SH*R; z1=z0+SH*R; top=np.full((SH,W),-1e9,np.float32); low=np.full((SH,W),1e9,np.float32); nn=np.zeros((SH,W),np.uint16); mul=np.zeros((SH,W),np.uint16); it=np.zeros((SH,W),np.float32); itn=np.zeros((SH,W),np.uint16); dt=np.array(DT)
    for k,q in BX.items():
        if q[1]<X0 or q[0]>X1 or q[3]<z0 or q[2]>z1 or not os.path.exists(D+'n/'+k+'.laz'): continue
        x,z,y,c,rn,nr,inten,_=read(k); put(top,low,nn,mul,it,itn,x,z,y,c,rn,nr,inten,dt,float(X0),z0,R,W,SH,float(Z0),GR)
    o=lambda n:np.load(D+n+'.npy',mmap_mode='r+')
    a=slice(j*SH,(j+1)*SH); e=nn==0; T=o('top'); T[a]=np.where(e,-32768,np.clip(top*50,-32000,32000)).astype(np.int16); T=o('low'); T[a]=np.where(e,-32768,np.clip(low*50,-32000,32000)).astype(np.int16); T=o('n'); T[a]=np.minimum(nn,255).astype(np.uint8); T=o('soft'); T[a]=(mul/np.maximum(nn,1)*255).astype(np.uint8); T=o('int'); T[a]=np.clip(it/np.maximum(itn,1)/160,0,255).astype(np.uint8)
    return j,int(nn.sum())
if __name__=='__main__':
    boxes(); t=time.time()
    with Pool(3) as P:
        if 'strips' not in sys.argv:
            G=np.zeros((GH,GW),np.float32)
            for j,g in P.imap_unordered(ground,range(NS)): G[j*g.shape[0]:(j+1)*g.shape[0]]=g; print('ground',j,'%.0f s'%(time.time()-t),flush=True)
            ok=G<1e8; print('cells with ground %.2f'%ok.mean()); np.save(D+'dtm_raw.npy',np.where(ok,G,np.nan)); F=np.where(ok,G,0).astype(np.float64); out=np.zeros_like(F); wt=np.zeros_like(F); rest=np.ones_like(F)
            for s in (1.,2.,4.,8.,16.,32.,64.,160.):
                a=gaussian_filter(F,s); m=gaussian_filter(ok.astype(np.float64),s); w=np.clip(m/.12,0,1)*rest; out+=w*a/np.maximum(m,1e-12); wt+=w; rest*=1-np.clip(m/.12,0,1)
            np.save(D+'dtm.npy',(out/np.maximum(wt,1e-9)).astype(np.float32)); print('ground done','%.0f s'%(time.time()-t),flush=True)
        for n,ty in (('top',np.int16),('low',np.int16),('n',np.uint8),('soft',np.uint8),('int',np.uint8)): np.lib.format.open_memmap(D+n+'.npy',mode='w+',dtype=ty,shape=(H,W)).flush()
    with Pool(3) as P:
        for j,n in P.imap_unordered(strip,range(NS)): print('strip',j,'%.0f M points'%(n/1e6),'%.0f s'%(time.time()-t),flush=True)
    print('done')
