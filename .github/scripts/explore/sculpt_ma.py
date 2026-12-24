# sculpt_ma.py OUTDIR [names...] : the statues of the National Mall, sculpted with clay.py and people.py from how they look and from
# their published sizes, written to statues.bin. With names it only makes those, and a picture of each, for checking.
import sys,numpy as np,time
from clay import *
from people import *
def smin(a,b,k): h=np.clip(0.5+0.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def lincoln(q=1):
    """Daniel Chester French's seated Lincoln: made for a man 1.93 m tall, then 4.42 times life"""
    C=Clay((-0.70,-0.02,-0.62),(0.70,1.13,0.72),0.0062/q)
    # what he wears under the coat
    C.ball((0,0.84,-0.135),(0.172,0.20,0.118),0.05); C.ball((0,0.64,-0.100),(0.142,0.17,0.118),0.06); C.ball((0,0.51,-0.12),(0.17,0.12,0.16),0.06); C.bone([(-0.190,0.985,-0.150),(0,0.995,-0.150),(0.190,0.985,-0.150)],[0.062,0.070,0.062],0.05); C.bone([(0.15,1.012,-0.15),(0.04,1.075,-0.125)],[0.040,0.052],0.035,both=True)
    F0=C.F.copy()
    # the coat: a skin a little further out, open down the front
    x,y,z=[a.reshape([-1 if i==j else 1 for j in range(3)]) for i,a in enumerate(C.ax)]
    w=0.045+0.115*np.clip((1.03-y)/0.55,0,1); wedge=np.minimum(z+0.06,w-np.abs(x)); side=np.arctan2(np.abs(x),z+0.13); fold=0.013*(1-1.5*np.abs(2*noise(side*0.9+4,y*0.42+side*0.10,z*0+3,5.0,2)-1))*np.clip((1.0-y)/0.12,0,1)*np.clip((side-0.45)/0.3,0,1)+0.008*np.sin(side*17+noise(x,y,z,6,3)*4)*np.clip((0.82-y)/0.2,0,1)
    lap=0.0085*((np.abs(x)-w<0.052*np.clip((y-0.70)/0.16,0,1))&(y>0.70)&(y<1.03)&~((np.abs(y-0.945)<0.007)&(np.abs(x)-w>0.024))&(z>-0.06)); coat=np.maximum(F0-0.020-fold-lap,wedge); coat=np.maximum(coat,-(y-0.50)); C.F=smin(C.F,coat,0.006)
    # lapels, collar, shirt front, tie, waistcoat buttons
    C.bone([(0.0,1.112,-0.215),(0.055,1.100,-0.185),(0.088,1.070,-0.120),(0.098,1.030,-0.052),(0.104,0.985,-0.012)],[0.020,0.022,0.023,0.022,0.010],0.010,flat=(1,1.5),both=True); C.bone([(0.050,1.085,-0.085),(0.040,1.070,-0.034),(0.016,1.052,-0.012)],[0.014,0.014,0.008],0.004,both=True)
    C.bone([(-0.03,1.040,-0.012),(0,1.034,-0.002),(0.03,1.040,-0.012)],0.012,0.01); C.bone([(0.006,1.033,0.006),(0.036,1.042,0.004),(0.062,1.026,-0.004)],[0.008,0.0165,0.011],0.004,flat=(2,1.6),both=True); C.ball((0,1.033,0.010),(0.012,0.013,0.009),0.003); C.bone([(0.008,1.028,0.006),(0.020,0.990,0.010)],[0.007,0.010],0.004,flat=(2,1.8),both=True)
    for i in range(5): C.ball((0.004,0.93-i*0.065,-0.004+0.052*np.sin(min(1,i/3.5)*1.6)),0.0085,0.003)
    C.bone([(-0.10,0.690,0.030),(-0.04,0.675,0.052),(0.0,0.690,0.056)],0.0028,0.002)
    # legs; his right foot (on the viewer's left) stands a little forward
    for sx,kn,an,fo in ((-1,(0.165,0.590,0.420),(0.150,0.125,0.470),0.0),(1,(0.180,0.585,0.385),(0.175,0.125,0.360),0.0)):
        S=lambda p:(p[0]*sx,p[1],p[2]); hip=(0.100,0.515,-0.06)
        C.bone([S(hip),S(((hip[0]+kn[0])/2,0.560,0.17)),S(kn)],[0.102,0.091,0.072],0.03,fold=crease(0.017,2.6,2.4,0.35,0.7,3+sx)); C.ball(S((kn[0],kn[1]+0.000,kn[2]+0.002)),(0.062,0.060,0.062),0.05)
        mid=tuple((a+b)/2+(0.012 if i==2 else 0) for i,(a,b) in enumerate(zip(kn,an))); C.bone([S(kn),S(mid),S((an[0],an[1]-0.02,an[2]))],[0.070,0.067,0.064],0.03,fold=crease(0.019,2.2,3.0,0.6,0.7,6+sx))
        C.bone([S((an[0],0.075,an[2]-0.050)),S((an[0]+0.004,0.066,an[2]+0.06)),S((an[0]+0.012,0.056,an[2]+0.165)),S((an[0]+0.014,0.050,an[2]+0.205))],[0.050,0.056,0.048,0.036],0.02); C.ball(S((an[0]+0.012,0.060,an[2]+0.150)),(0.056,0.040,0.085),0.02); C.slab(S((an[0]+0.009,0.030,an[2]+0.100)),(0.052,0.013,0.142),0.012,0.004,rot=(0,3*sx,0)); C.slab(S((an[0],0.034,an[2]-0.055)),(0.040,0.022,0.038),0.01,0.004)
        # the seam where the trouser ends over the boot
        C.bone([S((an[0]+0.055*np.sin(t),0.122+0.012*np.cos(t)*-1,an[2]+0.055*np.cos(t))) for t in np.linspace(0,6.283,13)],0.007,0.01)
    # the lap: cloth stretched between the thighs
    C.ball((0,0.53,0.03),(0.12,0.055,0.13),0.05)
    # skirts of the coat, down over the outside of each leg
    for sx in(-1,1):
        def skirt(x,y,z,sx=sx):
            u=(z+0.10)/0.44; xx=sx*(0.205+0.050*np.clip(u,0,1)+0.024*np.clip((0.56-y)/0.3,0,1)); fold=0.024*np.sin(z*46+np.sin(y*9)*1.2+noise(x,y,z,6,4)*3)*np.clip((0.60-y)/0.20,0.15,1); d=np.abs(x-xx-fold*sx)-0.013; lowr=0.17+0.05*np.sin(z*17)-0.02*u; return np.maximum(np.maximum(d*0.75,np.maximum(lowr-y,y-0.605)),np.maximum(-0.20-z,z-(0.335+0.02*np.sin(y*14))))
        C.put(skirt,(-0.33 if sx<0 else 0.16,0.10,-0.22),(-0.16 if sx<0 else 0.33,0.66,0.40),0.045)
        C.bone([(sx*0.17,0.60,-0.05),(sx*0.195,0.605,0.12),(sx*0.222,0.585,0.29)],[0.060,0.045,0.030],0.035)
    # arms along the arms of the chair
    for sx in(-1,1):
        S=lambda p:(p[0]*sx,p[1],p[2]); C.bone([S((0.215,0.965,-0.150)),S((0.315,0.875,-0.150)),S((0.400,0.785,-0.130))],[0.072,0.070,0.064],0.03,fold=crease(0.019,2.0,2.4,0.9,0.7,8+sx)); C.bone([S((0.400,0.785,-0.130)),S((0.445,0.785,0.05)),S((0.480,0.775,0.205))],[0.066,0.060,0.051],0.025,fold=crease(0.018,2.4,2.6,0.1,0.7,11+sx))
        C.bone([S((0.476,0.776,0.188)),S((0.481,0.774,0.216))],[0.054,0.055],0.006); C.bone([S((0.482,0.773,0.210)),S((0.486,0.771,0.236))],[0.041,0.041],0.005)
    hand(C,(-0.490,0.772,0.262),(-0.05,-0.18,1),(-0.10,1,0.2),1,[(16,26,20),(24,30,22),(30,32,22),(34,34,24)],5,1.10,tc=8)
    hand(C,(0.490,0.776,0.262),(0.02,-0.12,1),(0.10,1,0.1),-1,(78,88,48),1,1.10,tc=38)
    # the chair: arms on bundles of rods (fasces), a high back with the flag thrown over it
    C.slab((0,0.215,-0.13),(0.44,0.215,0.36),0.01,0.004)
    for sx in(-1,1):
        C.slab((sx*0.500,0.345,-0.10),(0.118,0.345,0.40),0.012,0.003); C.slab((sx*0.500,0.706,-0.06),(0.132,0.020,0.445),0.014,0.003)
        rod=lambda r,lo,hi,am:(lambda x,y,z:np.maximum(np.sqrt((x-sx*0.500)**2+(z-0.320)**2)-r-am*np.abs(np.sin(np.arctan2(x-sx*0.500,z-0.320)*7)),np.maximum(lo-y,y-hi)))
        C.put(rod(0.098,0.0,0.700,0.011),(sx*0.5-0.115,0,0.205),(sx*0.5+0.115,0.70,0.435),0.002)
        for yy in(0.035,0.655): C.put(rod(0.113,yy-0.018,yy+0.018,0),(sx*0.5-0.12,yy-0.03,0.2),(sx*0.5+0.12,yy+0.03,0.44),0.003)
        for yy in(0.19,0.36,0.53): C.bone([(sx*0.500+0.110*np.sin(t),yy+0.05*np.sin(t*1.0),0.320+0.110*np.cos(t)) for t in np.linspace(-1.7,1.7,9)],0.0075,0.003)
    C.slab((0,0.60,-0.535),(0.60,0.49,0.045),0.015,0.004)
    def drape(x,y,z):    # the flag, hanging down the outer edges and over the top of the back
        f=0.012*np.sin(z*60+noise(x,y,z,5,1)*4+y*2)+0.012*np.sin(x*44+np.sin(y*5)*0.8+noise(x,y*0.4,z,5,6)*3); q=np.maximum(np.maximum(np.abs(x)-0.632-f*0.8,np.abs(z+0.535)-0.075-f*0.8),y-1.085-0.008*np.sin(x*30)); q=np.maximum(q,0.30+0.10*np.sin(np.abs(x)*11)-y); return q*0.8
    C.put(drape,(-0.70,0.18,-0.64),(0.70,1.12,-0.44),0.004)
    C.slab((0,0.006,0.055),(0.655,0.026,0.665),0.004,0.002)
    x,y,z=C.ax; body=C.mesh(52000*q); H=head(dict(long=1,beard=1,hair='swept',nose=1.12,age=0.85)); hm=H.mesh(26000)
    return place(join([body,place(hm,(0,1.193,-0.072),(9,0,0))]),scale=4.42)
A=lambda *p:np.array(p,float)
STAND=dict(hip=[A(-.095,.93,0),A(.095,.93,0)],knee=[A(-.105,.50,.02),A(.105,.50,.02)],ankle=[A(-.11,.095,-.03),A(.11,.095,-.03)],toe=[A(-.22,0,1),A(.22,0,1)],pelvis=A(0,.98,-.01),chest=A(0,1.28,-.005),neck=A(0,1.485,-.02),shoulder=[A(-.185,1.435,-.02),A(.185,1.435,-.02)],elbow=[A(-.27,1.16,-.04),A(.27,1.16,-.04)],wrist=[A(-.285,.90,.05),A(.285,.90,.05)])
def pose(**k):   # 0 is on the viewer's left (the figure's right side)
    J={a:([q.copy() for q in b] if isinstance(b,list) else b.copy()) for a,b in STAND.items()}
    for a,b in k.items():
        if isinstance(b,dict):
            for i,p in b.items(): J[a][i]=A(*p)
        else: J[a]=A(*b)
    return J
def dressed(C,J,w=1.0,leg=(.088,.070,.060),arm=(.064,.056,.044),fold=.010,trunk=(.158,.112),boots=1,seed=0,belly=0,bare=False):
    """legs, trunk and sleeves of someone in ordinary clothes"""
    P,H,N=J['pelvis'],J['chest'],J['neck']; up=(N-P)/np.linalg.norm(N-P); R=w
    C.bone([J['shoulder'][0]*A(.8,1,1)+A(0,-.012,0),N-up*.045,J['shoulder'][1]*A(.8,1,1)+A(0,-.012,0)],[.058*R,.072*R,.058*R],.05); a=np.degrees(np.arctan2(up[2],up[1])); lean=np.degrees(np.arctan2(-up[0],up[1]))
    C.ball(H+up*.045,(trunk[0]*R,.175,trunk[1]*R),.06,rot=(a,0,lean)); C.ball(P*.55+H*.45+A(0,0,belly*.4),(trunk[0]*.93*R,.17,trunk[1]*.95*R+belly),.07,rot=(a,0,lean)); C.ball(P,(.152*R,.12,.115*R),.06,rot=(a*.5,0,0)); C.bone([N-up*.05,N+up*.07],[.062,.054],.03); [C.bone([N+up*.035+A(0,0,-.015),(N*.45+q*.55)+up*.018,q*A(.96,1,1)+up*.004],[.040,.046,.050],.045) for q in J['shoulder']]
    for i in(0,1):
        h,k,n,t=J['hip'][i],J['knee'][i],J['ankle'][i],J['toe'][i]; t=t/np.linalg.norm(t)
        C.bone([h,(h+k)/2,k],[leg[0]*R,leg[0]*.92*R,leg[1]*R],.035,fold=crease(fold,3.2,2.0,.8,.5,seed+i)); m=(k+n)/2+A(0,0,-.012); C.bone([k,m,n+(k-n)*.12],[leg[1]*R,leg[2]*1.08*R,leg[2]*R],.03,fold=crease(fold*1.1,3.4,2.4,.85,.45,seed+4+i))
        if boots:
            d=A(t[0],0,t[2]); d/=np.linalg.norm(d); C.bone([n+A(0,.05,0),n+A(0,-.005,0)],[.050,.047],.02); C.bone([n-d*.045+A(0,-.045,0),n+d*.05+A(0,-.040,0),n+d*.150+A(0,-.055,0),n+d*.195+A(0,-.060,0)],[.040,.045,.043,.030],.015); y=np.degrees(np.arctan2(d[0],d[2])); C.slab(n+d*.075+A(0,-.082,0),(.043,.011,.140),.010,.004,rot=(0,y,0))
        s,e,q=J['shoulder'][i],J['elbow'][i],J['wrist'][i]; C.bone([s,(s*.5+e*.5),e],[arm[0]*R,arm[0]*.95*R,arm[1]*R],.035,fold=crease(fold,2.8,2.0,.9,.5,seed+8+i)); C.bone([e,(e+q)/2,q],[arm[1]*R,arm[1]*.95*R,arm[2]*R],.025,fold=crease(fold,3.0,2.2,.15,.5,seed+12+i))
def cloak(C,c,prof,amp,n,lean=(0,0),flat=.72,k=.03,seed=0,front=None,low=None):
    """cloth hanging round the body: prof [(height, half width)...] top first; amp folds deep at the bottom, n of them"""
    ys=np.array([p[0] for p in prof])[::-1]; rs=np.array([p[1] for p in prof])[::-1]; y0,y1=ys[0],ys[-1]; yy=np.linspace(y0-.15,y1+.05,120); rr=np.interp(yy,ys,rs); g=np.exp(-np.linspace(-2,2,25)**2); rr=np.convolve(np.pad(rr,12,mode='edge'),g/g.sum(),'valid'); ys,rs=yy,rr   # no kinks where the outline changes
    def f(x,y,z):
        t=np.clip((y1-y)/(y1-y0),0,1); X=x-c[0]-lean[0]*t; Z=z-c[1]-lean[1]*t; r=np.interp(np.broadcast_to(y,np.broadcast_shapes(x.shape,y.shape,z.shape)),ys,rs); th=np.arctan2(X,Z/flat); rho=np.sqrt(X**2+(Z/flat)**2); q=noise(np.cos(th)*1.3+3+seed,np.sin(th)*1.3+3,y*1.6,1.0,seed); u=np.sin(th*n+q*7+y*2.0); u=np.sign(u)*np.abs(u)**.8
        d=(rho-r-amp*t**.8*u-amp*.5*(q-.5))*.62; lo=y0+(low(th) if low else 0)+.018*np.sin(th*5+seed); d=np.maximum(np.maximum(d,lo-y),y-y1)
        if front is not None: d=np.maximum(d,np.minimum(Z,front(y)-np.abs(X)))
        return d
    m=rs.max()+amp*2+.05; C.put(f,(c[0]-m-abs(lean[0]),y0-.12,c[1]-m-abs(lean[1])),(c[0]+m+abs(lean[0]),y1,c[1]+m+abs(lean[1])),k)
def shirt(C,J,amp=.010,seed=0,lo=None,hi=None):   # creases over the trunk of a loose shirt, pulling from the shoulders down to the belt
    P,N=J['pelvis'],J['neck']
    def f(x,y,z):
        a=noise(x*1.0+y*.55+3,y*.45,z*1.0,9,seed)-.5; b=noise(x-y*.6+7,y*.5,z,15,seed+1)-.5; low=np.clip(1.25-(y-P[1])/.32,0,1); return 1.5*amp*((.10-np.abs(a))*5*(.5+low)+(.10-np.abs(b))*3*(.4+low))*np.clip((y-P[1]+.02)/.06,0,1)*np.clip((N[1]-.03-y)/.06,0,1)
    c=(P+N)/2; C.move(f,(c[0]-.26,P[1]-.02,c[2]-.30),(c[0]+.26,N[1]-.03,c[2]+.30))
def rifle(C,a,b,k=.006):   # from the butt to the muzzle
    a,b=A(*a),A(*b); d=b-a; P=lambda t:a+d*t; dn=np.cross(np.cross(d,A(0,1,0)),d); dn/=-np.linalg.norm(dn)+1e-9
    C.bone([P(0)+dn*.035,P(.12)+dn*.030,P(.27)+dn*.012],[.030,.028,.020],k,flat=None); C.bone([P(.25)+dn*.008,P(.62)+dn*.006],[.024,.019],k); C.bone([P(.3),P(1)],[.012,.0085],k); C.bone([P(.36)+dn*.03,P(.40)+dn*.095],[.016,.015],k); C.bone([P(.97),P(.97)-dn*.02],.006,k)
def finish(C,tris,heads=(),scale=1.0): 
    m=[C.mesh(tris)]
    for o,p,r,t in heads: m.append(place(head(o).mesh(t),p,r))
    return place(join(m),scale=scale)
def seat(f): return f
def poncho(i):
    def f():
        C=Clay((-.62,-.01,-.55),(.62,1.86,.75),.0125); step=[(.10,.16,-.10),(-.12,-.14,.16),(.06,.10,-.04),(-.05,-.12,.10)][i]; L=(.0,.03,.0,.05)[i]
        J=pose(knee={0:(-.12,.50,.02+step[1]*.6+.03),1:(.12,.50,.02+step[2]*.6+.04)},ankle={0:(-.13,.095+max(0,-step[1])*.25,step[1]-.02),1:(.13,.095+max(0,-step[2])*.25,step[2]-.02)},chest=(0,1.27,.02+L),neck=(0,1.47,.04+L),shoulder={0:(-.19,1.42,.03+L),1:(.19,1.42,.03+L)},elbow={0:(-.29,1.17,-.02+L),1:(.29,1.16,.02+L)},wrist={0:[(-.12,1.02,.24),(-.20,.98,.22),(-.05,1.10,.25),(-.18,.95,.20)][i],1:[(.16,1.08,.28),(.10,1.12,.30),(.20,1.00,.27),(.12,1.18,.29)][i]})
        dressed(C,J,1.0,leg=(.092,.076,.066),fold=.012,seed=i*3)
        # the pack and the belt gear under the poncho, then the poncho itself, blown a little to one side
        C.ball((0,1.22,-.17+L),(.17,.22,.13),.06); C.ball((-.2,.98,-.02),(.09,.10,.09),.05); C.ball((.19,.97,-.04),(.09,.11,.09),.05); wx=(.06,-.05,.09,.03)[i]
        cloak(C,(0,.01+L),[(1.53,.10),(1.47,.19),(1.38,.262),(1.15,.325),(.85,.355),(.56,.40)],.036,(9,8,10,9)[i],(wx,-.05),.84,.05,i*5+1,low=lambda th:.07*np.cos(th*1.0+i)+.03*np.sin(th*3+i)); C.bone([(-.10,1.50,.03+L),(0,1.475,.115+L),(.10,1.50,.03+L)],[.045,.04,.045],.03); C.bone([(-.10,1.52,-.05+L),(.10,1.52,-.05+L)],.05,.04)
        rf=[((-.20,.98,.10),(.34,1.34,.52)),((.24,.92,.12),(-.26,1.44,.46)),((-.22,.94,.14),(.40,1.18,.50)),((-.15,.86,.16),(.20,1.56,.42))][i]; rifle(C,rf[0],rf[1]); 
        for w in J['wrist']: C.ball(w,(.045,.040,.050),.02)
        if i==2: C.bone([(.24,1.30,-.16),(.27,1.92,-.18)],[.008,.004],.004) if False else None
        return finish(C,5200,[(dict(helmet=1,hair='none'),(0,1.655,.075+L),[(4,-12,0),(8,26,0),(2,8,0),(12,-30,0)][i],3000)])
    return f
def jefferson():
    C=Clay((-.55,-.02,-.42),(.55,1.80,.50),.0105); J=pose(knee={0:(-.115,.50,.045),1:(.105,.50,.0)},ankle={0:(-.135,.095,.05),1:(.115,.095,-.05)},elbow={0:(-.27,1.15,-.05),1:(.265,1.17,-.03)},wrist={0:(-.255,.905,.06),1:(.215,1.075,.185)})
    dressed(C,J,1.0,leg=(.080,.060,.048),fold=.004,seed=5)
    # breeches end at the knee; a long coat with a fur collar, open in front over a waistcoat
    cloak(C,(0,-.01),[(1.47,.15),(1.38,.225),(1.18,.215),(1.02,.208),(.80,.262),(.42,.315)],.030,9,(0,-.03),.74,.03,3,front=lambda y:.035+.075*np.clip((1.45-y)/1.0,0,1)); C.bone([(.055,1.53,-.02),(.095,1.45,.055),(.10,1.28,.118),(.095,1.08,.128),(.12,.80,.155)],[.036,.036,.030,.026,.020],.012,both=True,fold=lambda t,an,x,y,z:.007*(noise(x,y,z,60,2)-.5)*2); C.bone([(-.08,1.55,-.06),(0,1.555,-.085),(.08,1.55,-.06)],.040,.02)
    for y in np.linspace(1.33,.98,6): C.ball((0,y,.121-.02*max(0,(y-1.2)*3)),.009,.003)
    C.bone([(-.022,1.475,.055),(0,1.44,.085),(0,1.36,.110)],[.03,.032,.02],.01); C.bone([(-.06,1.495,.04),(0,1.485,.062),(.06,1.495,.04)],.026,.015)
    hand(C,(-.258,.895,.068),(-.05,-1,.25),(-.9,.1,.1),-1,(18,24,16),4,1.0); hand(C,(.212,1.078,.195),(-.75,.05,.6),(.3,.5,.75),1,(62,70,40),1,1.0); C.bone([(.21,.93,.24),(.125,1.27,.27)],.020,.004)
    for i,n in enumerate(J['ankle']): C.slab((n[0]+(-.022 if i==0 else .022),.075,n[2]+.105),(.022,.018,.010),.004,.003)
    return finish(C,16000,[(dict(hair='queue',nose=1.05),(0,1.665,-.015),(-3,0,0),11000)])
def captain():
    C=Clay((-.55,-.02,-.42),(.55,1.80,.50),.012); J=pose(knee={0:(-.12,.50,.05),1:(.12,.50,.0)},ankle={0:(-.15,.095,.07),1:(.13,.095,-.05)},elbow={0:(-.31,1.17,-.06),1:(.33,1.18,-.02)},wrist={0:(-.24,.93,.10),1:(.24,.98,.13)}); dressed(C,J,1.02,leg=(.082,.062,.050),fold=.004,seed=7)
    cloak(C,(0,-.01),[(1.47,.16),(1.38,.232),(1.18,.215),(1.02,.200),(.80,.25),(.50,.30)],.028,9,(0,-.06),.74,.03,4,front=lambda y:.03+.12*np.clip((1.2-y)/.7,0,1)); C.bone([(.05,1.50,.02),(.10,1.40,.105),(.105,1.15,.125),(.10,1.02,.12)],[.026,.032,.028,.02],.01,both=True); C.bone([(-.15,1.02,.09),(0,1.03,.13),(.15,1.02,.09)],.018,.008)
    for sx in(-1,1): C.ball((sx*.205,1.465,-.02),(.062,.026,.060),.01)
    hand(C,(-.235,.925,.11),(.1,-.7,.6),(-.7,.3,.4),-1,(60,60,40),1,1.0); hand(C,(.235,.985,.14),(-.3,-.75,.5),(.6,.4,.6),1,(70,70,40),1,1.0); C.bone([(.20,1.06,.21),(.24,.90,.17),(.40,.16,-.22)],[.014,.016,.010],.004); C.bone([(.15,.98,.20),(.26,.98,.17)],.010,.004)
    return finish(C,9000,[(dict(hair='queue',nose=1.0),(0,1.665,-.01),(-4,18,0),4500)])
def soldiers():
    M=[]
    for i,(px,py,ry) in enumerate(((-.42,-.05,14),(.02,.12,0),(.46,-.10,-16))):
        C=Clay((-.58,-.02,-.45),(.58,1.80,.62),.0125); st=(.10,-.06,.08)[i]
        J=pose(knee={0:(-.13,.50,.02+st*.7),1:(.13,.50,.03-st*.5)},ankle={0:(-.16,.095,st),1:(.16,.095,-st)},elbow=[{0:(-.31,1.18,-.10),1:(.30,1.16,-.02)},{0:(-.30,1.15,-.05),1:(.29,1.15,-.06)},{0:(-.29,1.17,-.02),1:(.32,1.22,-.10)}][i],wrist=[{0:(-.27,.98,.10),1:(.14,1.02,.22)},{0:(-.27,.93,.10),1:(.25,.92,.10)},{0:(-.16,1.00,.21),1:(.25,1.40,.06)}][i])
        dressed(C,J,1.03,leg=(.094,.078,.070),arm=(.062,.050,.040),fold=.013,seed=20+i*5); shirt(C,J,.011,20+i); C.ball((0,.97,0),(.165,.04,.125),.01); C.bone([(-.165,.965,0),(-.10,.965,.115),(0,.965,.135),(.10,.965,.115),(.165,.965,0)],.022,.006)
        if i!=1: C.ball((0,1.27,.0),(.178,.19,.138),.03); C.bone([(.10,1.45,.06),(.105,1.25,.135),(.10,1.06,.13)],[.02,.026,.026],.008,both=True)
        else: [C.bone([(sx*(-.13+.27*t)-.012,1.45-.40*t+sx*.02,.045+.11*np.sin(min(1,t*1.3)*1.57)),(sx*(-.13+.27*t)+.012,1.45-.40*t-sx*.02,.045+.11*np.sin(min(1,t*1.3)*1.57))],.0085,.002) for sx in(-1,1) for t in np.linspace(0,1,26)]
        for q in ((-.17,.94,.02),(.18,.93,.0),(.12,.94,-.12)): C.ball(q,(.05,.085,.045),.02)
        if i==0: rifle(C,(-.34,1.06,-.12),(.30,.93,.42)); hand(C,(-.262,.975,.125),(.5,-.2,.8),(-.5,.7,.3),-1,(66,66,40),1,1.0); hand(C,(.13,1.015,.235),(-.4,-.3,.7),(.4,.6,.5),1,(60,66,40),1,1.0)
        elif i==1: rifle(C,(.30,1.02,-.18),(.22,.80,.66)); hand(C,(-.27,.92,.11),(.0,-.95,.3),(-.9,0,.2),-1,(24,30,20),3,1.0); hand(C,(.25,.91,.12),(-.1,-.7,.6),(.8,.3,.2),1,(60,66,40),1,1.0)
        else: rifle(C,(.10,1.50,-.46),(.36,1.52,.44)); hand(C,(.255,1.405,.075),(.05,.75,.4),(.6,-.1,.6),1,(66,66,40),1,1.0); hand(C,(-.155,.995,.22),(.7,-.3,.4),(-.2,.6,.7),-1,(30,34,20),2,1.0)
        m=finish(C,5600,[(dict(hair='short',nose=[1,1.05,.95][i]),(0,1.665,-.005),[(2,-22,0),(-2,-14,0),(0,-6,0)][i],3000)]); 
        if i!=1: H=Clay((-.19,-.08,-.19),(.19,.16,.19),.010); H.ball((0,.055,-.01),(.092,.085,.108),.01); H.ball((0,.040,-.005),(.158,.013,.172),.015); H.bone([(np.sin(t)*.096,.058,np.cos(t)*.112-.01) for t in np.linspace(0,6.28,14)],.006,.004); H.move(lambda x,y,z:.007*(noise(x,y,z,14,3)-.5)*2+.012*np.sin(np.arctan2(x,z)*3+1)*np.clip((np.sqrt(x*x+z*z)-.10)/.05,0,1)*0,(-.19,-.08,-.19),(.19,.16,.19)); m=join([m,place(H.mesh(900),(0,1.735,-.012),(6,[-22,0,-6][i],0))])
        M.append(place(m,(px,0,py),(0,ry,0)))
    B=Clay((-1.1,-.12,-.6),(1.15,.02,.75),.03); B.slab((0,-.05,.05),(1.0,.06,.52),.03,.02); return join(M+[B.mesh(800)])
def nurses():
    M=[]
    # one sits on sandbags holding a wounded man across her lap, one stands and looks to the sky, one kneels behind
    C=Clay((-.75,-.02,-.45),(.75,1.35,.85),.013); J=pose(hip={0:(-.10,.50,-.05),1:(.10,.50,-.05)},knee={0:(-.19,.52,.36),1:(.17,.50,.38)},ankle={0:(-.20,.095,.36),1:(.19,.095,.30)},pelvis=(0,.53,-.08),chest=(0,.84,-.06),neck=(0,1.05,-.03),shoulder={0:(-.17,.995,-.05),1:(.17,.995,-.05)},elbow={0:(-.28,.76,.05),1:(.27,.74,.04)},wrist={0:(-.24,.72,.27),1:(.12,.66,.30)}); dressed(C,J,.93,fold=.012,seed=41); shirt(C,J,.011,41)
    C.bone([(-.31,.725,.22),(-.05,.665,.20),(.20,.60,.24)],[.135,.128,.125],.05,flat=(1,1.2),fold=crease(.012,3,2,.5,1,3)); C.bone([(.20,.60,.24),(.50,.62,.36),(.58,.22,.44)],[.095,.082,.066],.03,fold=crease(.013,3,2,.5,1,4)); C.bone([(.18,.57,.16),(.46,.50,.10),(.62,.12,.16)],[.095,.082,.066],.03,fold=crease(.013,3,2,.5,1,5)); C.bone([(-.32,.72,.30),(-.26,.42,.46),(-.22,.20,.52)],[.055,.048,.038],.03,fold=crease(.010,3,2,.5,1,6)); C.ball((-.22,.15,.53),(.035,.06,.03),.01)
    for q in ((-.35,.12,-.1),(.0,.12,-.12),(.36,.12,-.08),(-.18,.32,-.14),(.18,.32,-.14)): C.slab(q,(.17,.075,.125),.05,.015,rot=(4*np.sin(q[0]*20),6*np.sin(q[0]*9),3))
    for w in J['wrist']: C.ball(w,(.04,.035,.05),.02)
    M.append(finish(C,8500,[(dict(hair='bun',fem=1),(0,1.225,.02),(18,-14,0),3000),(dict(hair='short'),(-.50,.77,.235),(-70,10,90),2500)]))
    C=Clay((-.5,-.02,-.4),(.5,1.75,.45),.013); J=pose(elbow={0:(-.25,1.17,-.05),1:(.24,1.16,.0)},wrist={0:(-.27,.93,.05),1:(.10,1.02,.17)}); dressed(C,J,.92,fold=.012,seed=51); shirt(C,J,.011,51); C.ball((-.27,.88,.06),(.03,.06,.04),.01); C.ball((.07,1.02,.19),(.05,.035,.035),.01); C.bone([(-.15,.965,0),(-.09,.965,.105),(0,.965,.122),(.09,.965,.105),(.15,.965,0)],.018,.006); M.append(place(finish(C,4600,[(dict(hair='short',fem=1),(0,1.655,-.055),(-26,20,0),2500)],.95),(-.15,0,-.62),(0,-60,0)))
    C=Clay((-.5,-.02,-.55),(.5,1.25,.5),.013); J=pose(hip={0:(-.10,.42,-.05),1:(.10,.42,-.05)},knee={0:(-.13,.09,.24),1:(.14,.46,.34)},ankle={0:(-.13,.10,-.20),1:(.15,.095,.32)},toe={0:(0,0,1),1:(.1,0,1)},pelvis=(0,.46,-.07),chest=(0,.76,.02),neck=(0,.95,.09),shoulder={0:(-.165,.90,.06),1:(.165,.90,.06)},elbow={0:(-.24,.66,.14),1:(.23,.66,.14)},wrist={0:(-.12,.56,.32),1:(.12,.56,.32)}); dressed(C,J,.92,fold=.012,seed=61); shirt(C,J,.011,61); C.ball((0,.55,.36),(.11,.075,.10),.02); M.append(place(finish(C,4600,[(dict(hair='swept',fem=1),(0,1.085,.20),(24,0,0),2200)]),(.55,0,-.55),(0,140,0)))
    return join(M)
def einstein():
    C=Clay((-.75,-.02,-.45),(.70,1.45,1.05),.012); J=pose(hip={0:(-.11,.46,-.02),1:(.11,.46,-.02)},knee={0:(-.24,.62,.36),1:(.16,.44,.44)},ankle={0:(-.17,.105,.42),1:(.20,.10,.84)},toe={0:(-.2,0,1),1:(.1,0,1)},pelvis=(0,.50,-.05),chest=(.0,.80,-.10),neck=(0,1.015,-.07),shoulder={0:(-.195,.955,-.08),1:(.195,.955,-.08)},elbow={0:(-.40,.74,-.06),1:(.34,.70,.02)},wrist={0:(-.42,.47,.04),1:(.16,.58,.26)}); dressed(C,J,1.08,leg=(.100,.082,.072),arm=(.070,.062,.052),fold=.018,trunk=(.172,.128),seed=71,belly=.03)
    cloak(C,(0,-.07),[(1.0,.16),(.9,.215),(.7,.225),(.50,.235)],.016,7,(0,.02),.80,.04,9); C.bone([(-.07,1.045,-.02),(0,1.025,.025),(.07,1.045,-.02)],.030,.01); hand(C,(-.425,.455,.045),(-.2,-.75,.6),(-.5,.6,.3),-1,(20,28,18),6,1.05); hand(C,(.15,.575,.275),(-.85,-.1,.4),(.1,.9,.2),1,(20,26,16),4,1.05); C.slab((.03,.565,.33),(.105,.006,.14),.004,.003,rot=(8,20,-6)); C.slab((.02,.575,.335),(.10,.004,.135),.003,.002,rot=(9,30,-6))
    # rough clay thumbed on all over, the way the sculptor left it
    C.move(lambda x,y,z:.011*(noise(x,y,z,24,3)-.5)*2+.006*(noise(x,y,z,60,5)-.5)*2,(-.75,.12,-.45),(.70,1.02,1.05))
    return finish(C,13000,[(dict(hair='wild',tash=1.35,nose=1.15,age=.95),(0,1.20,-.015),(10,-8,0),10000)])
def roosevelt():
    C=Clay((-.75,-.02,-.55),(.75,1.40,.85),.013); J=pose(hip={0:(-.11,.50,-.05),1:(.11,.50,-.05)},knee={0:(-.14,.54,.38),1:(.14,.54,.38)},ankle={0:(-.13,.10,.42),1:(.13,.10,.42)},pelvis=(0,.53,-.08),chest=(0,.84,-.10),neck=(0,1.05,-.08),shoulder={0:(-.20,.985,-.09),1:(.20,.985,-.09)},elbow={0:(-.30,.72,-.02),1:(.30,.72,-.02)},wrist={0:(-.20,.60,.24),1:(.18,.62,.24)}); dressed(C,J,1.05,fold=.012,seed=81)
    # the long cape over his shoulders, knees and chair
    cloak(C,(0,.02),[(1.06,.13),(.98,.25),(.78,.36),(.55,.43),(.10,.50)],.045,11,(0,.10),1.0,.05,12,low=lambda th:.10*np.cos(th)); C.slab((0,.50,-.36),(.30,.50,.03),.02,.01); hand(C,(-.20,.62,.40),(.3,-.35,.9),(-.1,.9,.3),-1,(20,28,18),4,1.05); hand(C,(.18,.64,.40),(-.3,-.35,.9),(.1,.9,.3),1,(20,28,18),4,1.05)
    return finish(C,10000,[(dict(hair='short',nose=1.02,age=.6),(0,1.235,-.045),(0,0,0),5500)])
def horse(C,lift=0,wings=0,seed=0):   # facing z, 1.6 m at the shoulder; lift: which front leg is up
    C.ball((0,1.26,.46),(.27,.34,.34),.08); C.ball((0,1.23,.02),(.285,.31,.55),.10); C.ball((0,1.31,-.48),(.275,.31,.37),.08); C.ball((.11,1.16,.68),(.13,.16,.12),.05,both=True); C.ball((.15,1.36,.34),(.10,.24,.17),.05,both=True,rot=(20,0,0)); C.ball((.17,1.20,-.46),(.12,.25,.24),.05,both=True)
    N=[A(0,1.42,.56),A(0,1.70,.80),A(0,1.98,.96),A(0,2.10,1.03)]; C.bone(N,[.235,.180,.135,.112],.06,flat=(0,1.35)); C.bone([A(0,2.09,1.06),A(0,1.99,1.24),A(0,1.86,1.42),A(0,1.80,1.50)],[.120,.100,.072,.066],.03,flat=(0,1.2)); C.ball((0,1.97,1.14),(.075,.11,.11),.03); C.bone([(.055,2.18,1.02),(.065,2.31,1.00)],[.032,.006],.01,both=True); C.ball((.078,2.03,1.21),(.018,.022,.028),.006,both=True); C.ball((.038,1.80,1.535),(.014,.020,.016),.006,'-',both=True); C.bone([(-.05,1.76,1.50),(.05,1.76,1.50)],.007,.004,'-')
    m=[A(0,2.20,1.02),A(0,2.10,.86),A(0,1.86,.68),A(0,1.62,.46)]; [C.bone([p+A(.035,0,0),p+A(.10,-.12-.03*np.sin(i*2.1),-.02+.03*np.sin(i)),p+A(.11,-.26,.02)],[.034,.036,.010],.012) for i,p in enumerate([m[0]*(1-t)+m[1]*t if t<=1 else m[1]*(2-t)+m[2]*(t-1) if t<=2 else m[2]*(3-t)+m[3]*(t-2) for t in np.linspace(0,3,15)])]; C.bone(m,[.045,.055,.055,.035],.03)
    [C.bone([(x*.3,1.48,-.80),(x*.8,1.44,-1.02),(x*1.3,1.0,-1.16),(x,.62,-1.08)],[.045,.055,.050,.012],.02) for x in(-.05,.0,.05)]
    for i,x in enumerate((-.155,.155)):
        L=[(x,1.12,.50),(x*1.02,.90,.86),(x,.52,.74),(x,.40,.78)] if i==lift else [(x,1.10,.50),(x,.64,.55),(x,.20,.52),(x,.11,.55)]
        C.bone(L,[.125,.066,.046,.052],.04); C.ball(L[1],(.066,.075,.07),.02); q=A(*L[3]); C.bone([q,q+(A(0,-.10,.02) if i!=lift else A(0,-.10,-.06))],[.050,.066],.008)
        z=.10 if i==lift else -.08; H=[(x*1.05,1.14,-.48),(x*1.1,.80,-.42+z),(x,.52,-.74+z),(x,.18,-.66+z),(x,.10,-.62+z)]; C.bone(H,[.17,.105,.056,.045,.052],.05); q=A(*H[4]); C.bone([q,q+A(0,-.08,.02)],[.050,.066],.008)
    if wings:
        for s_ in(-1,1):
            C.bone([(s_*.20,1.42,.30),(s_*.34,1.95,.10),(s_*.36,2.35,-.25)],[.085,.075,.045],.03)
            for i in range(13): t=i/12; r0=A(s_*(.22+.14*min(1,t*1.8)),1.45+.88*t,.28-.50*t); d=A(s_*(.03+.10*t),-.10+.72*t,-1.0+.25*t); d/=np.linalg.norm(d); L=.55+.62*np.sin(t*2.2); C.bone([r0,r0+d*L*.6,r0+d*L],[.050,.052,.018],.010,flat=(0,1.9))
def arts(peg):
    def f():
        C=Clay((-.62,-.02,-1.30),(.62,2.95,1.68),.0175); horse(C,1 if peg else 0,peg)
        if not peg: J=pose(hip={0:(-.13,1.58,-.06),1:(.13,1.58,-.06)},knee={0:(-.33,1.30,.26),1:(.33,1.30,.26)},ankle={0:(-.35,.88,.12),1:(.35,.88,.12)},toe={0:(-.2,0,1),1:(.2,0,1)},pelvis=(0,1.62,-.08),chest=(0,1.93,-.06),neck=(0,2.15,-.03),shoulder={0:(-.21,2.09,-.05),1:(.21,2.09,-.05)},elbow={0:(-.32,1.82,.04),1:(.33,1.82,.02)},wrist={0:(-.14,1.72,.30),1:(.17,1.70,.30)}); dressed(C,J,1.12,leg=(.095,.078,.062),arm=(.072,.062,.046),fold=.004,seed=3)
        M=[finish(C,15000,[] if peg else [(dict(hair='curly',beard=.8),(0,2.34,.0),(4,0,0),3000)])]
        for k,(px,pz,ry) in enumerate(((-.66,.55,6),(.66,.42,-6)) if peg else ((-.68,.55,4),)):
            D=Clay((-.5,-.02,-.45),(.5,1.75,.5),.0165); st=.14 if k==0 else -.12; J=pose(knee={0:(-.10,.50,.08+st*.6),1:(.10,.50,.08-st*.6)},ankle={0:(-.11,.095,st),1:(.11,.12,-st)},elbow={0:(-.28,1.18,.02),1:(.27,1.20,.0)},wrist={0:(-.16,1.10,.24),1:(.20,1.16,.24)}); dressed(D,J,1.0,fold=.004,seed=11+k)
            cloak(D,(0,0),[(1.10,.135),(1.0,.165),(.80,.185),(.45,.215),(.10,.26)] if k==0 else [(1.02,.150),(.90,.185),(.62,.21)],.022,8,(0,-.04),.85,.03,k+5)
            if peg: D.bone([(-.24,1.02,.26),(0,1.10,.30),(.24,1.22,.27)],[.05,.07,.055],.02,fold=lambda t,an,x,y,z:.012*np.sin(t*40))
            else: D.ball((-.22,1.05,.30),(.31,.31,.05),.01,rot=(0,-24,0)); D.ball((-.235,1.05,.345),(.07,.07,.04),.01)
            M.append(place(finish(D,4600,[(dict(hair='bun' if k==0 else 'curly',fem=1-k),(0,1.665,-.005),(0,0,0),2600)]),(px,0,pz),(0,ry,0)))
        B=Clay((-1.05,-.16,-1.3),(1.05,.03,1.2),.05); B.slab((0,-.07,-.05),(.95,.07,1.12),.02,.02); return join(M+[B.mesh(300)])
    return f
def hat(m,o,brim=.150): H=Clay((-.19,-.08,-.20),(.19,.17,.20),.010); H.ball((0,.060,-.008),(.090,.075,.106),.01); H.ball((0,.140,-.008),(.030,.018,.080),.02,'-'); H.ball((0,.022,.0),(brim,.012,brim*1.12),.012); return join([m,place(H.mesh(900),*o)])
def man():      # waiting in a line, collar up, hands in his coat pockets
    C=Clay((-.5,-.02,-.4),(.5,1.75,.45),.0125); J=pose(chest=(0,1.27,.0),neck=(0,1.47,.02),shoulder={0:(-.18,1.405,.0),1:(.18,1.405,.0)},elbow={0:(-.285,1.14,-.05),1:(.285,1.14,-.05)},wrist={0:(-.20,.95,.10),1:(.20,.95,.10)}); dressed(C,J,1.02,fold=.012,arm=(.068,.060,.052),seed=101)
    cloak(C,(0,0),[(1.46,.15),(1.36,.225),(1.12,.218),(.95,.228),(.70,.250),(.42,.27)],.018,7,(0,-.01),.74,.035,21,front=lambda y:.0+.03*np.clip((.9-y)/.5,0,1)); C.bone([(-.10,1.49,-.02),(-.075,1.50,.065),(-.03,1.42,.115)],[.030,.030,.014],.01,both=True); shirt(C,J,.006,101)
    return hat(finish(C,6500,[(dict(hair='short',age=.7),(0,1.645,.03),(10,0,0),3500)]),((0,1.715,.022),(12,0,0)))
def eleanor():
    C=Clay((-.5,-.02,-.4),(.5,1.75,.45),.012); J=pose(elbow={0:(-.25,1.16,.0),1:(.25,1.16,.0)},wrist={0:(-.07,1.02,.20),1:(.09,.98,.21)}); dressed(C,J,.96,leg=(.075,.058,.046),fold=.004,seed=111)
    cloak(C,(0,0),[(1.46,.14),(1.36,.205),(1.14,.200),(.98,.215),(.70,.235),(.36,.25)],.020,8,(0,-.01),.76,.035,23); C.bone([(-.085,1.505,-.02),(-.06,1.495,.055),(0,1.465,.095)],[.030,.030,.024],.015,both=True); hand(C,(-.065,1.015,.215),(.8,-.3,.4),(0,.8,.6),-1,(40,46,30),2,.95); hand(C,(.085,.975,.225),(-.85,.0,.4),(0,.8,.6),1,(40,46,30),2,.95)
    return finish(C,10000,[(dict(hair='swept',fem=.7,age=.6),(0,1.655,.0),(0,8,0),7000)])
def fala():     # a small shaggy terrier, sitting up
    C=Clay((-.22,-.01,-.30),(.22,.62,.32),.0075); C.ball((0,.20,-.05),(.115,.16,.17),.05,rot=(-28,0,0)); C.ball((0,.12,-.14),(.13,.115,.13),.04); C.ball((0,.29,.07),(.095,.13,.09),.04); C.ball((0,.43,.09),(.075,.075,.095),.03); C.bone([(0,.42,.12),(0,.395,.24)],[.055,.045],.02); C.bone([(0,.36,.20),(0,.32,.20)],[.042,.02],.02); C.ball((0,.425,.285),(.016,.013,.013),.004); C.bone([(.038,.49,.07),(.048,.575,.065)],[.028,.006],.01,both=True); C.bone([(.062,.25,.11),(.06,.03,.13),(.06,.022,.17)],[.042,.034,.030],.015,both=True); C.ball((.10,.05,-.02),(.05,.045,.10),.02,both=True); C.bone([(0,.10,-.25),(0,.22,-.28)],[.03,.012],.02)
    C.move(lambda x,y,z:.010*np.sin(np.arctan2(x,z+.05)*22+noise(x,y,z,30,2)*7+y*30)*np.clip((.5-y)/.1,0.2,1),(-.22,.0,-.30),(.22,.6,.32)); return C.mesh(6000)
def mason():
    C=Clay((-.75,-.02,-.45),(.75,1.45,1.05),.0125); J=pose(hip={0:(-.11,.48,-.02),1:(.11,.48,-.02)},knee={0:(-.17,.50,.42),1:(.05,.62,.44)},ankle={0:(-.16,.10,.44),1:(-.20,.44,.66)},toe={0:(-.1,0,1),1:(-.5,0,.9)},pelvis=(0,.52,-.06),chest=(0,.83,-.10),neck=(0,1.045,-.08),shoulder={0:(-.185,.985,-.09),1:(.185,.985,-.09)},elbow={0:(-.42,.88,-.10),1:(.30,.72,-.02)},wrist={0:(-.62,.80,.02),1:(.22,.62,.22)}); dressed(C,J,1.0,leg=(.082,.062,.050),fold=.005,seed=121); cloak(C,(0,-.06),[(1.02,.155),(.92,.225),(.72,.215),(.52,.245)],.014,7,(0,.0),.78,.03,31,front=lambda y:.06); hand(C,(-.635,.795,.03),(-.7,-.6,.3),(-.3,.7,.5),-1,(26,32,20),4,1.0); hand(C,(.215,.615,.235),(-.4,-.4,.8),(.2,.9,.3),1,(30,36,24),3,1.0)
    return finish(C,9000,[(dict(hair='queue',age=.6),(0,1.23,-.055),(4,-24,0),5000)])
def rock(lo,hi,h,shape,seed,tris,rough=.35):   # a boulder: shape(x, y, z) is the plain block, broken up wherever it isn't cut smooth (smooth(x, y, z) 0 to 1)
    C=Clay(lo,hi,h); x,y,z=[a.reshape([-1 if i==j else 1 for j in range(3)]) for i,a in enumerate(C.ax)]; d,s=shape(x,y,z); big=noise(x,y,z,.42,seed)-.5; mid=noise(x,y*.6,z,1.1,seed+1)-.5; fine=noise(x,y,z,3.2,seed+2)-.5; st=np.abs(noise(x,y*2.2,z,.9,seed+3)-.5); q=lambda v,n:(np.floor(v*n)+np.clip((v*n-np.floor(v*n))*3-1,0,1))/n; ch=q(noise(x+y*.25,y*.5,z,.62,seed+4)-.5,7)*1.5+q(noise(x-y*.2,y*.8,z+x*.3,1.5,seed+5)-.5,5)*.55; C.F=np.asarray((d+s*(big*.8+ch+fine*.10+np.maximum(0,.05-st)*2.0)*rough*2)*.7,np.float32); return C
def mount(i):   # half of the Mountain of Despair: broken stone all round but for the side where the Stone of Hope was cut out of it
    def f():
        sg=-1 if i==0 else 1
        def shape(x,y,z):
            X=x*sg; cutx=-2.6-X; top=y-9.1-.0*x; d=np.maximum(np.maximum(cutx,X-2.6-.6*np.clip((5-y)/5,0,1)),np.maximum(np.abs(z)-2.9-.5*np.clip((6-y)/6,0,1),np.maximum(top,-y-.5))); s=np.clip((X+2.25)/.55,0,1); return d,s
        return rock((-4.2,-.6,-4.4),(4.2,9.9,4.4),.14,shape,30+i*7,14000).mesh(14000)
    return f
def hope():
    """the Stone of Hope: a slab nine metres high with the figure coming out of its front from the shins up"""
    k=4.72; C=Clay((-.62,-.10,-1.10),(.62,2.02,.36),.0135)
    def shape(x,y,z): d=np.maximum(np.maximum(np.abs(x)-.415,np.abs(z+.62)-.63+.05*np.clip(y/2,0,1)),np.maximum(y-1.88-.02*np.sin(x*9),-y-.08)); s=np.clip((-.02-z)/.05,0,1)*np.clip((np.abs(x)-.385)/.02+np.clip((y-1.80)/.05,0,1)+np.clip((-1.2-z)/.03,0,1)*0,0,1); return d,s
    x,y,z=[a.reshape([-1 if i==j else 1 for j in range(3)]) for i,a in enumerate(C.ax)]; d,s=shape(x,y,z); side=np.clip((np.abs(x)-.36)/.05,0,1)*0; r=(noise(x,y,z,2.1,3)-.5)*.10+(noise(x,y*.6,z,5.5,4)-.5)*.05+(noise(x,y,z,16,5)-.5)*.014; edge=np.clip((-.05-z)/.10,0,1)*np.clip((.97-np.abs(z+.62)/.62)/.1,0,1)*0+np.clip((y-1.78)/.08,0,1)+np.clip((-1.12-z)/.05,0,1); C.F=np.asarray((d+r*np.clip(edge,0.06,1))*.8,np.float32)
    J=pose(pelvis=(0,.98,-.03),chest=(0,1.28,-.02),neck=(0,1.485,-.03),hip={0:(-.095,.93,-.02),1:(.095,.93,-.02)},knee={0:(-.11,.50,.02),1:(.105,.50,.0)},ankle={0:(-.12,.06,.03),1:(.115,.06,.0)},elbow={0:(-.285,1.175,.03),1:(.285,1.185,.03)},wrist={0:(.075,1.255,.185),1:(-.115,1.175,.195)})
    dressed(C,J,1.05,leg=(.098,.086,.080),arm=(.074,.068,.052),fold=.012,trunk=(.172,.128),boots=0,seed=91)
    cloak(C,(0,-.02),[(1.46,.17),(1.38,.236),(1.18,.228),(1.0,.232),(.78,.252)],.014,7,(0,0),.72,.03,15,front=lambda y:.012+.05*np.clip((1.47-y)/.25,0,1)*np.clip((y-1.2)/.1,0,1)+.06*np.clip((.95-y)/.2,0,1)); C.bone([(.045,1.52,.03),(.075,1.43,.098),(.040,1.30,.138)],[.018,.026,.012],.006,flat=(2,1.6),both=True); C.bone([(-.05,1.505,.045),(0,1.485,.075),(.05,1.505,.045)],.020,.01); C.bone([(0,1.475,.082),(0,1.40,.112),(0,1.30,.128)],[.018,.017,.020],.005)
    hand(C,(-.10,1.17,.20),(-.95,.12,.05),(0,.15,1),1,(20,24,14),3,1.12); hand(C,(.085,1.262,.20),(.9,.22,.1),(0,.1,1),-1,(60,66,40),1,1.12); C.bone([(-.13,1.08,.235),(-.055,1.29,.225)],.018,.004)
    m=[C.mesh(21000)]; m.append(place(head(dict(hair='short',tash=1,nose=1.22,age=.3)).mesh(11000),(0,1.675,.015),(2,10,0),(1.12,1.04,1.08))); return place(join(m),scale=k)
MAKE=dict(lincoln=(lincoln,.28),jefferson=(jefferson,.22),hope=(hope,.25),mount0=(mount(0),.25),mount1=(mount(1),.25),poncho0=(poncho(0),.22),poncho1=(poncho(1),.22),poncho2=(poncho(2),.22),poncho3=(poncho(3),.22),soldiers=(soldiers,.2),nurses=(nurses,.2),einstein=(einstein,.2),captain=(captain,.2),roosevelt=(roosevelt,.2),man=(man,.25),eleanor=(eleanor,.2),fala=(fala,.2),mason=(mason,.2),valor=(arts(0),.25),pegasus=(arts(1),.25))
if __name__=='__main__':
    out,names=sys.argv[1],sys.argv[2:]; items=[]
    for n,(f,lo) in MAKE.items():
        if names and n not in names: continue
        t=time.time(); m=f(); items.append((n,m,0)); print(n,len(m[2]),'triangles',round(time.time()-t,1),'s',m[0].min(0).round(2),m[0].max(0).round(2),flush=True)
        if names:
            for i,y in enumerate((0,50)): look(m,f'{out}/{n}{i}.jpg',yaw=y,size=640)
        else:
            import fast_simplification as fs; v,fc=fs.simplify(m[0].astype(np.float32),np.asarray(m[2]).astype(np.uint32),target_count=int(len(m[2])*lo),agg=4); from scipy.spatial import cKDTree; items.append((n,(v,m[1][cKDTree(m[0]).query(v)[1]],fc),1))
    if not names: save(f'{out}/statues.bin',items)
