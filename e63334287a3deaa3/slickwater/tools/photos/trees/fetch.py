# 2. fetches them (5.2 GB) -> lidar/n/<key>.laz; can be stopped and started again
import os, sys; WORK = os.environ.get('WORK', '/tmp/scan') + '/'; HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.join(HERE, '..', '..', '..', ''); sys.path[:0] = [HERE]
import json,os,sys,time,urllib.request
from concurrent.futures import ThreadPoolExecutor
D=WORK+'lidar/'; B='https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/entwine/geoid18/9306/ept-data/'; os.makedirs(D+'n',exist_ok=True); N=json.load(open(D+'nodes.json')); K=sorted(N,key=lambda k:(int(k.split('-')[0]),k)); t0=time.time(); st=[0,0,0]
def one(k):
    f=D+'n/'+k+'.laz'
    if os.path.exists(f): st[0]+=1; return
    for a in range(5):
        try:
            d=urllib.request.urlopen(urllib.request.Request(B+k+'.laz',headers={'User-Agent':'map-tools/1.0'}),timeout=60).read(); open(f+'.part','wb').write(d); os.rename(f+'.part',f); st[0]+=1; st[1]+=len(d)
            if st[0]%400==0: print(st[0],'of',len(K),'%.0f MB'%(st[1]/1e6),'%.0f s'%(time.time()-t0),flush=True)
            return
        except Exception as e: err=e; time.sleep(2*(a+1))
    st[2]+=1; print('lost',k,err,flush=True)
with ThreadPoolExecutor(24) as ex: list(ex.map(one,K))
print('done',st,'%.0f s'%(time.time()-t0))
