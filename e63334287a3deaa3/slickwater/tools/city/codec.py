# compact typed-array container: JSON directory + column-wise deltas split into byte planes, gzipped
import json, gzip, struct, numpy as np
def enc(arrs, meta):
    """arrs: {name: (array 2-D [n, columns], delta?)}; ints only"""
    d=[]; body=b''
    for k,(a,delta) in arrs.items():
        a=np.asarray(a); 
        if a.ndim==1: a=a[:,None]
        n,c=a.shape; bits=a.dtype.itemsize*8; u=a.astype(np.int64)
        if delta and n: u=np.vstack([u[:1],np.diff(u,axis=0)])
        u=(u&((1<<bits)-1)).astype({8:np.uint8,16:np.uint16,32:np.uint32}[bits]); s=a.dtype.kind=='i'
        b=u.T.reshape(-1)                                          # column after column
        raw=b.view(np.uint8).reshape(-1,bits//8).T.tobytes() if n else b''   # low bytes first, then high bytes
        d.append([k,n,c,bits*(-1 if s else 1),1 if delta else 0]); body+=raw
    h=json.dumps(dict(a=d,**meta),separators=(',',':')).encode(); return gzip.compress(struct.pack('<I',len(h))+h+body,9,mtime=0)
def dec(buf):
    r=gzip.decompress(buf); n=struct.unpack('<I',r[:4])[0]; h=json.loads(r[4:4+n]); o=4+n; out={}
    for k,m,c,bits,dl in h['a']:
        w=abs(bits)//8; p=np.frombuffer(r,np.uint8,m*c*w,o).reshape(w,-1).T.reshape(-1).copy(); o+=m*c*w; u=p.view({1:np.uint8,2:np.uint16,4:np.uint32}[w]).reshape(c,m).T
        if dl and m: u=np.cumsum(u.astype(np.uint64),axis=0).astype(u.dtype)
        out[k]=u.view({1:np.int8,2:np.int16,4:np.int32}[w]) if bits<0 else u
    return h,out
