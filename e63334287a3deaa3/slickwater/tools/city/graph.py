# the traffic graph: junctions, pieces of street with lanes, lights, and the bridges' decks -> out/roads.json.  python3 -B graph.py
import collections, glob, re
from common import *
import scipy.sparse as sp, scipy.sparse.csgraph as cg
D=pickle.load(open('net.pkl','rb')); E0,ND=D['E'],D['node']; DK=pickle.load(open('decks.pkl','rb')); TL={tuple(t) for t in json.load(open('out/tiles.json'))}
info={}
for f in glob.glob('gt/*.pkl'): info.update(pickle.load(open(f,'rb'))[1])
PARK=lambda p:-268<p[0]<578 and -5262<p[1]<-1150                 # (Central Park alone, Central Park West to Fifth: its drives are for walkers and bikes)
def dists(l): return np.r_[0,np.cumsum(np.hypot(*np.diff(l[:,:2],axis=0).T))]
def point(l,s):
    c=dists(l); s=min(max(s,0),c[-1]); return np.array([np.interp(s,c,l[:,k]) for k in range(l.shape[1])])
def heading(l,end,far=8):
    """unit direction along l away from the given end"""
    L=dists(l)[-1]; a,b=(point(l,0),point(l,min(far,L))) if end==0 else (point(l,L),point(l,max(0,L-far))); d=(b-a)[:2]; return d/max(1e-6,np.hypot(*d))
