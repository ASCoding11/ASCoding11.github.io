# known wall materials: building (row of D.B) -> (material of walls.js, how sure 0..1, from)
import os; WORK = os.environ.get('WORK', '/tmp/colour') + '/'; GAME = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '')
import json, re, glob, pickle, numpy as np, draw as D, os
from scipy.spatial import cKDTree
S = D.S; G = GAME + ''
T = cKDTree(D.B[:, 3:5]); WALL = {}
for l in open(G + 'js/city/walls.js'):
    m = re.match(r"    '(\w+): (\w+) \| (#\w+) \| ([^|]+)\|", l)
    if m: WALL[m[1]] = tuple(int(m[3][i:i + 2], 16) for i in (1, 3, 5))
NAMES = list(WALL)
def lin(c): c = np.asarray(c, float) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def col(name): r = lin(WALL[name]); return np.array([np.log(r[0] / r[1]), np.log(r[2] / r[1]), np.log(r @ [.3, .6, .1])])
def labels():
    f = S + 'labels.pkl'
    if os.path.exists(f): return pickle.load(open(f, 'rb'))
    out = {}; reg = json.load(open(G + 'tools/landmarks/register.json')); wd = reg['words']
    M = {'Red Brick': 'red', 'Philadelphia Brick': 'red', 'Flemish-Bond Red Brick': 'red', 'Orange Brick': 'orangered', 'Orange Iron-Spot Brick': 'orangered', 'Brownstone': 'brownstone', 'Brownstone Veneer': 'brownstone', 'Rusticated Brownstone': 'brownstone', 'Buff Brick': 'buff', 'Tan Brick': 'tan', 'Yellow Brick': 'buff', 'Light Brick': 'buff', 'Beige Brick': 'buff', 'Roman Brick': 'tan', 'White Brick': 'whitebrick', 'White Marble': 'marble', 'Marble': 'marble', 'White Glazed Brick': 'whitebrick', 'Limestone': 'limestone', 'Indiana Limestone': 'limestone', 'Rusticated Limestone': 'limestone', 'White Terra Cotta': 'terrawhite', 'Gray Brick': 'greybrick', 'Brown Brick': 'brown', 'Red Sandstone': 'redsandstone'}
    for r in reg['rows']:
        m = M.get(wd[r[7]])
        if m:
            d, j = T.query((r[0], r[1]))
            if d < 3: out[int(j)] = (m, .8, 'register')
    n = len(out); ids = {}
    for l in open(G + 'tools/looks/picks.txt'):
        l = l.split('#')[0].split()
        if len(l) >= 3 and l[2] in WALL:
            for i in l[0].split(','): ids[i] = l[2]
    for f2 in glob.glob('' + os.environ.get('MODEL', WORK) + '/*.pkl'):
        for b in pickle.load(open(f2, 'rb')):
            if str(b['id']) in ids:
                d, j = T.query((b['cx'], b['cz']))
                if d < 12: out[int(j)] = (ids[str(b['id'])], .9, 'picks')
    print(n, 'from the register,', len(out) - n, 'more by hand'); pickle.dump(out, open(f, 'wb')); return out
if __name__ == '__main__':
    import collections
    L = labels(); print(collections.Counter(v[0] for v in L.values()).most_common())
