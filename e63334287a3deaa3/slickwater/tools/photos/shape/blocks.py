# 2. what stands on every footprint: flat blocks [height, outline, holes]. The steps of a building run along a few straight lines, nearly always parallel to its own walls: find these, cut the footprint along them,
#    and join what is level again.      blocks.py x z [x z ...] prints them; draw x z out.jpg makes a picture; all [n] -> lidar/mass.pkl (12 minutes on 3 cores); leafy: again those under trees (leafy.py)
import os, sys; WORK = os.environ.get('WORK', '/tmp/scan') + '/'; CITY = os.environ.get('CITY', '/tmp/nyc') + '/'; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE]
import re; import numpy as np,math,json,time,pickle,os,warnings; from numba import njit; from multiprocessing import Pool
from scipy.ndimage import label,grey_opening,grey_closing,median_filter,distance_transform_edt,find_objects,uniform_filter
import shapely, shapely.geometry as sg, shapely.ops as so
from shapely import affinity
D=WORK+'lidar/'; S=CITY; R=.5; X0,X1,Z0,Z1=-1500,2900,-1300,7200; W,H=int((X1-X0)/R),int((Z1-Z0)/R)
TOP=np.load(D+'top.npy',mmap_mode='r'); LOW=np.load(D+'low.npy',mmap_mode='r'); SOFT=np.load(D+'soft.npy',mmap_mode='r'); LEAF=False   # (True: a low house: where leaves hang over it, what the laser met below them counts)
TK=np.load(D+'tanks.npy')
@njit(cache=True)
def merge(lab,h,n,lam,least):   # regions with means; the pair whose joining costs least for each metre of wall it saves goes first, until every wall left is worth it
    Hh,Ww=lab.shape; a=np.zeros(n); s=np.zeros(n); B=np.zeros((n,n),np.float32)
    for j in range(Hh):
        for i in range(Ww):
            k=lab[j,i]
            if k<0: continue
            a[k]+=1; s[k]+=h[j,i]
            if i+1<Ww and lab[j,i+1]>=0 and lab[j,i+1]!=k: B[k,lab[j,i+1]]+=1; B[lab[j,i+1],k]+=1
            if j+1<Hh and lab[j+1,i]>=0 and lab[j+1,i]!=k: B[k,lab[j+1,i]]+=1; B[lab[j+1,i],k]+=1
    par=np.arange(n); alive=a>0; C=np.full((n,n),1e18)
    def cost(i,j):
        d=s[i]/a[i]-s[j]/a[j]; c=d*d*a[i]*a[j]/(a[i]+a[j])*.25/(B[i,j]*.5); m=min(a[i],a[j])*.25
        return c*m/least if m<least else c
    for i in range(n):
        for j in range(i+1,n):
            if B[i,j]>0 and alive[i] and alive[j]: C[i,j]=cost(i,j)
    while True:
        q=np.argmin(C); i=q//n; j=q%n
        if C[i,j]>lam: break
        a[i]+=a[j]; s[i]+=s[j]; alive[j]=False; C[j,:]=1e18; C[:,j]=1e18
        for k in range(n):
            B[i,k]+=B[j,k]; B[k,i]=B[i,k]
            if par[k]==j: par[k]=i
        B[i,i]=0; B[j,:]=0; B[:,j]=0
        for k in range(n):
            if k==i or not alive[k]: continue
            v=cost(i,k) if B[i,k]>0 else 1e18
            if i<k: C[i,k]=v
            else: C[k,i]=v
    return par
def frames(P):   # the directions of its walls: the main one first, others that make up a fifth of it
    c=np.array(P.exterior.coords); d=np.diff(c,axis=0); L=np.hypot(d[:,0],d[:,1]); a=np.degrees(np.arctan2(d[:,1],d[:,0]))%90; tot=L.sum(); out=[]; left=np.ones(len(L),bool)
    while left.any() and len(out)<3:
        best=(-1,0)
        for t in a[left][np.argsort(-L[left])[:8]]:
            m=left&(np.abs((a-t+45)%90-45)<4); v=L[m].sum()
            if v>best[0]: best=(v,float(np.average(((a[m]-t+45)%90-45),weights=L[m])+t))
        if out and best[0]<.2*tot: break
        t=(best[1]+45)%90-45; out.append(0. if abs(t)<.5 else t); left&=np.abs((a-best[1]+45)%90-45)>=6
    return out
