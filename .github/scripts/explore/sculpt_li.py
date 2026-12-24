# sculpt_li.py OUTDIR [cell size] : the Statue of Liberty, sculpted with clay.py and people.py, written to statues.bin.
# She is worked at one twentieth of her size (so about as tall as a person): x to the viewer's right, y up from her heels, z to the
# front, all divided by 20. The pose, the width and depth at every height, the lean of the tablet and the line of the raised arm
# follow the 1,659 laser points the 2014 survey (NY_NewYorkCity) has on her; the published sizes (nps.gov) give the head, the
# hands and the tablet. How the cloth falls is from how she looks.
# clay.look() makes a picture of any part to check. She takes about ten minutes.
import sys,numpy as np,time
from clay import *
from people import *
rad=np.radians
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def smin(a,b,k): h=np.clip(0.5+0.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def pleat(s,sharp=.62): return np.abs(np.sin(np.pi*s))**sharp*1.35-.85       # broad round ridges, narrow deep valleys: -0.85 to 0.5
def curve(rows):   # smooth columns against height
    from scipy.interpolate import PchipInterpolator as P; r=np.array(rows,float); return [P(r[:,0],r[:,i],extrapolate=True) for i in range(1,r.shape[1])]
CORE=[(-.05,-.015,-.028,.258,.215),(0,-.015,-.028,.254,.212),(.12,-.015,-.022,.228,.190),(.30,-.012,-.012,.200,.170),(.50,0,0,.188,.160),(.70,.008,.012,.184,.160),(.86,.010,.015,.190,.162),(1.0,.0,.034,.184,.168),(1.12,-.004,.046,.178,.170),(1.25,-.006,.050,.190,.168),(1.33,0,.034,.182,.140),(1.385,.004,.014,.150,.100),(1.43,.010,.015,.075,.070),(1.50,.013,.030,.056,.060),(1.60,.013,.030,.05,.05)]
cx_,cz_,a_,b_=curve(CORE)
def limb(C,pts,rs,k=.02,n=18,**o):   # a bone through smooth curves of points and of thicknesses
    from scipy.interpolate import PchipInterpolator as Q; p=np.array(pts,float); u=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; v=np.linspace(0,u[-1],n); C.bone(list(Q(u,p)(v).astype(np.float32)),[float(r) for r in Q(u,np.array(rs,float))(v)],k,**o)
def surf(th,y,out=0):    # a spot on the body at an angle (degrees: 0 the front, 90 her left, -90 her right) and a height
    t=rad(th); return np.array([cx_(y)+(a_(y)+out)*np.sin(t),y,cz_(y)+(b_(y)+out)*np.cos(t)],float)
UP=[(-180,1.43),(-160,1.37),(-135,1.17),(-110,1.015),(-85,.985),(-60,.985),(-30,1.015),(0,1.055),(25,1.105),(42,1.17),(52,1.34),(62,1.50),(180,1.50)]     # the cloak's upper edge
LOW=[(-180,.13),(-150,.17),(-120,.25),(-90,.30),(-60,.275),(-30,.315),(0,.385),(30,.47),(55,.53),(75,.50),(100,.36),(140,.17),(180,.13)]     # and its hem
def body(h=.005):
    C=Clay((-.36,-.012,-.36),(.44,1.72,.36),h); x,y,z=[a.reshape([-1 if i==j else 1 for j in range(3)]) for i,a in enumerate(C.ax)]
    X=x-cx_(y); Z=z-cz_(y); a,b=a_(y),b_(y); th=np.degrees(np.arctan2(X/a,Z/b)); rho=np.sqrt((X/a)**2+(Z/b)**2); core=(rho-1)*np.minimum(a,b)*(.72+.28*np.clip(rho,0,1))
    C.F=np.minimum(C.F,np.maximum(core,y-1.455)).astype(np.float32); C.bone([(.012,1.40,.028),(.014,1.50,.045)],[.066,.054],.03)
    # the legs push the cloth out: her left stands, her right trails with the heel up
    C.bone([(-.085,.86,.03),(-.105,.50,.112),(-.135,.13,-.115)],[.105,.076,.060],.085); C.bone([(.095,.86,.02),(.105,.48,.055),(.105,.08,.045)],[.105,.078,.070],.085)
    C.ball((-.105,.515,.118),(.062,.085,.058),.05); C.bone([(-.13,.02,-.10),(-.16,.05,-.215)],[.085,.062],.10); C.bone([(-.19,.0,-.10),(-.225,.0,-.12)],[.06,.05],.08)      # the knee; the hem dragged back over the lifted heel
    C.bone([(-.10,1.27,.115),(-.085,1.255,.125)],[.066,.060],.05); C.bone([(.085,1.27,.115),(.085,1.255,.125)],[.066,.060],.05)      # the breast
    C.bone([(-.13,1.385,.012),(0,1.40,.0),(.15,1.375,.0)],[.062,.064,.066],.05); C.bone([(-.165,1.36,.045),(-.178,1.22,.045),(-.165,1.02,.070)],[.058,.055,.055],.05)
    # ---- the gown: long pleats down to the feet, finer over the breast
    q=noise(np.sin(rad(th))*1.6+5,np.cos(rad(th))*1.6+3,y*1.5,1.0,2); q2=noise(np.sin(rad(th))*3+1,np.cos(rad(th))*3+8,y*3.0,1.0,5)
    s=th/360*27+q*3.2+q2*.7; amp=np.interp(y,[0,.1,.35,.8,1.0,1.4],[.030,.028,.022,.013,.006,.003]); knee=1-.72*np.exp(-(((th+38)/30)**2+((y-.52)/.17)**2))
    big=noise(np.sin(rad(th))*1.1+9,np.cos(rad(th))*1.1+2,y*.6,1.0,8); gown=amp*knee*(pleat(s)*(.7+.6*q2))+.030*(big-.5)*ss(.95,.4,y)
    top=ss(1.02,1.10,y)*ss(-150,-125,th)*ss(48,30,th)       # over her right breast the folds run down from the shoulder to the girdle
    ang=np.degrees(np.arctan2(x+.135,np.maximum(1.50-y,.01))); fan=ang/8.5+q2*1.9; vy=y-(1.435-.0-1.15*np.abs(x-.012)*0-.0)+.0; neck=(np.hypot((x-.012)/.080,(y-1.485)/.15)+.35*q2+.15*np.sin(x*38))      # loose folds hanging from the shoulders
    fr=ss(75,45,np.abs(th)); bod=.0125*(.45+1.1*q)*pleat(fan,.75)*ss(1.42,1.33,y)*(1-ss(2.0,1.35,neck)*fr)+.0105*pleat(neck*3.1,.75)*ss(2.15,1.55,neck)*ss(.60,.85,neck)*fr
    # ---- the cloak: from her left shoulder down the back, round under the right arm and across to the left arm
    th2=th; up=np.interp(th2,*np.array(UP).T); low=np.interp(th2,*np.array(LOW).T)+.020*np.sin(th2*.16+1)+.014*(np.abs(((th2/27)%1)-.5)*4-1)
    inside=np.minimum((up-y)/.012,(y-low)/.010); M=ss(-.5,.7,inside)*ss(0,.03,1.47-y)
    tA,tB=-112.,52.; t=np.clip((th-tA)/(tB-tA),.02,.98); yA,yB=.945,1.13; w=(t**.62)*((1-t)**1.15); w=np.maximum(w/(.35**.62*.65**1.15),.42); sag=((yA+(yB-yA)*t)-y)/w
    n1=noise(th/42+4,y*2.4,0*z+2,1.0,11); n2=noise(th/17+4,y*5,0*z+2,1.0,12); sw=sag*10.5+n1*3.4+n2*.9
    front=ss(tA-8,tA+22,th)*ss(tB-2,tB-26,th)
    swag=pleat(sw,.66)*(.020+.012*ss(.1,.5,sag))*(.65+.7*n1)*ss(.42,.74,w)*(1-.45*np.exp(-(((th+38)/24)**2+((y-.53)/.12)**2)))
    q3=noise(np.sin(rad(th))*2.1+7,np.cos(rad(th))*2.1+5,y*.9,1.0,14); s3=th/360*17+q3*4.4+(1.5*ss(.35,1.3,y))*np.clip(np.cos(rad(th-180)),0,1)+q2*.6; back=pleat(s3,.7)*np.interp(y,[.1,.5,1.0,1.35,1.5],[.034,.030,.022,.013,.004])*(.35+1.3*q)
    cloak=.030+swag*front+back*(1-front)+.034*(big-.5)*(1-front)
    gown2=gown*(1-top)+bod*top
    out=gown2*(1-M)+cloak*M
    C.F=np.asarray(C.F-out*np.clip(1-np.abs(C.F)/.2,0,1),np.float32)
    # ---- the roll of cloth along the cloak's upper edge, from the right hip up to the left arm
    E=lambda dy,o,r0,r1,wob,k=.012:C.bone([surf(t_,min(1.14,np.interp(t_,*np.array(UP).T))+dy+wob*np.sin(t_*.07+dy*60),o+.008*np.sin(t_*.05+dy*90)) for t_ in np.linspace(-128,58,17)],list(np.linspace(r0,r1,17)),k)
    E(-.012,.030,.020,.030,.006); E(-.046,.036,.016,.028,.008); E(.018,.020,.012,.022,.006); E(-.080,.034,.010,.022,.010)
    # ---- folds from the left shoulder down over the breast to the arm
    for i,(x0,x1,z1,r) in enumerate([(.070,.030,.236,.015),(.098,.072,.243,.021),(.128,.112,.240,.019),(.158,.150,.222,.024),(.187,.186,.190,.022),(.210,.224,.140,.022)]):
        C.bone([(x0*.95+.005,1.415-.10*max(0,x0-.12),-.02),(x0,1.395-.12*max(0,x0-.12),.075-.02*i*.6),(x0*.55+x1*.45,1.27,.182-.013*i),(x1,1.10+.01*i,z1)],[r*.55,r*.9,r*1.1,r*1.25],.016)
    limbs(C); return C
# ---- the tablet: its four corners from the laser points [top left, top right, bottom right, bottom left, as seen from the front]
TAB=np.array([(.318,1.225,-.040),(.452,1.150,.105),(.272,.842,.115),(.138,.917,-.030)]); TN=np.cross(TAB[1]-TAB[0],TAB[3]-TAB[0]); TN=-TN/np.linalg.norm(TN); TN=TN if TN[2]>0 else -TN
def limbs(C):
    # her left arm, inside the cloak: down from the shoulder, then forward behind the tablet
    C.bone([(.165,1.365,.0),(.225,1.24,-.045),(.268,1.09,-.085)],[.072,.074,.072],.035,fold=crease(.020,2.2,2.6,.9,.6,5)); C.bone([(.268,1.085,-.085),(.318,1.01,-.03),(.352,.965,.045)],[.072,.064,.050],.03,fold=crease(.016,2.6,3.0,.3,.6,9))
    # the end of the cloak, thrown over that arm and hanging in folds beside her
    P=np.array([(.055,.235),(.120,.272),(.200,.268),(.265,.210),(.308,.110),(.322,.005),(.292,-.085),(.205,-.125)],float); L=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]
    def hang(x,y,z):
        X,Z=np.broadcast_arrays(x[:,0,0][:,None],z[0,0,:][None,:]); bd=np.full(X.shape,9.); u=np.zeros(X.shape); sg=np.zeros(X.shape)
        for i in range(len(P)-1):
            e=P[i+1]-P[i]; l2=e@e; t=np.clip(((X-P[i,0])*e[0]+(Z-P[i,1])*e[1])/l2,0,1); dx=X-P[i,0]-t*e[0]; dz=Z-P[i,1]-t*e[1]; d=np.hypot(dx,dz); m=d<bd; bd=np.where(m,d,bd); u=np.where(m,L[i]+t*np.sqrt(l2),u); sg=np.where(m,np.sign(e[0]*dz-e[1]*dx),sg)
        n=(bd*sg)[:,None,:]; u=u[:,None,:]; k=u/L[-1]; q=noise(u*5+2,y*1.6,0*y+4,1.0,21); drop=ss(1.06,.55,y); f=(.014+.026*drop)*np.sin(u*44+q*5.5+y*2.0)+.013*np.sin(u*83+q*8-y*2.5)
        pull=.035*ss(.75,1.05,y)                                                                      # drawn in towards the arm at the top
        lo=.455+.10*np.abs(((u*7.4+.15)%1)*2-1)+.12*ss(.45,.95,k)-.05*ss(.35,.0,k); hi=np.interp(k,[0,.2,.45,.7,1],[1.07,1.11,1.06,1.08,1.10])
        d=np.abs(n+f+pull)-.013-.006*ss(.9,1.05,y); return np.maximum(d*.72,np.maximum(lo-y,(y-hi)))
    C.put(hang,(.02,.40,-.24),(.42,1.18,.33),.012)
    C.bone([(.235,1.085,.155),(.300,1.055,.085),(.350,1.02,-.02),(.330,1.03,-.11)],[.030,.034,.036,.030],.02,fold=crease(.012,4,2.0,.5,.8,3))
    limb(C,[(-.030,1.045,.225),(.050,1.080,.262),(.125,1.100,.278),(.200,1.098,.262),(.262,1.075,.208),(.305,1.050,.120),(.318,1.045,.02),(.285,1.050,-.075),(.205,1.10,-.115)],[.014,.024,.031,.034,.034,.034,.032,.030,.020],.018,fold=crease(.013,5,4.5,.5,1.2,31)); limb(C,[(.02,1.035,.245),(.10,1.052,.284),(.19,1.052,.276),(.268,1.030,.214),(.312,1.010,.115)],[.010,.018,.023,.023,.014],.012,fold=crease(.008,5,4.5,.5,1.2,37))
    # the raised arm: the sleeve, gathered on the shoulder and falling open below, then the bare forearm
    sl=crease(.016,3.0,3.4,.3,.9,14); C.bone([(-.135,1.375,.010),(-.178,1.475,.050),(-.222,1.590,.112)],[.082,.086,.076],.035,fold=sl)
    C.bone([(-.160,1.36,.030),(-.236,1.450,.085),(-.262,1.535,.120)],[.052,.050,.032],.03,fold=crease(.014,3,2.4,.5,.8,17))
    for i in range(5): t=i/4; C.bone([(-.095-.03*t,1.43-.01*t,.045+.03*t),(-.165-.045*t,1.475-.03*t,.115),(-.236-.022*t,1.555+.015*t,.150+.012*t)],[.010,.0135,.009],.012)
    C.bone([(-.206,1.555,.095),(-.226,1.620,.137)],[.060,.0585],.02)
    # the feet: her left flat and forward, the right up on its toes behind; and the broken chain
    foot(C,(.105,.0,.075),(.20,1),0); foot(C,(-.150,.012,-.215),(-.25,1),38)
    r=np.random.default_rng(3); q=np.array([-.03,.012,.150])
    for i in range(7):
        a=.9*np.sin(i*.9)+.2; e=np.array([np.cos(a),0,.35*np.sin(a)])*.030; link(C,q,q+e,i%2); q=q+e*.86
