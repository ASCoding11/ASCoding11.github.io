"""The colour of what a person wears on top, for js/chars.js to dye (people of whom there are two in a street): python3 -I coat.py <raw folder>/<kind> ...
Writes `coat` (linear r, g, b) into raw.json, which pack.mjs puts into the model. The cloth of the chest, shoulders and upper arms votes, the colour with most of it wins (a jacket, not the shirt in it)."""
import json, sys
import numpy as np
from PIL import Image

# seen by eye: where the hem is (a part of the height) when it is lower than the waist, and whose garment has two shades that must go together (10 more in the fourth number: a wider net)
HEM, WIDE = {'nym05': .468, 'nym07': .5, 'nym12': .5}, {'nym25': 0}

def coat(d):
    man = json.load(open(d + '/raw.json')); raw = open(d + '/raw.bin', 'rb').read(); m = next(x for x in man['meshes'] if x['name'] == 'Body'); n = m['n']
    at = lambda k, c, t=np.float32: np.frombuffer(raw, t, n * c, m['at'][k]).reshape(n, c)
    P, uv, mat, I = at('pos', 3), at('uv', 2), at('mat', 4), np.frombuffer(raw, np.uint32, m['tris'] * 3, m['at']['idx']).reshape(-1, 3)
    h = man['height']; im = np.asarray(Image.open(d + '/color.webp').convert('RGB'), float) / 255; im = np.where(im <= .04045, im / 12.92, ((im + .055) / 1.055) ** 2.4); H, W = im.shape[:2]
    c = P[I].mean(1); ok = (mat[I][:, :, 0].max(1) < .3) & (c[:, 1] > .64 * h) & (c[:, 1] < .82 * h); A = np.linalg.norm(np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]), axis=1) * ok
    if not ok.any(): return None
    g = np.random.default_rng(1); t = g.choice(len(I), 4000, p=A / A.sum()); b = g.dirichlet([1, 1, 1], 4000); q = (uv[I[t]] * b[..., None]).sum(1); C = im[np.clip((q[:, 1] * H).astype(int), 0, H - 1), np.clip((q[:, 0] * W).astype(int), 0, W - 1)]
    S = np.sqrt(C); best = max(range(0, 4000, 10), key=lambda i: (np.abs(S - S[i]).sum(1) < .16).sum()); k = np.abs(S - S[best]).sum(1) < .2; co = np.median(C[k], 0)
    # trousers nearly, but not quite, of that colour would take the dye in blotches: then it stops at the waist (the fourth number, in metres; 0: nowhere)
    legs = (mat[I][:, :, 0].max(1) < .3) & (c[:, 1] > .15 * h) & (c[:, 1] < .42 * h); B = np.linalg.norm(np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]), axis=1) * legs; w = 0
    if legs.any():
        t = g.choice(len(I), 2000, p=B / B.sum()); q = uv[I[t]].mean(1); L = im[np.clip((q[:, 1] * H).astype(int), 0, H - 1), np.clip((q[:, 0] * W).astype(int), 0, W - 1)]; l, l0 = L.mean(1) + .012, co.mean() + .012
        near = (np.linalg.norm((L + .004) / l[:, None] - (co + .004) / l0, axis=1) * .55 + .55 * np.abs(np.sqrt(l) - np.sqrt(l0)) < .27).mean(); w = .52 * h if .02 < near < .985 else 0
    who = d.rstrip('/').split('/')[-1]; w = HEM[who] * h if who in HEM else w; w = 99 if who == 'nyf15' else 10 if who in WIDE else w      # (99: never; her suit is so much the colour of skin that half of it would count as that)
    man['coat'] = [round(float(x), 4) for x in (*co, w)]; json.dump(man, open(d + '/raw.json', 'w')); return man['coat'], round(float(k.mean()), 2)

if __name__ == '__main__':
    for d in sys.argv[1:]: print(d.rstrip('/').split('/')[-1], coat(d.rstrip('/')))
