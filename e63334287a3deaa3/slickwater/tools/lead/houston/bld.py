import sys; sys.path.insert(0,'tools/landmarks'); import tile
x,z,r=map(float,sys.argv[1:4]); seen=set()
for d,m,W,Y,R,bI,bH,k in tile.bld(x,z,r):
    if k in seen: continue
    seen.add(k); P=[(round(w[0],1),round(w[1],1)) for w in W]
    print('%5.1f mid %s h %.1f form %s %s walls %d: %s'%(d,tuple(round(v,1) for v in m),bH[1] if hasattr(bH,'__len__') else bH,list(bI)[:3],k,len(W),' '.join('%.1f,%.1f'%p for p in P[:40])))
