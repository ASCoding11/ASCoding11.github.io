# 6. every tree crown of the scan: where its trunk stands, how high it is, how wide. Height and leaves that let light through come from the laser, green from the infrared (alltrees.py calls it)
import os, sys; WORK = os.environ.get('WORK', '/tmp/scan') + '/'; HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.join(HERE, '..', '..', '..', ''); sys.path[:0] = [HERE]
import numpy as np, json, time, math, glob; from numba import njit; from scipy.ndimage import gaussian_filter, uniform_filter, maximum_filter, binary_opening, label
S=WORK; D=S+'lidar/'; R=.5; X0,X1,Z0,Z1=-1500,2900,-1300,7200; W,H=int((X1-X0)/R),int((Z1-Z0)/R); GX,GZ,GW,GH=-1792,-5376,6656,12544
KG=np.fromfile(S+'gcache/ground.bin',np.uint8).reshape(GH,GW)
@njit(cache=True)
def peaks(h,m,r0,k,rm):   # highest place within r0 + k * its height
    out=[]; H,W=h.shape
    for j in range(1,H-1):
        for i in range(1,W-1):
            v=h[j,i]
            if not m[j,i] or v<2.2: continue
            if v<h[j-1,i] or v<h[j+1,i] or v<h[j,i-1] or v<h[j,i+1]: continue
            r=min(rm,r0+k*v)/.5; q=int(r); ok=True
            for b in range(-q,q+1):
                for a in range(-q,q+1):
                    if a*a+b*b>r*r: continue
                    y=j+b; x=i+a
                    if 0<=y<H and 0<=x<W and (h[y,x]>v or (h[y,x]==v and (b<0 or (b==0 and a<0)))): ok=False; break
                if not ok: break
            if ok: out.append((j,i))
    return out
@njit(cache=True)
def flood(h,m,sj,si,rmax):   # every spot of leaves goes to the crown it slopes up to (highest first)
    H,W=h.shape; own=np.full((H,W),-1,np.int32); n=len(sj); NB=1100; heads=np.full(NB,-1,np.int64); nxt=[]; cell=[]
    # (a bucket queue over height in 5 cm steps)
    def b(v): return 0
    for s in range(n):
        own[sj[s],si[s]]=s; v=min(NB-1,max(0,int(h[sj[s],si[s]]*20))); nxt.append(heads[v]); cell.append(sj[s]*W+si[s]); heads[v]=len(cell)-1
    v=NB-1
    while v>=0:
        if heads[v]<0: v-=1; continue
        e=heads[v]; heads[v]=nxt[e]; c=cell[e]; j=c//W; i=c%W; s=own[j,i]
        for dj,di in ((-1,0),(1,0),(0,-1),(0,1)):
            y=j+dj; x=i+di
            if y<0 or x<0 or y>=H or x>=W or own[y,x]>=0 or not m[y,x]: continue
            d2=(y-sj[s])**2+(x-si[s])**2
            if d2>(rmax[s]/.5)**2: continue
            own[y,x]=s; q=min(v,max(0,int(h[y,x]*20))); nxt.append(heads[q]); cell.append(y*W+x); heads[q]=len(cell)-1
    return own
@njit(cache=True)
def gather(own,h,n):
    a=np.zeros(n); sx=np.zeros(n); sz=np.zeros(n); top=np.zeros(n); sh=np.zeros(n)
    H,W=own.shape
    for j in range(H):
        for i in range(W):
            s=own[j,i]
            if s<0: continue
            a[s]+=1; sx[s]+=i; sz[s]+=j; sh[s]+=h[j,i]
            if h[j,i]>top[s]: top[s]=h[j,i]
    return a,sx,sz,top,sh
def load(j0,j1,i0=0,i1=W):
    f=lambda n:np.asarray(np.load(D+n+'.npy',mmap_mode='r')[j0:j1,i0:i1]); top=f('top').astype(np.float32)/50; n=f('n').astype(np.float32); soft=f('soft').astype(np.float32)/255
    v=np.asarray(np.load(S+'trees/veg.npy',mmap_mode='r')[j0:j1,i0:i1]).astype(np.float32)/255; c=np.asarray(np.load(S+'trees/cnt.npy',mmap_mode='r')[j0:j1,i0:i1])
    zz=(np.arange(j0,j1)*R+Z0+R/2-GZ).astype(int).clip(0,GH-1); xx=(np.arange(i0,i1)*R+X0+R/2-GX).astype(int).clip(0,GW-1); k=KG[np.ix_(zz,xx)]
    return top,n,soft,v,c,k
