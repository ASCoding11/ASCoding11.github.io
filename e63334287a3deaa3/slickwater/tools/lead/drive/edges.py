import sys, json, numpy as np
sys.path.insert(0,'tools/city'); import drive
S='/tmp/claude-0/s/401782281153/scratchpad/drive/'; J=json.load(open('assets/city/roads.json')); N=J['N']; K=['street','highway','ramp','deck','park']
for name in ('park','kips','un'):
    M=np.load(S+name+'.npz')['M']; T=drive.tang(M)
    def so(p):
        i=int(((M-p)**2).sum(1).argmin()); q=np.array(p)-M[i]; return i+(q*T[i]).sum(), -q[0]*T[i][1]+q[1]*T[i][0], np.hypot(*q)
    print('==',name,len(M)); rows=[]; at={}
    for k,e in enumerate(J['E']):
        a=so((N[e[0]*4]/10,N[e[0]*4+1]/10)); b=so((N[e[1]*4]/10,N[e[1]*4+1]/10)); near=lambda q:abs(q[1])<30 and q[2]<31
        if not (near(a) or near(b)): continue
        L=0; x,z=N[e[0]*4],N[e[0]*4+1]; st=3 if e[3]==3 else 2; P=[(x,z)]
        for i in range(0,len(e[18]),st): P.append((P[-1][0]+e[18][i],P[-1][1]+e[18][i+1]))
        P.append((N[e[1]*4],N[e[1]*4+1])); L=np.hypot(*np.diff(np.array(P)/10,axis=0).T).sum(); m=so(np.array(P[len(P)//2])/10) if len(P)>2 else None
        rows.append((min(a[0],b[0]),k,J['names'][e[2]] if e[2]>=0 else '',K[e[3]],e[4],e[0],e[1],a,b,m,L,e[16],e[17],N[e[0]*4+3],N[e[1]*4+3]))
    for r in sorted(rows): print('%5d %-9s %-7s ok%d %5d>%-5d s %6.0f o %6.1f  ->  s %6.0f o %6.1f  mid %s  %4.0fm f%s r%s sig %s%s'%(r[1],r[2][:9],r[3],r[4],r[5],r[6],r[7][0],r[7][1],r[8][0],r[8][1],'%.0f %.1f'%r[9][:2] if r[9] else '-',r[10],r[11],r[12],r[13],r[14]))
