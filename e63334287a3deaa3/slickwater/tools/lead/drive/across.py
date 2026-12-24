# across.py <stretch> s0 s1 step [o0 o1]: the City's ground classes across the drive, with the game's lanes
import sys, json, subprocess, numpy as np, os
sys.path.insert(0,'tools/city'); import drive as D
name,s0,s1,st=sys.argv[1],*map(int,sys.argv[2:5]); o0,o1=(float(v) for v in (sys.argv[5:7] or (-20,20)))
S=os.environ['S']; M=np.load(S+'/drive/%s.npz'%name)['M']; T=D.tang(M); O=np.arange(o0,o1+.01,.5); pts=[]
for s in range(s0,s1+1,st): pts+= [list(map(float,D.place(M,T,s,o))) for o in O]
js="const g=require(process.cwd()+'/tools/yards/ground.js')(process.env.S+'/gcache3');const P=JSON.parse(require('fs').readFileSync(0));console.log(JSON.stringify(P.map(p=>g.at(p[0],p[1]))))"
K=json.loads(subprocess.run(['node','-e',js],input=json.dumps(pts),capture_output=True,text=True,env=dict(os.environ)).stdout); C='.scLgpPm=cdt#oLTb'
R=json.load(open('assets/city/roads.json')); N=np.array(R['N'],float).reshape(-1,4)[:,:2]/10; L=[]
for i,e in enumerate(R['E']):
    if not e[4]==1: continue
    dk=3 if e[3]==3 else 2; P=[N[e[0]]]; x=N[e[0]].copy()
    for a in range(0,len(e[18]),dk): x=x+np.array(e[18][a:a+2])/10; P.append(x)
    P.append(N[e[1]]); P=np.array(P); m=np.array([place for place in P])
    if not ((abs(P-M[(s0+s1)//2]).max(1)<(s1-s0)/2+200).any()): continue
    for o in e[16]+e[17]: L.append((i,P,o/100))
n=len(O)
for q,s in enumerate(range(s0,s1+1,st)):
    row=''.join('B' if k==254 else '~' if k==255 else (C[k] if k<len(C) else '?') for k in K[q*n:q*n+n]); row=list(row); mark=[]
    c=M[s]; t=T[s]
    for i,P,o in L:
        for a,b in zip(P[:-1],P[1:]):
            d=b-a; l=np.hypot(*d); 
            if l<1e-6: continue
            u=d/l; a2=a+np.array([-u[1],u[0]])*o; f0=(a2-c)@t; f1=f0+d@t
            if min(f0,f1)<=0<max(f0,f1): k=-f0/(f1-f0); p=a2+d*k; v=(p-c)@np.array([-t[1],t[0]])
            else: continue
            if o0<=v<=o1: mark.append((round(float(v),1),i)); row[int(round((v-o0)/.5))]='*'
    print('%5d'%s,''.join(row),' '.join('%s:%d'%m for m in sorted(mark)))
