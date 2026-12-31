# the State's 2024 aerial along the drive's guide, unrolled: 8 px a metre along, 16 px a metre across; saved as arrays of 200 m
import sys, os; G='/home/user/ASCoding11.github.io/e63334287a3deaa3/slickwater'; sys.path.insert(0,G+'/tools/photos'); sys.path.insert(0,G+'/tools/city')
import numpy as np, air, drive
from PIL import Image
name,a,b,folder=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; nm=sys.argv[5] if len(sys.argv)>5 else 'ny_2024'; W=18.; PA,PC=8,16
M=np.load(folder+'/'+name+'.npz')['M']; T=drive.tang(M); out=[]
for i in range(a,min(b,len(M)-1),40):
    j=min(i+40,min(b,len(M)-1)); c=M[i:j+1]; x0,z0=c.min(0)-W-2; x1,z1=c.max(0)+W+2; p=np.asarray(air.picture(air.AIR[nm],x0,z0,x1,z1),float); h,w=p.shape[:2]; s=np.arange(i,j,1/PA); o=np.arange(-W,W,1/PC); P=np.stack([drive.place(M,T,s,np.full(len(s),v)) for v in o]); u=(P[...,0]-x0)/(x1-x0)*w-.5; v=(P[...,1]-z0)/(z1-z0)*h-.5
    u0=np.clip(u.astype(int),0,w-2); v0=np.clip(v.astype(int),0,h-2); fu=(u-u0)[...,None]; fv=(v-v0)[...,None]; q=(p[v0,u0]*(1-fu)+p[v0,u0+1]*fu)*(1-fv)+(p[v0+1,u0]*(1-fu)+p[v0+1,u0+1]*fu)*fv; out.append(q[...,:3].astype(np.uint8)); print(i,p.shape,flush=True)
A=np.concatenate(out,1); np.save(folder+'/air_%s_%d.npy'%(name,a),A); print(A.shape)