def link(C,a,b,up):
    m=(a+b)/2; d=(b-a); L=np.linalg.norm(d); d=d/L; s=np.array([0,1.,0]) if up else np.cross(d,[0,1.,0]); C.bone([m+d*L*.55*np.cos(t)+s*L*.32*np.sin(t) for t in np.linspace(0,2*np.pi,9)],.0045,.002)
def foot(C,A,d,lift):   # a sandalled foot: A under the ankle, d where it points
    d=np.array([d[0],0,d[1]]); d/=np.linalg.norm(d); s=np.array([d[2],0,-d[0]]); c,q=np.cos(rad(lift)),np.sin(rad(lift)); T=np.array(A)+d*.135
    def W(u,v,w):    # u forward from the ankle, v up, w across; the heel lifts round the ball of the foot
        if u<.135: du,dv=u-.135,v; return T+d*(du*c+dv*q*0-dv*0)+np.array([0,1.,0])*(-du*q+dv*c)+s*w+d*(dv*q)
        return T+d*(u-.135)+np.array([0,v,0])+s*w
    C.bone([W(-.02,.055,0),W(.05,.050,0),W(.12,.036,0),W(.160,.026,0)],[.045,.044,.040,.030],.02)
    for i,w in enumerate((-.032,-.013,.004,.019,.032)): l=(.215,.212,.205,.196,.184)[i] if s[0]*A[0]<0 else (.184,.196,.205,.212,.215)[i]; r=(.0145,.0110,.0105,.0100,.0090)[i] if s[0]*A[0]<0 else (.0090,.0100,.0105,.0110,.0145)[i]; C.bone([W(.150,.024,w),W((.150+l)/2+.01,.026,w*1.12),W(l,.018,w*1.15)],[r,r*1.05,r*.95],.004)
    for u in (.075,.140): C.bone([W(u,.022,-.052),W(u,.074-.18*(u-.07),-.018),W(u,.074-.18*(u-.07),.018),W(u,.022,.052)],.0060,.003)
    sole=[W(-.05,.006,0),W(.07,.006,0),W(.14,.006,0),W(.205,.006,0)]; C.bone(sole,[.040,.043,.050,.036],.006,flat=(1,4.5))
