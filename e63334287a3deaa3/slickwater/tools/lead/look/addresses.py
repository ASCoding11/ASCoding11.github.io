# one picture (500 dots wide) per matched building: the one that most likely shows the whole front
import sys,json,re,time,collections
sys.path.insert(0,'/home/user/ASCoding11.github.io/e63334287a3deaa3/slickwater/tools/photos'); import commons as C
S='/tmp/claude-0/s/401782281153/scratchpad/'; M=json.load(open(S+'adr/match.json'))
bad2=re.compile(r"\b(19[0-6]\d|18\d\d|LC-|LCCN|NARA|NYPL|HABS|Wurts|postcard|drawing|print|book|article|advert|map|plan|model|aerial|skyline|looking|corner of|and [A-Z]|td \(|crowd|truck|bus|car|dog|cat|tree|snow|rain|bike|bicycle|parade|protest|march|cafe|restaurant|pizza|deli|cart|vendor|logo|flag|poster|billboard|event|party|show|concert|stage|screen|exhibit|gallery|painting|painted by|theatre program|playbill|ticket|menu|chef|dish|burger|coffee|subway|station|train|street sign|lamp|hydrant|sidewalk|garden|courtyard|backyard|rear|back of)\b",re.I)
def score(q):
    n,cat,d,src,det=q; s=0
    if src=='f': s+=4
    if d==0: s+=3
    if det: s-=6
    if bad2.search(n): s-=3
    if re.search(r'\bjeh\b|Beyond My Ken|facade|façade|front|exterior|full|building|house|apartments',n,re.I): s+=2
    if re.search(r'\b20[0-2]\d\b',n): s+=1
    if re.search(r'001|01\b|\bA\.',n): s+=.3
    return s-len(n)/200
def order(k): return sorted(M[k],key=lambda q:-score(q))
if __name__=='__main__':
    n=int(sys.argv[1]) if len(sys.argv)>1 else 1; done=0; t=time.time(); L=sorted(M,key=lambda k:-len(M[k])); out={}
    for i,k in enumerate(L):
        for q in order(k)[:n]:
            if score(q)<-1: continue
            try: f=C.picture(S+'wmt',[q[0],''],500)
            except SystemExit: print('asked to wait',i,flush=True); time.sleep(600); continue
            except Exception as e: print('!!',q[0][:60],repr(e)[:70],flush=True); time.sleep(3); continue
            if f: out.setdefault(k,[]).append([f,q[0],round(score(q),2)]); done+=1
        if i%100==0: print(i,len(L),done,round(time.time()-t),flush=True); json.dump(out,open(S+'adr/pics.json','w'))
    json.dump(out,open(S+'adr/pics.json','w')); print('DONE',done,round(time.time()-t),flush=True)
