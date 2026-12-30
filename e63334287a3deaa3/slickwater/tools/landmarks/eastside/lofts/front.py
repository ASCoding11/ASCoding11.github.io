import os
# what stands out from a house front, from the scan of 2017: stoop (where, how high), fire stairs (where), cornice (how far)
import sys,pickle,json; G=os.getcwd()+'/'; S=os.environ['WORK']+'/'
sys.path[:0]=[G+'tools/photos',G+'tools/landmarks']; sys.dont_write_bytecode=True
import numpy as np, scan
def grid(e,H):
    a=np.array(e[:2]);b=np.array(e[2:4]);l=np.hypot(*(b-a));u=(b-a)/l;n=np.array([u[1],-u[0]])   # a left end from the street
    P=scan.points(min(a[0],b[0])-5,min(a[1],b[1])-5,max(a[0],b[0])+5,max(a[1],b[1])+5); d=P[:,[0,2]]-a; s=d@u; o=d@n
    return l,s,o,P[:,1]
def fix(o,s,y,l,H):   # where the wall really is: the densest plane near 0
    m=(s>.5)&(s<l-.5)&(y>4)&(y<H-1.5)&(abs(o)<1.2); 
    if m.sum()<15: return 0
    h,_=np.histogram(o[m],np.arange(-1.2,1.25,.1)); h=np.convolve(h,[1,1,1],'same'); return -1.2+.1*(h.argmax()+.5)
if __name__=='__main__':
    db=pickle.load(open(S+'n/db.pkl','rb')); W=sys.argv[1]
    for r in db:
        if r['by'] or not r['addr'].upper().startswith(tuple(W.split(','))): continue
        for e in r['E'][:1]:
            for sg in (1,-1):
                l,s,o,y=grid(e,r['H']); o=o*sg; m=(s>0)&(s<l)
                if sg==1 and ((o>4)&m).sum()<((o<-4)&m).sum()*0: continue
                w=fix(o,s,y,l,r['H']); q=o-w
                lo=[int(((q>.5)&(q<2.2)&(y>.7)&(y<2.6)&(s>i)&(s<i+1)).sum()) for i in range(int(l))]; up=[int(((q>.35)&(q<1.4)&(y>4)&(y<r['H']-1.5)&(s>i)&(s<i+1)).sum()) for i in range(int(l))]
                print(r['addr'],r['cls'],'H',r['H'],'sg',sg,'wall',round(w,2),'stoop',lo,'esc',up)
