import sys; sys.path[:0]=['tools/photos','tools/landmarks']
import scan, numpy as np
P=scan.points(-895,1590,-860,1640); x,y,z=P[:,0],P[:,1],P[:,2]
print(P.shape, y.min(), y.max())
for z0 in range(1592,1640,4):
    r=[]
    for x0 in np.arange(-890,-864,2):
        m=(x>=x0)&(x<x0+2)&(z>=z0)&(z<z0+4); r.append('%4.1f'%np.percentile(y[m],70) if m.sum()>5 else '  . ')
    print(z0,' '.join(r))
print('x   ',' '.join('%4d'%v for v in np.arange(-890,-864,2)))