def tablet():
    c=TAB.mean(0); X=(TAB[1]-TAB[0]); w=np.linalg.norm(X)/2; X=X/np.linalg.norm(X); Y=(TAB[0]-TAB[3]); l=np.linalg.norm(Y)/2; Y=Y-X*(X@Y); Y/=np.linalg.norm(Y); Z=np.cross(X,Y); m=.30
    C=Clay(c-m*np.array([.9,1.2,.8]),c+m*np.array([.9,1.2,.8]),.0032); x,y,z=[a.reshape([-1 if i==j else 1 for j in range(3)]) for i,a in enumerate(C.ax)]; u=(x-c[0])*X[0]+(y-c[1])*X[1]+(z-c[2])*X[2]; v=(x-c[0])*Y[0]+(y-c[1])*Y[1]+(z-c[2])*Y[2]; n=(x-c[0])*Z[0]+(y-c[1])*Z[1]+(z-c[2])*Z[2]
    side=np.abs(u)-w*(1-.055*v/l*0-.0); half=w*(1+.05*v/l); d=np.maximum(np.maximum(np.abs(u)-half,np.abs(v)-l),np.abs(n)-.0145); d=np.maximum(d,-np.maximum(np.maximum(np.abs(u)-half+.011,np.abs(v)-l+.011),.0100-n))      # the raised edge round its face
    C.F=np.asarray(d,np.float32); return C,(c,X,Y,Z,w,l)
