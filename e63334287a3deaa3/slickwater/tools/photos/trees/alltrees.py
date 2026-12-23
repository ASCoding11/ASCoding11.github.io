# 7. the list of real trees: crowns of the scan that are still green, counted street trees too small for the scan, trees of the parks' maps that stand on their own, new ones on the sidewalks -> lidar/trees.npy
#    (x, z, height, radius, kind, trunk, from: 0 counted and scanned, 1 scanned, 2 counted, 3 a park's map, 4 young). Then tools/city/treesbin.py
import os, sys; WORK = os.environ.get('WORK', '/tmp/scan') + '/'; HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.join(HERE, '..', '..', '..', ''); sys.path[:0] = [HERE]
from crowns import *; from scipy.spatial import cKDTree; from scipy.ndimage import distance_transform_edt
G=GAME
KINDS=['plane','locust','pear','oak','ginkgo','cherry','elm']; KH=[17,13.5,11,16,14,7,21]; KR=[.33,.21,.17,.27,.2,.15,.4]
def cen(kind,d): k=int(kind); return KH[k]*min(1.28,max(.34,.36+.64*(max(d,.07)/(KR[k]*1.9))**.75))
VN=np.load(S+'trees/vegn.npy',mmap_mode='r'); CN=np.load(S+'trees/cntn.npy',mmap_mode='r')
def green(x,z,r,f=np.mean):
    j,i=int((z-Z0)/R),int((x-X0)/R); q=max(1,int(r/R)); a=VN[max(0,j-q):j+q+1,max(0,i-q):i+q+1]; c=CN[max(0,j-q):j+q+1,max(0,i-q):i+q+1]; m=c>0; return (float(f(a[m]))/255 if m.any() else -1.),float(c.mean()) if c.size else 0.
