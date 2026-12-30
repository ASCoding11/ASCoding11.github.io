# photos of buildings by address: which house of ours, which material
import sys,re,pickle,json,collections
sys.path.insert(0,'/home/user/ASCoding11.github.io/e63334287a3deaa3/slickwater/tools/photos'); import commons as C
S='/tmp/claude-0/s/401782281153/scratchpad/'; G='/home/user/ASCoding11.github.io/e63334287a3deaa3/slickwater/'
A=pickle.load(open(S+'lk/all.pkl','rb')); L=pickle.load(open(S+'lk/looks.pkl','rb')); M=re.findall(r"^    '([a-z]+):", open(G+'js/city/walls.js').read(), re.M)
OR='FIRST SECOND THIRD FOURTH FIFTH SIXTH SEVENTH EIGHTH NINTH TENTH ELEVENTH TWELFTH'.split()
BY={}
for a in A:
    if a['cz']<-1130 or not a.get('addr') or a['id'] not in L: continue
    k=a['addr'].upper(); k=re.sub(r'\bAVENUE OF THE AMERICAS\b','6 AVENUE',k); BY.setdefault(k,a) if BY.get(k,a)['a']>=a['a'] else BY.__setitem__(k,a)
def norm(s):
    s=s.replace('~',' ').upper(); s=re.sub(r'\bST\.','ST',s); o=[]
    for m in re.finditer(r'\b(\d{1,4})(?:[A-Z])?(?:\s?-\s?\d+)?(?:\s*(?:&|AND)\s*\d+)?\s+(EAST|WEST|E|W)\.?\s+(\d{1,2})(?:ST|ND|RD|TH)?\b',s): o.append('%s %s %s STREET'%(m[1],{'E':'EAST','W':'WEST'}.get(m[2],m[2]),m[3]))
    for m in re.finditer(r'\b(\d{1,4})(?:\s?-\s?\d+)?\s+((?:[A-Z]+\s)+?)(STREET|ST|AVENUE|AVE|AV|PLACE|PL|SQUARE|SQ|ROW|LANE|SLIP)\b(\s+(?:SOUTH|NORTH|WEST|EAST|S|N))?',s):
        n=m[2].strip(); t={'ST':'STREET','AVE':'AVENUE','AV':'AVENUE','PL':'PLACE','SQ':'SQUARE'}.get(m[3],m[3]); q=(m[4] or '').strip(); q={'S':'SOUTH','N':'NORTH'}.get(q,q)
        if n in OR: n=str(OR.index(n)+1)
        o.append((m[1]+' '+n+' '+t+(' '+q if q else '')).strip()); o.append((m[1]+' '+n+' '+t).strip())
    for m in re.finditer(r'\b(\d{1,4})(?:\s?-\s?\d+)?\s+AVENUE\s+([A-D])\b',s): o.append('%s AVENUE %s'%(m[1],m[2]))
    for m in re.finditer(r'\b(\d{1,4})(?:\s?-\s?\d+)?\s+(BROADWAY|BOWERY)\b',s): o.append('%s %s'%(m[1],m[2]))
    for m in re.finditer(r'\b(\d{1,4})(?:\s?-\s?\d+)?\s+(\d{1,2})(?:ST|ND|RD|TH)\s+(?:AVENUE|AVE|AV)\b',s): o.append('%s %s AVENUE'%(m[1],m[2]))
    return o
CAT=[l for l in open(sys.argv[1]).read().split('\n') if l.strip()]
out=[]; seen=set()
for c in CAT:
    p=C.page(S+'wmt',c); n=0
    for i,f in enumerate(p.get('files',[])):
        if f[0] in seen or not f[0].lower().endswith(('.jpg','.jpeg')): continue
        for k in norm(f[0]):
            a=BY.get(k)
            if a: l=L[a['id']]; out.append([f[0],k,a['id'],M[l['mat']],round(a['cx'],1),round(a['cz'],1),round(a['h'],1),a['yr'],a['st']]); seen.add(f[0]); n+=1; break
    print(c,len(p.get('files',[])),n)
json.dump(out,open(S+'brk/names.json','w')); print(len(out),collections.Counter(o[3] for o in out).most_common(40)); print(list(BY)[:5], [k for k in BY if 'AVENUE' in k][:12])