def slants(F,M,fr,an):   # other directions its steps run in (a tower turned on its base, a corner cut off)
    from scipy.ndimage import gaussian_filter
    g=gaussian_filter(F,1.2); a=np.gradient(g,axis=1); b=np.gradient(g,axis=0); w=np.hypot(a,b); m=(distance_transform_edt(M)>3)&(w>1.0); 
    if m.sum()<25: return []
    t=(np.degrees(np.arctan2(b[m],a[m]))+an)%90; w=np.minimum(w[m],4); h=np.histogram(t,90,(0,90),weights=w)[0]; k=np.array([.25,.6,1,.6,.25]); h=sum(np.roll(h,i-2)*k[i] for i in range(5)); tot=w.sum(); out=[]
    for f in fr: i=int(f%90); h[[(i+d)%90 for d in range(-9,10)]]=0
    while len(out)<2:
        i=int(np.argmax(h))
        if h[i]<max(.04*tot,60): break
        d=(t-i-.5+45)%90-45; q=np.abs(d)<4; v=float(i+.5+np.average(d[q],weights=w[q])); out.append((v+45)%90-45); h[[(i+d_)%90 for d_ in range(-9,10)]]=0
    return out
def join(a,b,force=True):   # two that share a wall, exactly
    g=a.union(b)
    if g.geom_type!='Polygon': g=a.union(b.buffer(.01,join_style='mitre'))
    return g if g.geom_type=='Polygon' else max(g.geoms,key=lambda t:t.area) if force else None
def mitre(p,r): return p.buffer(r,join_style='mitre',mitre_limit=3.)
def mine(T,M,deep=2.6):   # along the outline the scan often shows the wall of the taller house next door (its cells hold the highest point, and outlines are good to half a metre or so): there the height a little further in counts
    d,(oj,oi)=distance_transform_edt(M,return_indices=True); core=M&(d*R>deep)
    if core.sum()<30: core=M&(d*R>1.6)
    if core.sum()<12: return T
    ij=tuple(distance_transform_edt(~core,return_distances=False,return_indices=True)); inner=median_filter(T,3)[ij]; jj,ii=np.nonzero(M&~core); a,b=oj[jj,ii]-jj,oi[jj,ii]-ii; L=np.maximum(np.hypot(a,b),1e-6); far=np.zeros(len(jj))
    for k in (1.,2.,3.): far=np.maximum(far,T[np.clip(np.round(oj[jj,ii]+a/L*k).astype(int),0,T.shape[0]-1),np.clip(np.round(oi[jj,ii]+b/L*k).astype(int),0,T.shape[1]-1)])
    t=T[jj,ii]; n=inner[jj,ii]; hit=(t-n>2)&(far>=t-np.maximum(3,.08*t)); T=T.copy(); T[jj[hit],ii[hit]]=n[hit]; return T
def sample(P,an,c,tanks=True):
    Q=affinity.rotate(P,-an,origin=c); x0,z0,x1,z1=Q.bounds; x0-=1.5;z0-=1.5;x1+=1.5;z1+=1.5; w,h=int((x1-x0)/R)+1,int((z1-z0)/R)+1
    if w*h>1500000: return None
    xx,zz=np.meshgrid(x0+(np.arange(w)+.5)*R,z0+(np.arange(h)+.5)*R); A=math.radians(an); gx=c.x+(xx-c.x)*math.cos(A)-(zz-c.y)*math.sin(A); gz=c.y+(xx-c.x)*math.sin(A)+(zz-c.y)*math.cos(A); i=np.floor((gx-X0)/R).astype(int); j=np.floor((gz-Z0)/R).astype(int)
    if i.min()<0 or j.min()<0 or i.max()>=W or j.max()>=H: return None
    j0,i0=j.min(),i.min(); T=np.asarray(TOP[j0:j.max()+1,i0:i.max()+1])[j-j0,i-i0].astype(np.float32); bad=T==-32768; T/=50
    if LEAF:
        f=lambda A:np.asarray(A[j0:j.max()+1,i0:i.max()+1])[j-j0,i-i0].astype(np.float32); lo=f(LOW)/50; g=uniform_filter(f(SOFT)/255,5); m=(g>.45)&(T-lo>2)&(T<24)&~bad; T=np.where(m,lo,T)
    if tanks:
        b=P.bounds; q=TK[(TK[:,0]>b[0])&(TK[:,0]<b[2])&(TK[:,1]>b[1])&(TK[:,1]<b[3])]
        for t in q: bad|=(gx-t[0])**2+(gz-t[1])**2<(t[4]+.6)**2
    if bad.all(): return None
    if bad.any(): T=T[tuple(distance_transform_edt(bad,return_distances=False,return_indices=True))]
    M=shapely.contains_xy(Q,xx,zz)
    if M.sum()<20: return None
    T=mine(T,M)
    F=T[tuple(distance_transform_edt(~M,return_distances=False,return_indices=True))]; F=grey_opening(F,(5,5)); F=grey_closing(F,(3,3)); F=median_filter(F,5); return Q,xx,zz,M,T,F,x0,z0
