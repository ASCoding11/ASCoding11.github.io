# joinlists.py <part>: during `git merge --no-commit`, writes js/list.js and tests/tour.json anew from ours (HEAD), theirs and the merge bases, whatever format each has
import subprocess,re,json,sys,difflib
R='/home/user/ASCoding11.github.io'; G='e63334287a3deaa3/slickwater/'; b='origin/claude/gb-'+sys.argv[1]
def git(*a): return subprocess.run(['git','-C',R,*a],capture_output=True).stdout.decode()
bases=git('merge-base','-a','HEAD',b).split()
show=lambda r,f: git('show',r+':'+G+f)
rx=re.compile(r"^(\s+)(\w+): ('([^'\n]*)'|`([^`]*)`)(,?)[^\n]*$",re.M)
def parts(s): return {m[2]:(m[4] if m[4] is not None else m[5]).split() for m in rx.finditer(s)}
P='js/list.js'; o=show('HEAD',P); t=show(b,P); O,T=parts(o),parts(t); Bs=[parts(show(x,P)) for x in bases]
if t.count('<<<<<<<'): print('!! their list.js has conflict marks')
out=o; ch=False
for k in T:
    if k not in O: print('!! new list',k,T[k]); continue
    B=set(f for x in Bs for f in x.get(k,[])); allB=[set(x.get(k,[])) for x in Bs]
    r=[f for f in O[k] if f in T[k] or f not in B or not all(f in x for x in allB)]
    for f in O[k]:
        if f not in r: print(k,'-',f); ch=True
    for i,f in enumerate(T[k]):
        if f in r or f in B: continue
        at=0
        for p in reversed(T[k][:i]):
            if p in r: at=r.index(p)+1; break
        if k=='landmarks' and at==len(r) and r and r[-1]=='city/landmarks/walls': at-=1
        r.insert(at,f); print(k,'+',f); ch=True
    out=re.sub(r"^(\s+%s: `)[^`]*(`)"%k,lambda m:m[1]+'\n'+'\n'.join('      '+f for f in r)+m[2],out,count=1,flags=re.M)
sb=rx.sub('',show(bases[0],P)); st=rx.sub('',t)
if sb!=st and 'one file a line' not in t.replace('One line for each part',''): 
    d='\n'.join(x for x in difflib.unified_diff(sb.split('\n'),st.split('\n'),lineterm='',n=0) if not x.startswith(('---','+++')))
    if d.strip(): print('!! other changes in their list.js:',d[:1500])
open(R+'/'+G+P,'w',encoding='utf8').write(out)
P='tests/tour.json'
def views(s):
    try: return [v for v in json.loads(s) if v.get('at')]
    except Exception as e: print('tour.json read line by line:',str(e)[:80])
    out=[]
    for l in s.split('\n'):
        l=l.strip().rstrip(',')
        if l.startswith('{') and '"at"' in l:
            try: out.append(json.loads(l))
            except Exception: print('!! a view that does not parse:',l[:120])
    return out
key=lambda v:(v['area'],v['name'])
vo=views(show('HEAD',P)); vt=views(show(b,P)); vb=[views(show(x,P)) or [] for x in bases]
if vt is not None:
    B={}
    for x in vb:
        for v in x: B.setdefault(key(v),[]).append(v)
    M={key(v):v for v in vo}; order=[key(v) for v in vo]; Tk={key(v) for v in vt}; n=0
    for v in vt:
        k=key(v)
        if k not in M:
            if k in B: continue            # we took it away
            M[k]=v; order.append(k); n+=1
        elif M[k]!=v and v not in B.get(k,[]): M[k]=v; n+=1
    for k in list(order):
        if k not in Tk and B.get(k) and all(any(key(q)==k for q in x) for x in vb): order.remove(k); print('view away:',k)
    open(R+'/'+G+P,'w',encoding='utf8').write('[\n'+''.join(json.dumps(M[k],ensure_ascii=False,separators=(', ',': '))+',\n' for k in order)+'{"end": "add your views above this line, one a line, each with a comma"}\n]\n'); print('views',len(order),'new or changed',n)
subprocess.run(['git','-C',R,'add',G+'js/list.js',G+'tests/tour.json'])
