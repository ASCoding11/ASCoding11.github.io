# seen.npy -> tools/looks/seen.txt: one line a building, by the City's number
import os; WORK = os.environ.get('WORK', '/tmp/colour') + '/'; GAME = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '')
import numpy as np, pickle, draw as D
S = D.S; T = np.load(S + 'seen.npy'); Y = np.load(S + 'years.npz'); A = pickle.load(open(os.environ['CITY'] + '/all.pkl', 'rb')); out = []
for j in np.nonzero(((T[:, 1] > .15) | (T[:, 7] > .08)) & (Y['d'] < 9))[0]:
    t = T[j]; f = lambda c: '%d %d %s' % (t[c], round(min(t[c + 1], 9.9) * 10), ' '.join('%d' % round(v * 10) for v in t[c + 2:c + 6])) if t[c] and t[c + 1] > (.15 if c == 0 else .08) else '0'
    out.append('%s %s | %s' % (A[Y['i'][j]]['id'], f(0), f(6)))
head = '''# How the walls of 13,000 buildings look from the air (USDA NAIP, public domain; measured by the scripts described in tools/photos/README.md).
# number of the building | in the sun: readings, weight x10, redness, blueness, lightness, near infrared (x10, against the other walls of the same flight that look the same way) | the same in the shade
'''
open(GAME + 'tools/looks/seen.txt', 'w').write(head + '\n'.join(sorted(out)) + '\n'); print(len(out))
