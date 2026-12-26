# What the photographs from the air say about a building's material: seen.txt (measured) -> how likely each material of js/city/walls.js would look like that.
# looks.py multiplies that with the chances the City's records leave. Read from the side in the sun, 237 buildings that I named by eye came out right or as the
# neighbouring colour (tan for pale stone, brown for red) nine times in ten; from the shady side alone seven times in ten, so that counts for much less.
import os, re, math
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
GLASS = set('bronze bronzelight blackglass blackmetal greyglass aluminium steel whitemetal champagne greenglass seagreen blueglass deepblue paleglass clearglass silvermirror bluemirror goldglass copperglass'.split())
MAT = {m[1]: m[2] for m in re.finditer(r"^    '(\w+): \w+ \| (#\w+) \|", open(HERE + '/../../js/city/walls.js').read(), re.M)}; NAMES = list(MAT)
KIND = {m: i for i, t in enumerate(('red darkred orangered salmon brownred maroon paintred redsandstone granitered corten', 'brown darkbrown brownstone brownlight ironbrown', 'tan ochre lightbrown pinkbeige sandstone terratan irontan precast precastpink paintyellow granitepink buff',
  'cream limestone limegrey marble travertine terracream ironcream stuccobeige paintcream concretelight granitelight', 'whitebrick paintwhite terrawhite ironwhite stuccowhite panelwhite', 'greybrick greyglazed granite irongrey concrete concretedark stuccogrey paintgrey panelgrey limedark granitemauve',
  'blackbrick paintdark ironblack paneldark graniteblack zinc')) for m in t.split()}      # colours that one tells apart from across the street
def ip(x, p): return float(np.interp(x, [a for a, b in p], [b for a, b in p]))
def looks(h):   # a wall of this colour in the photographs' own measure: redness, blueness, lightness, near infrared
    r, g, b = (int(h[i:i + 2], 16) for i in (1, 3, 5)); a, c, l = math.log(r / g), math.log(b / g), (r * .3 + g * .59 + b * .11) / 255
    z = ip(a, [(-.1, -1.1), (0, -.9), (.0095, -.8), (.03, -.5), (.057, -.37), (.125, .43), (.27, 1.5), (.5, 1.95), (.7, 2.2)])
    return [z, ip(c, [(-.4, -.95), (-.24, -.75), (-.18, -.6), (-.13, .25), (-.05, .8), (0, 1.3), (.1, 1.8)]), ip(l, [(.1, -1.6), (.2, -1.15), (.32, -.95), (.4, -.5), (.55, -.05), (.6, .05), (.74, .54), (.82, .75), (.95, .95)]),
            ip(z, [(-1, -.75), (-.4, -.5), (.43, 0), (1.5, 1), (2, 1.1)])]
MU = np.array([looks(MAT[m]) for m in NAMES]); SD = np.array([.35, .5, .45, .45]); N1 = np.array([.12, .28, .16, .33]); N2 = np.array([.08, .1, .08, .14]); DIM = np.array([.33, .3, .3, .3])
def reds(M): T = M.copy(); T[:, 0] = np.where(M[:, 0] > .43, .43 + (M[:, 0] - .43) * .55, M[:, 0]); T[:, 2] *= .5; return T      # towers show more window: Stuyvesant Town's red brick reads 1.4, a tenement's 2
TALL = reds(MU)
def loglik(sun, shade, tall=False, M=None):   # each (readings, weight, z x 4) or None -> a log likelihood for every material in NAMES (or for the colours M, a row of looks() each)
    M = (TALL if tall else MU) if M is None else reds(M) if tall else M; out = np.zeros(len(M))
    for part, lit in ((sun, 1), (shade, 0)):
        if not part: continue
        n, w, z = part[0], part[1], np.array(part[2:], float)
        if lit: mu = M; sd = SD + np.stack([.2 * np.maximum(0, M[:, 0])] + [0 * M[:, 0]] * 3, 1); v = sd ** 2 + N1 / n + N2 / w
        else: mu = M * DIM; v = (SD * .5) ** 2 + .5 / n + .05 / w
        q = (-.5 * ((z - mu) ** 2 / v + np.log(v))).sum(1) * .75; any_ = (-.5 * (z ** 2 / 1.44 + math.log(1.44))).sum() * .75        # (one in eight: a tree, scaffolding, a painted wall)
        out += np.logaddexp(q + math.log(.88), any_ + math.log(.12))
    return out
def rows():   # every line of seen.txt: number, (x, z), what was read in the sun, in the shade (readings, weight, redness, blueness, lightness, near infrared), or None
    f = lambda t: (int(t[0]), int(t[1]) / 10, *(int(v) / 10 for v in t[2:])) if len(t) > 1 else None
    for l in open(HERE + '/seen.txt'):
        if l[0] == '#' or '|' not in l: continue
        a, b = l.split('|'); a = a.split(); yield int(a[0]), tuple(float(v) for v in a[1].split(',')), f(a[2:]), f(b.split())
LIT = {}
def read(tall=()):
    S = {}
    for i, at, sun, shade in rows(): S[i] = loglik(sun, shade, i in tall); LIT[i] = bool(sun)
    return S