def run(j0,j1,i0=0,i1=W,pad=40):
    """crowns between rows j0..j1: list of [x, z, height, radius, kind or -1, trunk (census, 1/5 inch) or 0, green, from]   from: 0 census, 1 scan"""
    a0,a1=max(0,j0-pad),min(H,j1+pad); b0,b1=max(0,i0-pad),min(W,i1+pad); top,n,soft,v,c,k=load(a0,a1,b0,b1); h0=np.where(n>0,top,0)
    # leaves: high enough, green in the photographs, and the laser came through (a lamp, an awning, a lorry isn't)
    hs_=k==254; wall=maximum_filter(np.where(hs_,h0,0),7); blg=maximum_filter(hs_,5); sf=uniform_filter(np.where(n>0,soft,0),5)/np.maximum(uniform_filter((n>0).astype(np.float32),5),1e-3); g=uniform_filter(v,3); m=(h0>2.0)&~blg&(((g>.55)&(sf>.12))|((c<2)&(sf>.45)&(h0<24)))&(h0<33)&~((h0>9)&(np.abs(h0-wall)<2.5)&(sf<.45))
    # holes a pulse or two wide close, single cells go
    f=uniform_filter(m.astype(np.float32),3); m=(f>.55)&~blg|m&(f>.34); hm=np.where(m,np.maximum(h0,0),0); w=gaussian_filter(m.astype(np.float32),1.4); hs=gaussian_filter(hm,1.4)/np.maximum(w,.25)*np.minimum(1,w/.5); hs=np.where(m,hs,0)
    T=np.load(S+'trees/census.npy'); x0,z0=X0+b0*R,Z0+a0*R; q=T[(T[:,0]>x0+1)&(T[:,0]<X0+b1*R-1)&(T[:,1]>z0+1)&(T[:,1]<Z0+a1*R-1)]
    sj=[];si=[];kd=[];tr=[]
    gone=[]
    for t in q:
        j,i=int((t[1]-z0)/R),int((t[0]-x0)/R); y0,y1,p0,p1=max(0,j-3),j+4,max(0,i-3),i+4; W1=hs[y0:y1,p0:p1]
        if W1.size and W1.max()>1.8: jj,ii=np.unravel_index(np.argmax(W1),W1.shape); sj.append(y0+jj); si.append(p0+ii); kd.append(t[2]); tr.append(t[3])
        else: gone.append(t)
    nc=len(sj); P=peaks(hs,m,1.3,.2,4.2); cs=np.array(sj),np.array(si)
    from scipy.spatial import cKDTree
    K=cKDTree(np.stack(cs,1)) if nc else None
    for j,i in P:
        if nc:
            d=K.query((j,i))[0]*.5
            if d<max(2.6,.24*hs[j,i]): continue
        sj.append(j); si.append(i); kd.append(-1); tr.append(0)
    sj=np.array(sj,np.int64); si=np.array(si,np.int64); hh=hs[sj,si]; own=flood(hs,m,sj,si,np.minimum(8.5,2.2+.32*hh)); A,sx,sz,tp,sh=gather(own,hs,len(sj)); gr=np.zeros(len(sj)); 
    ok=own>=0; np.add.at(gr,own[ok],v[ok]); out=[]
    for s in range(len(sj)):
        if A[s]<1: continue
        area=A[s]*R*R; r=math.sqrt(area/math.pi); y0_,x0_=max(0,int(sj[s])-18),max(0,int(si[s])-18); ow=own[y0_:int(sj[s])+19,x0_:int(si[s])+19]==s; vv=h0[y0_:int(sj[s])+19,x0_:int(si[s])+19][ow]; tp[s]=np.percentile(vv,88) if len(vv) else tp[s]; sg=sf[y0_:int(sj[s])+19,x0_:int(si[s])+19][ow].mean() if len(vv) else 0; cx,cz=sx[s]/A[s],sz[s]/A[s]; x=x0+(si[s]*.35+cx*.65+.5)*R; z=z0+(sj[s]*.35+cz*.65+.5)*R; src=0 if s<nc else 1
        if src and (area<5 or r<1.3 or sg<.2 or tp[s]>15 and (area<14 or tp[s]>r*7.5) or tp[s]>r*9): continue
        if src==0: t=q_at(q,x0,z0,sj[s],si[s])
        J=(z-Z0)/R; I=(x-X0)/R
        if not(j0<=J<j1 and i0<=I<i1): continue
        out.append([x,z,tp[s],r,kd[s],tr[s],gr[s]/A[s],src])
    return np.array(out),np.array(gone),m,hs,own,(x0,z0)
def q_at(*a): return None
