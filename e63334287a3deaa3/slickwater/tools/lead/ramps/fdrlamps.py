# where lamps stand on the raised drive: things 6 to 13 m above the deck, by metres along each roadway and metres from its middle
import sys, json, math, numpy as np
sys.path.insert(0,'/tmp/claude-0/s/401782281153/scratchpad/dbg'); sys.path.insert(0,'tools/city')
from fdrscan import raw
import importlib.util as iu
def mod(n):
    s=iu.spec_from_file_location(n+'_game','tools/city/'+n+'.py'); m=iu.module_from_spec(s); s.loader.exec_module(m); return m
fdr=mod('fdr'); Line=mod('fdrramps').Line
out={}
for k in ([int(a) for a in sys.argv[1:]] or list(fdr.LINES)):
    L=Line(fdr.LINES[k]); st=np.arange(0,L.L,40.); hits=[]
    for a in st:
        A=[L.at(s) for s in np.arange(a,min(L.L,a+40)+.1,2)]; X=[p[0] for p in A]; Z=[p[1] for p in A]
        if max(p[2] for p in A)<1: continue
        P=raw(min(X)-14,min(Z)-14,max(X)+14,max(Z)+14)
        if len(P)==0: continue
        # project
        s=np.arange(max(0,a-3),min(L.L,a+43),.5); C=np.array([L.at(v)[:2] for v in s]); W=np.array([L.way(v,1.5) for v in s])
        d=(P[:,None,0]-C[None,:,0])**2+(P[:,None,2]-C[None,:,1])**2; i=d.argmin(1); off=-(P[:,0]-C[i,0])*W[i,1]+(P[:,2]-C[i,1])*W[i,0]; ss=s[i]; al=(P[:,0]-C[i,0])*W[i,0]+(P[:,2]-C[i,1])*W[i,1]; ok=(np.abs(al)<.6)&(ss>=a)&(ss<a+40)
        ss,off,y=ss[ok]+al[ok],off[ok],P[ok,1]
        for b in np.arange(a,a+40,1.):
            m=(ss>=b-6)&(ss<b+7)&(np.abs(off)<4.5)
            if m.sum()<20: continue
            h=np.median(y[m]); q=(ss>=b)&(ss<b+1)&(y>h+6)&(y<h+13)&(off>-13)&(off<9)
            for o,yy,sv in zip(off[q],y[q]-h,ss[q]): hits.append((sv,o,yy))
    hits.sort(); G=[]
    for h in hits:
        if G and h[0]-G[-1][-1][0]<2.5: G[-1].append(h)
        else: G.append([h])
    print(k,'%.0f m'%L.L); out[k]=[]
    for g in G:
        if len(g)<4: continue
        a=np.array(g); out[k].append([round(float(np.median(a[:,0])),1),round(float(a[:,1].min()),1),round(float(a[:,1].max()),1),round(float(a[:,2].min()),1),round(float(a[:,2].max()),1),len(g)]); r=out[k][-1]; x,z,_=L.at(r[0]); print('  s %.1f [%.1f] (%.0f,%.0f) off %.1f..%.1f  up %.1f..%.1f  n %d'%(r[0],a[-1,0]-a[0,0],x,z,*r[1:]))
json.dump(out,open('/tmp/claude-0/s/401782281153/scratchpad/fdrlamps.json','w'))