def grip():     # the left hand, its fingers over the outer edge of the tablet
    C=Clay((.20,.78,-.08),(.52,1.10,.26),.0032); _,(c,X,Y,Z,w,l)=tablet(); e=c+X*w-Y*l*.40; W=e-Z*.050-X*.075+Y*.030
    hand(C,W,X*.95+Y*-.25,-Z,1,[(30,62,40),(34,66,44),(38,68,46),(42,70,46)],4,1.24,tc=20); C.bone([(.318,1.01,-.03),W],[.052,.038],.02); return C
def righthand(): C=Clay((-.40,1.56,.02),(-.12,2.02,.46),.0032); W=np.array([-.262,1.880,.250]); hand(C,W,(.02,.42,.90),(-.99,.05,-.05),1,[(46,74,44),(50,76,46),(54,78,48),(60,78,48)],2,1.24,tc=42); limb(C,[(-.206,1.545,.095),(-.236,1.648,.152),(-.250,1.755,.203),(-.258,1.840,.236),W+np.array([.001,.004,.006])],[.060,.0590,.0520,.0400,.0350],.02); C.ball((-.226,1.690,.182),(.050,.082,.050),.03); return C
TX,TZ=-.2370,.3265
def ringd(x,z): return np.hypot(x-TX,z-TZ)
def torch():
    C=Clay((-.36,1.80,.20),(-.11,2.13,.45),.0028); prof=[(1.822,.001),(1.830,.010),(1.842,.014),(1.852,.009),(1.862,.013),(1.90,.0185),(1.97,.0215),(1.985,.029),(1.993,.030),(2.000,.024),(2.020,.030),(2.036,.052),(2.043,.074),(2.046,.084),(2.056,.084),(2.057,.050)]; P=np.array(prof)
    def f(x,y,z): r=ringd(x,z); a=np.arctan2(x-TX,z-TZ); R=np.interp(y,P[:,0],P[:,1]); fl=.0020*np.abs(np.sin(a*8))*ss(1.86,1.88,y)*ss(1.985,1.965,y)+.0055*np.abs(np.sin(a*7))*ss(2.0,2.02,y)*ss(2.045,2.038,y); return np.maximum((r-R+fl)*.75,np.maximum(1.822-y,y-2.057))
    C.put(f,(-.34,1.81,.22),(-.13,2.06,.43),0); C.put(lambda x,y,z:np.maximum(ringd(x,z)-.050+.0025*np.cos(np.arctan2(x-TX,z-TZ)*16),np.maximum(2.05-y,y-2.098)),(-.30,2.05,.26),(-.17,2.10,.39),0)
    for i in range(20): a=i/20*2*np.pi; q=V(TX+.079*np.sin(a),0,TZ+.079*np.cos(a)); C.bone([q+V(0,2.055,0),q+V(0,2.082,0)],.0032,.001)
    C.bone([(TX+.079*np.sin(a),2.085,TZ+.079*np.cos(a)) for a in np.linspace(0,2*np.pi,25)],.0048,.001); return C
