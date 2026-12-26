# 4. which buildings get the scan's blocks in place of the City's model: today's roofs (CITY/st3, from tools/city/stage2d.py without shape.pkl) and mass.pkl, each laid over the scan -> CITY/shape.pkl {id: [[height, outline, holes], ...]}
import os, sys; WORK = os.environ.get('WORK', '/tmp/scan') + '/'; CITY = os.environ.get('CITY', '/tmp/nyc') + '/'; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE]
import numpy as np,pickle,glob,json,math,collections,time; from multiprocessing import Pool
from PIL import Image,ImageDraw
import shapely, shapely.affinity, shapely.geometry as sg
D=WORK+'lidar/'; R=.5; X0,X1,Z0,Z1=-1500,2900,-1300,7200; W,H=int((X1-X0)/R),int((Z1-Z0)/R)
TOP=np.load(D+'top.npy',mmap_mode='r'); TK=np.load(D+'tanks.npy'); MA=None; LOW=np.load(D+'low.npy',mmap_mode='r'); SOFT=np.load(D+'soft.npy',mmap_mode='r')
from scipy.ndimage import uniform_filter
# The City's table of footprints is of 2026, the scan of May 2017. What was finished after it keeps the City's shape, whatever the scan met there (the house before it, a pit, a crane)
STOOD={1250503,1285096,1287486,1283118,1287483,1285033,1290796,1290491,1279513,189533,1302100,1294114,1268384}   # finished although the table gives a later year or a height that is far off (56 Leonard, 221 W 29, 509 W 38, 520 W 30, the bridge between 626 First Avenue's towers, 719 Seventh Avenue, 230 E 20, 688 Broadway, 503 W 24, 320 W 36, 25 Great Jones, 433 E 30, 290 West)
LATER={1288209,1289784,122685,806520,287093,497198,224347,314145,1302857}   # put up anew or built up since, under an old year (the stairs at Hudson Yards, 508 W 28, 319 W 35, 108 Chambers, 516 W 20, 52 Varick, 250 Fifth Avenue, 550 Washington, 431 E 12)
def later(i,year,h,p90,hi): return i not in STOOD and (i in LATER or year>=2019 or (year>=2017 and (hi<h-3 or p90>1.6*h+8)))
MASTS={778052,895105,1114961,1219175,401853,77845,847289}   # a real mast, spire or sign stands on these (Empire State, 4 Times Square, One World Trade Center, 1551 Broadway, Woolworth, 40 Wall, One Times Square)
def spikes(res,i,cls,year,beside):   # what isn't part of the house: cranes, what hangs over from the tower next door (deeper than blocks.py's mine() looks), a tree over a small house. A few square metres high above everything else. Steeples (class M) and chimneys (E, F, U) stay
    if len(res)<2 or i in MASTS or (cls or ' ')[0] in 'MEFU': return res,0
    B=sorted([[b[0],sg.Polygon(b[1],b[2]).buffer(0),b] for b in res],key=lambda b:-b[0]); tot=sum(b[1].area for b in B)
    for k in range(len(B)-1,0,-1):
        u=shapely.union_all([b[1] for b in B[:k]]); ar=u.area; up=B[k-1][0]-B[k][0]; top=B[0][0]
        if up<8 or ar>.42*tot or ar>60 or 4*ar/max(u.length,1)>6.5: continue
        if beside(u)>=top-max(4,.05*top): pass
        elif B[k][0]<17 and up>=9 and ar<40 and (cls or ' ')[0] in 'ABC' and tot<250: pass
        elif ar>min(45,.12*tot+8) or up<(12 if year>=2015 else 15): continue
        for b in B[:k]:
            q=b[1].buffer(.08); v,m=max((q.intersection(o[1]).area,n) for n,o in enumerate(B[k:],k)); b[2]=[B[m][0],b[2][1],b[2][2]]
        return [b[2] for b in B],k
    return res,0