E=[]
for i,e in enumerate(E0):
    if e['c']!='g' or e['rw'] not in (1,2,3,9,13): continue
    m=point(e['l'],e['L']/2)
    if (int(m[0]//256),int(m[1]//256)) not in TL: continue
    r=info.get(i,{}); w=e['w']; wl,wr=r.get('wl',w/2),r.get('wr',w/2); L=e['L']
    if 'n' in r: n,lw,pl,pr,nf=r['n'],r['lw'],r['pl'],r['pr'],r['nf']; left=wl-pl*r['pw']
    else:
        pl=pr=0; n=max(1,e['n']); w=min(wl+wr,40); 
        if w/n<2.5: n=max(1,int(w//2.7))
        lw=min(w/n,3.6); left=n*lw/2; nf=n if e['dir']==1 else 0 if e['dir']==-1 else (n+1)//2
    if e['dir']==0 and n==1: nr=1; nf=1; lw=min(lw,max(2.6,(wl+wr-(pl+pr)*2.35)/2)); mid=0 if not (pl or pr) else (wr-pr*2.35-(wl-pl*2.35))/2; f,rv=[mid+lw/2],[mid-lw/2]      # one lane shared by both ways
    else:
        nr=n-nf; mid=-(left-nr*lw); f=[mid+(k+.5)*lw for k in range(nf)]; rv=[mid-(k+.5)*lw for k in range(nr)]
    kind='park' if PARK(m) and e['rw']!=2 and 'TRANSVERSE' not in e['name'] else {1:0,2:1,3:0,9:2,13:0}[e['rw']]
    kind={'park':4}.get(kind,kind)
    E.append(dict(a=e['a'],b=e['b'],l=np.column_stack([e['l'],np.zeros(len(e['l']))]),name=e['name'],kind=kind,wl=wl,wr=wr,f=f,r=rv,pk=(1 if pl else 0)|(2 if pr else 0),v=e['sp'],da=r.get('dA',0),db=r.get('dB',0),sa=(r.get('xA') or r.get('dA',0)),sb=(r.get('xB') or r.get('dB',0))))
node=[[float(p[0]),float(p[1]),0.] for p in ND]
# (a stretch of the FDR that the City files as a level below the ground, though it isn't)
def nearnode(p,r=6):
    d=np.hypot(ND[:,0]-p[0],ND[:,1]-p[1]); k=int(d.argmin()); 
    if d[k]<r: return k
    for k in range(len(ND),len(node)):
        if math.hypot(node[k][0]-p[0],node[k][1]-p[1])<r: return k
    node.append([float(p[0]),float(p[1]),0.]); return len(node)-1
for l,a in pickle.load(open('center.w.pkl','rb')):
    if a['full_street_name']=='FRANKLIN D ROOSEVELT DR' and a['trafdir']=='FT' and '4' in (a['from_level_code'],a['to_level_code']):
        n=3; w=11.; E.append(dict(a=nearnode(l[0]),b=nearnode(l[-1]),l=np.column_stack([l,np.zeros(len(l))]),name=a['full_street_name'],kind=1,wl=w/2,wr=w/2,f=[-3.4,0,3.4],r=[],pk=0,v=40,da=0,db=0,sa=0,sb=0))
print('ground pieces',len(E))
# weld: where a street's end that nothing leaves lies within 6 m of a start that nothing reaches, they are one junction
O=collections.Counter(); I_=collections.Counter()
for e in E:
    if e['f']: O[e['a']]+=1; I_[e['b']]+=1
    if e['r']: O[e['b']]+=1; I_[e['a']]+=1
ends=[n for n in I_ if not O[n]]; st=[n for n in O if not I_[n]]; ren={}
for n in ends:
    c=[(math.hypot(node[n][0]-node[m][0],node[n][1]-node[m][1]),m) for m in st if m not in ren.values()]; c=min(c) if c else (99,0)
    if c[0]<6: ren[n]=c[1]
for e in E: e['a']=ren.get(e['a'],e['a']); e['b']=ren.get(e['b'],e['b'])
print('welded',len(ren))
# ---- merge pieces that only continue each other
def degs():
    d=collections.defaultdict(list)
    for i,e in enumerate(E):
        if e: d[e['a']].append(i); d[e['b']].append(i)
    return d
def flip(e): return dict(e,a=e['b'],b=e['a'],l=e['l'][::-1],wl=e['wr'],wr=e['wl'],f=[-x for x in e['r']],r=[-x for x in e['f']],pk=(1 if e['pk']&2 else 0)|(2 if e['pk']&1 else 0),da=e['db'],db=e['da'],sa=e['sb'],sb=e['sa'])
deg=degs(); mg=0
for n in list(deg):
    I=deg[n]
    if len(I)!=2 or I[0]==I[1]: continue
    p,q=E[I[0]],E[I[1]]
    if p['b']!=n: p=flip(p)
    if q['a']!=n: q=flip(q)
    if p['b']!=n or q['a']!=n or p['a']==q['b'] or p['name']!=q['name'] or p['kind']!=q['kind'] or len(p['f'])!=len(q['f']) or len(p['r'])!=len(q['r']) or p['v']!=q['v']: continue
    if abs(p['wl']-q['wl'])>.8 or abs(p['wr']-q['wr'])>.8 or max([abs(x-y) for x,y in zip(p['f']+p['r'],q['f']+q['r'])] or [0])>.8 or p['db']>.1 or q['da']>.1: continue
    if heading(p['l'],1)@heading(q['l'],0)>-.6: continue
    La,Lb=dists(p['l'])[-1],dists(q['l'])[-1]; mix=lambda x,y:(x*La+y*Lb)/(La+Lb)
    m=dict(p,b=q['b'],l=np.vstack([p['l'],q['l'][1:]]),wl=mix(p['wl'],q['wl']),wr=mix(p['wr'],q['wr']),f=[mix(x,y) for x,y in zip(p['f'],q['f'])],r=[mix(x,y) for x,y in zip(p['r'],q['r'])],pk=p['pk'] if La>Lb else q['pk'],db=q['db'],sb=q['sb'])
    i,j=I; E[i]=m; E[j]=None; mg+=1; deg[n]=[]; deg[m['b']]=[i if k==j else k for k in deg[m['b']]]
E=[e for e in E if e]; print('merged',mg,'left',len(E))
# ---- decks: their ends join the ground network (splitting the street they land in when it has no junction there)
def addnode(p): node.append([float(p[0]),float(p[1]),float(p[2]) if len(p)>2 else 0.]); return len(node)-1
def split(i,s):
    e=E[i]; l=e['l']; c=dists(l); k=int(np.searchsorted(c,s)); p=point(l,s); n=addnode(p); E.append(dict(e,a=n,l=np.vstack([p,l[k:]]),da=0,sa=0)); E[i]=dict(e,b=n,l=np.vstack([l[:k],p]),db=0,sb=0); return n
def attach(p,d,way,name):
    """the junction where a deck's end meets the ground. d: direction in which the road goes on, away from the deck; way 1: traffic leaves the deck here, -1: it comes on here, 0 both"""
    best=None
    for i,e in enumerate(E):
        if e['kind'] in (4,5): continue
        l=e['l'][:,:2]; ls=sg.LineString(l); r=ls.distance(sg.Point(p[:2]))
        if r>70: continue
        s=ls.project(sg.Point(p[:2])); L=ls.length; q=np.array(ls.interpolate(s).coords[0]); a=np.array(ls.interpolate(max(0,s-4)).coords[0]); b=np.array(ls.interpolate(min(L,s+4)).coords[0]); t=(b-a)/max(1e-6,np.hypot(*(b-a))); c=float(t@d)
        if way>0: al=max(c if e['f'] else -1,-c if e['r'] else -1)
        elif way<0: al=max(-c if e['f'] else -1,c if e['r'] else -1)      # traffic arrives against d
        else: al=abs(c)
        ahead=float((q-p[:2])@d); cost=r+22*(1-al)+(14 if ahead<-6 else 0)
        if best is None or cost<best[0]: best=(cost,i,s,L,r,al,e['name'])
    if not best: print('  no street for',name); return None
    _,i,s,L,r,al,nm=best; n=E[i]['a'] if s<14 else E[i]['b'] if s>L-14 else split(i,s); q=np.array(node[n]); print('  %-16s way %2d -> %-22s %.0f m off, turn %.2f, node %.0f,%.0f gap %.0f'%(name,way,nm,r,al,q[0],q[1],np.hypot(*(q[:2]-p[:2])))); return n
out=[]; J={}
def NAME(n):
    nm={'Williamsburg Br':'Williamsburg Bridge','Queensboro Br':'Queensboro Bridge','West Side N':'12 Av','West Side S':'12 Av'}.get(n,n); return 'FDR Drive' if nm.startswith('FDR') else 'Park Av' if nm.startswith('Park Av') else 'Pulaski Bridge' if nm.startswith('Pulaski') else nm
for d in DK:
    P=np.asarray(d['p'],float); L=d['L']; f=[o for o,w in d['lanes'] if w>0]; r=[o for o,w in d['lanes'] if w<0]; ends=[]
    for end in (0,1):
        p=P[0] if end==0 else P[-1]; k=(round(p[0]),round(p[1])); q=P[min(3,len(P)-1)] if end==0 else P[-min(4,len(P))]; g=(p-q)[:2]; g/=np.hypot(*g)
        if p[2]>1 or k in J: n=J.get(k)                              # (decks that meet each other in the air)
        else: n=None
        if n is None:
            n=J[k]=addnode(p)
            if p[2]<=1:
                fw,bw=(f,r) if end==1 else ([-o for o in r],[-o for o in f])      # lanes that leave the deck here, lanes that come on, to the right of the way off it
                lk=lambda a,b,P_,Q_,o: E.append(dict(a=a,b=b,l=np.array([P_,Q_]),name='='+NAME(d['name']),kind=2,wl=d['hw'],wr=d['hw'],f=o,r=[],pk=0,v=30,da=0,db=0,sa=0,sb=0))
                m1=attach(p,g,1,d['name']) if fw else None; m2=attach(p,g,-1,d['name']) if bw else None; p0=p*[1,1,0]
                if (m1 is None or m2 is None or m1==m2) and np.hypot(*(np.array(node[m1 if m1 is not None else m2])-p0)[:2])<3: n=J[k]=m1 if m1 is not None else m2
                else:
                    if m1 is not None: lk(n,m1,p0,np.array(node[m1]),fw)
                    if m2 is not None: lk(m2,n,np.array(node[m2]),p0,[-o for o in bw])
        ends.append(n)
    s=dists(P); keep=[0]                                             # thin the points out: within 6 cm in height and 15 cm sideways
    for i in range(1,len(P)-1):
        a=P[keep[-1]]; b=P[i+1]; seg=P[keep[-1]+1:i+1]; t=((seg[:,:2]-a[:2])@(b-a)[:2])/max(1e-6,(b-a)[:2]@(b-a)[:2]); h=a+(b-a)*t[:,None]
        if np.abs(seg[:,2]-h[:,2]).max()>.06 or np.hypot(*(seg[:,:2]-h[:,:2]).T).max()>.15: keep.append(i)
    keep.append(len(P)-1); Q=P[keep]
    nm=NAME(d['name'])
    E.append(dict(a=ends[0],b=ends[1],l=Q,name='='+nm,kind=3,wl=d['hw'],wr=d['hw'],f=f,r=r,pk=0,v=40 if d['style']!='park' else 25,da=0,db=0,sa=0,sb=0,deck=len(out)))
    out.append(dict(name=nm,style=d['style'],rail=d['rail'],hw=round(d['hw'],2)))
# ---- which junctions have lights, and which stop signs
deg=degs(); ctl={}; off={}; cnt=collections.Counter()
for n,I in deg.items():
    arms=[(i,0) for i in I if E[i]['a']==n]+[(i,1) for i in I if E[i]['b']==n]; arms=[(i,k) for i,k in arms if E[i]['kind'] in (0,1,2)]
    if len(arms)<3: continue
    H={(i,k):heading(E[i]['l'],k) for i,k in arms}; wide={(i,k):E[i]['wl']+E[i]['wr'] for i,k in arms}
    main=max(arms,key=lambda a:(wide[a]+(6 if abs(H[a][1])>.94 and wide[a]>11 else 0))); h=H[main]; g={a:(1 if abs(H[a]@h)>.82 else 2) for a in arms}
    if not any(v==2 for v in g.values()): continue
    big=max(wide.values()); hw=any(E[i]['kind']==1 for i,k in arms)
    if big>=11.6 and not (hw and big>=11.6 and not any(E[i]['kind']==0 for i,k in arms)):
        e=E[main[0]]; one=1 if e['f'] and not e['r'] else -1 if e['r'] and not e['f'] else 0; t=-h if main[1]==1 else h; t=t*one                       # which way the main street runs
        off[n]=float((t@np.array(node[n][:2]))/11.2)%90 if one else (round(node[n][1]/320)%2)*20.
        for a in arms: ctl[a]=g[a]
        cnt['lights']+=1
    else:
        for a in arms:
            if g[a]==2 or big<9.5: ctl[a]=3
        cnt['stop']+=1
print(cnt)
# ---- the part of it where every street leads to every other: traffic stays there
for e in E: e['ok']=1
ids=sorted({n for e in E for n in (e['a'],e['b'])}); ix={n:k for k,n in enumerate(ids)}; A,B=[],[]
for e in E:
    if e['kind']==4: continue
    if e['f']: A.append(ix[e['a']]); B.append(ix[e['b']])
    if e['r']: A.append(ix[e['b']]); B.append(ix[e['a']])
nc,lab=cg.connected_components(sp.csr_matrix((np.ones(len(A)),(A,B)),(len(ids),len(ids))),directed=True,connection='strong'); big=collections.Counter(lab).most_common(1)[0]; print('strong parts',nc,'largest',big,'of',len(ids))
for e in E: e['ok']=int(e['kind']!=4 and lab[ix[e['a']]]==big[0] and lab[ix[e['b']]]==big[0])
_,weak=cg.connected_components(sp.csr_matrix((np.ones(2*len(E)),([ix[e['a']] for e in E]+[ix[e['b']] for e in E],[ix[e['b']] for e in E]+[ix[e['a']] for e in E])),(len(ids),len(ids))),directed=False); wb=collections.Counter(weak).most_common(1)[0][0]
for e in E:
    if not e['ok'] and weak[ix[e['a']]]!=wb: e['ok']=-1                 # an island: no way there at all
lost=collections.Counter()
for e in E:
    if e['ok']<1 and e['kind']!=4: lost[e['name']]+=dists(e['l'])[-1]
SC=[(round(node[n][0]),round(node[n][1])) for n in ids if lab[ix[n]]==big[0]]
for q in ((1214,6435),(1239,6384),(4399,3620),(2834,4403)): print(q,sorted(SC,key=lambda p:math.hypot(p[0]-q[0],p[1]-q[1]))[:4])
print('left out km %.1f'%(sum(lost.values())/1000),[(k,round(v)) for k,v in lost.most_common(25)]); print('decks in',[(e['name'],e['ok']) for e in E if e['kind']==3])
# ---- names as the street signs write them
AB={'ST':'St','AVE':'Av','AVENUE':'Av','BLVD':'Blvd','PL':'Pl','RD':'Rd','DR':'Dr','PKWY':'Pkwy','SQ':'Sq','LN':'Ln','TER':'Ter','CT':'Ct','E':'E','W':'W','N':'N','S':'S','FDR':'FDR','PLZ':'Plaza','CIR':'Cir','ALY':'Alley','EXPWY':'Expwy','BQE':'BQE','OF':'of','THE':'the','AND':'and','NB':'','SB':'','EB':'','WB':'','EN':'','ET':'','BRG':'Bridge','XIT':'Exit','MAC':'Mac'}
WH={'FRANKLIN D ROOSEVELT DR':'FDR Drive','AVE OF THE AMERICAS':'6 Av','W END AVE':'West End Av','CENTRAL PARK W':'Central Park West','CENTRAL PARK S':'Central Park South','CENTRAL PARK N':'Central Park North','W BROADWAY':'West Broadway','E BROADWAY':'East Broadway','PARK AVE S':'Park Av South','WEST ST':'West St','HENRY HUDSON PKWY':'Henry Hudson Pkwy','PIKE SLIP':'Pike Slip','MAC DOUGAL ST':'MacDougal St','DELANCEY ST N':'Delancey St','DELANCEY ST S':'Delancey St','SAINT MARKS PL':"St Mark's Pl",'ST MARKS PL':"St Mark's Pl",'MCGUINNESS BLVD':'McGuinness Blvd'}
def pretty(n):
    if n.startswith('='): return n[1:]
    if n in WH: return WH[n]
    if re.match(r'^(FDR|HENRY HUDSON|HUTCH).*(EXIT|ENTRANCE|EN|ET)\b',n): return 'FDR Drive' if n.startswith('FDR') else 'Henry Hudson Pkwy'
    return ' '.join(w for w in (AB.get(t,t.capitalize() if not t[0].isdigit() else t.lower()) for t in n.split()) if w)
names=[]; NI={}
def nid(n):
    n=pretty(n)
    if n not in NI: NI[n]=len(names); names.append(n)
    return NI[n]
used=sorted({n for e in E for n in (e['a'],e['b'])}); RX={n:k for k,n in enumerate(used)}
N=[]; 
for n in used: x,z,y=node[n]; N+=[round(x*10),round(z*10),round(y*10),round(off[n]*10)+1 if n in off else 0]
F=[]
def pack(l,y):
    """the points between the two ends, each as the step from the one before (decimetres)"""
    q=np.round(l[:,:3 if y else 2]*10).astype(int); return np.diff(q,axis=0)[:-1].ravel().tolist()
r1=lambda v:int(round(v*100))
for i,e in enumerate(E):
    l=e['l']; F.append([RX[e['a']],RX[e['b']],nid(e['name']),e['kind'],e['ok'],r1(e['wl']),r1(e['wr']),e['pk'],e['v'],ctl.get((i,0),0),ctl.get((i,1),0),r1(e['da']),r1(e['db']),r1(e['sa']),r1(e['sb']),e.get('deck',-1),[r1(x) for x in e['f']],[r1(x) for x in e['r']],pack(l,e['kind']==3)])
o=json.dumps(dict(v=1,names=names,N=N,E=F,decks=out),separators=(',',':')); open('out/roads.json','w').write(o); import gzip
print('nodes',len(used),'pieces',len(F),'names',len(names),'%.0f kB, %.0f kB packed'%(len(o)/1e3,len(gzip.compress(o.encode(),9))/1e3)); print(names[:60])
