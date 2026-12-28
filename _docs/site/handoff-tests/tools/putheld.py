# putheld.py <worktree> <name...>: puts held patches on a worktree; the row on the list goes by name, and two additions at one place both stay
import subprocess,sys,re,os
S=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); W=sys.argv[1]; ROW={}
for l in open(S+'/held.txt'):
    n,rest=l.rstrip('\n').split('|',1); ROW[n]='| '+rest.strip('|').split('|')[0].strip()
def g(*a): return subprocess.run(['git','-C',W,*a],capture_output=True,text=True)
for n in sys.argv[2:]:
    r=g('apply','--3way','--index','--exclude=_docs/site/test-bugs.md',f'{S}/held/s-{n}.patch')
    for f in g('diff','--name-only','--diff-filter=U').stdout.split():
        p=W+'/'+f; s=open(p).read()
        if not f.startswith('_tests/'): print(n,'CONFLICT in',f); sys.exit(1)
        s=re.sub(r'^<<<<<<< .*\n','',s,flags=re.M); s=re.sub(r'^=======\n','',s,flags=re.M); s=re.sub(r'^>>>>>>> .*\n','',s,flags=re.M); open(p,'w').write(s); print(n,'both kept in',f)
    p=W+'/_docs/site/test-bugs.md'; L=open(p).read().split('\n'); M=[l for l in L if not (l.startswith(ROW[n]+' ') and (n!='karts-late' or 'creditKill' in l))]
    print(n,'rows taken out:',len(L)-len(M)); open(p,'w').write('\n'.join(M)); g('add','-A')