def flame():
    C=Clay((-.34,2.08,.22),(-.13,2.315,.43),.0026); P=np.array([(2.088,.044),(2.105,.056),(2.135,.0655),(2.165,.063),(2.20,.051),(2.24,.034),(2.275,.017),(2.300,.002)])
    def f(x,y,z):
        t=(y-2.09)/.21; X=x-TX-.010*np.sin(t*5)*t; Z=z-TZ-.010*np.cos(t*4)*t; a=np.arctan2(X,Z); r=np.hypot(X,Z); R=np.interp(y,P[:,0],P[:,1]); s=a/(2*np.pi)*7+t*1.15+.5*noise(np.sin(a)+3,np.cos(a)+3,y*9,1.0,3); lick=np.abs(np.sin(np.pi*s))**.7; return np.maximum((r-R*(.70+.42*lick*(.55+.6*t)))*.7,np.maximum(2.088-y,y-2.302))
    C.put(f,(-.33,2.085,.23),(-.14,2.31,.42),0)
    for i in range(7): a=i/7*2*np.pi+.3; h0=2.15+.03*(i%3); C.bone([(TX+.052*np.sin(a),h0-.03,TZ+.052*np.cos(a)),(TX+.060*np.sin(a+.25),h0+.015,TZ+.060*np.cos(a+.25)),(TX+.050*np.sin(a+.5),h0+.052,TZ+.050*np.cos(a+.5))],[.013,.010,.002],.010)
    return C
