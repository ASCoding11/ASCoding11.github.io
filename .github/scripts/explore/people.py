# people.py: heads, hands and dressed bodies for the statues, in clay.py's clay. Life size, in metres.
import numpy as np
from clay import *
def head(o=None,h=0.0022):
    """A head about its own middle (between the ears), facing z. o: long (narrow and gaunt, 0 to 1), beard, tash, hair ('short','swept','queue','curly','bun','none'), helmet, nose, age"""
    o=dict(dict(long=0,beard=0,tash=0,hair='short',nose=1,age=0.5,helmet=0,fem=0),**(o or {})); g=o['long']; a=o['age']; fm=o['fem']
    C=Clay((-0.13,-0.24,-0.16),(0.13,0.19,0.165),h); n=o['nose']; w=1-0.05*g
    C.bone([(0,-0.07,-0.022),(0,-0.23,-0.045)],[0.052-0.008*fm,0.060-0.01*fm],0.02)
    if a>0.4: C.bone([(0.036,-0.10,0.018),(0.012,-0.21,0.012)],[0.008,0.011],0.018,both=True)
    C.ball((0,0.045,-0.014),(0.076*w,0.080,0.094),0.03); C.ball((0,0.058,0.026),(0.062*w,0.056,0.055),0.03); C.ball((0,-0.028,0.026),(0.057*w,0.086,0.057),0.03)
    C.bone([(0.050*w,-0.055,0.002),(0.030,-0.096,0.045),(0,-0.108,0.066)],[0.021,0.019,0.018],0.026,both=True)
    C.ball((0.047*w,-0.012,0.050),(0.020,0.0125+0.002*g,0.019),0.018,both=True)                 # cheekbones
    C.bone([(0.010,0.021,0.080),(0.030,0.0275,0.0775),(0.052*w,0.018,0.058)],[0.0075,0.0098-0.003*fm,0.0068],0.012,both=True)   # brow
    C.ball((0.0315,0.0005,0.0885),(0.0185,0.0135,0.0215+0.004*g),0.012,'-',rot=(0,18,-4),both=True)
    C.ball((0.0315,0.0015,0.0628),0.0128,0.003,both=True)
    C.ball((0.0320,0.0088,0.0655),(0.0168,0.0068,0.0122),0.0035,rot=(-10,14,-6),both=True); C.ball((0.0320,-0.0078,0.0640),(0.0158,0.0048,0.0112),0.004,rot=(12,14,2),both=True)
    C.ball((0.0312,0.0010,0.0765),0.0034,0.0015,'-',both=True)
    if a>0.5: C.bone([(0.018,-0.0165,0.076),(0.034,-0.0190,0.0715),(0.046,-0.012,0.060)],[0.0022,0.003,0.002],0.006,both=True)   # bags under the eyes
    C.bone([(0,0.016,0.0800),(0,-0.008,0.0900),(0,-0.0300,0.0985*(0.95+0.05*n))],[0.0084,0.0088*n,0.0118*n],0.010)
    C.ball((0,-0.0335,0.0990),(0.0104,0.0092,0.0095),0.006); C.ball((0.0122*n,-0.0355,0.0880),(0.0074,0.0080,0.0105),0.006,both=True); C.ball((0.0068,-0.0435,0.0935),(0.0036,0.0034,0.0055),0.002,'-',both=True); C.bone([(0,-0.040,0.094),(0,-0.054,0.0855)],[0.004,0.0035],0.006)
    if g>0: C.ball((0.058,-0.044,0.066),(0.020,0.031,0.022),0.030,'-',rot=(0,40,0),both=True)
    C.ball((0,-0.064,0.063),(0.030,0.022,0.024),0.018)
    C.bone([(0.0235,-0.0655,0.0745),(0.010,-0.0605,0.0862),(0,-0.0612,0.0885)],[0.0026,0.0044,0.0043],0.005,both=True); C.bone([(0.0205,-0.0690,0.0760),(0.008,-0.0715,0.0868),(0,-0.0718,0.0884)],[0.0030,0.0058,0.0060],0.005,both=True)
    C.bone([(0.0245,-0.0662,0.0775),(0.010,-0.0655,0.0905),(0,-0.0660,0.0925)],[0.0012,0.0014,0.0013],0.003,'-',both=True)
    C.bone([(0.0175,-0.034,0.0885),(0.027,-0.050,0.0820),(0.031,-0.066,0.0725)],[0.0016,0.0030*(0.5+a),0.0018],0.007,'-',both=True)
    C.ball((0,-0.0845,0.0845),(0.016,0.0055,0.006),0.008,'-'); C.ball((0,-0.1005,0.0755),(0.019,0.0155,0.0150),0.014)
    if a>0.5: [C.bone([(0.006,0.05+i*0.012,0.0815-i*0.004),(0.036,0.0525+i*0.012,0.071-i*0.005)],[0.001,0.001],0.004,'-',both=True) for i in range(3)]; C.bone([(0.0065,0.016,0.0905),(0.008,0.031,0.0855)],0.0013,0.004,'-',both=True)
    # ears
    e=1.15 if g else 1.0; E=lambda t,r:(0.0790*w+0.0070*np.clip(1.2-abs(t-2.2)*0.5,0,1),-0.006+np.cos(t)*0.0290*e*r,-0.010-np.sin(t)*0.0165*e*r+np.cos(t)*0.004)
    C.ball((0.0775*w,-0.006,-0.009),(0.0060,0.0290*e,0.0165*e),0.007,rot=(10,-16,6),both=True); C.bone([E(t,1.0) for t in np.linspace(-0.7,3.3,9)],[0.0030,0.0036,0.0040,0.0042,0.0042,0.0040,0.0040,0.0044,0.0050],0.003,both=True); C.bone([E(t,0.60) for t in np.linspace(0.5,3.0,6)],0.0028,0.003,both=True); C.ball((0.0850*w,-0.010,-0.004),(0.0050,0.0085,0.0060),0.003,'-',both=True); C.ball((0.0790*w,-0.036,0.000),(0.0060,0.0080,0.0070),0.005,both=True); C.ball((0.0790*w,-0.012,0.006),(0.005,0.006,0.005),0.004,both=True)
    H=o['hair']
    if H!='none':
        line=dict(short=0.050,swept=0.054,queue=0.046,curly=0.050,bun=0.055,wild=0.046).get(H,0.05); th=dict(short=0.006,swept=0.0125,queue=0.012,curly=0.013,bun=0.012,wild=0.020)[H]; low=dict(short=-0.045,swept=-0.055,queue=-0.10,curly=-0.05,bun=-0.05,wild=-0.07)[H]
        def cap(x,y,z):
            q=np.sqrt((x/(0.077*w+th))**2+((y-0.046)/(0.080+th*1.1))**2+((z+0.014)/(0.094+th))**2); d=(q-1)*0.082
            edge=z-(line-0.35*np.maximum(y-0.10,0)*0-0.62*np.maximum(0.105-y,0)-0.12*np.abs(x)/0.07*0.2); lo=low+(0.018-low)*np.clip((z+0.042)/0.022,0,1) if H in('swept','short','queue') else low; return np.maximum(np.maximum(d,edge),lo-y)
        C.put(cap,(-0.11,-0.12,-0.14),(0.11,0.16,0.08),0.006)
        if H=='swept':
            r=np.random.default_rng(12)
            for i in range(46):    # locks combed over from a parting, each lying along the skull
                side=1 if i%3 else -1; z0=r.uniform(-0.09,0.052); a0=-0.30+r.uniform(-0.06,0.06); a1=a0+side*r.uniform(0.75,1.5); lift=r.uniform(0.000,0.007); P=[]
                for t in np.linspace(0,1,5): an=a0+(a1-a0)*t; zz=z0-0.030*t+0.012*np.sin(t*3+i)+(0.012*(1-t) if z0>0.03 else 0); q=np.sqrt(max(0.05,1-((zz+0.014)/0.112)**2)); P.append((np.sin(an)*(0.083*w+lift)*q,0.046+np.cos(an)*(0.090+lift)*q,zz))
                R=r.uniform(0.0065,0.0105); C.bone(P,[R*0.55,R,R*1.05,R*0.85,R*0.35],0.007)
            C.bone([(-0.026,0.143,0.035),(-0.022,0.146,-0.02)],0.0022,0.006,'-')
        if H=='queue': [C.bone([(sx*0.078,0.010,-0.005),(sx*0.086,-0.030,-0.02),(sx*0.076,-0.062,-0.035)],[0.012,0.017,0.011],0.01) for sx in(-1,1)]; C.bone([(0,-0.03,-0.115),(0,-0.10,-0.125),(0,-0.20,-0.11)],[0.026,0.021,0.013],0.02)
        if H=='bun': C.ball((0,0.02,-0.125),(0.042,0.036,0.034),0.014)
        if H=='wild':    # long loose locks standing out every way
            r=np.random.default_rng(9)
            for _ in range(120):
                t=r.uniform(0,2*np.pi); u=r.uniform(-.55,1); n_=np.array([np.sqrt(1-u*u)*np.cos(t),u,np.sqrt(1-u*u)*np.sin(t)]); p=np.array([n_[0]*0.090,0.046+n_[1]*0.094,-0.014+n_[2]*0.106])
                if p[2]>line+0.004-0.62*max(0.105-p[1],0) or (p[1]<0.02 and p[2]>-0.02): continue
                d_=n_*r.uniform(.022,.044)+np.array([r.uniform(-.02,.02),-.012-.02*max(0,-n_[1]),-.012]); C.bone([p,p+d_*.6,p+d_+np.array([0,-.008,0])],[.015,.013,.006],0.008)
        if H=='curly':
            r=np.random.default_rng(4)
            for _ in range(150):
                t=r.uniform(0,2*np.pi); u=r.uniform(-0.3,1); p=np.array([np.sqrt(1-u*u)*np.cos(t)*0.09,0.046+u*0.095,-0.014+np.sqrt(1-u*u)*np.sin(t)*0.107])
                if p[2]>line+0.012-0.62*max(0.105-p[1],0): continue
                C.ball(p,r.uniform(0.010,0.017),0.006)
        lk=dict(short=0.0016,swept=0.0036,queue=0.0028,curly=0.003,bun=0.0024,wild=0.005)[H]
        def strands(x,y,z):
            an=np.arctan2(x+0.02,z*0.4+0.02) if H=='swept' else np.arctan2(x,z+0.06); wv=noise(x,y,z,28,3)*5+noise(x,y,z,70,5)*2; s=np.sin(an*(26 if H=='swept' else 34)+wv+y*22)*0.6+np.sin(an*61+wv*1.7+y*40)*0.4; m=np.clip((line+0.016-0.62*np.maximum(0.105-y,0)-z)/0.012,0,1)*np.clip((y-low)/0.02,0,1)*np.clip(1-(z+0.03)/0.02*(y<0.022),0,1); return lk*s*m
        C.move(strands,(-0.12,-0.12,-0.15),(0.12,0.17,0.10))
    if o['beard']:
        b=o['beard']; C.bone([(0.0690*w,0.026,0.020),(0.0685*w,-0.026,0.021),(0.0590*w,-0.076,0.032),(0.0340,-0.114,0.058),(0,-0.130,0.0735)],[0.0050,0.0105*b,0.0175*b,0.0205*b,0.0215*b],0.012,both=True); C.ball((0,-0.128,0.066),(0.036,0.026*b,0.024),0.016)
        def tufts(x,y,z): m=np.clip((0.02-y)/0.03,0,1)*np.clip((np.abs(x)-0.058*np.clip((y+0.100)/0.055,0,1))/0.009,0,1)*np.clip((z+0.004)/0.01,0,1)*np.clip((y+0.158)/0.01,0,1); q=noise(x,y,z,42,8)*6; return 0.0030*(np.sin(np.arctan2(x,z)*36+q+y*60)*0.6+np.sin(np.arctan2(x,z)*71+q*1.5-y*90)*0.4)*m
        C.move(tufts,(-0.10,-0.17,-0.02),(0.10,0.03,0.12))
    if o['tash']: C.bone([(0,-0.0515,0.0945),(0.016,-0.0555,0.0900),(0.032,-0.066,0.0760)],[0.0068*o['tash'],0.0085*o['tash'],0.0050*o['tash']],0.004,both=True); C.move(lambda x,y,z:0.0016*np.sin(x*900+noise(x,y,z,60)*4)*np.clip((0.009-np.abs(y+0.057))/0.004,0,1)*np.clip((z-0.07)/0.01,0,1),(-0.05,-0.08,0.06),(0.05,-0.04,0.11))
    if o['helmet']:
        def pot(x,y,z): q=np.sqrt((x/0.112)**2+((y-0.040)/0.118)**2+((z+0.010)/0.137)**2); return np.maximum((q-1)*0.112,0.012-y+0.10*np.maximum(-z-0.02,0)*-1+0.02*np.clip(z/0.1,0,1))
        C.put(pot,(-0.13,-0.05,-0.16),(0.13,0.17,0.14),0.004); C.bone([(0.10,0.02,0.02),(0.066,-0.06,0.035),(0.02,-0.115,0.066)],0.0035,0.003,both=True)
        if o['helmet']>1: C.move(lambda x,y,z:0.004*(noise(x,y,z,30)-0.5)*np.clip((y-0.01)/0.02,0,1),(-0.13,0.0,-0.16),(0.13,0.17,0.14))
    return C
