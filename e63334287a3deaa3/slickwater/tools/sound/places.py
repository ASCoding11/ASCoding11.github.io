"""places.py: writes assets/sound/places.json, the spots in Manhattan that have a sound of their own. Run it in slickwater/: python3 tools/sound/places.py
Playgrounds, courts and small pools come from the parks' own data (assets/parks); the rest is typed in here from where the game draws it.
js/placesound.js reads it: { kind: [x, z, a number the kind needs, ...] }"""
import json, glob, math
K = dict(fountain=[   # x, z, how big (1: Washington Square's)
    (580.2, 3116.5, 1.15), (319.5, 319.9, .9), (669.2, 1682.3, .8), (868.1, 5325.3, .9), (-277.5, -1138.5, 1), (550.8, -1085.8, .8), (774.8, 6290, .8), (680.4, 6621.6, .6), (212, -2169, 1), (-618, -1488, 1.1), (797.7, 2366, .5), (513, 322, .5)],
    falls=[(642, -681, .8), (1292, -531, .9), (425, 5576, 1.5), (491, 5679, 1.5)],                                 # two pocket parks; the memorial's pools
    bell=[   # x, z, height, pitch (a bigger bell is lower), 1: also rings a peal at noon and six
    (722, 5917, 59, .84, 1), (676, -447, 70, .8, 1), (1000, 2735, 40, .92, 1), (762, 5492, 45, .97, 0), (1137, 3727, 25, 1.08, 0), (1334, 4756, 22, 1.12, 0), (1370, 2738, 30, 1.05, 0), (543, 1251, 47, .95, 0), (527, -668, 40, .9, 0), (544, 3217, 40, 1.02, 0), (250, 2820, 40, 1, 0), (1273, 2259, 40, .93, 0), (550, 2760, 35, 1.04, 0), (542, 2671, 35, 1.07, 0), (634, 1245, 18, 1.2, 0), (775, 770, 35, 1.06, 0), (763, 1688, 150, .74, 0)],
    chess=[(442.4, 3155.9, 1), (781, 2424, .8)], hoof=[(545.5, -1143.4, 1)], buckets=[(23, -52, 1)],
    slip=[(-1236, 2083, 1), (294, 6418, .8), (-498, 4267, .8), (1647, 5497, .8), (1821, 577, .7), (-693, 3136, .8), (1540, 5834, 1.2)],      # boats tied up (js/boats.js B.AT), and the tall ship
    ferry=[(1009, 6700, 1)], kids=[], ball=[])
seen = []
def new(x, z, r): ok = all(math.hypot(x - a, z - b) > r for a, b in seen); seen.append((x, z)); return ok
for f in sorted(glob.glob('assets/parks/*.json')):
    d = json.load(open(f))
    if 'b' not in d: continue
    b = d['b']
    for q in d.get('f', []):
        k = {'playground': 'kids', 'basketball': 'ball'}.get(q[0]); x, z = b[0] + q[1] / 100, b[1] + q[2] / 100
        if k and all(math.hypot(x - o[0], z - o[1]) > (45 if k == 'kids' else 30) for o in K[k]): K[k].append((round(x), round(z), 1))
json.dump({k: [v for p in q for v in p] for k, q in K.items()}, open('assets/sound/places.json', 'w'), separators=(',', ':'))
print({k: len(q) for k, q in K.items()})
