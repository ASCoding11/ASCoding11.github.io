"""The fronts of the buildings along a street, for chelsea-street.js (signs and things that stand before the city's own buildings).
python3 -B chelsea-fronts.py x0 z0 x1 z1 half   the street's middle line and how far out to look: side, from, to, metres from the middle, height, building"""
import sys,numpy as np
sys.path[:0]=[__import__('os').path.dirname(__import__('os').path.abspath(__file__))]; from tile import bld
x0,z0,x1,z1,half=map(float,sys.argv[1:6]); a=np.array([x0,z0]); d=np.array([x1,z1])-a; L=np.hypot(*d); d/=L; n=np.array([-d[1],d[0]])
R={}
for q in bld((x0+x1)/2,(z0+z1)/2,L/2+60):
    for w,y in zip(q[2],q[3]):
        if y[0]>1: continue
        p,r=w[:2]-a,w[2:4]-a; s0,s1=sorted((p@d,r@d)); o0,o1=p@n,r@n
        if abs(o0-o1)>.12*(s1-s0)+.3 or s1-s0<1.5 or s1<0 or s0>L or not 4<abs(o0)<half: continue
        k=(int(np.sign(o0)),q[7]); R.setdefault(k,[]).append((s0,s1,abs((o0+o1)/2),y[1]))
out=[]
for k,v in R.items():
    m=min(t[2] for t in v); v=[t for t in v if t[2]<m+1.2]; out.append((k[0],round(min(t[0] for t in v),1),round(max(t[1] for t in v),1),round(m,1),round(float(v[0][3]),1),k[1]))
for o in sorted(out): print(*o[:5],o[5])
