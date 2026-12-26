import os
import sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from front import *
from concurrent.futures import ProcessPoolExecutor
def wall(o,s,y,l,H):
    m=(s>.4)&(s<l-.4)&(y>3.5)&(y<H-1)&(abs(o)<.9)
    if m.sum()<12: return 0.
    h,_=np.histogram(o[m],np.arange(-.9,.95,.1)); h=np.convolve(h,[1,1,1],'same'); k=np.where(h>=.45*h.max())[0][0]; return -.9+.1*(k+.5)
def one(r):
    F=[]
    for e in r['E']:
        try:
            l,s,o,y=grid(e,r['H']); o=-o; m=(s>0)&(s<l); w=wall(o,s,y,l,r['H']); q=o-w; H=r['H']; n=int(l/.5); f=dict(l=round(l,1),w=round(w,2),n=int((m&(abs(q)<.3)&(y>3)).sum()))
            st=[]; 
            for i in range(n):
                g=(s>=i*.5)&(s<i*.5+.5)&(y>.45)&(y<3); a=y[g&(q>.45)&(q<1.3)]; b=y[g&(q>1.3)&(q<2.4)]; st.append((len(a),float(np.median(a)) if len(a) else 0,len(b),float(np.median(b)) if len(b) else 0))
            f['st']=[[a,round(b,1),c,round(d,1)] for a,b,c,d in st]
            es=[]
            for i in range(n):
                g=(s>=i*.5)&(s<i*.5+.5)&(q>.35)&(q<1.5)&(y>4)&(y<H-1.4); es.append([int(g.sum()),len(set(((y[g])/3.).astype(int).tolist())),round(float(q[g].std()),2) if g.sum()>2 else 0])
            f['es']=es
            g=m&(y>H-1.5)&(y<H+1.2)&(q>.05)&(q<2); v=np.sort(q[g]); f['co']=[len(v),round(float(np.quantile(v,.9)),2) if len(v)>4 else 0]; F.append(f)
        except Exception as x: F.append(dict(err=repr(x)))
    return [r['x'],r['z'],F]
if __name__=='__main__':
    db=pickle.load(open(S+'n/db.pkl','rb')); R=[dict(x=r['x'],z=r['z'],H=r['H'],E=[e[:4] for e in r['E'][:4]]) for r in db if not r['by'] and r['E'] and r['H']>=6]
    with ProcessPoolExecutor(2) as ex: O=list(ex.map(one,R,chunksize=6))
    json.dump(O,open(S+'n/fronts.json','w')); print(len(O),sum('err' in f for o in O for f in o[2]))
