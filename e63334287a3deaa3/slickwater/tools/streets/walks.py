"""Four pieces of avenue where the bike lane was laid beside the traffic though there is room for it behind the islands: put it at the curb, with walking
space painted beige (kind 35, js/city/paint.js) between the two, as the City does at such corners. Run last, after paint.py and lanes.py; twice does no harm.
  python3 -B tools/streets/walks.py"""
import json, math, os
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'streets', 'paint.json'); P = json.load(open(F))
#        where its middle is (m)      bike   hatched (middle, width)   beige (middle, width), all from the middle line, right is +
FIX = [((-550.6, 383), None, None, (6.3, 3.2)), ((-276, 920), -8.6, (0.85, 1.6), (-4.1, 6.2)), ((-277, 835), -8.6, (1.3, 1.4), (-4.4, 5.6)), ((-550, 1953), 9.7, (1.2, 2.2), (5.6, 5.4))]
for (x, z), bike, hatch, walk in FIX:
    q = min((q for q in P['R'] if bike is None or any(b[0] == 21 for b in q[7])), key=lambda q: math.hypot(q[1] / 10 - x, q[2] / 10 - z)); d = math.hypot(q[1] / 10 - x, q[2] / 10 - z); assert d < 6, (x, z, d); 
    if bike is None: q[7] = [b for b in q[7] if b[0] != 35] + [[35, round(walk[0] * 100), round(walk[1] * 100), -1]]; print(q); continue   # W 40 St: a painted corner without a bike lane, photographs from the air of 2022 and 2023
    way = [b[3] for b in q[7] if b[0] == 21][0]
    q[7] = [b for b in q[7] if b[0] not in (21, 22, 35)] + [[21, round(bike * 100), 200, way], [22, round(hatch[0] * 100), round(hatch[1] * 100), way], [35, round(walk[0] * 100), round(walk[1] * 100), way]]; print(q)
json.dump(P, open(F, 'w'), separators=(',', ':'))
