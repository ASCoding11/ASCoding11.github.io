# the table for tools/photos/air.py: which files, and how much every 100 m leans in every flight
import os; WORK = os.environ.get('WORK', '/tmp/colour') + '/'; GAME = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '')
import json, os, numpy as np, sys
S = WORK + ''; L = json.load(open(S + 'list.json')); out = {}
for n, r in (('nj_2023', .3), ('nj_2025', .6), ('ny_2024', .6), ('ny_2015', .5), ('ny_2022', .6), ('ny_2021', .6), ('ny_2019', .6), ('nj_2022', .6)):
    if not os.path.exists(S + n + '_lean.npz'): continue
    b = np.load(S + n + '_lean.npz')['blocks']; f = [q['assets']['image']['href'] for q in L if '/v002/%s/%s/' % (n[:2], n[3:]) in q['assets']['image']['href']]
    out[n] = dict(res=r, files=f, blocks=[[int(q[0]), int(q[1]), int(round(q[2] * 10)), int(round(q[3] * 10)), int(round(q[4] * 1000)), int(round(q[5] * 1000))] for q in b]); print(n, len(f), 'files', len(b), 'blocks')
json.dump(out, open(GAME + 'tools/photos/air.json', 'w'), separators=(',', ':'))
