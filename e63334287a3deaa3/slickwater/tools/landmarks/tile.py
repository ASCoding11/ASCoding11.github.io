import gzip,json,struct,sys,numpy as np
import os; D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','assets','city','t','')
OV=None
def over():   # what each building is made of where photographs from the air say otherwise than the tiles (tools/city/seenbin.py writes it): {tile: {number: (tint, form, flags)}}
    global OV
    if OV is None:
        OV={}; f=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','looks','measured.bin'); b=gzip.open(f).read() if os.path.exists(f) else b''; o=0
        while o<len(b):
            x,z,n=struct.unpack('<bbI',b[o:o+6]); o+=6; OV[x,z]={q[0]:q[1:] for q in struct.iter_unpack('<HBBB',b[o:o+n])}; o+=n
    return OV
def load(tx,tz,bare=False):   # bare: as in the file, without what was measured since
    b=gzip.open(D+'%d_%d.bin'%(tx,tz)).read(); n=struct.unpack('<I',b[:4])[0]; h=json.loads(b[4:4+n]); o=4+n; out={'txt':h.get('txt')}
    for name,rows,cols,bits,delta in h['a']:
        w=abs(bits)>>3; m=rows*cols; raw=np.frombuffer(b,np.uint8,m*w,o).reshape(w,m).astype(np.uint64); o+=m*w
        v=sum(raw[k]<<(8*k) for k in range(w)).astype(np.int64).reshape(cols,rows)
        if delta: v=np.cumsum(v,axis=1)
        A=v.T; mask=(1<<abs(bits))-1; A=A&mask
        if bits<0: A=np.where(A>>(abs(bits)-1),A-(mask+1),A)
        out[name]=A
    for k,q in ({} if bare else over().get((tx,tz),{})).items(): out['bI'][k][1],out['bI'][k][0],out['bI'][k][3]=q
    return out
def bld(x,z,r=0.0,verbose=1):
    """buildings whose centroid is within r of (x,z), or nearest"""
    res=[]
    for tx in range(int((x-r)//256),int((x+r)//256)+1):
        for tz in range(int((z-r)//256),int((z+r)//256)+1):
            try: t=load(tx,tz)
            except FileNotFoundError: continue
            ox,oz=tx*256+128,tz*256+128; at=0; ry=0; rv=0
            for b in range(len(t['bI'])):
                nw,nr=t['bC'][b][0],t['bC'][b][1]; W=t['wX'][at:at+nw]/64.+[ox,oz,ox,oz]; Y=t['wY'][at:at+nw]/64.; at+=nw
                ys=t['rY'].reshape(-1)[ry:ry+nr]/64.; roofs=[]
                for k in range(nr):
                    n=t['rC'][ry+k][0]; roofs.append((ys[k],t['rX'][rv:rv+n]/64.+[ox,oz])); rv+=n
                ry+=nr
                if nw==0: continue
                c=t['bX'][b]/64.+[ox,oz] if 'bX' in t else W[:,:2].mean(0)     # the point the building goes by (a landmark's cut names it)
                res.append((np.hypot(c[0]-x,c[1]-z),c,W,Y,roofs,t['bI'][b],t['bH'][b]/64.,(tx,tz,b)))
    res.sort(key=lambda a:a[0]); return [q for q in res if q[0]<=r] if r else res[:1]
if __name__=='__main__':
    x,z=float(sys.argv[1]),float(sys.argv[2]); r=float(sys.argv[3]) if len(sys.argv)>3 else 60
    for d,c,W,Y,roofs,bi,bh,k in bld(x,z,r)[:int(sys.argv[4]) if len(sys.argv)>4 else 6]:
        print('--- d %.0f c %.1f,%.1f walls %d style %d H %.1f/%.1f box x %.1f..%.1f z %.1f..%.1f'%(d,c[0],c[1],len(W),bi[0],bh[0],bh[1],W[:,0].min(),W[:,0].max(),W[:,1].min(),W[:,1].max()),k)
        if len(sys.argv)>5:
            for y,p in sorted(roofs,key=lambda a:a[0]): print('  roof %.1f'%y,' '.join('%.1f,%.1f'%tuple(q) for q in p[:40]))
