# three-way merge of the street network and its paint: python3 -I roadsmerge.py base ours theirs
import subprocess,json,sys
P='e63334287a3deaa3/slickwater/assets/'; b,o,t=sys.argv[1:4]
raw=lambda r,f: subprocess.run(['git','show',r+':'+P+f],capture_output=True,text=True,check=True).stdout
def dump(d,like):
    s=json.dumps(d,separators=(',',':'),ensure_ascii=False); return s
for f in ('city/roads.json','streets/paint.json'):
    B,O,T=(json.loads(raw(r,f)) for r in (b,o,t)); print(f,'same writing:',dump(O,0)==raw(o,f).rstrip('\n'),dump(T,0)==raw(t,f).rstrip('\n'),type(B).__name__,list(B)[:12] if isinstance(B,dict) else len(B)); n=[0,0]
    def merge(b,o,t,path):
        if o==t or t==b: return o
        if o==b: n[0]+=1; return t
        if isinstance(b,dict) and isinstance(o,dict) and isinstance(t,dict):
            r={}
            for k in list(o)+[k for k in t if k not in o]:
                if k in o and k in t and k in b: r[k]=merge(b[k],o[k],t[k],path+[k])
                elif k in o and k in t: assert o[k]==t[k],path+[k]; r[k]=o[k]
                elif k in o:
                    if k in b: assert o[k]==b[k],('gone in theirs, changed in ours',path+[k]); n[0]+=1
                    else: r[k]=o[k]
                else:
                    if k in b: assert t[k]==b[k],('gone in ours, changed in theirs',path+[k])
                    else: r[k]=t[k]; n[0]+=1
            return r
        if isinstance(b,list) and len(b)==len(o)==len(t) and len(path)<2: return [merge(x,y,z,path+[i]) for i,(x,y,z) in enumerate(zip(b,o,t))]
        n[1]+=1; print('  both changed',path,str(b)[:90],'|',str(o)[:90],'|',str(t)[:90]); return o
    R=merge(B,O,T,[]); print('  taken from theirs',n[0],'both',n[1]); open(P+f,'w').write(dump(R,0)+('\n' if raw(o,f).endswith('\n') else ''))
