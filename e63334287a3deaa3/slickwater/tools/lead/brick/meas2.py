# the brick itself: the densest family among the reddish dots of a facade
import sys,json,re,os,hashlib,collections,numpy as np
from PIL import Image
from scipy.ndimage import uniform_filter
f=lambda v:np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4); g=lambda v:np.where(v<=.0031308,v*12.92,1.055*np.maximum(v,1e-9)**(1/2.4)-.055)
S='/tmp/claude-0/s/401782281153/scratchpad/'
def brick(file, box=(.12,.05,.88,.72), lo=1.35):
    im=Image.open(file).convert('RGB'); w,h=im.size; im=im.crop((int(w*box[0]),int(h*box[1]),int(w*box[2]),int(h*box[3]))); im=im.resize((im.width//2,im.height//2),Image.BOX); a=f(np.asarray(im).reshape(-1,3)/255.)
    L=a@[.2126,.7152,.0722]; rg=a[:,0]/np.maximum(a[:,1],1e-4); gb=a[:,1]/np.maximum(a[:,2],1e-4)
    ok=(L>.03)&(L<.8)&(rg>lo)&(rg<6)&(gb>.7)&(gb<3.2); A=a[ok]
    if ok.mean()<.10: return None
    X=np.stack([np.log(rg[ok])/.10,np.log(gb[ok])/.10,np.log(L[ok])/.30],1); H,E=np.histogramdd(X,bins=[np.arange(0,19),np.arange(-4,12),np.arange(-13,1)]); U=uniform_filter(H,3,mode='constant'); k=np.unravel_index(U.argmax(),U.shape); c=np.array([E[i][k[i]]+.5 for i in range(3)]); d=np.abs(X-c).max(1)<1.6
    m=A[d].mean(0); white=np.percentile(L,97)
    # neutral light things on the same picture say how the light and the camera tint it: the pale dots (trim, sills, sidewalk)
    p=(L>np.percentile(L,85))&(rg<1.25)&(rg>.75)&(gb>.7)&(gb<1.6); wcol=a[p].mean(0) if p.sum()>200 else np.array([1,1,1.])
    return dict(share=round(float(d.sum()/len(L)),3),red=round(float(ok.mean()),2),hex='#%02x%02x%02x'%tuple(int(round(v*255)) for v in g(m)),lum=round(float(m@[.2126,.7152,.0722]),3),rg=round(float(m[0]/m[1]),2),gb=round(float(m[1]/m[2]),2),wrg=round(float(wcol[0]/wcol[1]),2),wgb=round(float(wcol[1]/wcol[2]),2),white=round(float(white),3))
if __name__=='__main__':
    N=json.load(open(S+'brk/names.json')); R=collections.defaultdict(list); out=[]
    for o in N:
        s=re.sub(r'[^A-Za-z0-9_.()-]','~',o[0]); s=hashlib.md5(o[0].encode()).hexdigest()[:6]+'_'+s[-110:] if len(s)>120 else s; p=S+'wmt/pic/500_'+s
        if not os.path.exists(p): continue
        r=brick(p)
        if r: r.update(name=o[0],addr=o[1],id=o[2],mat=o[3],file=p); out.append(r); R[o[3]].append(r)
    json.dump(out,open(S+'brk/meas2.json','w'))
    for m,l in sorted(R.items(),key=lambda q:-len(q[1])):
        q=lambda k,p:np.percentile([r[k] for r in l],p); print('%-12s n %3d  R/G %.2f (%.2f..%.2f)  G/B %.2f (%.2f..%.2f)  lum %.3f (%.3f..%.3f)  /white %.2f | against the pale trim: R/G %.2f G/B %.2f'%(m,len(l),q('rg',50),q('rg',20),q('rg',80),q('gb',50),q('gb',20),q('gb',80),q('lum',50),q('lum',20),q('lum',80),np.median([r['lum']/r['white'] for r in l]),np.median([r['rg']/r['wrg'] for r in l]),np.median([r['gb']/r['wgb'] for r in l])))
