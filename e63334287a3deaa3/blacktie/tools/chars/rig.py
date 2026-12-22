"""Writes rig.json: the skeleton the motion library is baked on (the agent's), and how to read Rocketbox's own clips.

  names, parents, T, Q, W, P   the agent's joints: local and world, standing as modelled (Y up, facing +Z, metres)
  turn.m, turn.f               for a man's and a woman's clips: the turn from each Biped bone's frame to its game joint's
  hips.f                       a woman's hips stand this much higher than the agent's

    python -I rig.py <raw folder>          (after people.py has made agent and civf1)"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
raw = lambda k: json.load(open(os.path.join(sys.argv[1], k, 'raw.json')))
from people import B
m, f = raw('agent'), raw('civf1'); J = m['joints']; i = [j['name'] for j in J].index('pelvis')
out = {'names': [j['name'] for j in J], 'parents': [j['parent'] for j in J], 'T': [j['t'] for j in J], 'Q': [j['q'] for j in J], 'W': m['W'], 'P': m['P'],
       'bones': B, 'turn': {'m': m['turn'], 'f': f['turn']}, 'hips': {'m': 1.0, 'f': round(f['P'][i][1] / m['P'][i][1], 5)}}
json.dump(out, open(os.path.join(HERE, 'rig.json'), 'w'), separators=(',', ':')); print('rig.json: hips', m['P'][i][1], f['P'][i][1], out['hips'])
