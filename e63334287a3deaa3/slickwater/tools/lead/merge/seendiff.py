# seendiff.py old.bin new.bin: which buildings changed
import sys,gzip,struct,math; sys.path[:0]=['tools/landmarks','tools/city']; import tile
from fixes import FORMS,MATS
def rd(f):
    b=gzip.open(f).read(); i=0; D={}
    while i<len(b):
        x,z,n=struct.unpack_from('<bbI',b,i); i+=6
        if x==127: i+=n; continue
        for k in range(i,i+n,5): no,t,fo,fl=struct.unpack_from('<HBBB',b,k); D[(x,z,no)]=(t,fo,fl)
        i+=n
    return D
a,b=rd(sys.argv[1]),rd(sys.argv[2]); k=[q for q in sorted(set(a)|set(b)) if a.get(q)!=b.get(q)]; print(len(a),len(b),'differ',len(k)); T={}
nm=lambda v: '-' if v is None else '%s %s %d'%(FORMS[v[1]],MATS[v[0]-8] if v[0]>7 else v[0],v[2])
for q in k[:int(sys.argv[3]) if len(sys.argv)>3 else 60]:
    t=T.get(q[:2]) or T.setdefault(q[:2],tile.load(q[0],q[1],bare=True)); x=t['bX'][q[2]]/64.
    print('%.1f,%.1f h %.0f'%(q[0]*256+128+x[0],q[1]*256+128+x[1],t['bH'][q[2]][0]/64.),'|',nm(a.get(q)),'->',nm(b.get(q)))
