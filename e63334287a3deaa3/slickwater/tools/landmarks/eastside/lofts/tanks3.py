import os
import numpy as np,json,re,shapely; from shapely.geometry import Polygon,Point
S=os.environ['WORK']+'/n/'; d=np.load('tools/photos/shape/blocks.npz',allow_pickle=True)['tanks']; print(d[:3],d.min(0),d.max(0))
N={m[1]:json.loads(m[2]) for m in re.finditer(r'^  D\.(\w+) = (\{.*\});$',open('js/city/landmarks/eastsidedata2.js').read(),re.M)}
k=100 if abs(d[:,0]).max()>20000 else 10; T=d/k; W={}
for i,q in N.items():
    G=shapely.union_all([Polygon(np.array(t[2]).reshape(-1,2)).buffer(.2) for t in q['t']]); r=[t for t in T if G.contains(Point(t[0],t[1]))]
    if r: W[i]=[[round(float(v),1) for v in t] for t in r][:3]
json.dump(W,open(S+'tanks.json','w')); print(k,len(W),list(W.items())[:6])
