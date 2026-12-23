"""How many shops are of the right kind? Street by street, the shops as the game draws them (drawn.js) against the places known by address: the City's restaurant
inspections and Overture's places (build.py reads both). The City's storefront register is no use for this: its trades are mixed up (more than half of what it
calls RETAIL is at a restaurant's address), so only its numbers of shops and of vacant ones are used, in build.py.

  python3 -B tools/shops/match.py WORK [street ...]      WORK as for build.py, with drawn.json in it

  known    places on the street floor that the lists give an address on this street, one for each place
  there    of these, how many have a shop of that very kind in the game no more than 12 m along the street from the address; `like`: of the same sort (a cafe for a bakery)
  luck     what `there` would be if the shops stood elsewhere on the same street (all moved by 60 to 400 m): so much is chance
  shops    in the game (no lobbies, doors, vacant ones); `sure`: with a known place of the same sort within 12 m. The others are what is usual on the street"""
import sys, os, json, collections, bisect
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import build as B
SORT = {k: i for i, g in enumerate(('deli super gourmet produce', 'pizza fast diner rest chinese korean sushi', 'cafe bakery sweets juice', 'bar', 'roast butcher fish', 'pharmacy cosmetics', 'bank office', 'nails hair barber spa', 'laundry cleaner tailor', 'hardware supply lighting', 'phone electronics',
    'clothes boutique shoes leather vintage sports', 'jewelry', 'optician', 'gym', 'books toys music', 'souvenir dollar wholesale fabric', 'furniture antiques gallery', 'hotel', 'liquor', 'smoke tattoo', 'florist', 'pets', 'clinic', 'herbs', 'school', 'theatre')) for k in g.split()}
def strips():
    S = collections.defaultdict(lambda: ([], []))   # street: known (u, side, kind, name), drawn (u, side, kind)
    ew = lambda f: abs(f.dx) > abs(f.dz)
    for f in B.FR:
        got = []
        for w, k, at, nm, src, no in sorted(f.cand, reverse=True):
            if src == 'u' or src == 'o' and w < 1.05 or B.K[k][3] == 2 or B.K[k][0] == 'garage' or not no: continue
            if any(nm and g[1] and (nm in g[1] or g[1] in nm) for g in got): continue
            got.append((k, nm)); x, z = f.x0 + f.dx * at, f.z0 + f.dz * at; S[f.name][0].append((x if ew(f) else z, (f.nz if ew(f) else f.nx) > 0, B.K[k][0], nm))
    for x, z, nx, nz, k, w in json.load(open(B.W + '/drawn.json')):
        if k in ('none', 'door', 'lobby', 'garage', 'empty'): continue
        q = B.nearest(x, z, None, 13, 13)
        if q: f = q[0]; S[f.name][1].append((x if ew(f) else z, (nz if ew(f) else nx) > 0, k))
    return S
def near(l, u, side, k, sort, r=12):   # is there one of that kind (or sort) within r of u
    i = bisect.bisect_left(l, (u - r,)); 
    while i < len(l) and l[i][0] <= u + r:
        if l[i][1] == side and (l[i][2] == k or sort and SORT.get(l[i][2], -1) == SORT.get(k, -2)): return True
        i += 1
    return False
def score(kn, dr):
    kn = sorted(kn); dr = sorted(dr); lo, hi = dr[0][0], dr[-1][0]; kn = [q for q in kn if lo - 5 <= q[0] <= hi + 5]; n = max(1, len(kn)); T = hi - lo + 1
    a = sum(near(dr, q[0], q[1], q[2], 0) for q in kn) / n; b = sum(near(dr, q[0], q[1], q[2], 1) for q in kn) / n
    luck = [sum(near(dr, lo + (q[0] - lo + m) % T, q[1], q[2], 0) for q in kn) / n for m in (60, 130, 220, 310, 400)]
    return len(kn), a, b, sum(luck) / 5, len(dr), sum(near(kn, q[0], q[1], q[2], 1) for q in dr) / len(dr), kn, dr
if __name__ == '__main__':
    S = strips(); want = sys.argv[2:] or '8av lexingtonav 3av 2av 1av 9av 10av 7av 6av 5av madisonav avea 14st 23st 34st canalst delanceyst orchardst grandst mottst mulberryst broadway bleeckerst princest springst stmarkspl'.split()
    print('%-13s %6s %6s %6s %6s %7s %6s' % ('street', 'known', 'there', 'like', 'luck', 'shops', 'sure'))
    for s in want:
        L = [n for n in S if n == s or n in ('e' + s, 'w' + s) and s[0].isdigit()]; kn = [q for n in L for q in S[n][0]]; dr = [q for n in L for q in S[n][1]]
        if not dr or not kn: print(s, 'nothing', len(kn), len(dr)); continue
        n, a, b, l, m, c, kk, dd = score(kn, dr); print('%-13s %6d %5d%% %5d%% %5d%% %7d %5d%%' % (s, n, 100 * a, 100 * b, 100 * l, m, 100 * c))
        if os.environ.get('MISS'):
            t = collections.Counter(q[2] for q in kk); g = collections.Counter(q[2] for q in kk if near(dd, q[0], q[1], q[2], 0)); d = collections.Counter(q[2] for q in dd); print('     ' + ', '.join('%s %d/%d (%d)' % (k, g[k], v, d[k]) for k, v in t.most_common(18)))