def drawn(roofs,x0,z0,w,h):   # roofs [(height, [rings])] seen from above, on the scan's own cells
    im=Image.new('F',(w,h),0.); d=ImageDraw.Draw(im); px=lambda a:[((x-x0)/R-.5,(z-z0)/R-.5) for x,z in a]
    hole=[]
    for y,rs in sorted(roofs,key=lambda r:r[0]):
        if len(rs[0])<3: continue
        if len(rs)>1:   # with holes: by mask, what is in the hole stays
            m=Image.new('L',(w,h),0); e=ImageDraw.Draw(m); e.polygon(px(rs[0]),fill=1); [e.polygon(px(r),fill=0) for r in rs[1:] if len(r)>2]; im.paste(float(y),mask=Image.fromarray(np.asarray(m)*255)); d=ImageDraw.Draw(im)
        else: d.polygon(px(rs[0]),fill=float(y))
    return np.asarray(im)
def job(b):
    P=b['poly']; q=MA.get(b['id']); bb=P.bounds; i0,j0,i1,j1=int((bb[0]-X0)/R)-1,int((bb[1]-Z0)/R)-1,int((bb[2]-X0)/R)+2,int((bb[3]-Z0)/R)+2
    if i0<0 or j0<0 or i1>W or j1>H: return b['id'],None
    T=np.asarray(TOP[j0:j1,i0:i1]).astype(np.float32); ok=T!=-32768; T=T/50
    if b['h']<30: lo=np.asarray(LOW[j0:j1,i0:i1]).astype(np.float32)/50; g=uniform_filter(np.asarray(SOFT[j0:j1,i0:i1]).astype(np.float32)/255,5); T=np.where((g>.45)&(T-lo>2)&(T<24)&ok,lo,T)
    xx,zz=np.meshgrid(X0+(np.arange(i0,i1)+.5)*R,Z0+(np.arange(j0,j1)+.5)*R)
    for t in TK[(TK[:,0]>bb[0])&(TK[:,0]<bb[2])&(TK[:,1]>bb[1])&(TK[:,1]<bb[3])]: ok&=(xx-t[0])**2+(zz-t[1])**2>(t[4]+.6)**2
    M=shapely.contains_xy(P.buffer(-.8,join_style='mitre'),xx,zz)&ok
    if M.sum()<16: M=shapely.contains_xy(P,xx,zz)&ok
    if M.sum()<8: return b['id'],None
    x0,z0=X0+i0*R,Z0+j0*R; A=drawn(b['roofs'],x0,z0,i1-i0,j1-j0); f=lambda E:(float((np.abs(E-T)[M]>1.5).mean()),float(np.minimum(np.abs(E-T)[M],25).mean()))
    a=f(A); r=dict(n=int(M.sum()),yr=b['yr'],p90=float(np.percentile(T[M],90)),city=a,med=float(np.median(T[M])),was=float(np.median(A[M])),hi=float(np.percentile(T[M],97)),src=b['src'],h=b['h'],zero=float((T[M]<2).mean()))
    if q: B=drawn([(h,[p]+g) for h,p,g in q[0]],x0,z0,i1-i0,j1-j0); r['new']=f(B); r['k']=len(q[0]); r['cb']=[(float(np.median(A[m])) if (m:=shapely.contains_xy(sg.Polygon(p,g),xx,zz)).any() else 0.) if h<2.2 else 0. for h,p,g in q[0]]   # (what the City has where the scan has nothing: built since)
    return b['id'],r
