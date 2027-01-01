# 3. low houses that trees hang over: there the lowest thing the laser met counts, not the leaves -> lidar/leafy.json; then blocks.py leafy
import os, sys; WORK = os.environ.get('WORK', '/tmp/scan') + '/'; CITY = os.environ.get('CITY', '/tmp/nyc') + '/'; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE]
import pickle,numpy as np,shapely,sys
from scipy.ndimage import uniform_filter
D=WORK+'lidar/'; R=.5; X0,Z0=-1500,-1300
so=np.load(D+'soft.npy',mmap_mode='r'); top=np.load(D+'top.npy',mmap_mode='r'); low=np.load(D+'low.npy',mmap_mode='r'); from foot import table; A=table(CITY+'all.pkl'); out=[]
for o in A:
    P=o['poly']; b=P.bounds
    if not(-1140<o['cz']<7180 and -1490<o['cx']<2890): continue
    i0,i1,j0,j1=int((b[0]-X0)/R)-4,int((b[2]-X0)/R)+5,int((b[1]-Z0)/R)-4,int((b[3]-Z0)/R)+5
    if i0<0 or j0<0 or i1>8800 or j1>17000: continue
    s=np.asarray(so[j0:j1,i0:i1]).astype(np.float32)/255; t=np.asarray(top[j0:j1,i0:i1]).astype(np.float32)/50; l=np.asarray(low[j0:j1,i0:i1]).astype(np.float32)/50
    xx,zz=np.meshgrid(X0+(np.arange(i0,i1)+.5)*R,Z0+(np.arange(j0,j1)+.5)*R); M=shapely.contains_xy(P.buffer(-1),xx,zz)
    if M.sum()<30: continue
    g=uniform_filter(s,5); q=(g>.5)&(t-l>2)&M; out.append((q.sum()/M.sum(),q.sum()*.25,o['addr'],round(o['cx']),round(o['cz']),round(o['h']),o['id']))
out.sort(key=lambda r:-r[1]); print(len(out),'share >.15:',sum(r[0]>.15 for r in out),'>.3:',sum(r[0]>.3 for r in out)); [None for r in out[:12]]; L=[r for r in out if .15<r[0]<.6 and r[5]<25]; print(len(L)); [None for r in L[20:60:3]]

import json; json.dump([r[6] for r in out if r[0]>.05 and r[5]<30],open(D+'leafy.json','w')); print('again',sum(1 for r in out if r[0]>.05 and r[5]<30))
