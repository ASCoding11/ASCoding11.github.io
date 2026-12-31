# what a front's wall looks like in one picture, in the sun and in the shade: feat3.py <picture> <res> -> <picture>_ft.npz  ft rows: building, way (0 uptown 1 east 2 downtown 3 west), sun, pixels, lean, then the features
import sys, numpy as np
import draw as D
S = D.S; name, res = sys.argv[1], float(sys.argv[2]); z = np.load(S + name + '_px.npz'); px = z['px']; bl = z['blocks']; I = np.load(S + name + '.npy', mmap_mode='r'); MINL = .08
s = np.asarray(I[::9, ::9]).reshape(-1, 4); s = s[s.max(1) > 0]; dark = np.quantile(s, .002, axis=0).astype(np.float32); print(name, 'haze', dark, 'median', np.median(s, 0))
e = D.W[:, 2:4] - D.W[:, :2]; L = np.hypot(e[:, 0], e[:, 1]) + 1e-6; nn = np.column_stack([e[:, 1], -e[:, 0]]) / L[:, None]; f = np.where(np.abs(nn[:, 0]) > np.abs(nn[:, 1]), np.where(nn[:, 0] > 0, 1, 3), np.where(nn[:, 1] > 0, 2, 0))
K = {(round(b[0]), round(b[1])): b for b in bl}; bk = np.column_stack([np.floor((D.B[:, 3] + 1500) / 100) * 100 - 1450, np.floor((D.B[:, 4] + 1300) / 100) * 100 - 1250]); lean = np.array([K[k][4:6] if (k := (int(a), int(b))) in K else (0, 0) for a, b in bk]); ln = np.abs((lean[D.WB] * nn).sum(1))
w = px['w']; y = px['y']; t = px['t']; mt = 1.6 * res / np.maximum(ln[w], 1e-3); ml = 1.4 * res / L[w]; ok = (ln[w] > MINL) & (y > 4.2 + mt * .5) & (y < D.W[w, 5] - .6 - mt) & (t > ml) & (t < 1 - ml); w = w[ok]; c = np.maximum(px['c'][ok].astype(np.float32) - dark * .9, 1.); sat = px['c'][ok][:, :3].max(1) >= 252; su = px['s'][ok]
nd = (c[:, 3] - c[:, 0]) / (c[:, 3] + c[:, 0]); g = nd < (.45 if s[:, 3].max() > 0 else 9); w, c, su, sat = w[g], c[g], su[g], sat[g]; key = (D.WB[w].astype(np.int64) * 4 + f[w]) * 2 + su; o = np.argsort(key, kind='stable'); key = key[o]; c = c[o]; sat = sat[o]; lw = ln[w][o]; u, a = np.unique(key, return_index=True); a = np.append(a, len(key)); rows = []
for i in range(len(u)):
    q = c[a[i]:a[i + 1]]
    if len(q) < 12: continue
    sa = sat[a[i]:a[i + 1]]; lum = q[:, :3] @ np.array([.3, .6, .1], np.float32); lo, hi = np.quantile(lum, [.3, .85]); m = (lum >= lo) & (lum <= hi) & ~sa
    if m.sum() < 6: continue
    v = np.log(q[m]); rg = v[:, 0] - v[:, 1]; bg = v[:, 2] - v[:, 1]; ng = v[:, 3] - v[:, 1]; rows.append((u[i] // 8, u[i] // 2 % 4, u[i] % 2, len(q), lw[a[i]:a[i + 1]].mean(), rg.mean(), np.quantile(rg, .8), bg.mean(), np.quantile(bg, .2), ng.mean(), np.log(lum[m]).mean(), np.log(np.quantile(lum, .9) / np.quantile(lum, .1)), sa.mean()))
R = np.array(rows, np.float32); np.savez(S + name + '_ft.npz', ft=R, dark=dark); print(name, len(R), 'fronts of', len(np.unique(R[:, 0])), 'buildings,', int((R[:, 2] == 1).sum()), 'in the sun')
