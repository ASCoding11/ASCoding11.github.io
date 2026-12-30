#!/usr/bin/env python3
"""The buildings everybody knows (known.json), by area: which are made by hand already and which are not.
   python3 -B known.py                       a count for each area
   python3 -B known.py downtown [A] [todo]   the list: tier, id, name, address, place (x, z), height, footprint, how you know it
   'check' after the place: found by a neighbouring house number, so look at tile.py's list before you cut anything out."""
import json, os, re, sys, glob
H = os.path.dirname(os.path.abspath(__file__)); K = json.load(open(H + '/known.json')); J = H + '/../../js/city/'
src = '\n'.join(open(f).read() for f in glob.glob(J + 'landmarks/*.js') + glob.glob(J + '*.js'))
made = set(re.findall(r"L\.add\('([a-zA-Z0-9_]+)'", src)) | set(' '.join(re.findall(r"// made: ([a-zA-Z0-9_ ]+)", src)).split())   # (// made: a b  for those a loop adds)
a = sys.argv[1:]
if not a:
    for area in dict.fromkeys(k['area'] for k in K):
        for t in 'AB': l = [k for k in K if k['area'] == area and k['tier'] == t]; print('%-12s %s  %3d made of %3d' % (area, t, sum(k['id'] in made for k in l), len(l)))
else:
    for k in K:
        if k['area'] != a[0] or ('A' in a and k['tier'] != 'A') or ('todo' in a and k['id'] in made): continue
        print('%s %-4s %-16s %s, %s | %.0f, %.0f%s | %s m, %s m2, %s | %s' % (k['tier'], 'made' if k['id'] in made else '', k['id'], k['name'], k['addr'], k['x'], k['z'], ' check' if k['check'] else '', k['h'], k['area_m2'], k['year'] or '?', k['hint']))
