import os
import os; os.environ.update(OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')
import sys,json,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); sys.argv=['x']
import fastscan,fronts,floors
from concurrent.futures import ProcessPoolExecutor
S=os.environ['WORK']+'/n/'
def go(r): return floors.one(r),fronts.one(r)
if __name__=='__main__':
    db=fronts.pickle.load(open(S+'db2.pkl','rb')); R=[dict(x=r['x'],z=r['z'],mat=r['mat'],H=r['H'],E=[e[:4] for e in r['E'][:3]]) for r in db if not r['by'] and r['E'] and r['H']>=6]
    R.sort(key=lambda r:(int(r['x']//80),r['z'])); A=[];B=[];t=time.time()
    with ProcessPoolExecutor(4) as ex:
        for i,(a,b) in enumerate(ex.map(go,R,chunksize=8)):
            A.append(a);B.append(b)
            if i%50==0: print(i,len(R),round(time.time()-t),flush=True)
    json.dump(A,open(S+'floors.json','w')); json.dump(B,open(S+'fronts.json','w')); print('done',len(A))
