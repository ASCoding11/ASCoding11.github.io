"""Which houses of the lists are light only by chance -> js/city/landmarks/villagesseendata.js.
rows.py and colours.py paint some plain brick houses white, cream or grey. Photographs of 107 of them by name (Wikimedia Commons, December 2026) showed that grey brick is next to
never real and that the air photos were wrong for three creams in four, but that one old brick house in seven is painted dark red. So: every house the landmark commission records
as plain brick, and that chance or the air made light, is thought over again here. After rows.py and colours.py:   python3 -B seen.py <folder with lpc*.json>"""
import json, re, sys, os, glob, hashlib
H = os.path.dirname(os.path.abspath(__file__)); J = os.path.join(H, '..', '..', '..', 'js', 'city', 'landmarks'); num = lambda v: '%g' % float(v)
D = {}
for f in sorted(glob.glob(sys.argv[1] + '/lpc*.json')):
    for x in json.load(open(f)):
        m = x['mat_prim'] + ' ' + x['mat_sec']; a = re.sub(r'\s*\(.*', '', x['des_addres']).replace(' Street', '').replace(' Avenue', ' Av')
        D[a] = 'Brick' in x['mat_prim'] and not re.search('Stucco|Masonry|Permast|Buff|Light|Beige|White|Tan|Yellow|Roman|Brownstone|Limestone', x['mat_prim'])
C = json.loads(re.search(r'C = (\{.*?\});', open(J + '/villagecolours.js').read())[1]); out = {}; n = 0
for f in ('villagerows', 'villageplain', 'villageplainwest', 'villageblocksdata'):
    for m in re.finditer(r'\["([^"]+)",(-?[\d.]+),(-?[\d.]+),\[[^\]]*\],[\d.]+,"(\w+)","(\w+)",', open(J + '/%s.js' % f).read()):
        a, x, z, c, t = m.groups()
        if not D.get(a): continue
        k = num(x) + ',' + num(z); now = C.get(k, c); h = int(hashlib.md5(a.encode()).hexdigest()[:6], 16)
        if now not in ('white', 'cream', 'grey'): continue
        n += 1
        if h % 10 < {'white': 5, 'cream': 3, 'grey': 1}[now]: continue
        out[k] = ('red', 'deep', 'orange', 'crim', 'crim', 'red')[h // 10 % 6]
open(J + '/villagesseendata.js', 'w').write("/* Made by tools/landmarks/villages/seen.py. Don't edit. */\nRP.Villages.REPAINT = " + json.dumps(out, separators=(',', ':')) + ';\n'); print(n, 'light brick houses,', len(out), 'painted over')
