#!/usr/bin/env python3
"""The ordinary buildings between Eighth and Fifth Avenue, 42nd to 59th Street, that nobody made by hand:
    js/city/landmarks/sidehouses.js   old houses (V.ROWS; in js/list.js before villageswest, which makes buildings of that list)
    js/city/landmarks/siderows.js     flats, lofts, shops (V.BLOCKS, V.CHLOFTS)
    js/city/landmarks/sidecakes.js    tall ones with steps from before 1946, added to V.CAKES (drawn by midwest8.js)
    js/city/landmarks/sidetowers.js   offices, hotels and flats since 1946, added to V.WTOWERS (drawn by midwest10.js)
The makers are westrows.py, westcakes.py and westtowers.py themselves with this part's bounds: see there for the sources in <folder> (pluto.json, cuts.json; cuts.json made WITHOUT these four
files in js/list.js) and what is the City's and what is chance. HAND holds what is made by hand elsewhere or is no ordinary house.
RUN IT AGAIN WHENEVER THE TILES CHANGE.   python3 -B tools/landmarks/siderows.py <folder>"""
import os, sys
H = os.path.dirname(os.path.abspath(__file__)); LM = os.path.join(H, '..', '..', 'js', 'city', 'landmarks')
# a lot of the City's that lies too far from its building, or of a class westrows.py passes over (schools, clubs, theatres, empty lots built on since): the building's own point, address, class, year
EXTRA = [(120.0, -617.2, '126 West 53', 'O3', 1962), (481.2, -669.0, '23 West 53', 'O3', 2004), (506.3, -691.4, '6 West 54', 'O3', 2004)]   # (the others of this kind are too low for westtowers.py: js/city/landmarks/sideown.js)
HAND = ['1258 Av Of The Americas', '3 West 57']   # they stand inside Rockefeller Center and the store at 58th Street, as those are drawn
def run(name, *subs):
    p = os.path.join(H, name); src = open(p).read()
    for a, b in subs:
        assert src.count(a) == 1, (name, a, src.count(a)); src = src.replace(a, b)
    exec(compile(src, p, 'exec'), {'__file__': p, '__name__': '__main__'})
src = open(os.path.join(H, 'westrows.py')).read(); i = src.index("open(os.path.join(OUT, 'midwest-rows.js')"); j = src.index("print(len(rows), 'houses,'")
run('westrows.py', ('X0, X1, Z0, Z1 = -1330, 115, -1115, 875', 'X0, X1, Z0, Z1 = -276, 560, -1127, 236'),
    ("if B[i][1][0] > -5 and not any(P[f[0]][0] < 14 for f in F):", 'if False:'), ('EXTRA = [', 'EXTRA = %r; _ = [' % (EXTRA,)),
    ("if a in ('509 West 38',):", 'if a in %r:' % (HAND,)), ("elif cl[0] in 'KGO' and low < 7.8:", "elif cl[0] in 'KGOVZJ' and low < 22:"),
    ('key=lambda t: -t[0])[:4]; up =', 'key=lambda t: -t[0])[:9]; up ='),
    (src[i:j], """own_ = {tuple(map(float, q)) for q in re.findall(r'\\[(-?[\\d.]+),(-?[\\d.]+)\\]', re.search(r'var OWN = \\{\\}; \\[(.*?)\\]\\.forEach', open(os.path.join(OUT, 'villageblocks.js')).read()).group(1) + ']')}
for cell, c0, r in blocks:   # villageblocks.js leaves these to the City because the older outlines of midwest-blocks.js were wrong; ours are the measured ones, so their middle is written 0.1 m further on
    if (r[1], r[2]) in own_: r[1] = round(r[1] + .1, 1); print('measured now:', r[0], r[4], r[9])
open(os.path.join(OUT, 'sidehouses.js'), 'w').write(top.replace('westrows', 'siderows') + '  // the lines are as in midwest-rows.js\\n  RP.Villages.ROWS.push(\\n' + js(A) + '\\n  );\\n})();\\n')\nopen(os.path.join(OUT, 'siderows.js'), 'w').write(top.replace('westrows', 'siderows') + '  // the lines are as in midwest-blocks.js\\n  var V = RP.Villages;\\n  V.BLOCKS.push(\\n' + js(C) + '\\n  );\\n  V.CHLOFTS.push(\\n' + js(D) + '\\n  );\\n})();\\n')\n"""))
print('--- cakes')
run('westcakes.py', ("'midwest-cakes.js')", "'sidecakes.js')"), ('-1500 < a[0] < 150', '-400 < a[0] < 700'), ('Made by tools/landmarks/westcakes.py', 'Made by tools/landmarks/siderows.py'), ('RP.Villages.CAKES = [\\n', 'RP.Villages.CAKES.push(\\n'), ("'\\n  ];\\n})();\\n'", "'\\n  );\\n})();\\n'"))
print('--- towers')
run('westtowers.py', ("OUT = os.path.join(LM, 'midwest-towers.js')", "OUT = os.path.join(LM, 'sidetowers.js')"), ('-1500 < a[0] < 150', '-400 < a[0] < 700'), ('Made by tools/landmarks/westtowers.py', 'Made by tools/landmarks/siderows.py'), ('RP.Villages.WTOWERS = [\\n', 'RP.Villages.WTOWERS.push(\\n'), ('"\\n  ];\\n})();\\n"', '"\\n  );\\n})();\\n"'))
