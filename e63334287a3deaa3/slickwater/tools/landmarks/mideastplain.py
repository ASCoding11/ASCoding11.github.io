#!/usr/bin/env python3
"""The ordinary houses, lofts and bigger blocks between Fifth Avenue and the river, 50th to 59th Street -> js/city/landmarks/mideast-plain.js, mideast-talldata.js and mideast-tall.js.
Made the way Chelsea's are: this runs chelsea-plain.py, as it is, with our streets, our file names and our ids (mp...). How it works and what it reads: top of chelsea-plain.py. In order, from the
game's folder, WORK a folder outside the repo:
    OUT=$WORK/heights Q=low node tests/play.js tools/landmarks/heights.js;  node tools/landmarks/chelsea-shops.js $WORK/shops.json
    WORK=... python3 -B tools/landmarks/mideastplain.py db $WORK/heights.json <pluto.json> <footprints.json> $WORK/shops.json        (NYC Open Data 64uk-42ks and 5zhs-2jue)
    WORK=... python3 -B tools/landmarks/eastside/lofts/both.py       (the laser scan of 2017: long)
    WORK=... python3 -B tools/landmarks/mideastplain.py make $WORK/heights.json
    WORK=... python3 -B tools/landmarks/mideastplain.py tall         (lines by hand: mideast-tall-lines.json)
RUN AGAIN WHENEVER THE TILES CHANGE, or when a landmark by hand takes one of its houses."""
import os, sys
H = os.path.dirname(os.path.abspath(__file__)); F = os.path.join(H, 'chelsea-plain.py'); t = open(F).read()
def sub(a, b, n=1):
    global t; assert t.count(a) == n, (t.count(a), a); t = t.replace(a, b)
sub("AREA = 'shapely.union_all([sg.box(-1330, 870, 585, 1748), sg.box(8, 1748, 585, 2456)])'", "AREA = 'sg.box(598, -1132, 2050, -366)'")
sub("'chelseaplain.js')", "'mideast-plain.js')", 2); sub("bld(-370, 1660, 1300)", "bld(1325, -750, 1150)"); sub("startswith('cw')", "startswith('mp')"); sub("'-1500<a[0]<800 and 700<a[1]<2600'", "'500<a[0]<2300 and -1400<a[1]<0'")
sub(r"r'(\d+)\D*? WEST (\d+)'", r"r'(\d+)\D*? EAST (\d+)'"); sub("'cw%sw%s'", "'mp%se%s'"); sub("else 'cw%s%s' %", "else 'mp%s%s' %"); sub("else 'cw%dz%d' %", "else 'mp%dz%d' %"); sub("abs(r['x'])", "r['x']"); sub(", r['z']); used", ", -r['z']); used")
sub("chelsea-tall-lines.json", "mideast-tall-lines.json", 3); sub("'/chelseatalldata.js'", "'/mideast-talldata.js'"); sub("'/chelseatall.js'", "'/mideast-tall.js'")
sub("between Fifth Avenue and the river, 23rd to 34th Street, and from Fifth to Seventh, 14th to 23rd: made by tools/landmarks/chelsea-plain.py", "between Fifth Avenue and the river, 50th to 59th Street: made by tools/landmarks/mideastplain.py")
sub("The bigger ordinary buildings of Chelsea and Herald Square", "The bigger ordinary buildings of Midtown East, 50th to 59th Street"); sub("Made by tools/landmarks/chelsea-plain.py tall: don't", "Made by tools/landmarks/mideastplain.py tall: don't"); sub("(credits/chelsea.md)", "(credits/mideast.md)")
sub("[[304.5, 1229.3, 1, 'city']]", "[]"); sub("Made by tools/landmarks/chelsea-plain.py from", "Made by tools/landmarks/mideastplain.py from")
sub('''put("AREA = sg.box(585, 860, 1760, 2456)", 'AREA = ' + AREA)''', '''put("sg.box(590, 232, 2050, 2500) if NORTH else sg.box(585, 860, 1760, 2456)", AREA); put("NORTH = 'north' in sys.argv", "NORTH = True"); put("|34 St|", "|34 St|57 St|")''')
sub('''put("'eastsiderows.js')"''', '''put("'eastsiderows%s.js' % ('2' if NORTH else ''))"''')
sub("CITY too); subprocess", "CITY too)\n    subprocess"); sub("and cl[:1] != 'G'", "and not (cl[:1] == 'G' and r['H'] > 15)")   # (low garages are houses among the others)
# two houses on Sutton Place South reach over the FDR Drive: what is east of the deck's land side (EDGE in fdr.js) starts on the deck, 5.4 m up, as in the City's model
import re, json, numpy as np, shapely.geometry as sg
EDGE = [e[:2] for e in json.loads(re.search(r'var EDGE = (\[\[.*?\]\]);', open(os.path.join(H, '..', '..', 'js', 'city', 'landmarks', 'fdr.js')).read(), re.S)[1])]
def deck(T):
    land = sg.Polygon([(e[1] - .3, e[0]) for e in EDGE] + [(1000, EDGE[-1][0]), (1000, EDGE[0][0])]).buffer(0).union(sg.box(1000, -1400, 2100, EDGE[0][0])).union(sg.box(1000, EDGE[-1][0], 2100, 0)); out = []
    for q in T:
        P = sg.Polygon(np.array(q[2]).reshape(-1, 2)); over = P.difference(land)
        if q[0] > 1 or not (EDGE[0][0] < P.centroid.y < EDGE[-1][0]) or over.area < 20: out.append(q); continue
        put = lambda y, g: [out.append([y, q[1], [round(float(v), 1) for c in list(sg.polygon.orient(p, 1 if P.exterior.is_ccw else -1).exterior.coords)[:-1] for v in c]]) for p in sorted(getattr(g, 'geoms', [g]), key=lambda p: -p.area) if p.area > 3]
        put(q[0], P.intersection(land)); put(5.4, over)
    return out
def onroad(x, z): return EDGE[0][0] < z < EDGE[-1][0] and x > np.interp(z, [e[0] for e in EDGE], [e[1] for e in EDGE]) - 1   # (no doors, hedges or shops there)
sub("        if not sides: print(", "        sides = [s for s in sides if not onroad(s[1], s[2])]\n        if not sides: print(")
# these stand by hand in mideast-hand.js
BYHAND = '1 SUTTON PLACE SOUTH', '450 EAST 52 STREET', '322 EAST 57 STREET'
sub("if r['by'] or not r['E']", "if r['by'] or r['addr'] in %r or not r['E']" % (BYHAND,))
sub("T = tiers(r['P'], 1.2, 30)", "T = deck(tiers(r['P'], 1.2, 30))")
exec(compile(t, F, 'exec'), {'__file__': F, '__name__': '__main__', 'deck': deck, 'onroad': onroad})
