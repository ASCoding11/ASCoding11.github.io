import sys, numpy as np, draw as D, labels as LB, model as M
S=D.S; lab=LB.labels(); NB=len(D.B); names=[a for a in sys.argv[1:]]
red={'red','orangered','brownred'}; pale={'limestone','whitebrick','marble','buff','concretelight','limegrey','terrawhite','cream'}
import os
YR=np.load(S+'years.npz')['y'] if os.path.exists(S+'years.npz') else np.zeros(NB,int)
def z(names, sun=(1,), least=20):
    W=np.zeros(NB); Z=np.zeros((NB,7)); Q=[]
    for n in names:
        F=np.load(S+n+'_ft.npz')['ft']
        for way in range(4):
            for su in sun:
                q=F[(F[:,1]==way)&(F[:,2]==su)&(F[:,3]>=least)&(F[:,12]<.6)]; q=q[YR[q[:,0].astype(int)]<int(n[3:])]        # (not the house that stood there before)
                if len(q)<150: continue
                X=q[:,5:12]; med=np.median(X,0); mad=(np.quantile(X,.84,axis=0)-np.quantile(X,.16,axis=0))/2+1e-6; v=np.clip((X-med)/mad,-3,3); w=np.clip(q[:,3]/100,.2,1)*np.clip(q[:,4]/.25,.4,1.2)*(1 if su else .3); b=q[:,0].astype(int)
                np.add.at(W,b,w); np.add.at(Z,b,v*w[:,None]); Q.append((n,way,su,b,v,w))
    return W, Z/np.maximum(W,1e-6)[:,None], Q
if __name__=='__main__':
    for sun in ((1,),(1,0)):
        W,Z,Q=z(names,sun)
        for src in ('register','picks',None):
            for lo,hi in ((0,20),(20,45),(45,400)):
                r=[j for j,v in lab.items() if v[0] in red and W[j]>.3 and (src is None or v[2]==src) and lo<=D.B[j,5]<hi]; p=[j for j,v in lab.items() if v[0] in pale and W[j]>.3 and (src is None or v[2]==src) and lo<=D.B[j,5]<hi]
                if len(r)<6 or len(p)<6: continue
                print('sun' if sun==(1,) else 'all', src or 'both', 'height %d-%d'%(lo,hi), len(r), len(p), ' '.join('%s %.2f'%(k,M.auc(Z[r,i],Z[p,i])) for i,k in enumerate('rg rg80 bg bg20 ng lum con'.split())), 'redness+dark %.2f'%M.auc(Z[r,1]*.8+Z[r,0]*.4-Z[r,5]*.35-Z[r,3]*.2,Z[p,1]*.8+Z[p,0]*.4-Z[p,5]*.35-Z[p,3]*.2))
