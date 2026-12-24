# sculpt_gi.py OUT [names]: the Great Sphinx for Giza, modelled a tenth of its size with clay.py and saved in statues.bin.
# One unit is ten metres: x to the right of someone looking at its face (north), y up from the floor of its pit, z towards them
# (east), 0 at the tips of the paws and -7.35 at the rump. The head is a mesh of its own, finer than the body.
# The sizes are the surveyed ones: 73.5 m long, 20.2 m to the top of the head, the back 12.4 m up, 19.1 m across the haunches.
import sys,time
from clay import *
ip=lambda v,t:np.interp(v,[q[0] for q in t],[q[1] for q in t]).astype(np.float32)
sst=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
# the beds of the rock from the floor up: how far each has worn back (positive: stands proud), hard and soft by turns
BEDS=[(.00,.0),(.34,.0),(.40,.018),(.455,-.022),(.50,.020),(.555,-.030),(.60,.014),(.64,-.026),(.70,.024),(.755,-.034),(.80,.018),(.845,-.028),(.90,.026),(.955,-.030),(1.00,.022),(1.045,-.024),(1.09,.024),(1.14,-.010),(1.20,.016),(1.30,.0)]
def soft(t,k=.013):   # the same steps, rounded off
    v=np.arange(-.2,2.2,.004); return np.c_[v,nd.gaussian_filter1d(ip(v,t),k/.004)]
BEDS=soft(BEDS)
beds=lambda x,y,z:ip(y+(noise(x,y*.2,z,.9,3)-.5)*.10+(noise(x,y,z,2.7,5)-.5)*.035,BEDS)*(.35+1.0*noise(x,y*.6,z,1.7,8))
def loft(x,y,z,W,T,ex=2.6,foot=0.0):   # a long body along z: half as wide as W says and as high as T says, squarer than an ellipse, spreading at the foot
    w=ip(z,W)+foot*np.clip(1-y/.55,0,1)**1.5; t=ip(z,T); a=(np.abs(x)/w)**ex+(np.maximum(y,0)/t)**ex; r=a**(1/ex); return (r-1)*np.minimum(w,t)*.8
def shade(C,m,far,p,n=40):   # how much of the sky each corner sees, out to `far`: folds and hollows are darker
    v,nm,f=m; k=np.arange(n)+.5; h=np.sqrt(1-k/n); a=k*2.399963; D=np.c_[np.cos(a)*np.sqrt(1-h*h),np.sin(a)*np.sqrt(1-h*h),h]; u=np.cross(nm,np.where(np.abs(nm[:,1:2])<.9,[[0,1,0]],[[1,0,0]])); u/=np.linalg.norm(u,axis=1,keepdims=True); w=np.cross(nm,u); o=np.zeros(len(v)); T=C.h*1.6*(far/(C.h*1.6))**(np.arange(9)/8)
    for d in D:
        r=u*d[0]+w*d[1]+nm*d[2]; hit=np.zeros(len(v))
        for t in T: q=(v+nm*C.h*.7+r*t-C.lo)/C.h; F=nd.map_coordinates(C.F,q.T,order=1,mode='constant',cval=.5); hit=np.maximum(hit,np.clip(.5-F/(t*.35),0,1)*(1-.6*(t/far)**2))
        o+=hit
    o=o/n; g=np.zeros(len(v)); c=np.zeros(len(v))
    for i in range(3):
        for j in range(3): np.add.at(g,f[:,i],o[f[:,j]]); np.add.at(c,f[:,i],1)
    return v,nm,f,np.clip(1-1.25*(.5*o+.5*g/np.maximum(c,1)),.12,1)**p