def hand(C,W,f,n,thumb,curl=(20,25,20),spread=4,size=1.0,k=0.008,tc=25):
    """A hand from the wrist W: f where the fingers point, n out of its back, thumb +1 or -1 (which side), curl: how far each joint bends (degrees; a list of three, or one list for each finger)"""
    f=np.array(f,float); f/=np.linalg.norm(f); n=np.array(n,float); n-=f*(n@f); n/=np.linalg.norm(n); s=np.cross(n,f)*thumb; W=np.array(W,float); z=size; p=lambda a,b,c:W+(f*a+s*b+n*c)*z
    C.bone([p(-0.03,0,0),p(0.015,0,0)],[0.027*z,0.027*z],k*2); C.bone([p(0.02,0.018,0),p(0.082,0.030,0.003)],[0.0175*z,0.0145*z],k*2); C.bone([p(0.02,0,0.001),p(0.086,0.008,0.004)],[0.0185*z,0.0145*z],k*2); C.bone([p(0.02,-0.016,0),p(0.076,-0.024,0.001)],[0.0175*z,0.0135*z],k*2)
    for i in range(4):
        c=curl[i] if np.iterable(curl[0]) else curl; a=np.radians((1.5-i)*spread); d=f*np.cos(a)+s*np.sin(a); q=p(0.087-0.003*(i-1)**2,0.033-i*0.0205,0.003); r=[0.0100,0.0092,0.0083,0.0070]; r=[v*z*(0.88 if i==3 else 1) for v in r]; L=[(0.046,0.028,0.022),(0.050,0.032,0.023),(0.047,0.030,0.023),(0.037,0.022,0.020)][i]; P=[q]; th=0
        for j in range(3): th+=np.radians(c[j]); q=q+(d*np.cos(th)-n*np.sin(th))*L[j]*z; P.append(q)
        C.bone(P,r,k*0.55); C.ball(P[1],r[1]*1.12,k*0.6)
    q=p(0.022,0.026,-0.006); d=f*0.72+s*0.62-n*0.18; d/=np.linalg.norm(d); P=[q]; th=0; e=-s*0.75-n*0.5
    for j,L in enumerate((0.046,0.034,0.027)): th+=np.radians(tc if j else 0); q=q+(d*np.cos(th)+e*np.sin(th))*L*z; P.append(q)
    C.bone(P,[0.0145*z,0.0118*z,0.0108*z,0.0085*z],k)
def crease(amp,freq,twist=1.0,at=None,wd=0.3,seed=0):   # folds round a sleeve or a trouser leg, deepest near at (0 to 1 along it): broken ridges that run round and slant along
    def f(t,an,x,y,z):
        m=0.30+0.70*np.exp(-((t-at)/wd)**2) if at is not None else 1.0; o=0
        for i,(q,a) in enumerate(((1.0,0.65),(1.9,0.35))):
            p=noise(np.cos(an)*0.85+5+seed,np.sin(an)*0.85+9,t*freq*q+0.42*twist*np.sin(an+seed*1.7+i),1.0,seed+i*3); o=o+a*(1-np.abs(2*p-1)*1.5)
        return amp*m*(o*1.7-0.75)
    return f
if __name__=='__main__':
    import time; t=time.time(); C=head(dict(long=1,beard=1,hair='swept',nose=1.12,age=0.8)); m=C.mesh(60000); print(time.time()-t,len(m[2]))
    for i,y in enumerate((0,35,90)): look(m,f'/home/claude/work/sc/h{i}.jpg',yaw=y,size=560,zoom=0.42)
