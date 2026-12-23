"""How high the shop floor of SoHo's iron fronts (V.IRON, js/city/landmarks/villagedata.js) really is, from the public laser scan of 2017 (tools/photos/scan.py).
    python -B tools/shops/ironfloors.py SCANNED.json tools/shops/ironfloors.json
SCANNED.json: [[group, place in it, address, x, z, height, storeys, the even fit or null, 'the floors seen, metres above the sidewalk'], ...], one line per building.
The even fit of scan.py often takes the second floor for the first, as the shop floor is higher than the rest. So here: the lowest floor seen between 5 and 7.6 m
that has another one 3.3 to 5.3 m above it. Gives [[x, z of its middle, height, address], ...], by place because some addresses are there twice; a building where the scan does not show it clearly is left out."""
import json, statistics, sys
out, no = [], []
for q in json.load(open(sys.argv[1])):
    try: seen = [float(v) for v in q[8].split()]
    except ValueError: seen = []
    hit = next((v for v in seen if 5 <= v <= 7.6 and any(3.3 <= w - v <= 5.3 for w in seen)), None)
    if hit is None or q[5] < hit + 3: no.append(q[2])
    else: out.append([q[3], q[4], round(hit, 1), q[2]])
open(sys.argv[2], 'w').write('[\n' + ',\n'.join(json.dumps(o) for o in out) + '\n]\n'); v = sorted(o[2] for o in out)
print(len(out), 'measured, middle %.1f, half of them %.1f to %.1f;' % (statistics.median(v), v[len(v) // 4], v[3 * len(v) // 4]), len(no), 'not clear:', ', '.join(no[:8]))
