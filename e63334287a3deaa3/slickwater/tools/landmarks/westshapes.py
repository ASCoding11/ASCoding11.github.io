#!/usr/bin/env python3
"""The West Side's generated houses (midwest-rows.js, midwest-blocks.js) get the shape that the laser scan measured: body, setbacks, lower wings. The work is done by
villages/shapes.py, which was written for the Villages' lists; this only tells it to read ours and the tiles of Midtown.
   python3 -B tools/landmarks/westrows.py <folder>, then   python3 -B tools/landmarks/westshapes.py [--dry]      (midwest13.js splits the lower parts off for the lofts)"""
import os, sys
H = os.path.dirname(os.path.abspath(__file__)); F = os.path.join(H, 'villages', 'shapes.py'); T = open(F).read()
for a, b in (("bld(900, 3450, 2400)", "bld(-500, -100, 1500)"), ("FILES = 'villagerows', 'villageblocksdata', 'villageplain', 'villageplainwest', 'villagedata'", "FILES = 'midwest-rows', 'midwest-blocks'")):
    assert T.count(a) == 1, 'shapes.py has changed: ' + a; T = T.replace(a, b)
exec(compile(T, F, 'exec'), {'__file__': F, '__name__': '__main__'})
if '--dry' in sys.argv: sys.exit()

# two of the City's houses can have their middles 20 cm apart (578 Ninth Avenue bends round 576): the game would take them for one and leave the second out, so the later one goes by a point a little further off
import re
A = []; J = os.path.join(H, '..', '..', 'js', 'city', 'landmarks', '')
for f in ('midwest-rows', 'midwest-blocks'):
    t = open(J + f + '.js').read()
    def move(m):
        x, z = float(m[2]), float(m[3]); c = next((p for p in A if (p[0] - x) ** 2 + (p[1] - z) ** 2 < .81), None); A.append((x, z))
        if not c: return m[0]
        d = ((x - c[0]) ** 2 + (z - c[1]) ** 2) ** .5 or 1; x += .72 * (x - c[0]) / d; z += .72 * (z - c[1]) / d; print('moved', m[1]); return '["%s",%.2f,%.2f,[' % (m[1], x, z)
    t = re.sub(r'\["([^"]+)",(-?\d[\d.]*),(-?\d[\d.]*),\[', move, t); open(J + f + '.js', 'w').write(t)