RC=np.array([.015,1.627,.060]); RT=33.0     # the crown: the middle of its ring, and how far its front tips up
def crown():
    C=Clay((-.225,1.52,-.09),(.255,1.78,.29),.0026); t_=rad(RT); U=np.array([0,np.cos(t_),-np.sin(t_)]); W=np.array([0,np.sin(t_),np.cos(t_)])     # out of its plane, and forward in it
    def loc(x,y,z): Y=y-RC[1]; Z=z-RC[2]; return x-RC[0],Y*U[1]+Z*U[2],Y*W[1]+Z*W[2]
    def band(x,y,z):
        X,v,w=loc(x,y,z); a=np.degrees(np.arctan2(X/.094,w/.108)); r=np.sqrt((X/.094)**2+(w/.108)**2)*.100; out=.100+.16*(v+.02); open_=np.clip((np.abs(a)-98)/6,0,3)
        lo=-.066-.010*np.cos(rad(a)); top=.006+.010*np.cos(rad(a)); th=.0075+.0045*((v>top-.012)|(v<lo+.012))+.0022*((v>lo+.020)&(v<lo+.0245)); d=np.maximum(np.abs(r-out)-th,np.maximum(lo-v,v-top)); return np.maximum(d*.85,open_*.01)
    C.put(band,(-.12,1.52,-.09),(.15,1.75,.22),0)
    n=25; mid=-.034
    for i in range(n):       # twenty-five windows
        a=rad(-90+180*(i+.5)/n); r=.100+.16*(mid+.02); c=RC+np.array([np.sin(a)*.94*r,0,0])+W*np.cos(a)*1.08*r+U*mid; R=np.stack([np.array([np.cos(a),0,0])-W*np.sin(a),U,np.array([np.sin(a),0,0])+W*np.cos(a)])
        m=.024; C.put(lambda x,y,z:np.maximum(np.maximum(np.abs((x-c[0])*R[0,0]+(y-c[1])*R[0,1]+(z-c[2])*R[0,2])-.0036,np.abs((x-c[0])*R[1,0]+(y-c[1])*R[1,1]+(z-c[2])*R[1,2])-.0130),np.abs((x-c[0])*R[2,0]+(y-c[1])*R[2,1]+(z-c[2])*R[2,2])-.018),c-m,c+m,0,'-')
    for i in range(7):       # the seven rays, in the plane of the ring
        a=rad((i-3)*29.5); e=np.array([np.sin(a),0,0])+W*np.cos(a); C.bone([RC+e*.098+U*.002,RC+e*.222+U*.004],[.0098,.0016],.003,flat=None)
    return C
