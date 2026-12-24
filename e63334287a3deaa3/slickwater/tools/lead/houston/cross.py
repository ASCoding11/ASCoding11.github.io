# heights over the sea across the drive: cross.py s,s,s o0 o1 [step]
import sys, os, numpy as np
sys.path.insert(0,'tools/photos'); sys.path.insert(0,'tools/city')
import scan, drive as D
S=os.environ['S']; M=np.load(S+'/drive/park.npz')['M']; T=D.tang(M)
SS=[int(v) for v in sys.argv[1].split(',')]; o0,o1=float(sys.argv[2]),float(sys.argv[3]); st=float(sys.argv[4]) if len(sys.argv)>4 else 1.
O=np.arange(o0,o1+.01,st); print('    o'+''.join('%5.0f'%o if st>=1 else '%5.1f'%o for o in O))
for s in SS:
    c=M[s]; t=T[s]; n=np.array([-t[1],t[0]]); a=c+n*o0; b=c+n*o1; x0,x1=min(a[0],b[0])-3,max(a[0],b[0])+3; z0,z1=min(a[1],b[1])-3,max(a[1],b[1])+3
    P=scan.sea(x0,z0,x1,z1); X=P[:,0]; H=P[:,1]; Z=P[:,2]; u=(X-c[0])*t[0]+(Z-c[1])*t[1]; v=(X-c[0])*n[0]+(Z-c[1])*n[1]; row=[]
    for o in O:
        m=(abs(u)<1.2)&(abs(v-o)<st/2)
        row.append('%5.1f'%np.percentile(H[m],25) if m.sum()>=3 else '    .')
    print('%5d'%s+''.join(row))
