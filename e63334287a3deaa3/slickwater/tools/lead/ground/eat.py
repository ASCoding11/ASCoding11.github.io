# points of a piece of street: eat.py <edge> <s0> <s1> <step> -> s x z y (metres)
import json,sys,numpy as np
D=json.load(open('/home/user/ASCoding11.github.io/e63334287a3deaa3/slickwater/assets/city/roads.json')); N=np.array(D['N'],float).reshape(-1,4)
def pts(i):
    e=D['E'][i]; dk=e[3]==3; st=3 if dk else 2; a,b=N[e[0]],N[e[1]]; P=[[a[0],a[1],a[2]]]; q=e[18]
    for j in range(0,len(q),st): p=P[-1]; P.append([p[0]+q[j],p[1]+q[j+1],p[2]+(q[j+2] if dk else 0)])
    P.append([b[0],b[1],b[2]]); P=np.array(P)/10; s=np.r_[0,np.cumsum(np.hypot(*np.diff(P[:,:2],axis=0).T))]; return P,s
if __name__=='__main__':
    P,s=pts(int(sys.argv[1])); a,b,c=map(float,sys.argv[2:5])
    for t in np.arange(a,min(b,s[-1])+1e-6,c): print('%7.1f  %8.1f %8.1f  y %.2f'%(t,*[np.interp(t,s,P[:,k]) for k in range(3)]))
    print('length',round(s[-1],1))
