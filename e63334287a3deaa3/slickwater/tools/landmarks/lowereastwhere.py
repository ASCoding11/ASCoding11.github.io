#!/usr/bin/env python3
"""Where the photos of a Wikimedia Commons category were taken, in the game's coordinates: many carry the camera's place, some its direction.

  python3 -B tools/landmarks/lowereastwhere.py <folder> "<category>" [from] [to] [words the name must have]     a line for each picture: its number, x, z, direction (0 uptown, 90 east), nearest houses

<folder> lies outside the repo (the one tools/photos/commons.py uses): every page is asked for once and kept. One page at a time with a pause, only /wiki/ addresses, as the rules in commons.py say.
A phone's place is off by 5 to 30 m between tall houses: take it for the block, then find the house by its width, its floors and its neighbours."""
import json, math, os, re, sys, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE + '/../photos', HERE + '/../city']
import commons
from common import wll
folder, cat = sys.argv[1:3]; a, b = [int(v) for v in (sys.argv[3:5] + ['0', '9999'][len(sys.argv[3:5]):])]; word = sys.argv[5] if len(sys.argv) > 5 else ''
F = folder + '/where.json'; K = json.load(open(F)) if os.path.exists(F) else {}
rows = []
for f in ('lowereastdata.js', 'lowereastnewdata.js'):
    for m in re.finditer(r'\["([^"]+)",(-?[\d.]+),(-?[\d.]+),\[', open(HERE + '/../../js/city/landmarks/' + f).read()): rows.append((m[1], float(m[2]), float(m[3])))
for i, n in enumerate(commons.page(folder, cat)['files']):
    n = n[0]
    if not a <= i < b or word not in n: continue
    if n not in K:
        s = (commons.fetch('https://commons.wikimedia.org/wiki/File:' + urllib.parse.quote(n.replace(' ', '_'), safe="(),_-.!'"), 2.0) or b'').decode('utf-8', 'replace')
        m = re.search(r'data-lat="([^"]+)" data-lon="([^"]+)"', s); h = re.search(r'heading[:=_]+(-?[\d.]+)', s); K[n] = [float(m[1]), float(m[2]), float(h[1]) if h else None] if m else None
        json.dump(K, open(F, 'w'))
    if not K[n]: print(i, n, '-', flush=True); continue
    x, z = [float(v) for v in wll(K[n][1], K[n][0])]; h = K[n][2]; near = sorted(rows, key=lambda r: math.hypot(r[1] - x, r[2] - z))[:5]
    print(i, n[:46], '| x %.0f z %.0f' % (x, z), '' if h is None else 'towards %.0f' % ((h - 29 + 360) % 360), '|', ', '.join(r[0] for r in near), flush=True)
