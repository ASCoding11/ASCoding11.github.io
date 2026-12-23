# clay.py: a little sculpting kit for the statues (sculpt_ma.py). A figure is a field of distances to its skin, built up from
# balls, bones and slabs that melt into one another, then roughened (folds, hair) and turned into a mesh.
# Figures are modelled life size, in metres: x to the viewer's right, y up, z towards the viewer. Needs scikit-image and
# fast-simplification.
import numpy as np, json, gzip
from scipy import ndimage as nd
from skimage import measure
_r=np.random.default_rng(7); _N=_r.random((48,48,48)).astype(np.float32)
def noise(x,y,z,f,s=0):    # smooth noise, 0 to 1, about f lumps to the metre
    c=np.broadcast_arrays(np.asarray(x*f+s*7.3,np.float32),np.asarray(y*f+s*3.1,np.float32),np.asarray(z*f+s*5.7,np.float32)); i=[np.floor(v).astype(np.int32) for v in c]; f_=[v-k for v,k in zip(c,i)]; f_=[v*v*(3-2*v) for v in f_]; o=0
    for a in (0,1):
        for b in (0,1):
            for d in (0,1): o=o+_N[(i[0]+a)%48,(i[1]+b)%48,(i[2]+d)%48]*(f_[0] if a else 1-f_[0])*(f_[1] if b else 1-f_[1])*(f_[2] if d else 1-f_[2])
    return o
