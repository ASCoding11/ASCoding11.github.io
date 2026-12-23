# a wall of the City's 3D model, whatever its outline (stepped, gabled, with an uneven foot, with openings), as upright rectangles [x0, z0, x1, z1, foot, top]
import numpy as np
def rects(rings, xz_of, base, step=.8):
    a=rings[0]; xz=xz_of(a); y=a[:,2]-base; c=xz.mean(0); d=xz-c
    m=d.T@d; w,v=np.linalg.eigh(m); u=v[:,1]; off=np.abs(d@v[:,0]).max(); s=d@u
    if s.max()-s.min()<.04: return []
    if off>.6: return None                                              # leaning: a roof, not a wall
    R=[(s,y)]
    for r in rings[1:]:
        q=xz_of(r)-c; R.append((q@u,r[:,2]-base))
    area=float(np.sum(s*np.roll(y,-1)-np.roll(s,-1)*y))                  # seen from outside the ring runs the other way than from inside
    cut=np.unique(np.round(np.concatenate([r[0] for r in R]),3)); cut=cut[np.concatenate([[True],np.diff(cut)>.03])]
    if cut[-1]<s.max()-.001: cut[-1]=s.max()
    E=[]
    for ss,yy in R:
        s1,y1=np.roll(ss,-1),np.roll(yy,-1)
        for i in range(len(ss)):
            if abs(s1[i]-ss[i])>.02: E.append((ss[i],yy[i],s1[i],y1[i]) if ss[i]<s1[i] else (s1[i],y1[i],ss[i],yy[i]))
    out=[]
    for p,q in zip(cut[:-1],cut[1:]):
        L=[e for e in E if e[0]<=(p+q)/2<e[2]]
        if len(L)<2: continue
        k=max(abs(e[3]-e[1])/(e[2]-e[0])*(q-p) for e in L); n=max(1,min(24,int(np.ceil(k/step-1e-6)) if k>.35 else 1))
        for i in range(n):
            t0,t1=p+(q-p)*i/n,p+(q-p)*(i+1)/n; t=(t0+t1)/2; ys=sorted(e[1]+(e[3]-e[1])*(t-e[0])/(e[2]-e[0]) for e in L)
            for lo,hi in zip(ys[::2],ys[1::2]):
                if hi-lo<.05: continue
                A,B=c+u*t0,c+u*t1
                out.append([*A,*B,float(lo),float(hi)] if area>0 else [*B,*A,float(lo),float(hi)])
    return out