def steps(F,M,most,least=5):   # where the roof jumps along a column: [(place in cells, how long * how high)]
    G=np.zeros_like(F); G[:,1:-1]=np.abs(F[:,2:]-F[:,:-2]); near=distance_transform_edt(M)>1.5; G[~near]=0; n=np.zeros_like(G,bool)
    n[:,1:]|=G[:,:-1]>G[:,1:]; n[:,:-1]|=G[:,1:]>G[:,:-1]+1e-6
    E=(G>1.5)&~n; E3=E.copy(); E3[:,1:]|=E[:,:-1]; E3[:,:-1]|=E[:,1:]; E3=grey_closing(E3.astype(np.uint8),(5,1))>0; L,k=label(E3); out=[]
    for i,s in enumerate(find_objects(L),1):
        if s is None or s[0].stop-s[0].start<least: continue
        m=(L[s]==i)&E[s]; jj,ii=np.nonzero(m)
        if len(jj)<least: continue
        J_=jj+s[0].start; I_=ii+s[1].start; g=np.minimum(G[J_,I_],14); d1=np.abs(F[J_,I_]-F[J_,I_-1])+1e-3; d2=np.abs(F[J_,I_+1]-F[J_,I_])+1e-3; at=(d1*I_+d2*(I_+1))/(d1+d2)+.4*np.sign(F[J_,I_+1]-F[J_,I_-1]); w=m.shape[1]; hc=np.bincount(ii,minlength=w).astype(float); hg=np.bincount(ii,weights=g,minlength=w); hp=np.bincount(ii,weights=g*at,minlength=w)   # (where between two cells it jumps; the higher side shows a little too wide)
        while True:   # its columns: the fullest first, with what lies beside it
            q=np.convolve(hc,[.7,1,.7],'same'); c=int(np.argmax(q)); lo,hi=max(0,c-1),min(w,c+2)
            if hc[lo:hi].sum()<least: break
            out.append((float(hp[lo:hi].sum()/max(hg[lo:hi].sum(),1e-9)),float(hg[lo:hi].sum()))); hc[lo:hi]=0; hg[lo:hi]=0
    out.sort(key=lambda t:-t[1]); keep=[]
    for p,w in out:
        near=[t for t in keep if abs(t[0]-p)<1.6]
        if near: near[0][1]+=w; continue
        keep.append([p,w])
        if len(keep)>=most: break
    return keep