V=lambda *a: np.array(a,np.float32)
class Clay:
    def __init__(s,lo,hi,h):
        s.lo=np.array(lo,float); s.h=h; s.n=np.ceil((np.array(hi)-s.lo)/h).astype(int)+1; s.ax=[(s.lo[i]+np.arange(s.n[i])*h).astype(np.float32) for i in range(3)]; s.F=np.full(s.n,0.5,np.float32)
    def at(s,lo,hi):
        a=[max(0,int((lo[i]-s.lo[i])/s.h)) for i in range(3)]; b=[min(s.n[i],int((hi[i]-s.lo[i])/s.h)+2) for i in range(3)]
        if any(q<=p for p,q in zip(a,b)): return None,None
        sl=tuple(slice(p,q) for p,q in zip(a,b)); return sl,(s.ax[0][sl[0]][:,None,None],s.ax[1][sl[1]][None,:,None],s.ax[2][sl[2]][None,None,:])
    def mix(s,sl,d,k,op):
        f=s.F[sl]
        if op=='-': f=-f
        if k>0: h=np.clip(0.5+0.5*(d-f)/k,0,1); r=d*(1-h)+f*h-k*h*(1-h)
        else: r=np.minimum(f,d)
        s.F[sl]=-r if op=='-' else r
    def put(s,fn,lo,hi,k=0.02,op='+',m=0.05): 
        m=m+k; sl,p=s.at(np.array(lo)-m,np.array(hi)+m)
        if sl is None: return s
        s.mix(sl,fn(*p).astype(np.float32),k,op); return s
    def ball(s,c,r,k=0.02,op='+',rot=None,both=False):   # an egg: r is one radius or three; rot (x, y, z in degrees)
        if both: s.ball(V(-c[0],c[1],c[2]),r,k,op,None if rot is None else (rot[0],-rot[1],-rot[2]))
        r=np.array([r]*3 if np.isscalar(r) else r,np.float32); R=rotm(rot); m=r.max()
        def f(x,y,z):
            q=[x-c[0],y-c[1],z-c[2]]
            if R is not None: q=[R[0,i]*q[0]+R[1,i]*q[1]+R[2,i]*q[2] for i in range(3)]
            a=np.sqrt(sum((q[i]/r[i])**2 for i in range(3))); b=np.sqrt(sum((q[i]/r[i]**2)**2 for i in range(3))); return a*(a-1)/np.maximum(b,1e-6)
        return s.put(f,np.array(c)-m,np.array(c)+m,k,op)
    def bone(s,pts,rs,k=0.02,op='+',flat=None,both=False,fold=None):   # a tube along points, a radius at each; flat (axis, how much): thinner that way; fold(t, angle, x, y, z): how far the skin moves out
        pts=[np.array(p,np.float32) for p in pts]
        if both: s.bone([p*V(-1,1,1) for p in pts],rs,k,op,flat,False,fold)
        rs=[rs]*len(pts) if np.isscalar(rs) else rs; P=np.array(pts); m=max(rs)*(1.3 if fold else 1); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]
        def f(x,y,z):
            best=None
            for i in range(len(pts)-1):
                a,b=pts[i],pts[i+1]; ab=b-a; l2=float(ab@ab); q=[x-a[0],y-a[1],z-a[2]]; t=np.clip((q[0]*ab[0]+q[1]*ab[1]+q[2]*ab[2])/l2,0,1); e=[q[j]-t*ab[j] for j in range(3)]
                if flat: e[flat[0]]=e[flat[0]]*flat[1]
                d=np.sqrt(e[0]**2+e[1]**2+e[2]**2)-(rs[i]+(rs[i+1]-rs[i])*t)
                if fold:
                    u=ab/np.sqrt(l2); n1=np.cross(u,V(0,0,1) if abs(u[2])<0.8 else V(1,0,0)); n1/=np.linalg.norm(n1); n2=np.cross(u,n1); an=np.arctan2(e[0]*n2[0]+e[1]*n2[1]+e[2]*n2[2],e[0]*n1[0]+e[1]*n1[1]+e[2]*n1[2]); d=d-fold((L[i]+t*(L[i+1]-L[i]))/L[-1],an,x,y,z)
                best=d if best is None else np.minimum(best,d)
            return best
        return s.put(f,P.min(0)-m,P.max(0)+m,k,op)
    def slab(s,c,half,r=0.01,k=0.01,op='+',rot=None,both=False):   # a box with rounded edges
        if both: s.slab(V(-c[0],c[1],c[2]),half,r,k,op,None if rot is None else (rot[0],-rot[1],-rot[2]))
        R=rotm(rot); H=np.array(half,np.float32)-r; m=float(np.linalg.norm(half)) if R is not None else np.array(half)
        def f(x,y,z):
            q=[x-c[0],y-c[1],z-c[2]]
            if R is not None: q=[R[0,i]*q[0]+R[1,i]*q[1]+R[2,i]*q[2] for i in range(3)]
            q=[np.abs(q[i])-H[i] for i in range(3)]; return np.sqrt(sum(np.maximum(v,0)**2 for v in q))+np.minimum(np.maximum(np.maximum(q[0],q[1]),q[2]),0)-r
        return s.put(f,np.array(c)-m,np.array(c)+m,k,op)
    def move(s,fn,lo,hi):   # push the skin out by fn(x, y, z) metres inside a box
        sl,p=s.at(lo,hi)
        if sl is not None:
            f=s.F[sl]; near=np.abs(f)<0.06
            if near.any(): g=np.broadcast_to(np.asarray(fn(*p),np.float32),f.shape); s.F[sl]=np.where(near,f-g,f)
        return s
    def cut(s,fn): sl,p=s.at(s.lo,s.lo+s.n*s.h); s.F=np.maximum(s.F,np.broadcast_to(fn(*p),s.F.shape).astype(np.float32)); return s
    def mesh(s,tris,scale=1.0,flip=False):
        import fast_simplification as fs
        F=s.F; F=np.pad(F,1,constant_values=0.5); v,f,_,_=measure.marching_cubes(F,0.0); v=(v-1)*s.h+s.lo; f=f[:,::-1] if flip else f
        lab=None; v=v.astype(np.float32); f=f.astype(np.uint32)
        if len(f)>tris: v,f=fs.simplify(v,f,target_count=int(tris),agg=3)
        v=v.astype(float); n=np.zeros_like(v); fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); [np.add.at(n,f[:,i],fn) for i in range(3)]; n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
        g=nd.map_coordinates(s.F,((v+n*s.h*0.8-s.lo)/s.h).T,order=1,mode='nearest'); 
        if np.mean(g)<0: f=f[:,::-1]; n=-n
        # truer normals than the thinned mesh has, read off the field itself
        G=[nd.map_coordinates(s.F,((v+np.eye(3)[i]*s.h-s.lo)/s.h).T,order=1,mode='nearest')-nd.map_coordinates(s.F,((v-np.eye(3)[i]*s.h-s.lo)/s.h).T,order=1,mode='nearest') for i in range(3)]; G=np.array(G).T; l=np.linalg.norm(G,axis=1,keepdims=True); G=np.where(l>1e-5,G/np.maximum(l,1e-9),n); n=G*0.6+n*0.4; n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
        return v*scale,n,f