def lady(h=.0021):
    """her head, in people.head's own measure: about its own middle, facing z"""
    C=Clay((-.13,-.24,-.17),(.13,.17,.155),h); f=1.0
    C.bone([(0,-.06,-.020),(0,-.235,-.040)],[.054,.066],.02); C.bone([(.040,-.09,.005),(.014,-.215,.018)],[.012,.014],.024,both=True)
    C.ball((0,.045,-.014),(.077,.080,.096),.03); C.ball((0,.050,.026),(.064,.058,.056),.03); C.ball((0,-.030,.024),(.060,.086,.056),.03); C.ball((.030,-.052,.036),(.030,.044,.034),.04,both=True)      # skull, brow, face
    C.bone([(.055,-.040,.000),(.040,-.090,.030),(.012,-.108,.058)],[.018,.0175,.018],.030,both=True); C.ball((0,-.099,.067),(.019,.0165,.016),.018)     # a broad jaw and a firm chin
    C.ball((.044,-.020,.046),(.022,.022,.021),.034,both=True)
    C.bone([(.010,.0215,.0800),(.030,.0290,.0775),(.050,.0195,.0600)],[.0072,.0080,.0045],.012,both=True)
    C.ball((.0320,-.0005,.0900),(.0195,.0140,.0220),.010,'-',rot=(0,18,-5),both=True); C.ball((.0325,.0000,.0605),.0158,.003,both=True)
    C.ball((.0330,.0098,.0650),(.0198,.0070,.0138),.0030,rot=(-10,15,-7),both=True); C.ball((.0327,-.0112,.0635),(.0186,.0052,.0120),.004,rot=(12,15,3),both=True); C.bone([(.0155,-.0002,.0735),(.0240,.0050,.0792),(.0335,.0056,.0795),(.0465,.0004,.0690)],.0015,.0015,both=True)
    C.bone([(0,.030,.0800),(0,.008,.0905),(0,-.0310,.1035)],[.0090,.0088,.0108],.009)      # straight down from the forehead, like a Greek head
    C.ball((0,-.0345,.1020),(.0100,.0085,.0090),.005); C.ball((.0112,-.0365,.0910),(.0072,.0075,.0105),.006,both=True); C.ball((.0064,-.0440,.0955),(.0034,.0032,.0055),.002,'-',both=True); C.bone([(0,-.041,.096),(0,-.053,.0875)],[.0045,.0038],.006)
    C.ball((0,-.064,.062),(.030,.022,.025),.018)
    C.bone([(.0225,-.0660,.0755),(.0105,-.0600,.0880),(.0035,-.0590,.0910),(0,-.0605,.0905)],[.0026,.0050,.0055,.0050],.004,both=True); C.bone([(.0195,-.0705,.0770),(.0080,-.0735,.0890),(0,-.0740,.0905)],[.0036,.0072,.0074],.005,both=True); C.bone([(.0240,-.0668,.0785),(.0110,-.0660,.0925),(0,-.0668,.0950)],[.0013,.0014,.0013],.0025,'-',both=True)
    C.ball((0,-.0865,.0850),(.017,.0055,.006),.008,'-')
    # hair: parted in the middle, combed back in deep waves over the ears to a knot, with locks down the back of the neck
    for side in (-1,1):
        for i in range(9):
            u=i/8; y0=.112-.098*u; z0=.060-.012*u-.02*(u>.8); P=[]
            for t in np.linspace(0,1,8):
                an=np.radians(8+t*150); yy=y0*(1-t)+(.030-.055*u)*t+.006*np.sin(t*9+i*1.3); rr=1.0+.02*np.sin(t*14+i*2.1); q=np.sqrt(max(.03,1-((yy-.045)/.094)**2)); start=.18+.82*min(1,t*3.2) if i<4 else 1; P.append((side*np.sin(an)*.088*q*rr+side*.004,yy,-.014+np.cos(an)*(.083 if t<.5 else .102)*q*rr))
            R=.0125+.002*(i%2); C.bone(P,[R*.55,R*.9,R,R*1.05,R,R*.95,R*.85,R*.6],.007)
        C.ball((side*.070,-.008,-.004),(.018,.030,.024),.012)
    C.ball((0,.0,-.128),(.046,.042,.034),.014); C.bone([(.030,.020,-.140),(0,.032,-.158),(-.034,.006,-.150),(-.010,-.028,-.150),(.028,-.010,-.152)],[.012,.014,.013,.012,.008],.005)
    for i,xx in enumerate((-.050,-.030,-.010,.012,.034,.052)): C.bone([(xx*.8,-.03,-.105),(xx,-.075+.006*(i%2),-.098),(xx*1.06+.006*(-1)**i,-.125,-.082),(xx*1.02,-.170-.012*(i%2),-.070)],[.013,.0135,.012,.006],.005)
    def comb(x,y,z): hairy=np.clip((np.hypot(x*1.0,z-.02)-.0)/.01,0,1)*np.clip((.052-.35*np.maximum(.09-y,0)-z)/.012,0,1)*np.clip((y+.19)/.02,0,1); an=np.arctan2(y-.03,-(z-.09)); return .0022*np.sin(an*70+noise(x,y,z,34,3)*6+np.abs(x)*120)*hairy
    C.move(comb,(-.12,-.19,-.17),(.12,.15,.06)); return C
