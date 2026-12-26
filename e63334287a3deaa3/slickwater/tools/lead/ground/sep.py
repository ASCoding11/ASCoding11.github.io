import sys,numpy as np; sys.path.insert(0,'/tmp/claude-0/s/401782281153/scratchpad/tools')
from eat import pts
a,b=int(sys.argv[1]),int(sys.argv[2]); s0,s1,st=map(float,sys.argv[3:6])
P,s=pts(a); Q,t=pts(b); T=np.arange(0,t[-1],.5); B=np.c_[[np.interp(T,t,Q[:,k]) for k in range(3)]].T
for u in np.arange(s0,s1,st):
    p=[np.interp(u,s,P[:,k]) for k in range(3)]; f=[np.interp(u+.5,s,P[:,k])-np.interp(u-.5,s,P[:,k]) for k in range(2)]; l=np.hypot(*f) or 1; d=np.hypot(B[:,0]-p[0],B[:,1]-p[1]); i=d.argmin(); off=(-(B[i,0]-p[0])*f[1]+(B[i,1]-p[1])*f[0])/l
    print('%6.1f (%.1f %.1f) y %.2f  other at %.1f off %.2f y %.2f'%(u,p[0],p[1],p[2],T[i],off,B[i,2]))
