# 4. how green every half metre is, from the infrared of the flights tools/photos/colour/get.py fetched (naip/<flight>.npy, naip/dsm.npy) -> trees/nd_<flight>.npy (vegetation index), trees/lu_<flight>.npy (brightness)
import os, sys; WORK = os.environ.get('WORK', '/tmp/scan') + '/'; HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.join(HERE, '..', '..', '..', ''); sys.path[:0] = [HERE]
import sys, os, json, math, re, glob, numpy as np, numba as nb, time
S=WORK; G=GAME; sys.path[:0]=[G+'tools/landmarks']
import tile
AIR=json.load(open(G+'tools/photos/air.json')); X0,Z0,X1,Z1=-1500.,-1300.,2900.,7200.; R=.5; W,H=int((X1-X0)/R),int((Z1-Z0)/R)
DSM=np.load(S+'naip/dsm.npy',mmap_mode='r')          # 1 m, from x -1700, z -1500
RES={'nj_2023':.3,'ny_2015':.5}
def trees():                                          # the census's street trees: x z kind dbh(m)
    f=S+'trees/census.npy'
    if os.path.exists(f): return np.load(f)
    A=[]
    for p in glob.glob(tile.D+'*.bin'):
        tx,tz=map(int,re.findall(r'(-?\d+)_(-?\d+)\.bin',p)[0]); t=tile.load(tx,tz,bare=True)
        if 'pK' not in t: continue
        i=t['pK'][:,0]==0; q=t['pX'][i]/64.+[tx*256+128,0,tz*256+128]; a=t['pA'][i]; A.append(np.c_[q[:,0],q[:,2],a[:,1],a[:,2]/5*.0254])
    A=np.vstack(A); np.save(f,A); return A
@nb.njit(parallel=True,fastmath=True,cache=True)
def take(P,res,D,ox,oz,lx,lz,yc,x0,z0,w,h,N,L,ok):     # one block: vegetation index and brightness of every cell a crown at yc would show at; ok: 1 seen, 0 hidden behind a house or on one
    PH,PW=P.shape[0],P.shape[1]
    for j in nb.prange(h):
        for i in range(w):
            x=x0+(i+.5)*.5; z=z0+(j+.5)*.5; N[j,i]=0; L[j,i]=0; ok[j,i]=0
            u=(x+ox+lx*yc+1500.)/res-.5; v=(z+oz+lz*yc+1300.)/res-.5; a=int(u); b=int(v)
            if a<0 or b<0 or a>=PW-1 or b>=PH-1: continue
            hid=False
            for k in range(1,60):                       # towards the camera: does a roof stand in the way
                t=k*3.; q=int(x-lx*t+1700.); r=int(z-lz*t+1500.)
                if q<0 or r<0 or q>=D.shape[1] or r>=D.shape[0]: break
                if D[r,q]>yc+t+.5: hid=True; break
            if hid: continue
            fu=u-a; fv=v-b; s=np.zeros(4,np.float32)
            for c in range(4): s[c]=(P[b,a,c]*(1-fu)+P[b,a+1,c]*fu)*(1-fv)+(P[b+1,a,c]*(1-fu)+P[b+1,a+1,c]*fu)*fv
            if s[0]+s[1]+s[2]<1: continue
            N[j,i]=(s[3]-s[0])/(s[3]+s[0]+1e-3); L[j,i]=(s[0]+s[1]+s[2]+s[3])/4; ok[j,i]=1
def lean(f,x,z):
    b=f['b']; d=np.hypot(b[:,0]-x,b[:,1]-z); i=int(np.argmin(d)); return None if d[i]>260 else b[i,2:6]/[10,10,1000,1000]
def flight(n):
    f=AIR[n]; f['b']=np.array(f['blocks'],np.float64); P=np.load(S+'naip/'+n+'.npy',mmap_mode='r'); res=RES.get(n,.6); NN=np.lib.format.open_memmap(S+'trees/nd_%s.npy'%n,mode='w+',dtype=np.int8,shape=(H,W)); LL=np.lib.format.open_memmap(S+'trees/lu_%s.npy'%n,mode='w+',dtype=np.uint8,shape=(H,W))
    B=200; D=np.asarray(DSM)
    for bz in range(0,H,B):
        for bx in range(0,W,B):
            x0,z0=X0+bx*R,Z0+bz*R; v=lean(f,x0+50,z0+50)
            if v is None: NN[bz:bz+B,bx:bx+B]=-128; continue
            w,h=min(B,W-bx),min(B,H-bz); u0=max(0,int((x0+v[0]-40+1500)/res)); u1=min(P.shape[1],int((x0+100+v[0]+40+1500)/res)); q0=max(0,int((z0+v[1]-40+1300)/res)); q1=min(P.shape[0],int((z0+100+v[1]+40+1300)/res))
            p=np.asarray(P[q0:q1,u0:u1]).astype(np.uint8); N=np.zeros((h,w),np.float32); L=np.zeros((h,w),np.float32); ok=np.zeros((h,w),np.uint8)
            if p.size==0 or p.shape[0]<3 or p.shape[1]<3: NN[bz:bz+h,bx:bx+w]=-128; continue
            take(p,res,D,v[0]-u0*res,v[1]-q0*res,v[2],v[3],7.,x0,z0,w,h,N,L,ok)
            NN[bz:bz+h,bx:bx+w]=np.where(ok>0,np.clip(np.round(N*127),-127,127),-128).astype(np.int8); LL[bz:bz+h,bx:bx+w]=np.clip(L,0,255).astype(np.uint8)
    NN.flush(); LL.flush(); v=np.asarray(NN); print(n,'seen %.0f%%'%((v>-128).mean()*100),flush=True)
if __name__=='__main__':
    T=trees(); print(len(T),'census trees'); nb.set_num_threads(2)
    for n in sys.argv[1:] or AIR: t=time.time(); flight(n); print('%.0f s'%(time.time()-t),flush=True)
