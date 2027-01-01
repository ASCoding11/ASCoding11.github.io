"""tools/tex/setts.json: which pieces of street are granite block (setts, 'cobblestones') and which are not, by the City's own street permits.
Every permit to open or stand on a street says what that block is paved with (NYC Open Data tqtj-sjs8, Street Construction Permits 2022 to now, pavementshortdesc).
Counted block by block: a block is granite block when at least two thirds of its permits, and no fewer than five, say COBBLESTONE; asphalt when fewer than a tenth of
ten or more do. In between, or never dug up: nothing is said and tools/tex/paving.py keeps its own table.
Fetch first: curl -G https://data.cityofnewyork.us/resource/tqtj-sjs8.json --data-urlencode '$select=onstreetname,fromstreetname,tostreetname,pavementshortdesc,count(*) as n'
  --data-urlencode '$group=onstreetname,fromstreetname,tostreetname,pavementshortdesc' --data-urlencode "$where=boroughname='MANHATTAN' and pavementshortdesc is not null" --data-urlencode '$limit=100000' -o permits.json
Then: python3 setts.py permits.json      It writes [x, z] of the middle of each piece in decimetres and 1 (setts) or 0, so a rebuilt roads.json still finds them."""
import collections, heapq, json, os, re, sys
H = os.path.dirname(os.path.abspath(__file__)); R = json.load(open(os.path.join(H, '..', '..', 'assets', 'city', 'roads.json'))); N, E = R['N'], R['E']
SAME = {'joe dimaggio highway': 'west st', 'avenue of the americas': '6 av', 'avenue of americas': '6 av', 'park avenue south': 'park av s', 'st johns lane': 'st johns ln', 'saint johns lane': 'st johns ln'}
def norm(s):
    s = re.sub(r'\s+', ' ', (s or '').lower().replace('.', '').replace("'", '')).strip(); s = SAME.get(s, s)
    s = re.sub(r'\b(\d+)(st|nd|rd|th)\b', r'\1', s)
    for a, b in (('street', 'st'), ('avenue', 'av'), ('place', 'pl'), ('lane', 'ln'), ('alley', 'aly'), ('square', 'sq'), ('terrace', 'ter'), ('west', 'w'), ('east', 'e'), ('north', 'n'), ('south', 's'), ('saint', 'st')): s = re.sub(r'\b%s\b' % a, b, s)
    return s
names = [norm(n) for n in R['names']]; at = collections.defaultdict(set); by = collections.defaultdict(lambda: collections.defaultdict(list))
for i, e in enumerate(E):
    n = names[e[2]]
    for k in e[:2]: at[k].add(n)
    l = ((N[e[0] * 4] - N[e[1] * 4]) ** 2 + (N[e[0] * 4 + 1] - N[e[1] * 4 + 1]) ** 2) ** .5
    if e[3] != 3: by[n][e[0]].append((e[1], i, l)); by[n][e[1]].append((e[0], i, l))
def way(n, a, b):                                                           # along the street n from where it meets a to where it meets b, the shortest
    g = by.get(n)
    if not g: return None
    A = [k for k in g if a in at[k]]; B = {k for k in g if b in at[k]}; best = None
    for s in A:
        q, seen = [(0, s, ())], set()
        while q:
            d, k, p = heapq.heappop(q)
            if k in seen or d > 4500: continue
            seen.add(k)
            if k in B and p:
                if best is None or d < best[0]: best = (d, p)
                break
            for m, i, l in g[k]: heapq.heappush(q, (d + l, m, p + (i,)))
    return best and best[1]
# blocks the City names by something our map has no crossing for (the High Line, a tunnel's ramp, an alley): the crossing that comes next
ELSE = {('w 17 st', '10 av', 'high line'): ('10 av', '11 av'), ('w 17 st', '11 av', 'high line'): ('10 av', '11 av'), ('w 14 st', 'high line', 'washington st'): ('10 av', 'washington st'), ('w 13 st', 'high line', 'washington st'): ('10 av', 'washington st'),
  ('bond st', 'broadway', 'jones aly'): ('broadway', 'lafayette st'), ('bond st', 'jones aly', 'lafayette st'): ('broadway', 'lafayette st'), ('beach st', 'holland tunnel exit', 'hudson st'): ('hudson st', 'varick st'), ('beach st', 'holland tunnel exit', 'varick st'): ('hudson st', 'varick st'),
  ('greenwich st', 'holland tunnel exit', 'watts st'): ('canal st', 'watts st'), ('nassau st', 'bend', 'pine st'): ('pine st', 'wall st'), ('broome st', 'bend', 'chrystie st'): ('bowery', 'chrystie st'), ('broome st', 'bend', 'bowery'): ('bowery', 'chrystie st'),
  ('fulton st', 'front st', 's st'): ('s st', 'water st'), ('fulton st', 'front st', 'water st'): ('s st', 'water st'), ('front st', 'fulton st', 'john st'): ('beekman st', 'john st'), ('wall st', 'broad st', 'new st'): ('broad st', 'broadway')}
V = collections.defaultdict(lambda: [0, 0]); C = collections.defaultdict(lambda: [0, 0])
for r in json.load(open(sys.argv[1])):
    a, b = norm(r.get('fromstreetname')), norm(r.get('tostreetname'))
    if r['pavementshortdesc'] and a and b: v = C[(norm(r['onstreetname']),) + tuple(sorted((a, b)))]; v[0] += int(r['n']) * (r['pavementshortdesc'] == 'COBBLESTONE'); v[1] += int(r['n'])
lost = []
for (n, a, b), (c, t) in C.items():
    a, b = ELSE.get((n, a, b), (a, b)); p = way(n, a, b)
    if p is None:
        if c >= 5 and c > t * .66: lost.append('%s from %s to %s (%d)' % (n, a, b, c))
        continue
    for i in p: V[i][0] += c; V[i][1] += t
out = []; say = collections.defaultdict(list)
for i, (c, t) in sorted(V.items()):
    k = 1 if c >= 5 and c >= t * .66 else 0 if t >= 10 and c < t * .1 else None
    if k is None: say['unsure'].append((names[E[i][2]], c, t)); continue
    # the middle of the piece, along it
    e = E[i]; x, z = N[e[0] * 4], N[e[0] * 4 + 1]; q = [(x, z)]
    for j in range(0, len(e[18]), 2): x += e[18][j]; z += e[18][j + 1]; q.append((x, z))
    q.append((N[e[1] * 4], N[e[1] * 4 + 1])); L = [((q[j][0] - q[j - 1][0]) ** 2 + (q[j][1] - q[j - 1][1]) ** 2) ** .5 for j in range(1, len(q))]; h = sum(L) / 2
    for j, l in enumerate(L):
        if h <= l or j == len(L) - 1: f = h / (l or 1); out.append([round(q[j][0] + (q[j + 1][0] - q[j][0]) * f), round(q[j][1] + (q[j + 1][1] - q[j][1]) * f), k]); break
        h -= l
    if k: say['setts'].append(names[e[2]])
json.dump(out, open(os.path.join(H, '..', 'tex', 'setts.json'), 'w'), separators=(',', ':'))
print(len(out), 'pieces of street known,', len(say['setts']), 'of granite block:', collections.Counter(say['setts']).most_common()); print('unsure', len(say['unsure']), [u for u in say['unsure'] if u[1] >= 5][:20]); print('not found', len(lost), lost)