def body():
    C=Clay((-1.08,-.06,-7.5),(1.08,1.42,.12),.0165)
    W=[(-7.42,.05),(-7.32,.30),(-7.1,.50),(-6.7,.60),(-6.0,.62),(-5.0,.57),(-3.8,.54),(-2.6,.52),(-1.9,.50),(-1.55,.46),(-1.30,.34),(-1.18,.05)]
    T=[(-7.42,.05),(-7.32,.62),(-7.1,.94),(-6.7,1.12),(-6.0,1.23),(-5.0,1.24),(-3.8,1.24),(-2.8,1.22),(-2.2,1.17),(-1.7,1.10),(-1.40,.98),(-1.25,.70),(-1.18,.05)]
    C.put(lambda x,y,z:loft(x,y,z,W,T,2.7,.10),(-1.0,-.05,-7.45),(1.0,1.3,-1.1),0)
    # shoulders, and the forelegs stretched out in front, boxed in with small stones long ago
    C.ball((.42,.46,-2.05),(.25,.50,.80),.16,both=True)
    for s in(-1,1):
        C.put(lambda x,y,z,s=s:loft(x-s*.405,y,z,[(-2.6,.20),(-1.6,.205),(-.55,.200),(-.40,.205),(-.10,.195),(.02,.13),(.05,.04)],[(-2.6,.62),(-1.9,.60),(-1.3,.50),(-.55,.44),(-.36,.345),(-.10,.315),(.02,.20),(.05,.06)],4.2,.02),(s*.405-.3,-.05,-2.6),(s*.405+.3,.7,.08),.05)
        for k in range(3): C.bone([(s*.405+(k-1)*.098,.40,-.34),(s*.405+(k-1)*.098,.27,.05),(s*.405+(k-1)*.098,0,.08)],.016,.012,'-')
        # the haunches, the thighs folded forward, the hind paws along the flanks
        C.ball((s*.56,.34,-6.15),(.40,.56,.92),.12); C.ball((s*.60,.30,-5.55),(.32,.42,.62),.10)
        C.put(lambda x,y,z,s=s:loft(x-s*.74,y,z,[(-6.6,.18),(-5.0,.175),(-4.55,.18),(-4.36,.13),(-4.32,.03)],[(-6.6,.36),(-5.2,.31),(-4.75,.29),(-4.45,.24),(-4.32,.05)],3.6,.02),(s*.74-.25,-.05,-6.6),(s*.74+.25,.5,-4.3),.05)
        for k in range(3): C.bone([(s*.74+(k-1)*.085,.30,-4.72),(s*.74+(k-1)*.085,.20,-4.30)],.013,.01,'-')
    # the tail, round the south side and up over the thigh
    C.bone([(-.10,.10,-7.36),(-.52,.08,-7.28),(-.90,.10,-6.95),(-1.0,.16,-6.45),(-.97,.40,-6.10),(-.86,.66,-5.95),(-.72,.80,-6.05)],[.075,.07,.07,.065,.06,.055,.05],.02)
    # the hump of the back, the neck it carries, and the great crack across the hips, plugged with cement in our own time
    C.ball((0,.98,-1.72),(.40,.40,.42),.16); C.ball((0,.62,-1.30),(.36,.46,.24),.14)
    C.slab((0,1.05,-5.42),(.80,.44,.034),.02,.025,'-',rot=(8,14,0)); C.slab((0,.84,-5.42),(.715,.37,.060),.05,.02,rot=(8,14,0))
    # what sun, wind and salt have done to the rock, above the stones laid round its foot
    for z0,a in((-2.55,10),(-3.45,-7),(-4.25,12),(-4.9,-9),(-6.35,8)): C.slab((0,1.0,z0),(.75,.50,.012),.008,.02,'-',rot=(a,a*1.5,0))
    C.slab((0,.55,-4.25),(.44,.47,2.95),.20,.01)      # none of the cracks goes right through
    mas=lambda x,z:ip(z,[(-7.4,.62),(-6.8,.55),(-6.2,.62),(-5.6,.50),(-4.9,.42),(-4.0,.38),(-3.0,.40),(-2.4,.46),(-1.9,.52),(-1.5,.36),(-1.2,.30),(-1.0,.60),(.1,.60)])+(noise(x,0*z,z,2.2,9)-.5)*.10
    def worn(x,y,z):
        up=sst(0,.03,y-mas(x,z)); legs=sst(-1.35,-1.15,z); up=up*(1-legs); return up*(beds(x,y,z)-.018+(noise(x,y,z,3.2,6)-.5)*.030+(noise(x,y,z,8,1)-.5)*.022+(noise(x,y,z,17,2)-.5)*.010)+(1-up)*((noise(x,y,z,5,4)-.5)*.012+(np.floor(y/.045)%2-.5)*.0022)
    for z0,z1 in((-7.5,-5.2),(-5.2,-2.9),(-2.9,.12)): C.move(worn,(-1.08,.02,z0),(1.08,1.42,z1-.02))
    return shade(C,C.mesh(62000),.5,.75)
