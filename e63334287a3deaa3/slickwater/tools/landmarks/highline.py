"""The High Line's outline from NYC Open Data (Parks Properties, enfh-gkve), simplified, in the world's metres.
   python3 highline.py in.json   ->   prints the array for js/city/landmarks/west.js"""
import sys, json, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'city'))
from common import *
d = json.load(open(sys.argv[1])); P = [q for r in d for q in polys(r['multipolygon'])]
for q in P:
    s = q.simplify(0.7); c = list(s.exterior.coords)[:-1]; print('//', len(c), 'points', round(s.area), 'm2', [round(v) for v in s.bounds]); print('[' + ', '.join('%.1f, %.1f' % p for p in c) + ']')
