# lanes, paint and walls of the drive that cross a line z = const between x0 and x1:  at.py z x0 x1
import json,re,sys,numpy as np
z,x0,x1=map(float,sys.argv[1:4]); R=json.load(open('assets/city/roads.json')); N=np.array(R['N'],float).reshape(-1,4)/10
def cross(P):
    out=[]
    for a,b in zip(P[:-1],P[1:]):
        if (a[1]-z)*(b[1]-z)<=0 and a[1]!=b[1]:
            t=(z-a[1])/(b[1]-a[1]); d=b-a; out.append((a[0]+t*d[0], d/np.hypot(*d)))
    return out
for k,e in enumerate(R['E']):
    if e[4]!=1: continue
    st=3 if e[3]==3 else 2; q=np.array(e[18],float).reshape(-1,st)[:,:2]/10 if e[18] else np.zeros((0,2)); a,b=N[e[0],:2],N[e[1],:2]; P=np.vstack([a,a+np.cumsum(q,0),b]) if len(q) else np.vstack([a,b]); s=e[19] if len(e)>19 else 0; P=P[s&1:len(P)-(s>>1)]
    for x,d in cross(P):
        l=['%.1f%s'%(x-d[1]*o/100/ (1 if abs(d[1])>.2 else 1), 'f' if o in e[16] else 'r') for o in e[16]+e[17]]
        if x0-8<x<x1+8: print('edge',k,R['names'][e[2]],'kind',e[3],'middle %.1f'%x,'lanes',l)
t=open('js/city/drivedata.js').read()
for name in ('lines','walls'):
    for l in json.loads('['+re.search(r'D\.%s = \[\n(.*?)\];'%name,t,re.S).group(1)+']'):
        P=np.cumsum(np.array(l[3:],float).reshape(-1,2),0)/100
        for x,d in cross(P):
            if x0<x<x1: print(name,l[0],l[1],'x %.2f'%x)
