import os
import pickle,json; S=os.environ['WORK']+'/n/'
db=pickle.load(open(S+'db2.pkl','rb')); fl={(round(o['x'],1),round(o['z'],1)):o for o in json.load(open(S+'floors.json')) if o and 'err' not in o}; fr={(a[0],a[1]):a[2] for a in json.load(open(S+'fronts.json'))}; sh=json.load(open(S+'edges.shops.json')); out=[]; n=dict(stoop=0,stairs=0,storeys=0,shop=0)
for r,q in zip(db,sh):
    if not r['E']: continue
    if r['by'] and not r['by'].startswith(('ew','rows','block','chloft','loft')): continue
    k=(r['x'],r['z']); o=dict(x=r['x'],z=r['z'],H=r['H'],addr=r['addr'],cls=r['cls'],yr=r['yr'],fl=r['fl'],un=r['un']); f=fl.get(k)
    if f and f.get('best') and f['best'][3]>.5: o['storeys']=f['best']
    if any(s and any(c.split(':')[0] not in ('none','lobby','door','office') for c in s['s']) for s in q): o['shop']=1
    F=[g for g in fr.get(k,[]) if 'err' not in g and g['n']>10]
    if F:
        g=F[0]; st=g['st']; on=[a[0]>=5 and a[1]>.75 and (a[2]<3 or a[3]<a[1]) for a in st]; runs=[]; i=0   # half metres where steps come down
        while i<len(on):
            if on[i]:
                j=i
                while j<len(on) and on[j]: j+=1
                if 2<=j-i<=6: runs.append((sum(st[m][0] for m in range(i,j)),i,j))
                i=j
            else: i+=1
        if runs and not o.get('shop'): _,i,j=max(runs); hs=sorted(st[m][1] for m in range(i,j)); o['stoop']=[round((i+j)/4/g['l'],2),round(min(1.85,hs[len(hs)//2]*1.05),2)]
        es=g['es']; H=r['H']; fls=max(1,int(H/3)-2); hit=[e[0]>=2.2*fls and e[1]>=max(2,fls*.6) and e[2]>.12 for e in es]
        if sum(hit)>=4 and H>11 and (r['cls'][:1] in 'CDSKRH' or H>14.8): o['stairs']=1
        o['cornice']=g['co'][1]
    for a in n: n[a]+=a in o
    out.append(o)
json.dump(out,open(S+'houses.json','w')); print(len(out),n)
