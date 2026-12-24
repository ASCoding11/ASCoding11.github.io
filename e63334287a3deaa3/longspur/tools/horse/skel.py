"""The horse's skeleton, in the source model's own size (its hooves on y = 0, facing +z, its left +x; about 1.9 at the
withers) before horse.py reshapes it. A joint is [name, parent, x, y, z]; left-side joints are mirrored to the right.
TAILS says where each end bone points, so every bone is a line the skin can be weighed against."""
import numpy as np

J = [
    ['root', None, 0, 1.58, -1.02],      # pelvis
    ['loin', 'root', 0, 1.60, -0.62],
    ['back', 'loin', 0, 1.58, -0.22],
    ['chest', 'back', 0, 1.52, 0.18],    # the rib cage under the withers
    ['neck1', 'chest', 0, 1.50, 0.52],
    ['neck2', 'neck1', 0, 1.80, 0.70],
    ['neck3', 'neck2', 0, 2.08, 0.85],
    ['head', 'neck3', 0, 2.28, 0.97],    # the poll
    ['jaw', 'head', 0, 2.12, 1.05],
    ['earL', 'head', 0.085, 2.385, 1.075],
    ['tail1', 'root', 0, 1.73, -1.33], ['tail2', 'tail1', 0, 1.66, -1.47], ['tail3', 'tail2', 0, 1.50, -1.57], ['tail4', 'tail3', 0, 1.27, -1.62], ['tail5', 'tail4', 0, 1.0, -1.63],
    # front leg: shoulder blade, upper arm, forearm, cannon, pastern, hoof
    ['scapL', 'chest', 0.10, 1.80, 0.12], ['humL', 'scapL', 0.20, 1.36, 0.60], ['radL', 'humL', 0.215, 1.04, 0.37], ['canL', 'radL', 0.242, 0.585, 0.415], ['pasL', 'canL', 0.247, 0.215, 0.395], ['hofL', 'pasL', 0.25, 0.07, 0.49],
    # hind leg: thigh, gaskin, cannon, pastern, hoof
    ['femL', 'root', 0.17, 1.50, -1.08], ['tibL', 'femL', 0.20, 1.12, -0.97], ['hcnL', 'tibL', 0.205, 0.67, -1.33], ['hpaL', 'hcnL', 0.225, 0.225, -1.375], ['hhfL', 'hpaL', 0.24, 0.07, -1.31],
]
TAILS = {'head': [0, 1.86, 1.50], 'jaw': [0, 1.72, 1.43], 'earL': [0.105, 2.50, 1.14], 'tail5': [0, 0.70, -1.62], 'hofL': [0.25, 0.0, 0.56], 'hhfL': [0.24, 0.0, -1.24]}


def build():
    names, parent, pos, tails = [], [], [], {}
    for n, p, x, y, z in J:
        names.append(n); parent.append(p); pos.append([x, y, z])
        if n in TAILS: tails[n] = TAILS[n]
    for n, p, x, y, z in J:
        if n.endswith('L'):
            names.append(n[:-1] + 'R'); parent.append(p[:-1] + 'R' if p.endswith('L') else p); pos.append([-x, y, z])
            if n in TAILS: t = TAILS[n]; tails[n[:-1] + 'R'] = [-t[0], t[1], t[2]]
    pos = np.array(pos, float); pi = [names.index(p) if p else -1 for p in parent]
    # a bone runs from its joint to its child (the first child along the limb), or to its tail
    seg = []
    for i, n in enumerate(names):
        kids = [k for k, p in enumerate(pi) if p == i]
        if n in tails: end = np.array(tails[n], float)
        else:
            pick = [k for k in kids if not names[k].startswith(('ear', 'jaw', 'tail', 'scap', 'fem'))] or kids
            end = pos[pick[0]]
        seg.append([pos[i], end])
    return names, pi, pos, np.array(seg)
