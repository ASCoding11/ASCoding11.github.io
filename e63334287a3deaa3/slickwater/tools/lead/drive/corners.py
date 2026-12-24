# every piece of the drive and the streets that touch it: corners sharper than 12 degrees inside a piece, pieces shorter than 3 m, corners where one roadway goes on into the next. roads.json only
import json, numpy as np, re, sys
R=json.load(open('assets/city/roads.json')); N=np.array(R['N'],float).reshape(-1,4)/10; E=R['E']
own=set(json.loads(re.search(r'D\.own = (\[.*?\])',open('js/city/drivedata.js').read()).group(1)))
old=json.load(open('/tmp/claude-0/s/401782281153/scratchpad/roads_before_drive.json')); O=np.array(old['N'],float).reshape(-1,4)/10; moved={i for i in range(min(len(N),len(O))) if np.hypot(*(N[i,:2]-O[i,:2]))>.05}
def pts(k):
    e=E[k]; a,b=N[e[0],:2],N[e[1],:2]; st=3 if e[3]==3 else 2; q=np.array(e[18],float).reshape(-1,st)[:,:2]/10 if e[18] else np.zeros((0,2)); q=a+np.cumsum(q,0) if len(q) else q; P=np.vstack([a,q,b]); s=e[19] if len(e)>19 else 0; return P[s&1:len(P)-(s>>1)]
def ang(u,v): return np.degrees(np.arctan2(abs(u[0]*v[1]-u[1]*v[0]),u@v))
look=own|{k for k,e in enumerate(E) if e[0] in moved or e[1] in moved}; print(len(own),'own,',len(moved),'nodes moved,',len(look),'pieces looked at')
for k in sorted(look):
    P=pts(k); d=np.diff(P,axis=0); l=np.hypot(*d.T)
    if l.sum()<3: print('short',k,R['names'][E[k][2]],'ok',E[k][4],round(l.sum(),2))
    if (l<.02).any(): print('double point',k,R['names'][E[k][2]],'ok',E[k][4],np.where(l<.02)[0][:4])
    d=d[l>.02]
    for i in range(1,len(d)):
        a=ang(d[i-1],d[i])
        if a>(4 if k in own else 25): print('corner',k,R['names'][E[k][2]],'ok',E[k][4],'kind',E[k][3],'%.0f deg at (%.0f, %.0f)'%(a,*P[i]))
at={}
for k in own:
    if E[k][4]!=1: continue
    P=pts(k); s=E[k][19] if len(E[k])>19 else 0
    at.setdefault(E[k][0],[]).append((k,P[0],P[1]-P[0],1 if E[k][16] else -1,s&1)); at.setdefault(E[k][1],[]).append((k,P[-1],P[-1]-P[-2],1 if E[k][16] else -1,s>>1))
for n,l in at.items():
    for i in range(len(l)):
        for j in range(i):
            if E[l[i][0]][3]==1 and E[l[j][0]][3]==1:
                a=ang(l[i][2]*l[i][3],l[j][2]*l[j][3]) if True else 0; g=np.hypot(*(l[i][1]-l[j][1]))
                a=min(a,180-a)
                if a>2.5 or g>.3: print('joint',l[i][0],l[j][0],'node',n,'%.1f deg, %.2f m apart'%(a,g))