if __name__=='__main__':
    from foot import move,table; t=time.time(); MA=pickle.load(open(D+'mass.pkl','rb')); B=[]
    for f in glob.glob(CITY+'st3/*.pkl'): B+=[dict(id=int(b['id'] or 0),poly=move(b['poly']),roofs=b['roofs'],src=b['src'],h=b['h'],yr=int(b['yr'] or 0)) for b in pickle.load(open(f,'rb')) if int(b['id'] or 0) in MA]
    print(len(B),'buildings %.0f s'%(time.time()-t),flush=True)
    with Pool(3) as p: O={i:r for i,r in p.imap_unordered(job,B,chunksize=50) if r}
    pickle.dump(O,open(D+'choose.pkl','wb')); print('done %.0f s'%(time.time()-t),len(O)); A={o['id']:o for o in table(CITY+'all.pkl')}; out={}; C=collections.Counter(); VERB='-v' in sys.argv; ids=list(A); PO=[A[j]['poly'] for j in ids]; NEAR=shapely.STRtree(PO); HI={b['id']:b['h'] for b in B}; [HI.__setitem__(j,max(HI.get(j,0),r['hi'])) for j,r in O.items()]; TAB={int(f[1] or 0):f[3] for f in pickle.load(open(CITY+'foot.w.pkl','rb'))}; from under import Under,rooms; U_=Under(); RO=rooms()
    for i,r in O.items():
        if 'new' not in r: C['none']+=1; continue
        (c,cm),(n,nm)=r['city'],r['new']; y=max(int(A[i]['yr'] or 0),r['yr']); res=MA[i][0]
        if U_.share(A[i]['poly'])>.4: C['under a bridge']+=1; continue
        if any(A[i]['poly'].contains(p) for p in RO): C['with a room']+=1; continue
        if later(i,r['yr'],TAB[i],r['p90'],r['hi']): C['built since 2017']+=1; print('built since',i,A[i]['addr'],r['yr'],'table %.1f, scan %.1f'%(TAB[i],r['p90'])) if VERB else 0; continue
        if r['zero']>.3 and max(b[0] for b in res)<4: C['nothing there in 2017']+=1; continue
        if r['zero']>.6: C['mostly empty in 2017']+=1; continue
        if y>=2014 and max(b[0] for b in res)<r['h']-3: C['being built in 2017']+=1; continue
        if not(c-n>=.12 or cm-nm>=.7): C['the City has it right']+=1; continue
        if n>.5 and c-n<.3: C['too ragged']+=1; continue
        res=[[round(k,2),b[1],b[2]] if k>=2.5 else b for b,k in zip(res,r['cb'])]; C['kept from the City']+=sum(k>=2.5 for k in r['cb']); res=[b for b in res if b[0]>1.2]; P=sg.Polygon
        if not res: C['none']+=1; continue
        res,k=spikes(res,i,A[i]['cls'],y,lambda u: max([HI.get(ids[j],0) for j in NEAR.query(u.buffer(2.5)) if ids[j]!=i and PO[j].distance(u)<2.5] or [0])); C['spikes']+=k; VERB and k and print('spike',i,A[i]['addr'],A[i]['cls'],y,[(round(b[0],1),round(P(b[1]).area)) for b in MA[i][0][:k+1]])
        # a tank that stands higher than its own legs reach: on a room of its size
        for t in TK[(np.abs(TK[:,0]-A[i]['cx'])<120)&(np.abs(TK[:,1]-A[i]['cz'])<120)]:
            p=sg.Point(t[0],t[1]); u=[b for b in res if P(b[1],b[2]).buffer(.05).contains(p)]
            if not u: continue
            k=min(1.3,max(1,(t[4]-.35)/1.75)); up=t[3]-u[0][0]-7.1*k
            if up>2:
                a=t[4]+.2; an=math.atan2(res[0][1][1][1]-res[0][1][0][1],res[0][1][1][0]-res[0][1][0][0]); q=shapely.affinity.rotate(sg.box(t[0]-a,t[1]-a,t[0]+a,t[1]+a),an,use_radians=True).intersection(P(u[0][1],u[0][2]))
                if q.geom_type=='Polygon' and q.area>4: res.append([round(u[0][0]+up,2),[[round(x,2),round(z,2)] for x,z in list(q.exterior.coords)[:-1]],[]]); C['rooms under tanks']+=1
        out[str(i)]=res; C['new']+=1; C['blocks']+=len(res); C['src '+r['src']]+=1
    pickle.dump(out,open(CITY+'shape.pkl','wb')); print(dict(C))
