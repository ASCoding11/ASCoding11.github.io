# paintrows.py <base> <ours> <theirs> : three-way merge of assets/streets/paint.json row by row (R keyed by edge number; X, F, G whole rows); writes the file, prints what both changed
import subprocess,json,sys
P='e63334287a3deaa3/slickwater/assets/streets/paint.json'; b,o,t=sys.argv[1:4]
raw=lambda r: subprocess.run(['git','show',r+':'+P],capture_output=True,text=True,check=True).stdout
B,O,T=(json.loads(raw(r)) for r in (b,o,t)); print({k:(type(B[k]).__name__,len(B[k]) if hasattr(B[k],'__len__') else B[k]) for k in B}); print('ours',{k:len(O[k]) if hasattr(O[k],'__len__') else O[k] for k in O},'theirs',{k:len(T[k]) if hasattr(T[k],'__len__') else T[k] for k in T})
out={}
for k in O:
    if O[k]==T[k] or T[k]==B[k]: out[k]=O[k]; continue
    if O[k]==B[k]: out[k]=T[k]; print(k,'from theirs'); continue
    if k!='R': print('!! both changed',k); out[k]=O[k]; continue
    kb,ko,kt=({r[0]:r for r in x['R']} for x in (B,O,T)); assert len(ko)==len(O['R']) and len(kt)==len(T['R']) and len(kb)==len(B['R'])
    R=[]; both=[]; n=0; gone=0
    for r in O['R']:
        e=r[0]; x,y=kb.get(e),kt.get(e)
        if y==x or y==r: R.append(r)
        elif r==x:
            if y is None: gone+=1
            else: R.append(y); n+=1
        else: both.append((e,x,r,y)); R.append(r)
    new=[e for e in kt if e not in ko and e not in kb]; away=[e for e in kt if e not in ko and e in kb]
    for e in new: R.append(kt[e])
    ch=[e for e in away if kt[e]!=kb[e]]
    print('R: taken from theirs',n,'gone by theirs',gone,'new by theirs',len(new),'away in ours',len(away),'of them changed by theirs',ch,'BOTH',len(both))
    for e,x,r,y in both: print('  edge',e,'\n   base  ',json.dumps(x)[:330],'\n   ours  ',json.dumps(r)[:330],'\n   theirs',json.dumps(y)[:330])
    order=[r[0] for r in O['R']]; out[k]=R if new==[] and order!=sorted(order) else sorted(R,key=lambda r:r[0]) if order==sorted(order) else R
s=json.dumps(out,separators=(',',':'),ensure_ascii=False)+('\n' if raw(o).endswith('\n') else ''); assert json.dumps(O,separators=(',',':'),ensure_ascii=False)==raw(o).rstrip('\n'); open(P,'w').write(s); print('written',len(s))
