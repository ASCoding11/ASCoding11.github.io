# along.py step off,off,... x,z x,z ... : heights over the sea along a line, at these metres to its right
import sys, numpy as np
sys.path.insert(0,'tools/photos'); import scan
st=float(sys.argv[1]); O=[float(v) for v in sys.argv[2].split(',')]; Q=np.array([[float(v) for v in a.split(',')] for a in sys.argv[3:]])
P=scan.sea(Q[:,0].min()-25,Q[:,1].min()-25,Q[:,0].max()+25,Q[:,1].max()+25); X=P[:,[0,2]]; H=P[:,1]
l=np.r_[0,np.cumsum(np.hypot(*np.diff(Q,axis=0).T))]
print('   s     x      z  '+' '.join('%5.0f'%o for o in O))
for s in np.arange(0,l[-1]+.1,st):
    i=min(len(l)-2,max(0,np.searchsorted(l,s,'right')-1)); u=(Q[i+1]-Q[i])/(l[i+1]-l[i]); c=Q[i]+u*(s-l[i]); n=np.array([-u[1],u[0]]); d=X-c; a=d@u; b=d@n
    print('%4.0f %7.1f %7.1f '%(s,*c)+' '.join('%5.1f'%np.percentile(H[(abs(a)<1)&(abs(b-o)<1)],25) if ((abs(a)<1)&(abs(b-o)<1)).sum()>2 else '    .' for o in O))
