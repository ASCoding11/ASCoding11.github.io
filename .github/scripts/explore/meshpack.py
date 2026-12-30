# meshpack.py: packs the sculpted figures tightly for the page (clay.py's save uses it, and EX.readMeshes in explore/js/parts.js
# unpacks them). Nothing is rounded off: every corner, normal and lightness comes back exactly as it went in.
#   Only the triangles' order, and which of a triangle's corners is written first, can differ.
# How: instead of listing every triangle's three corners, it walks from each triangle to its neighbour and writes one small code
# for what is found there, and each new corner is written as how far it lands from where its neighbours say it should be.
# Those numbers are small and alike, so they zip well: about a third of the size of a plain list.
# Any change here needs the same change in EX.readMeshes, down to the order the sums are done in.
import gzip,json
import numpy as np

def walk(F):
    """Codes for a list of triangles: the corners in the order they turn up, how far back each far corner is, what each new corner is guessed from, and the triangles by new number."""
    F=np.asarray(F).tolist(); he={}
    for t,(a,b,c) in enumerate(F):
        he.setdefault((a,b),[]).append((t,c)); he.setdefault((b,c),[]).append((t,a)); he.setdefault((c,a),[]).append((t,b))
    done=bytearray(len(F)); new={}; order=[]; guess=[]; codes=bytearray(); far=[]; tris=[]; out=[]; stack=[]
    v0=[];v1=[];op=[];pv=[];nx=[];dead=bytearray()       # the edge of what has been walked so far: rings of edges, each with the corner behind it
    def edge(a,b,o): v0.append(a);v1.append(b);op.append(o);pv.append(-1);nx.append(-1);dead.append(0);return len(v0)-1
    def link(i,j): nx[i]=j;pv[j]=i
    def fresh(old,g): new[old]=len(order); order.append(old); guess.append(g); out.append(-1); return len(order)-1
    left=len(F); at=0
    while left:
        e=-1
        while stack:
            e=stack.pop()
            if not dead[e]: break
            e=-1
        if e<0:                                          # nowhere left to go: start again at the next triangle not yet written
            while done[at]: at+=1
            done[at]=1; left-=1; i,j,k=(fresh(q,None) for q in F[at]); tris.append((i,j,k))
            x=edge(i,j,k);y=edge(j,k,i);w=edge(k,i,j); link(x,y);link(y,w);link(w,x); out[i]=x;out[j]=y;out[k]=w; stack+=[w,y,x]; continue
        a,b,o=v0[e],v1[e],op[e]; hit=next(((t,c) for t,c in he.get((order[b],order[a]),()) if not done[t]),None)
        dead[e]=1
        if not hit: codes.append(4); continue            # 4: nothing beyond this edge
        t,c=hit; done[t]=1; left-=1; p,q=pv[e],nx[e]; w=new.get(c,-1)
        L=w>=0 and not dead[p] and v0[p]==w; R=w>=0 and not dead[q] and v1[q]==w
        if not(L or R):
            if w<0: codes.append(0); w=fresh(c,(a,b,o)); f=-1                # 0: a new corner
            else: codes.append(5); far.append(len(order)-1-w); f=out[w]      # 5: a corner seen before, this many back
            tris.append((b,a,w)); x=edge(a,w,b); y=edge(w,b,a); link(p,x); link(y,q)
            if f>=0 and not dead[f] and v0[f]==w: g=pv[f]; link(x,f); link(g,y)
            else: link(x,y); out[w]=y
            out[a]=x; stack+=[x,y]; continue
        tris.append((b,a,w))
        if L and R and nx[q]==p: codes.append(3); dead[p]=dead[q]=1          # 3: closes the gap
        elif L: codes.append(1); dead[p]=1; x=edge(w,b,a); link(pv[p],x); link(x,q); out[w]=x; stack.append(x)   # 1: joins the edge before
        else: codes.append(2); dead[q]=1; x=edge(a,w,b); link(p,x); link(x,nx[q]); out[a]=x; stack.append(x)     # 2: joins the edge after
    return codes,order,far,guess,np.array(tris,np.int64).reshape(-1,3)

def lean(P,T):
    """Which way each corner faces going by its triangles, as normals are stored (-127 to 127)."""
    a,b,c=P[T[:,0]],P[T[:,1]],P[T[:,2]]; n=np.cross(b-a,c-a); N=np.zeros((len(P),3),np.int64)
    for k in range(3): np.add.at(N,T[:,k],n)
    N=N.astype(np.float64); x,y,z=N.T; d=np.sqrt(x*x+y*y+z*z); d[d==0]=1
    return np.floor(N*127/d[:,None]+0.5).astype(np.int64)

def mesh(P,Q,F):
    """One figure's bytes, and the counts the page needs to read them. P: corners (int16), Q: normals and lightness (int8), F: triangles."""
    P=np.asarray(P).astype(np.int64); Q=np.asarray(Q).astype(np.int64); codes,order,far,guess,T=walk(F); P=P[order]; Q=Q[order]
    G=np.zeros_like(P); G[1:]=P[:-1]; i=np.array([k for k,g in enumerate(guess) if g],np.int64)
    if len(i): g=np.array([g for g in guess if g]); G[i]=P[g[:,0]]+P[g[:,1]]-P[g[:,2]]
    d=(P-G+32768)%65536-32768; d=np.where(d<0,-2*d-1,2*d); planes=[]
    for k in range(3): planes+=[d[:,k]&255,d[:,k]>>8]
    n=Q[:,:3]-lean(P,T); planes+=[n[:,k]&255 for k in range(3)]+[np.diff(Q[:,3],prepend=0)&255]; f=np.array(far,np.int64)
    return bytes(codes)+b''.join(((f>>s)&255).astype(np.uint8).tobytes() for s in (0,8,16))+b''.join(p.astype(np.uint8).tobytes() for p in planes), dict(v=len(order),t=len(T),c=len(codes),f=len(f))

def write(path,items):
    """items: [(name, metres to a step, P, Q, F)]. The file: how long the list is, the list, then each figure's bytes in turn."""
    L=[]; body=[]
    for name,s,P,Q,F in items: b,m=mesh(P,Q,F); L.append(dict(n=name,s=s,**m)); body.append(b)
    j=json.dumps(L,separators=(',',':')).encode(); d=gzip.compress(np.array([len(j)],'<u4').tobytes()+j+b''.join(body),9,mtime=0); open(path,'wb').write(d); print(path,len(d)//1024,'KB')

def save(path,items):
    """items: [(name, metres to a step, P, Q, F, 1 for a plain copy)]. Two files: every figure at its best, and beside it (-lo) the plain copy of each that has one, for the Light setting."""
    best,lo={}, {}
    for *m,plain in items: (lo if plain else best)[m[0]]=m
    names=list(dict.fromkeys(m[0] for m in items)); write(path,[best.get(n) or lo[n] for n in names]); write(path.replace('.bin','-lo.bin'),[lo.get(n) or best[n] for n in names])