def rotm(r):
    if r is None: return None
    a,b,c=np.radians(r); X=np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]]); Y=np.array([[np.cos(b),0,np.sin(b)],[0,1,0],[-np.sin(b),0,np.cos(b)]]); Z=np.array([[np.cos(c),-np.sin(c),0],[np.sin(c),np.cos(c),0],[0,0,1]]); return (Y@X@Z).astype(np.float32)
def join(ms):
    v=[];n=[];f=[];o=0
    for a,b,c in ms: v.append(a);n.append(b);f.append(np.asarray(c)+o);o+=len(a)
    return np.concatenate(v),np.concatenate(n),np.concatenate(f)
def place(m,pos=(0,0,0),rot=None,scale=1.0):
    v,n,f=m; R=rotm(rot)
    if R is not None: v=v@R.T; n=n@R.T
    return v*np.array(scale)+np.array(pos),n,f
def save(path,items):   # [(name, mesh, 1 for a plain copy)]: the file parts.js reads (EX.readMeshes). A mesh can carry a fourth column: how light each corner is, 0 to 1
    L=[];body=[];
    def pad(b,k): return b+b'\0'*(-len(b)%k)
    for name,(v,n,f,*sh),lo in items:
        s=float(np.abs(v).max()/32700); q=np.round(v/s).astype('<i2'); m=np.c_[np.clip(np.round(n*127),-127,127),np.clip(np.round(sh[0]*127),1,127) if sh else np.zeros(len(n))].astype('i1'); big=len(v)>65535
        L.append(dict(n=name,v=len(v),t=len(f),s=round(s,9),**({'lo':1} if lo else {}))); body.append(pad(pad(q.tobytes(),4)+m.tobytes()+np.asarray(f).astype('<u4' if big else '<u2').tobytes(),8))
    j=json.dumps(L,separators=(',',':')).encode(); d=pad(np.array([len(j)],'<u4').tobytes()+j,8)+b''.join(body); open(path,'wb').write(gzip.compress(d,9)); print(path,len(d)//1024,'KB, packed',len(gzip.compress(d,9))//1024,[(l['n'],l['t'],l.get('lo',0)) for l in L])
def look(mesh,out,yaw=0,pitch=0,size=700,zoom=None,cen=None,light=(-0.5,0.7,0.6)):   # a quick picture of a mesh, for checking
    from PIL import Image
    v,n,f=mesh; R=rotm((pitch,yaw,0)); p=(v-(cen if cen is not None else (v.max(0)+v.min(0))/2))@np.asarray(R); nn=n@np.asarray(R); k=size/(zoom or np.ptp(v,axis=0).max()*1.05); X=p[:,0]*k+size/2; Y=size/2-p[:,1]*k; Z=p[:,2]; zb=np.full((size,size),-1e9); im=np.zeros((size,size)); L=np.array(light)/np.linalg.norm(light)
    fx,fy=X[f],Y[f]; ar=(fx[:,1]-fx[:,0])*(fy[:,2]-fy[:,0])-(fx[:,2]-fx[:,0])*(fy[:,1]-fy[:,0]); face=ar<0; ord_=np.nonzero(face)[0]; sh=np.clip(nn@L,0,1)*0.75+0.18+0.12*nn[:,1]
    for t in ord_:
        a,b,c=f[t]; x0,x1=int(max(0,min(X[a],X[b],X[c]))),int(min(size-1,max(X[a],X[b],X[c])+1)); y0,y1=int(max(0,min(Y[a],Y[b],Y[c]))),int(min(size-1,max(Y[a],Y[b],Y[c])+1))
        if x1<x0 or y1<y0: continue
        gx,gy=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); w0=((X[b]-gx)*(Y[c]-gy)-(X[c]-gx)*(Y[b]-gy))/ar[t]; w1=((X[c]-gx)*(Y[a]-gy)-(X[a]-gx)*(Y[c]-gy))/ar[t]; w2=1-w0-w1; m=(w0>=-1e-3)&(w1>=-1e-3)&(w2>=-1e-3)
        if not m.any(): continue
        z=w0*Z[a]+w1*Z[b]+w2*Z[c]; s=w0*sh[a]+w1*sh[b]+w2*sh[c]; q=m&(z>zb[y0:y1+1,x0:x1+1]); zb[y0:y1+1,x0:x1+1][q]=z[q]; im[y0:y1+1,x0:x1+1][q]=s[q]
    Image.fromarray((np.clip(im,0,1)**0.8*255).astype('uint8')).save(out,quality=90)
