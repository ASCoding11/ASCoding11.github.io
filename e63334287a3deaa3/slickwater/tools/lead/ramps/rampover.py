# rampover.py plan.png x0 z0 px/m out.jpg [crop x0 z0 x1 z1] : the ramps' and the drive's edges and lanes of roads.json drawn over a plan from the scan
import sys, json, math
from PIL import Image, ImageDraw
sys.path.insert(0, 'tools/city'); from fdrramps import Line
D = json.load(open('assets/city/roads.json')); N, E, K = D['N'], D['E'], D['decks']
def pts(e):
    x, z, y = N[e[0]*4:e[0]*4+3]; P = [(x/10, z/10, y/10)]
    for i in range(0, len(e[18]), 3): x += e[18][i]; z += e[18][i+1]; y += e[18][i+2]; P.append((x/10, z/10, y/10))
    x, z, y = N[e[1]*4:e[1]*4+3]; return P + [(x/10, z/10, y/10)]
im = Image.open(sys.argv[1]).convert('RGB'); x0, z0, k = map(float, sys.argv[2:5]); d = ImageDraw.Draw(im); q = lambda p: ((p[0]-x0)*k, (p[1]-z0)*k)
base = {}
for i, e in enumerate(E):
    if e[3] != 3 or 'FDR' not in K[e[15]]['name']: continue
    L = Line(pts(e)); s0 = base.get(e[15], 0); base[e[15]] = s0 + L.L; w = K[e[15]].get('w'); ramp = K[e[15]].get('ramp')
    def span(s):
        if not w: return -5.87, 5.87
        for a, b in zip(w, w[1:]):
            if s <= b[0]: t = (s-a[0])/((b[0]-a[0]) or 1e-9); return a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t
        return w[-1][1], w[-1][2]
    A = [L.L*j/max(1, round(L.L)) for j in range(max(1, round(L.L))+1)]
    for side in (0, 1): d.line([q(L.off(s, span(s0+s)[side], .5)) for s in A], fill=(255, 40, 40) if ramp else (255, 140, 0), width=2)
    for l in e[16]: d.line([q(L.off(s, l/100, .5)) for s in A], fill=(0, 220, 255) if ramp else (0, 120, 255), width=1)
    if ramp:
        for j, p in enumerate(L.P): d.ellipse([q(p)[0]-2, q(p)[1]-2, q(p)[0]+2, q(p)[1]+2], fill=(255, 0, 255))
if len(sys.argv) > 9: c = list(map(float, sys.argv[6:10])); im = im.crop((int((c[0]-x0)*k), int((c[1]-z0)*k), int((c[2]-x0)*k), int((c[3]-z0)*k)))
im.save(sys.argv[5], quality=88); print(im.size)