def tiers(P,full=False):
    P=shapely.make_valid(P); P=max(P.geoms,key=lambda g:g.area) if P.geom_type!='Polygon' else P; P=P.simplify(.05); c=P.centroid; fr=frames(P); an=fr[0]; q=sample(P,an,c)
    if q is None: return None
    Q,xx,zz,M,T,F,x0,z0=q; tall=float(np.percentile(F[M],90)); lam=5+.035*tall; least=7+.06*tall; fr+=slants(F,M,fr,an)[:4-len(fr)]; ext=max(Q.bounds[2]-Q.bounds[0],Q.bounds[3]-Q.bounds[1])*2; cx,cz=c.x,c.y; Lx=[]   # lines as (nx, nz, c): nx*x+nz*z=c in the main frame
    for t,a in enumerate(fr):
        q2=(Q,xx,zz,M,T,F,x0,z0) if t==0 else sample(P,a,c)
        if q2 is None: continue
        _,_,_,M2,_,F2,u0,v0=q2; th=math.radians(a-an)
        for f,mm,o0,vert in ((F2,M2,u0,True),(F2.T,M2.T,v0,False)):
            for p,w in steps(f,mm,30 if t==0 else 9,5 if t==0 else 10):
                p=o0+p*R; nx,nz=(math.cos(th),math.sin(th)) if vert else (-math.sin(th),math.cos(th)); Lx.append((nx,nz,p-(cx if vert else cz)+nx*cx+nz*cz,w))
    # those a hand away from a wall of the footprint are that wall
    code=np.zeros(xx.shape,np.int64); segs=[]
    for n,(nx,nz,cc,w) in enumerate(Lx[:62]): code|=((nx*xx+nz*zz)>cc).astype(np.int64)<<n; px,pz=cx+nx*(cc-nx*cx-nz*cz),cz+nz*(cc-nx*cx-nz*cz); segs.append(sg.LineString([(px-nz*ext,pz+nx*ext),(px+nz*ext,pz-nx*ext)]))
    if not segs: h=level(F,M); return pack([[h,Q]],T,F,M,xx,zz,Q,an,c,full)
    u,inv=np.unique(code[M],return_inverse=True); lab=np.full(M.shape,-1,np.int64); lab[M]=inv
    if len(u)>1400: return None
    par=merge(lab,F.astype(np.float64),len(u),lam,least); reg=dict(zip(u.tolist(),par.tolist())); big=Q.buffer(1.); G=so.unary_union([Q.boundary]+[s.intersection(big) for s in segs]); parts={}; miss=[]
    for g in so.polygonize(G):
        p=g.representative_point()
        if not Q.contains(p): continue
        k=0
        for n,(nx,nz,cc,w) in enumerate(Lx[:62]): k|=int(nx*p.x+nz*p.y>cc)<<n
        if k in reg: parts.setdefault(reg[k],[]).append(g)
        else: miss.append(g)
    for g in miss:
        d,k=min((q.distance(g),k) for k,l in parts.items() for q in l[:40]); parts[k].append(g)
    out=[]
    for k,l in parts.items():
        g=so.unary_union(l)
        for q in getattr(g,'geoms',[g]):
            if q.geom_type=='Polygon' and q.area>.2: m=shapely.contains_xy(q,xx,zz)&M; out.append([level(F,m) if m.sum()>5 else None,q])
    good=lambda q: q.area>=least*.55 and not q.buffer(-.45).is_empty; done=False   # slivers go to the neighbour with the longest wall between them
    while not done:
        done=True; out.sort(key=lambda t:t[1].area)
        for n,(h,q) in enumerate(out):
            if len(out)>1 and (h is None or not good(q)):
                b=[(q.buffer(.08).intersection(o[1]).area,m) for m,o in enumerate(out) if m!=n]; v,m=max(b)
                if v<=0: continue
                g=join(out[m][1],q); out[m][1]=g; out.pop(n); done=False; break
    out=[o for o in out if o[0] is not None]; gap=Q.difference(so.unary_union([q for _,q in out])) if out else Q     # nothing may be left open
    for g in getattr(gap,'geoms',[gap]):
        if g.geom_type!='Polygon' or g.area<.05 or not out: continue
        v,m=max((g.buffer(.08).intersection(o[1]).area,m) for m,o in enumerate(out)); u_=join(out[m][1],g,False)
        if u_ is not None: out[m][1]=u_
    done=False   # level neighbours are one
    while not done:
        done=True
        for a_ in range(len(out)):
            for b_ in range(a_+1,len(out)):
                if out[a_][0] is not None and out[b_][0] is not None and abs(out[a_][0]-out[b_][0])<max(.8,.008*tall) and out[a_][1].buffer(.05).intersection(out[b_][1]).area>.12:
                    g=join(out[a_][1],out[b_][1],False)
                    if g is None: continue
                    if g.geom_type!='Polygon': continue
                    m=shapely.contains_xy(g,xx,zz)&M; out[a_]=[level(F,m),g]; out.pop(b_); done=False; break
            if not done: break
    return pack([o for o in out if o[0] is not None],T,F,M,xx,zz,Q,an,c,full)
