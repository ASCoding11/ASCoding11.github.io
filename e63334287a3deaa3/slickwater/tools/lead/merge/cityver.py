import re,sys
F='/home/user/ASCoding11.github.io/e63334287a3deaa3/slickwater/js/city/city.js'; s=open(F).read()
m=re.search(r'<<<<<<< [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n',s,re.S)
if m:
    o,t=m.group(1),m.group(2); g=lambda x,k:int(re.search(k+r' = (\d+)',x).group(1)); out=o
    for k in ('VERSION','WORK','LOOKS'): out=re.sub(k+r' = \d+','%s = %d'%(k,max(g(o,k),g(t,k))),out)
    z=lambda x:re.sub(r'(VERSION|WORK|LOOKS) = \d+','',x); assert z(o)==z(t),'other differences'
    s=s[:m.start()]+out+s[m.end():]; open(F,'w').write(s); print(out[:120])
