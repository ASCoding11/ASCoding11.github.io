"""Puts right the wall colours of the plain lofts and row houses in our tables (chelsealofts.js, chelsearows.js, chelsearest.js, sohofronts.js) where the aerial photographs say something else.
Run it again after chelsea-lofts.py, chelsea-rows.py or chelsea-soho.py, with fresh lists from tools/looks/check.py (see the top of that file):
  python3 -B tools/landmarks/chelsea-colours.py LIST [LIST ...]      only walls seen in the sun and at least 20 times likelier; the nearest colour each table knows"""
import re, sys, os
R = os.path.dirname(os.path.abspath(__file__)) + '/../../js/city/landmarks/'
LOFT = dict(lime='#b3a994', marble='#c4c0b4', buff='#a59473', tan='#8a785f', red='#7d5548', grey='#99978f'); ROW = dict(red='#815548', buff='#a09280', tan='#877868', grey='#8c8e8d', white='#c9c6bd', cream='#bcb094', lime='#b5aa94'); SOHO = dict(red='#74503f', paint='#a59d90', marble='#bdb9ae', lime='#aca28e', white='#c2bfb5')
def rgb(h): return [int(h[i:i + 2], 16) for i in (1, 3, 5)]
def near(p, h): a = rgb(h); return min(p, key=lambda k: sum((x - y) ** 2 for x, y in zip(rgb(p[k]), a)) + 9 * ((rgb(p[k])[0] - rgb(p[k])[2]) - (a[0] - a[2])) ** 2)
want = {}
for f in sys.argv[1:]:
    for l in open(f):
        m = re.match(r'\s*([\d.]+) x\s+(lofts|oldRows|soho)\d*\s+(-?[\d.]+),(-?[\d.]+)\s.*#(\w{6}) (\w+)\s+->.*#(\w{6})\s+sun', l)
        if m and float(m[1]) >= 20: want[m[3], m[4]] = '#' + m[7]
left = dict(want); n = 0
for f, P, at in (('chelsealofts', LOFT, 5), ('chelsearows', ROW, 5), ('chelsearest', None, 5), ('sohofronts', SOHO, 6)):
    s = open(R + f + '.js').read()
    def one(m):
        global n
        k = tuple('%.1f' % float(v) for v in (m[2], m[3]))
        if k not in want: return m[0]
        q = P or (LOFT if m[7] in ('beaux', 'iron', 'round', 'plain', 'deco', 'arts') else ROW); q = LOFT if m[5] == '"l",' else q; c = near(q, want[k]); left.pop(k, None)
        if c == m[6]: return m[0]
        n += 1; print(f, m[1], m[6], '->', c); return m[0][:m.start(6) - m.start(0)] + c + m[0][m.end(6) - m.start(0):]
    s2 = re.sub(r"""\[["']([^"']+)["'], ?(-?[\d.]+), ?(-?[\d.]+), ?\[[^\]]*\], ?([\d.]+), ?("[iml]",)?["'](\w+)["'], ?["'](\w+)["']""", one, s)
    if s2 != s: open(R + f + '.js', 'w').write(s2)
print(n, 'changed; not found in a table:', len(left), list(left)[:12])