def level(F,m):   # a roof's own level: the middle of where most of it lies closest
    hs=np.sort(F[m]); k=max(3,int(len(hs)*.4)); t=int(np.argmin(hs[k-1:]-hs[:len(hs)-k+1])) if len(hs)>k else 0; return float(np.median(hs[t:t+k]))
def pack(out,T,F,M,xx,zz,Q,an,c,full):
    E=np.zeros(F.shape,np.float32); res=[]; f=lambda r:[[round(float(a),2),round(float(b),2)] for a,b in np.array(r.coords)[:-1]]
    for h,q in out: E[shapely.contains_xy(q,xx,zz)]=h; g=affinity.rotate(q.simplify(.03),an,origin=c); res.append([round(h,2),f(g.exterior),[f(r) for r in g.interiors if sg.Polygon(r).area>1.5]])
    inner=shapely.contains_xy(mitre(Q,-.8),xx,zz)&M; d=np.abs(E-F)[inner]; m=float((d>1.5).mean()) if len(d) else 1.; res.sort(key=lambda t:-t[0]); return (res,m,xx,zz,T,M,E,F) if full else (res,m)
def one(o):
    global LEAF; LEAF=len(o)>2
    try: q=tiers(o[1])
    except Exception as e: return o[0],None,str(e)[:80]
    return o[0],q,None
if __name__=='__main__':
    warnings.simplefilter('ignore'); from foot import table; A=table(CITY+'all.pkl'); a=sys.argv[1:]
    if a[0]=='all':
        B=[(o['id'],o['poly']) for o in A if o['poly'].centroid.y>-1140 and o['poly'].centroid.y<7180 and -1490<o['poly'].centroid.x<2890]; B=B[:int(a[1])] if len(a)>1 else B; t=time.time(); out={}; bad=0
        with Pool(int(os.environ.get('N',3))) as P:
            for n,(i,q,e) in enumerate(P.imap_unordered(one,B,chunksize=20)):
                if q: out[i]=q
                else: bad+=1; e and bad<20 and print(i,e,flush=True)
                if n%2000==1999: print(n+1,'of',len(B),'%.0f s'%(time.time()-t),'without',bad,flush=True)
        pickle.dump(out,open(D+'mass.pkl','wb')); print('done',len(out),'without',bad)
    elif a[0]=='leafy':
        I=set(json.load(open(D+'leafy.json'))); out=pickle.load(open(D+'mass.pkl','rb')); n=0
        with Pool(3) as P:
            for i,q,e in P.imap_unordered(one,[(o['id'],o['poly'],1) for o in A if o['id'] in I],chunksize=20):
                if q: out[i]=q; n+=1
        pickle.dump(out,open(D+'mass.pkl','wb')); print('done',n,'of',len(I))
    elif a[0]=='draw':
        from PIL import Image,ImageDraw
        o=next(o for o in A if o['poly'].contains(sg.Point(float(a[1]),float(a[2])))); r,q,xx,zz,T,M,E,F=tiers(o['poly'],True); f=max(2,int(620/T.shape[1])); v=lambda t:Image.fromarray((np.clip(t/max(1,np.percentile(T[M],99)),0,1)*255).astype(np.uint8)).resize((t.shape[1]*f,t.shape[0]*f),Image.NEAREST).convert('RGB'); im=Image.new('RGB',(T.shape[1]*f*2+8,T.shape[0]*f)); im.paste(v(np.where(M,T,0)),(0,0)); im.paste(v(np.where(M,E,0)),(T.shape[1]*f+8,0)); im.save(a[3],quality=90); print(o['addr'],o['yr'],o['nf'],'City h',o['h'],'misfit %.2f'%q,len(r),'blocks',sum(len(p) for _,p,_ in r),'corners')
    else:
        for x,z in zip(a[::2],a[1::2]):
            for o in A:
                if o['poly'].contains(sg.Point(float(x),float(z))):
                    t=time.time(); r,q=tiers(o['poly']); print(o['addr'],o['yr'],o['nf'],'City h %.1f'%o['h'],'m2',round(o['poly'].area),'misfit %.2f'%q,'%.2f s'%(time.time()-t)); [print('   %6.1f m'%h,'%5d m2'%sg.Polygon(p,g).area,len(p),'corners') for h,p,g in r]