def head():
    Z=-1.60; C=Clay((-.54,.80,Z-.46),(.54,2.06,Z+.46),.0062)
    # the royal headcloth: a dome that spreads into wings behind the ears, well back from the face
    W=[(.92,.26),(1.00,.39),(1.06,.455),(1.14,.478),(1.24,.472),(1.36,.446),(1.48,.408),(1.60,.368),(1.70,.338),(1.80,.310),(1.88,.275),(1.94,.235),(1.985,.185),(2.01,.120),(2.02,.05)]
    F=[(.92,.08),(1.10,.035),(1.36,.03),(1.50,.06),(1.60,.15),(1.66,.215),(1.72,.232),(1.80,.220),(1.90,.178),(1.96,.135),(2.00,.090),(2.02,.03)]; B=[(.92,.22),(1.10,.31),(1.40,.355),(1.60,.355),(1.76,.33),(1.88,.27),(1.96,.20),(2.00,.14),(2.02,.05)]
    def cloth(x,y,z):
        w=ip(y,W); f=ip(y,F); b=ip(y,B); q=z-Z; d=np.where(q>0,q/f,q/-b); e=2.5; r=((np.abs(x)/w)**e+np.abs(d)**e)**(1/e); return np.maximum((r-1)*np.minimum(w,np.minimum(f,b)+.10)*.8,np.maximum(y-2.02,.93-y))
    C.put(cloth,(-.47,.90,Z-.40),(.47,2.03,Z+.30),0)
    # neck: worn to a waist under the head
    C.bone([(0,.78,Z-.03),(0,1.12,Z-.02)],[.350,.290],.05); C.ball((0,1.02,Z-.12),(.36,.22,.27),.06)
    # the face: a broad oval, full cheeks, a square jaw
    C.ball((0,1.46,Z+.05),(.234,.320,.212),.02); C.ball((0,1.31,Z+.080),(.225,.205,.190),.05); C.ball((.112,1.360,Z+.166),(.094,.088,.080),.05,both=True); C.ball((0,1.178,Z+.176),(.112,.062,.080),.045); C.slab((0,1.245,Z+.08),(.198,.085,.13),.07,.05)
    C.ball((0,1.615,Z+.110),(.226,.11,.142),.05)
    # headband, with the stump of the cobra that reared over the brow
    C.put(lambda x,y,z:np.maximum(np.maximum(np.abs(y-1.690-.10*x*x)-.024,cloth(x,y,z)-.013),-(z-Z)-.02),(-.44,1.64,Z-.05),(.44,1.76,Z+.32),.005); C.bone([(0,1.695,Z+.240),(0,1.75,Z+.246),(0,1.785,Z+.230)],[.036,.030,.018],.014)
    # brows and eyes: eyes a metre and a half across, wide open, set deep under the brow, looking a little up
    C.ball((.106,1.502,Z+.258),(.094,.062,.060),.024,'-',both=True); C.ball((.030,1.505,Z+.262),(.026,.034,.030),.016,'-',both=True)
    C.bone([(.028,1.590,Z+.244),(.068,1.603,Z+.246),(.118,1.607,Z+.226),(.172,1.592,Z+.190),(.214,1.556,Z+.136)],[.011,.0140,.0145,.0130,.008],.012,both=True)
    C.ball((.108,1.497,Z+.166),(.082,.056,.060),.003,both=True)
    C.bone([(.020,1.486,Z+.214),(.056,1.534,Z+.232),(.106,1.552,Z+.229),(.158,1.534,Z+.198),(.202,1.486,Z+.144)],[.006,.0100,.0110,.0100,.006],.004,both=True); C.bone([(.020,1.486,Z+.214),(.062,1.455,Z+.226),(.110,1.445,Z+.222),(.162,1.456,Z+.190),(.202,1.486,Z+.144)],[.005,.0075,.0080,.0075,.005],.004,both=True)
    C.ball((.104,1.500,Z+.2310),(.026,.026,.0050),.001,'-',both=True)
    # where the nose was: a broad scar, with the two slots of the chisels that prised it off
    C.bone([(0,1.560,Z+.244),(0,1.500,Z+.250)],[.026,.025],.020); C.ball((0,1.395,Z+.240),(.066,.090,.040),.024); C.slab((.004,1.402,Z+.304),(.086,.092,.032),.022,.016,'-',rot=(-6,8,5)); C.slab((-.030,1.372,Z+.300),(.040,.050,.030),.012,.010,'-',rot=(-10,-14,-12)); C.bone([(.030,1.352,Z+.290),(.024,1.440,Z+.270)],.0095,.004,'-',both=True); C.ball((0,1.342,Z+.262),(.062,.014,.020),.010)
    # the mouth, over two metres wide, full lips with the start of a smile
    C.ball((0,1.268,Z+.220),(.140,.064,.058),.032)
    C.bone([(-.120,1.293,Z+.222),(-.070,1.304,Z+.256),(-.024,1.307,Z+.273),(0,1.300,Z+.275),(.024,1.307,Z+.273),(.070,1.304,Z+.256),(.120,1.293,Z+.222)],[.008,.0150,.0170,.0145,.0170,.0150,.008],.007); C.bone([(-.106,1.254,Z+.226),(-.052,1.242,Z+.260),(0,1.239,Z+.271),(.052,1.242,Z+.260),(.106,1.254,Z+.226)],[.009,.0185,.0215,.0185,.009],.007)
    C.bone([(-.122,1.279,Z+.238),(-.072,1.274,Z+.273),(0,1.272,Z+.291),(.072,1.274,Z+.273),(.122,1.279,Z+.238)],[.003,.0085,.0092,.0085,.003],.004,'-')
    C.ball((0,1.204,Z+.272),(.070,.013,.028),.016,'-'); C.slab((.010,1.150,Z+.283),(.072,.046,.030),.020,.012,'-',rot=(-14,6,7))      # the chin, chipped where the beard broke away
    # the ears, two metres tall, standing out in front of the cloth
    for s in(-1,1):
        C.ball((s*.292,1.490,Z+.068),(.058,.120,.040),.012,rot=(4,s*-26,s*-8)); C.bone([(s*.254,1.430,Z+.122),(s*.262,1.560,Z+.122),(s*.298,1.602,Z+.102),(s*.342,1.568,Z+.080),(s*.350,1.480,Z+.080),(s*.312,1.408,Z+.086),(s*.262,1.392,Z+.092)],[.012,.015,.017,.018,.017,.016,.020],.014); C.ball((s*.303,1.505,Z+.122),(.030,.066,.030),.008,'-',rot=(0,s*-26,s*-8)); C.ball((s*.262,1.470,Z+.126),(.014,.024,.014),.008)
        C.bone([(s*.232,1.62,Z+.10),(s*.246,1.48,Z+.105),(s*.240,1.32,Z+.095),(s*.222,1.18,Z+.075)],[.006,.016,.018,.006],.020,'-')      # the edge of the face, cut back to the cloth
    # pleats of the cloth, and what time has eaten: the neck most, in deep beds; the hard rock of the face least
    left=lambda x,y,z:sst(.30,.62,noise(x,y,z,5,21))      # the pleats have worn away in patches
    pl=lambda x,y,z:(np.abs(np.sin((y-.22*np.abs(x))*np.pi/.030))**.6-.7)*.0085*(.35+.65*left(x,y,z))*sst(.262,.30,np.abs(x))*sst(1.10,1.16,y)*(1-sst(1.63,1.67,y))*(1-np.exp(-(((np.abs(x)-.300)/.070)**4+((y-1.49)/.14)**4))*sst(.0,.04,z-Z))
    pt=lambda x,y,z:(np.abs(np.sin(np.abs(x)*np.pi/.034))**.6-.7)*.0040*left(x,y,z)*sst(1.725,1.75,y)*(1-sst(1.93,1.97,y))*(1-sst(.17,.25,np.abs(x)))
    NB=soft([(.80,.0),(.845,.014),(.90,-.016),(.95,.010),(.985,-.020),(1.03,.006),(1.07,-.014),(1.10,-.006),(1.14,.0)],.012)
    def worn(x,y,z):
        nk=1-sst(1.10,1.17,y); fr=sst(-.02,.10,z-Z)*sst(.0,.06,.24-np.abs(x)); hard=.35+.65*(1-fr); return nk*(ip(y+(noise(x,y*.2,z,2.5,3)-.5)*.13,NB)*(.1+1.5*noise(x,y*.7,z,4,8))-.012+(noise(x,y,z,6,12)-.5)*.034+(noise(x,y*2.2,z,11,14)-.5)*.020)+pl(x,y,z)*(1-nk)+pt(x,y,z)+hard*((noise(x,y,z,9,1)-.5)*.011+(noise(x,y,z,24,2)-.5)*.0055)-.011*sst(.56,.82,noise(x,y,z,12,6))*(1-.75*fr)
    C.move(worn,(-.54,.80,Z-.46),(.54,2.06,Z+.46))
    # the wings of the cloth are broken off along the bottom, unevenly
    C.ball((-.44,1.02,Z+.02),(.14,.085,.30),.02,'-',rot=(0,0,-18)); C.ball((.46,1.00,Z+.0),(.14,.070,.30),.02,'-',rot=(0,0,12)); C.ball((-.30,1.90,Z-.20),(.10,.09,.12),.03,'-')
    return shade(C,C.mesh(42000),.24,1.2)
