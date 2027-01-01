import sys, collections
from common import *
from gaps import gaps
from multiprocessing import Pool
FO=sys.argv[1]
def f(c): return c,gaps(FO,c)
if __name__=='__main__':
    import gaps as GG; GG.load(FO)
    cs=open('cells.txt').read().split(); tot=collections.Counter(); worst=[]
    with Pool(4) as p:
        for c,r in p.imap_unordered(f,cs):
            tot['n']+=len(r); tot['>5']+=sum(q[0]>5 for q in r); tot['>15']+=sum(q[0]>15 for q in r); tot['m']+=int(sum(q[0] for q in r)); tot['of']+=int(sum(q[1] for q in r)); worst+=[(q[0],q[1],c)+q[2:7] for q in r if q[0]>12]
    print(dict(tot)); worst.sort(reverse=True)
    for w in worst[:36]: print('%6.1f of %6.1f  cell %s id %s %s h %.0f at %.0f,%.0f'%w)
