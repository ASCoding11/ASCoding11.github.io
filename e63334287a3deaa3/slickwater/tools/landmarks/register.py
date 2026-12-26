# register.json: every building south of 59th Street in the city's landmarks register (individual landmarks and historic districts), at the point it has in our tiles
import sys, json, pickle, glob, collections, os
import numpy as np
sys.dont_write_bytecode=True
S=sys.argv[1] if len(sys.argv)>1 else ''; G=os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/../..')+'/'   # S: the folder of the pipeline's working files (see tools/city/README.md): nyc/st2/*.pkl and nyc2/reg/lpc.ndjson
sys.path.insert(0,S+'nyc'); os.chdir(S+'nyc')
from shapely.geometry import Point
from shapely import STRtree
sys.path.insert(0,G+'tools/landmarks'); import tile
P=[];F=[]
for f in glob.glob(G+'assets/city/t/*.bin'):
    tx,tz=map(int,os.path.basename(f)[:-4].split('_'))
    if tz<-5 or tx<-8 or tx>13: continue
    t=tile.load(tx,tz)
    if not len(t['bI']): continue
    X=t['bX']/64.+[tx*256+128,tz*256+128]
    for b in range(len(X)): P.append(tuple(X[b])); F.append(int(t['bI'][b][4]))
P=np.array(P); tree=STRtree([Point(p) for p in P])
lpc={}
for l in open(S+'nyc2/reg/lpc.ndjson'):
    q=json.loads(l); b=str(q['bin'])
    if b not in lpc or q['hist_dist']=='Individual Landmark': lpc[b]=q
V=lambda s:'' if s in (None,'0','Not determined','None') else ' '.join(str(s).split())
W=collections.OrderedDict()
def word(s):
    s=V(s); 
    if s not in W: W[s]=len(W)
    return W[s]
rows=[]; seen=set()
for f in sorted(glob.glob('st2/*.pkl')):
    for b in pickle.load(open(f,'rb')):
        c=b['poly'].centroid
        if c.y<-1130 or c.x>2100 and c.y<1000: continue
        q=lpc.get(str(b.get('bin') or '').split('.')[0])
        if not q: continue
        I=[i for i in tree.query(b['poly'].buffer(0.6)) if b['poly'].buffer(0.6).contains(Point(P[i])) and i not in seen]
        if not I: continue
        i=I[0]; seen.add(i)
        d=V(q['hist_dist']).replace(' Historic District','')
        rows.append([round(float(P[i][0]),1),round(float(P[i][1]),1),word('' if d=='Individual Landmark' else d),V(q.get('build_nme')),V(q.get('des_addres')),V(q.get('date_combo')).replace(' - ','-'),word(q.get('style_prim')),word(q.get('mat_prim')),word(q.get('build_type')),word(q.get('arch_build')),round(b['h']),round(b['poly'].area)])
rows.sort(key=lambda r:(round(r[1]/80),r[0]))
s='{"what":"x, z, district (0 = a landmark of its own), name, address, built, style, material, kind, architect, height m, footprint m2; numbers point into words",\n"words":'+json.dumps(list(W),ensure_ascii=False,separators=(',',':'))+',\n"rows":[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in rows)+'\n]}\n'
open(G+'tools/landmarks/register.json','w',encoding='utf8').write(s); print(len(rows),len(W),len(s)//1024,'KB')
