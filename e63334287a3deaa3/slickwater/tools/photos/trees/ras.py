# the points of the laser scan as pictures of the game's own ground, half a metre a cell:
#   top.npy   highest point (cm above the ground there)   low.npy  lowest point   n.npy how many points   soft.npy share of pulses that came back more than once (leaves do that, roofs don't)
#   int.npy   mean strength of the first returns
import os, sys; WORK = os.environ.get('WORK', '/tmp/scan') + '/'; HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.join(HERE, '..', '..', '..', ''); sys.path[:0] = [HERE]
import json,os,sys,time,math; import numpy as np, laspy; from numba import njit; from multiprocessing import Pool
D=WORK+'lidar/'; R=.5; X0,X1,Z0,Z1=-1500,2900,-1300,7200; W,H=int((X1-X0)/R),int((Z1-Z0)/R); A=math.radians(29.009)
from rasterio.warp import transform
# UTM -> game: near enough linear over Manhattan? fitted on a grid with a second-order polynomial (checked below a centimetre)
def fit():
    g=np.array([(e,n) for e in np.linspace(580500,589200,12) for n in np.linspace(4504200,4514700,12)]); X,Y=transform('EPSG:26918','EPSG:2263',list(g[:,0]),list(g[:,1])); X=(np.array(X)-988250)*.3048; Y=(np.array(Y)-215400)*.3048; x=X*math.cos(A)-Y*math.sin(A); z=-X*math.sin(A)-Y*math.cos(A)
    e=(g[:,0]-585000)/1e4; n=(g[:,1]-4509000)/1e4; M=np.stack([np.ones_like(e),e,n,e*e,e*n,n*n,e**3,e*e*n,e*n*n,n**3],1); cx=np.linalg.lstsq(M,x,rcond=None)[0]; cz=np.linalg.lstsq(M,z,rcond=None)[0]; return cx,cz,np.abs(M@cx-x).max(),np.abs(M@cz-z).max()
CX,CZ,ex,ez=fit()
def game(E,N):
    e=(E-585000)/1e4; n=(N-4509000)/1e4; M=np.stack([np.ones_like(e),e,n,e*e,e*n,n*n,e**3,e*e*n,e*n*n,n**3],1); return M@CX,M@CZ
def read(k):
    l=laspy.read(D+'n/'+k+'.laz'); x,z=game(np.asarray(l.x),np.asarray(l.y)); return x,z,np.asarray(l.z),np.asarray(l.classification),np.asarray(l.return_number),np.asarray(l.number_of_returns),np.asarray(l.intensity),np.asarray(l.point_source_id)
if __name__=='__main__':
    print('fit',ex,ez); N=json.load(open(D+'nodes.json')); K=[k for k in sorted(N,key=lambda k:-N[k]) if os.path.exists(D+'n/'+k+'.laz')][:6]
    for k in K:
        t=time.time(); x,z,y,c,r,n,i,s=read(k); print(k,len(x),'%.2f s'%(time.time()-t),'x',x.min().round(),x.max().round(),'z',z.min().round(),z.max().round(),'y',np.percentile(y,[0,5,50,95,100]).round(1),'classes',dict(zip(*[a.tolist() for a in np.unique(c,return_counts=True)])),'more than one return %.2f'%(n>1).mean(),'int',np.percentile(i,[5,50,95]),'lines',len(np.unique(s)))
