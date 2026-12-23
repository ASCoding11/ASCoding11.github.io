"""Which of the register's and the ordinary houses here have another colour in the aerial photos -> js/city/landmarks/villagecolours.js, a new colour for each (drawn over the lists, which stay as they are).
    OUT=/tmp/near.json Q=low node tests/play.js tools/landmarks/near.js ; python3 -B tools/looks/check.py /tmp/near.json -900 2456 2650 4400 > /tmp/look.txt ; python3 -B tools/landmarks/villages/colours.py /tmp/look.txt
Only what the photos call red, brown or white, of a wall seen in the sun, at least five times likelier than ours. Tried on 111 houses between z 1200 and 6300 whose brick the landmarks commission's
register names (Dec 2026): called red or brown, 20 of 21 are red or orange brick; called white, 9 of 12 are pale; called tan, grey or pale, 49 of 78 are pale and 29 red. So those three change nothing."""
import json, os, re, sys, collections
H = os.path.dirname(os.path.abspath(__file__)); J = os.path.join(H, '..', '..', '..', 'js', 'city', 'landmarks', ''); OUT = J + 'villagecolours.js'; mine = {}
for f in ('villagerows', 'villageplain', 'villageplainwest', 'villageblocksdata'):
    for m in re.finditer(r'\["[^"]*",(-?[\d.]+),(-?[\d.]+),\[[^\]]*\],[\d.]+,"(\w+)"', open(J + f + '.js').read()): mine[round(float(m[1]), 1), round(float(m[2]), 1)] = m[3]
new = {}
if os.path.exists(OUT): new = {tuple(map(float, k.split(','))): v for k, v in json.loads(re.search(r'\{"[^}]*\}', open(OUT).read())[0]).items()}      # (what an earlier run changed no longer stands out)
for l in open(sys.argv[1]):
    m = re.match(r'\s*([\d.]+) x\s+\S+\s+(-?[\d.]+),(-?[\d.]+)\s.*?->\s*(red|brown|white) (\d+)%', l)
    if not m or 'sun' not in l or float(m[1]) < 5: continue
    k = min(mine, key=lambda p: abs(p[0] - float(m[2])) + abs(p[1] - float(m[3])))
    if abs(k[0] - float(m[2])) + abs(k[1] - float(m[3])) < .3 and not (m[4] != 'white' and mine[k] in ('red', 'deep', 'orange', 'brown')): new[k] = m[4]
q = {'%g,%g' % k: v for k, v in sorted(new.items()) if k in mine}
open(OUT, 'w').write("/* Made by tools/landmarks/villages/colours.py from aerial photos (USDA, public domain). Don't edit. */\n(function () {\n  'use strict';\n  var V = RP.Villages, C = " + json.dumps(q, separators=(',', ':')) + ";\n  [V.ROWS, V.BLOCKS, V.MOREBLOCKS, V.BLOFTS, V.PLAINLOFTS].forEach(function (Q, i) { (Q || []).forEach(function (G) { G.forEach(function (r) { var c = C[r[1] + ',' + r[2]]; if (c) r[5] = c === 'white' && i > 2 ? 'marble' : c; }); }); });\n  V.split(V.CHLOFTS, 'lofts');\n})();\n")
print(len(q), collections.Counter(q.values()))
