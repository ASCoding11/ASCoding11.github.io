"""Q=low node tests/play.js tools/yards/built.js | python3 tools/yards/built.py     writes assets/yards/built.json (see built.js)"""
import json, os, sys
o = {}; good = False
for l in sys.stdin:
    if l.startswith('LOTS '):
        for k, i, v in json.loads(l[5:]): o.setdefault(k, {})[str(i)] = v
    elif l.startswith('all good'): good = True
if not good: sys.exit('the look round the landmarks failed: nothing written')
json.dump(o, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/yards/built.json'), 'w'), separators=(',', ':')); V = [v for t in o.values() for v in t.values()]; print(len(V), 'lots,', V.count(1), 'of them gone')
