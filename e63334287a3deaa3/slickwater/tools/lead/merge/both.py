# both.py file... : settles conflict marks by keeping both sides (ours first), each line once
import sys,re
for p in sys.argv[1:]:
    s=open(p,encoding='utf8').read(); n=0
    def f(m):
        global n; a,b=m.group(1),m.group(2); L=a.split('\n'); seen=set(x for x in L if x.strip()); out=a.rstrip('\n')
        rest='\n'.join(x for x in b.split('\n') if not x.strip() or x not in seen).strip('\n')
        return (out+('\n\n' if p.endswith('.md') else '\n')+rest if rest else out)+'\n'
    t=re.sub(r'<<<<<<< [^\n]*\n(.*?)(?:\|\|\|\|\|\|\| [^\n]*\n.*?)?=======\n(.*?)>>>>>>> [^\n]*\n',f,s,flags=re.S); assert '<<<<<<<' not in t; open(p,'w',encoding='utf8').write(t); print(p,'both')
