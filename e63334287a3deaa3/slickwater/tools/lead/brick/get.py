import sys,json
sys.path.insert(0,'/home/user/ASCoding11.github.io/e63334287a3deaa3/slickwater/tools/photos'); import commons as C
S='/tmp/claude-0/s/401782281153/scratchpad/'; N=json.load(open(S+'brk/names.json')); want=set('red darkred orangered brownred maroon salmon brown darkbrown paintred paintpink tan buff lightbrown cream ochre brownstone brownlight redsandstone greybrick whitebrick limestone limegrey'.split()); n=0
for o in N:
    if o[3] not in want: continue
    f=C.picture(S+'wmt',[o[0],''],500); n+=1
    if n%20==0: print(n,f,flush=True)
print('done',n)