HEAD=((.015,1.548,.066),(4,0,0),1.05)
def shade(C,v,n):   # how open to the sky each spot is, felt out a little way from the skin: folds and hollows are darker
    o=np.ones(len(v))
    for r,k,b in ((.010,.55,.45),(.024,.60,.42),(.050,.55,.50)): o=o*np.clip(nd.map_coordinates(C.F,((v+n*r-C.lo)/C.h).T,order=1,mode='constant',cval=.5)/r*k+b,0,1)
    return np.clip(o,.04,1)
if __name__=='__main__':
    out=sys.argv[1]; t=time.time(); hh=float(sys.argv[2]) if len(sys.argv)>2 else .0036; K=20.0; import fast_simplification as fs; from scipy.spatial import cKDTree
    PARTS=[(body(hh),125000),(tablet()[0],1600),(grip(),8000),(righthand(),14000),(torch(),16000),(crown(),20000),(lady(),36000)]; print('clay',round(time.time()-t))
    def made(C,n,head=False): m=C.mesh(n); a=shade(C,m[0],m[1]); m=place(m,*HEAD) if head else m; return m[0]*K,m[1],np.asarray(m[2]),a
    M=[made(C,n,i==6) for i,(C,n) in enumerate(PARTS)]; o=0; F=[]
    for m in M: F.append(m[2]+o); o+=len(m[0])
    her=tuple(np.concatenate([m[i] for m in M]) for i in (0,1))+(np.concatenate(F),np.concatenate([m[3] for m in M])); fl=made(flame(),9000); items=[]
    for n,m,lo in (('liberty',her,.22),('flame',fl,.35)):
        items.append((n,m,0)); v,fc=fs.simplify(m[0].astype(np.float32),m[2].astype(np.uint32),target_count=int(len(m[2])*lo),agg=5); i=cKDTree(m[0]).query(v)[1]; items.append((n,(v,m[1][i],fc,m[3][i]),1)); print(n,len(m[2]),m[0].min(0).round(2),m[0].max(0).round(2))
    import sculpt_ma as MA      # a gentleman in a coat and a lady, for the five who made her happen (sculpt_ma.py stands them in line for bread)
    for n,f,lo in (('man',MA.man,.22),('woman',MA.eleanor,.2)):
        m=f(); items.append((n,m,0)); v,fc=fs.simplify(m[0].astype(np.float32),np.asarray(m[2]).astype(np.uint32),target_count=int(len(m[2])*lo),agg=4); items.append((n,(v,m[1][cKDTree(m[0]).query(v)[1]],fc),1))
    save(f'{out}/statues.bin',items); print(round(time.time()-t),'s')
