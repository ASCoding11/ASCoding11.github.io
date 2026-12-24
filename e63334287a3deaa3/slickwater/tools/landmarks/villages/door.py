"""From an address to the building of the game that stands behind that door: which line of which list, or which landmark.

    printf '517 E 11th St\n96 St Mark\'s Pl\n166 Ave A\n' | python3 -B tools/landmarks/villages/door.py        (run in the game's folder)

The doors are the City's (assets/map/doors.bin, made by tools/map/doors.py). IN: the door lies in or in front of that outline; without IN the three nearest. Spelling as on the map: 2nd Ave, Ave B, 7th Ave S, University Pl.
This is how a photograph with an address in its name finds its house.
"""
import gzip,struct,json,sys,re,glob,math
import numpy as np
d=gzip.decompress(open('assets/map/doors.bin','rb').read()); L,n=struct.unpack('<II',d[:8]); names=json.loads(d[8:8+L]); p=8+L
def plane(p):
    lo=np.frombuffer(d,np.uint8,n,p).astype(np.uint16); hi=np.frombuffer(d,np.uint8,n,p+n).astype(np.uint16); return np.cumsum((lo|(hi<<8)).astype(np.uint16).view(np.int16).astype(np.int64))
N,X,Z=plane(p),plane(p+2*n),plane(p+4*n); ex=np.frombuffer(d,np.uint8,n,p+6*n)
D={};i=0
for a,c in zip(names[0::2],names[1::2]):
    for j in range(i,i+c):
        for k in range(int(ex[j])+1): D.setdefault((a.lower(),int(N[j])+2*k),(int(X[j]),int(Z[j])))
    i+=c
def look(t):
    m=re.match(r'(\d+)[-\d]* (.+)$',t); s=m[2].lower().replace('east ','e ').replace('west ','w '); s=s.replace(' street',' st').replace(' avenue',' ave'); s=re.sub(r'\bav\b','ave',s); s=re.sub(r'^avenue ','ave ',s); s=re.sub(r'\b(\d+)\b(?!st|nd|rd|th)',lambda m:m[1]+('th' if 10<int(m[1])%100<14 else {1:'st',2:'nd',3:'rd'}.get(int(m[1])%10,'th')),s); s=re.sub(r'^([ew] \d+\w\w)$',r'\1 st',s)
    return D.get((s,int(m[1]))),s
if __name__=='__main__':
    E=[]
    for f in sorted(glob.glob('js/city/landmarks/*.js')):
        t=open(f).read()
        for m in re.finditer(r'\["([^"]{3,44})",\s*(-?[\d.]+),\s*(-?[\d.]+),([^\n]*)',t): E.append((m[1],float(m[2]),float(m[3]),f[18:],m[4]))
        for m in re.finditer(r"own\('(\w+)', \[(-?[\d.]+), (-?[\d.]+)\]",t): E.append((m[1],float(m[2]),float(m[3]),f[18:],'own'))
        for m in re.finditer(r"L2?\.?(?:add)?\('(\w+)', \{ ?x: (-?[\d.]+), z: (-?[\d.]+)",t): E.append((m[1],float(m[2]),float(m[3]),f[18:],'add'))
    def inside(o,x,z):
        c=False;q=[(o[i],o[i+1]) for i in range(0,len(o)-1,2)]
        for (a,b),(e,g) in zip(q,q[1:]+q[:1]):
            if (b>z)!=(g>z) and x<(e-a)*(z-b)/(g-b)+a: c=not c
        return c
    for l in sys.stdin:
        l=l.strip()
        if not l: continue
        r,s=look(l)
        if not r: print('##',l,'?? ',s,[k for k in names[0::2] if k.lower().startswith(s[:4])][:6]); continue
        x,z=r; q=sorted((math.hypot(e[1]-x,e[2]-z),k) for k,e in enumerate(E))[:9]; out=[]
        for dd,k in q:
            e=E[k]; o=re.search(r'\[((?:-?[\d.]+,\s*){5,}-?[\d.]+)\]',e[4]); on=False
            if o:
                v=[float(t) for t in o[1].split(',')]; on=any(inside(v,x+a,z+b) for a in(0,-2,2) for b in(0,-3,3))
            out.append(('IN ' if on else '   ')+'%.0fm %s @%g,%g %s %s'%(dd,e[0],e[1],e[2],e[3],re.sub(r'\[(?:-?[\d.]+,\s*){5,}-?[\d.]+\]','[o]',e[4])[:95]))
        out=[t for t in out if t[:2]=='IN'] or out[:3]
        print('##',l,(x,z)); [print('    ',t) for t in out[:3]]
