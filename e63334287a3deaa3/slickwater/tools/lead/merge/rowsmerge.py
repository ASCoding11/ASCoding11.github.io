import subprocess,re,json
F='e63334287a3deaa3/slickwater/js/city/landmarks/chelsearows.js'; B='2a833b557cc02a45d8030b8fbc49bdd575ae005a'
g=lambda r: subprocess.run(['git','show',r+':'+F],capture_output=True,text=True,check=True).stdout
def parse(s):
    a=s.index('RP.Villages.CHELSEA = ')+len('RP.Villages.CHELSEA = '); b=s.index('];',a)+1; return s[:a],json.loads(s[a:b]),s[b:]
base,ours,theirs=(parse(g(r)) for r in (B,'HEAD','origin/claude/gb-lowereast'))
names=lambda p:{(h[0],h[1],h[2]) for r in p[1] for h in r}
gone=names(base)-names(ours); new=names(ours)-names(base); print('gone',gone,'new',new); print('theirs gone',names(base)-names(theirs),'new',names(theirs)-names(base))