def camel(kneel):
    """a dromedary under its saddle, in metres: x across, y up, z towards its head"""
    C=Clay((-.62,-.03,-1.30),(.62,2.55,2.48),.0205); d=-.83 if kneel else 0.
    C.ball((0,1.42+d,-.02),(.37,.43,.80),0); C.ball((0,1.36+d,.52),(.29,.42,.40),.10); C.ball((.15,1.44+d,-.58),(.23,.36,.36),.10,both=True); C.ball((.17,1.48+d,.48),(.15,.34,.26),.08,both=True); C.ball((0,1.83+d,-.04),(.21,.31,.37),.12)
    N=np.array([(1.52+d,.62,.27),(1.36+d*.97,.90,.225),(1.305+d*.93,1.14,.182),(1.375+d*.90,1.36,.155),(1.56+d*.88,1.53,.136),(1.80+d*.86,1.635,.120),(2.07+d*.86,1.70,.104)]); q=np.linspace(0,6,19); from scipy.interpolate import CubicSpline; N=CubicSpline(np.arange(7),N)(q); C.bone([(0,a,b) for a,b,_ in N],list(N[:,2]),.10)
    h=d*.86; C.bone([(0,2.13+h,1.68),(0,2.135+h,1.86),(0,2.09+h,2.02),(0,2.06+h,2.15)],[.118,.102,.082,.074],.05); C.ball((0,2.185+h,1.78),(.092,.080,.14),.04); C.ball((0,2.045+h,2.17),(.070,.074,.085),.03); C.ball((0,1.985+h,2.15),(.054,.040,.085),.02); C.bone([(0,2.02+h,1.78),(0,1.985+h,2.08)],[.066,.052],.03)
    C.bone([(.075,2.19+h,1.70),(.115,2.275+h,1.655)],[.030,.013],.012,both=True); C.ball((.088,2.155+h,1.90),(.022,.026,.034),.012,both=True); C.bone([(-.07,2.008+h,2.225),(.07,2.008+h,2.225)],.006,.006,'-'); C.ball((.034,2.085+h,2.235),(.010,.010,.018),.005,'-',both=True)
    if kneel:
        C.bone([(.21,.50,.42),(.215,.30,.62),(.205,.115,.86)],[.140,.100,.080],.06,both=True); C.bone([(.205,.10,.86),(.185,.075,.52),(.18,.065,.26)],[.075,.052,.055],.03,both=True); C.ball((.18,.05,.20),(.080,.050,.115),.03,both=True)
        C.bone([(.25,.52,-.50),(.335,.34,-.12),(.33,.20,-.34),(.30,.12,-.86)],[.20,.150,.110,.072],.07,both=True); C.bone([(.30,.105,-.86),(.29,.075,-.50),(.285,.062,-.22)],[.066,.052,.055],.03,both=True); C.ball((.285,.05,-.14),(.078,.050,.115),.03,both=True)
    else:
        for s in(-1,1):
            a=.10*s; C.bone([(s*.185,1.30,.50),(s*.175,.98,.53+a*.3),(s*.165,.66,.55+a*.8),(s*.160,.20,.52+a),(s*.160,.10,.55+a)],[.150,.098,.072,.046,.054],.07); C.ball((s*.165,.67,.56+a*.8),(.070,.085,.076),.03); C.ball((s*.160,.045,.57+a),(.092,.052,.125),.03)
            C.bone([(s*.185,1.36,-.60),(s*.200,1.03,-.47-a*.4),(s*.170,.68,-.80-a),(s*.160,.22,-.70-a),(s*.160,.10,-.68-a)],[.215,.130,.066,.048,.054],.07); C.ball((s*.168,.70,-.81-a),(.058,.090,.070),.03); C.ball((s*.160,.045,-.66-a),(.090,.052,.120),.03)
    C.bone([(0,1.56+d,-.92),(0,1.36+d,-1.03),(.01,1.08+d,-1.03)],[.045,.028,.030],.03); C.ball((.01,1.02+d,-1.03),(.034,.10,.034),.02)
    # the saddle: rugs over the hump, a pad on top, a peg of wood in front and behind to hold on to
    C.put(lambda x,y,z:np.maximum(np.maximum((np.sqrt((x/.415)**2+((y-1.43-d)/.475)**2+(z/1.02)**2)-1)*.40,np.abs(z+.03)-.43),1.17+d-y),(-.5,1.1+d,-.6),(.5,2.1+d,.6),.004)
    C.put(lambda x,y,z:np.maximum(np.sqrt((x/.30)**2+((y-1.80-d)/.36)**2)*.30-.30,np.abs(z+.03)-.37),(-.4,1.6+d,-.6),(.4,2.35+d,.6),.03); C.slab((0,2.13+d,.33),(.17,.075,.045),.03,.03); C.slab((0,2.14+d,-.39),(.19,.085,.045),.03,.03)
    C.bone([(0,2.15+d,.33),(0,2.33+d,.35)],[.026,.022],.01); C.ball((0,2.34+d,.35),(.034,.034,.034),.008); C.bone([(0,2.15+d,-.39),(0,2.31+d,-.41)],[.026,.022],.01); C.ball((0,2.32+d,-.41),(.034,.034,.034),.008)
    C.move(lambda x,y,z:(noise(x,y,z,7,3)-.5)*.018*(1-sst(1.95+h,2.05+h,y)*sst(1.6,1.7,z)),(-.6,.02,-1.28),(.6,2.5,2.4))
    return C.mesh(8400)
MAKE=dict(body=(body,.28),head=(head,.30),camel=(lambda:camel(False),.26),camel2=(lambda:camel(True),.26))
if __name__=='__main__':
    out,names=sys.argv[1],sys.argv[2:]; items=[]
    for n,(f,lo) in MAKE.items():
        if names and n not in names: continue
        t=time.time(); m=f(); items.append((n,m,0)); print(n,len(m[2]),'triangles',round(time.time()-t,1),'s',m[0].min(0).round(2),m[0].max(0).round(2),flush=True)
        if names: look(m[:3],f'{out}/{n}0.jpg',yaw=0,size=700); look(m[:3],f'{out}/{n}1.jpg',yaw=40,pitch=-8,size=700); look(m[:3],f'{out}/{n}2.jpg',yaw=90,size=700)
        else:
            import fast_simplification as fs; from scipy.spatial import cKDTree; v,fc=fs.simplify(m[0].astype(np.float32),np.asarray(m[2]).astype(np.uint32),target_count=int(len(m[2])*lo),agg=4); k=cKDTree(m[0]).query(v)[1]; items.append((n,(v,m[1][k],fc,*[q[k] for q in m[3:]]),1))
    if not names: save(f'{out}/statues.bin',items)
