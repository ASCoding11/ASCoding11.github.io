# 4. which buildings get the scan's blocks in place of the City's model: today's roofs (CITY/st3, from tools/city/stage2d.py without shape.pkl) and mass.pkl, each laid over the scan -> CITY/shape.pkl {id: [[height, outline, holes], ...]}
import os, sys; WORK = os.environ.get('WORK', '/tmp/scan') + '/'; CITY = os.environ.get('CITY', '/tmp/nyc') + '/'; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE]
import numpy as np,pickle,glob,json,math,collections,time; from multiprocessing import Pool
from PIL import Image,ImageDraw
import shapely, shapely.affinity, shapely.geometry as sg
D=WORK+'lidar/'; R=.5; X0,X1,Z0,Z1=-1500,2900,-1300,7200; W,H=int((X1-X0)/R),int((Z1-Z0)/R)
TOP=np.load(D+'top.npy',mmap_mode='r'); TK=np.load(D+'tanks.npy'); MA=None; LOW=np.load(D+'low.npy',mmap_mode='r'); SOFT=np.load(D+'soft.npy',mmap_mode='r')
from scipy.ndimage import uniform_filter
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
    a=f(A); r=dict(n=int(M.sum()),city=a,med=float(np.median(T[M])),was=float(np.median(A[M])),hi=float(np.percentile(T[M],97)),src=b['src'],h=b['h'],zero=float((T[M]<2).mean()))
    if q: B=drawn([(h,[p]+g) for h,p,g in q[0]],x0,z0,i1-i0,j1-j0); r['new']=f(B); r['k']=len(q[0]); r['cb']=[(float(np.median(A[m])) if (m:=shapely.contains_xy(sg.Polygon(p,g),xx,zz)).any() else 0.) if h<2.2 else 0. for h,p,g in q[0]]   # (what the City has where the scan has nothing: built since)
    return b['id'],r
if __name__=='__main__':
    from foot import move,table; t=time.time(); MA=pickle.load(open(D+'mass.pkl','rb')); B=[]
    for f in glob.glob(CITY+'st3/*.pkl'): B+=[dict(id=int(b['id'] or 0),poly=move(b['poly']),roofs=b['roofs'],src=b['src'],h=b['h']) for b in pickle.load(open(f,'rb')) if int(b['id'] or 0) in MA]
    print(len(B),'buildings %.0f s'%(time.time()-t),flush=True)
    with Pool(3) as p: O={i:r for i,r in p.imap_unordered(job,B,chunksize=50) if r}
    pickle.dump(O,open(D+'choose.pkl','wb')); print('done %.0f s'%(time.time()-t),len(O)); A={o['id']:o for o in table(CITY+'all.pkl')}; out={}; C=collections.Counter(); from under import Under,rooms; U_=Under(); RO=rooms()
    for i,r in O.items():
        if 'new' not in r: C['none']+=1; continue
        (c,cm),(n,nm)=r['city'],r['new']; y=int(A[i]['yr'] or 0); res=MA[i][0]
        if U_.share(A[i]['poly'])>.4: C['under a bridge']+=1; continue
        if any(A[i]['poly'].contains(p) for p in RO): C['with a room']+=1; continue
        if r['zero']>.3 and max(b[0] for b in res)<4: C['nothing there in 2017']+=1; continue
        if r['zero']>.6: C['mostly empty in 2017']+=1; continue
        if y>=2014 and max(b[0] for b in res)<r['h']-3: C['being built in 2017']+=1; continue
        if not(c-n>=.12 or cm-nm>=.7): C['the City has it right']+=1; continue
        if n>.5 and c-n<.3: C['too ragged']+=1; continue
        res=[[round(k,2),b[1],b[2]] if k>=2.5 else b for b,k in zip(res,r['cb'])]; C['kept from the City']+=sum(k>=2.5 for k in r['cb']); res=[b for b in res if b[0]>1.2]; P=sg.Polygon
        if not res: C['none']+=1; continue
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