def build(J0=0,J1=H,I0=0,I1=W):
    A=[];L=[];B=1500
    for j in range(J0,J1,B):
        a,g,*_=run(j,min(J1,j+B),I0,I1); A+=list(a) if len(a) else []; L+=[t for t in g if Z0+j*R<=t[1]<Z0+min(J1,j+B)*R]
    A=np.array(A); print(len(A),'crowns in the scan,',int((A[:,7]==0).sum()),'of them counted street trees;',len(L),'counted ones without a crown',flush=True)
    al=[]
    for a in A: v,c=green(a[0],a[1],max(1.,a[3]*.55)); al.append(v<0 or v>.36 or c<.5)
    al=np.array(al); print('gone since',int((~al).sum())); out=[list(a[:4])+[a[4],a[5],int(a[7])] for a in A[al]]; dead=A[~al]
    T=cKDTree(np.array(out)[:,:2]); add=[]
    for t in L:
        v,c=green(t[0],t[1],1.0,np.max)
        if v>.8 and T.query(t[:2])[0]>2.2 and np.hypot(*(dead[:,:2]-t[:2]).T).min()>1.5: d=min(.2,t[3]); add.append([t[0],t[1],min(8.,cen(t[2],d)),1.2+d*5,t[2],t[3],2])
    print('counted, small, green',len(add)); n2=len(add); out+=add
    # what the maps of the parks know and the scan didn't see (planted since)
    pk=[]
    for f in sorted(glob.glob(G+'assets/parks/*.json')):
        j=json.load(open(f))
        if isinstance(j,dict) and 't' in j: pk+=[[j['b'][0]+t[1]/100,j['b'][1]+t[2]/100,t[3]/10,KINDS.index(t[0]) if t[0] in KINDS else 0,f] for t in j['t']]
    pk=[p for p in pk if X0+(I0+4)*R<p[0]<X0+(I1-4)*R and Z0+(J0+4)*R<p[1]<Z0+(J1-4)*R]; O=np.array(out); T=cKDTree(O[:,:2]); P=cKDTree([p[:2] for p in pk]) if pk else None; add=[]; near=under=0; TOP=np.load(D+'top.npy',mmap_mode='r')
    for p in pk:
        d,i=T.query(p[:2]); r=O[i,3]
        if d<max(2.4,r*.62): near+=1; continue
        if any(math.hypot(p[0]-O[q,0],p[1]-O[q,1])<O[q,3]+1.4 for q in T.query_ball_point(p[:2],11)): under+=1; continue     # (a made-up place among real ones)
        if TOP[int((p[1]-Z0)/R),int((p[0]-X0)/R)]>200: under+=1; continue
        v,c=green(p[0],p[1],1.2)
        if v>.72: add.append([p[0],p[1],min(p[2],9.),min(3.,p[2]*.24),p[3],0,3])
    print('trees of the parks\' maps',len(pk),'with a crown of the scan',near,'between or under real ones',under,'green, on their own',len(add)); out+=add
    # their kinds
    k=0
    for o in out:
        if o[4]<0 and P is not None:
            d,i=P.query(o[:2])
            if d<max(3.5,o[3]*.9): o[4]=pk[i][3]; k+=1
    print('kinds from the maps',k)
    # young ones on the sidewalks nobody has counted
    j0,j1,i0,i1=J0,J1,I0,I1; n3=0; O=np.array(out); T=cKDTree(O[:,:2])
    for j in range(J0,J1,B):
        e=min(J1,j+B); a0,a1=max(0,j-20),min(H,e+20); v=np.asarray(VN[a0:a1,I0:I1]).astype(np.float32)/255; c=np.asarray(CN[a0:a1,I0:I1]); t=np.asarray(np.load(D+'top.npy',mmap_mode='r')[a0:a1,I0:I1]).astype(np.float32)/50; zz=(np.arange(a0,a1)*R+Z0+R/2-GZ).astype(int).clip(0,GH-1); xx=(np.arange(I0,I1)*R+X0+R/2-GX).astype(int).clip(0,GW-1); k_=KG[np.ix_(zz,xx)]
        road=distance_transform_edt(~((k_==0)|(k_==2)))*R; blg=maximum_filter(k_==254,7); m=(uniform_filter(v,3)>.8)&(c>=3)&(k_==1)&~blg&(road<3.6)&(t<2.4); vs=gaussian_filter(np.where(m,v,0),1.2); lab,n=label(m); ar=np.bincount(lab.ravel())
        for y,x in peaks(np.where(m,vs*10,0),m,1.6,0.,1.6):
            z_,x_=Z0+(a0+y+.5)*R,X0+(I0+x+.5)*R; a=ar[lab[y,x]]*R*R
            if not(Z0+j*R<=z_<Z0+e*R) or a<3 or a>90 or any(math.hypot(x_-O[q,0],z_-O[q,1])<max(3.2,O[q,3]+1.6) for q in T.query_ball_point((x_,z_),9)): continue
            out.append([x_,z_,5.2,min(1.9,max(1.1,math.sqrt(min(a,12)/math.pi))),-1,0,4]); n3+=1
    print('young ones on sidewalks',n3)
    # kinds for the rest: by their shape and where they stand (back yards: the tree of heaven, whose feathered leaves the locust has; estates and lawns: planes and oaks)
    rng=np.random.default_rng(5); cnt=[0,0,0]
    for o in out:
        if o[4]>=0: continue
        h,r=o[2],o[3]; w=r/h; c=int(KG[min(GH-1,max(0,int(o[1]-GZ))),min(GW-1,max(0,int(o[0]-GX)))]); yard=c in (3,254); lawn=c in (4,5,13); cnt[0 if yard else 1 if lawn else 2]+=1
        #        plane locust pear oak ginkgo cherry elm
        if h>17: p=[.24,.42,0,.18,.04,0,.12 if r>4 else 0] if yard else [.6,.04,0,.26,.02,0,.12 if r>4 else 0]
        elif h>10: p=[.12,.46,.06,.16,.12 if w<.3 else .04,.02,.04] if yard else [.44,.2,.03,.24,.08 if w<.3 else .02,.01,.04] if lawn else [.3,.3 if w>.3 else .14,.06,.2,.16 if w<.3 else .04,0,.02]
        elif h>6.5: p=[.04,.38,.16,.12,.1,.2 if w>.3 else .08,0] if yard else [.14,.26,.14,.2,.06,.2 if w>.3 else .06,0] if lawn else [.12,.3,.2,.18,.1,.1 if w>.3 else .03,0]
        else: p=[.02,.24,.22,.08,.08,.36,0]
        p=np.array(p); o[4]=int(rng.choice(7,p=p/p.sum()))
    print('kinds by shape: in yards',cnt[0],'on lawns',cnt[1],'elsewhere',cnt[2])
    return np.array(out,float),dead
if __name__=='__main__':
    O,dead=build(); np.save(D+'trees.npy',O); np.save(D+'dead.npy',dead); print(len(O),'trees'); print('height',np.percentile(O[:,2],[5,25,50,75,95]).round(1),'radius',np.percentile(O[:,3],[5,25,50,75,95]).round(1),'kinds',np.bincount(O[:,4].astype(int)),'from',np.bincount(O[:,6].astype(int)))
