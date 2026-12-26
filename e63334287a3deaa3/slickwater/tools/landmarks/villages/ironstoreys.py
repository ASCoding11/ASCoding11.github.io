"""How fast the storeys of SoHo's iron fronts get lower toward the top (each is r times the one below it), from the public laser scan of 2017 (tools/photos/scan.py): the glass lets the laser in, and it finds the floors
behind the windows. -> js/city/landmarks/villageironstoreys.js (q.r on V.IRON).   SCAN=/tmp/scan python3 -B tools/landmarks/villages/ironstoreys.py
Only where the scan shows at least two thirds of the floors and one r fits clearly better than even floors; the others get the middle of those."""
import sys, os, re, json, math, subprocess
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H, '../../photos'), os.path.join(H, '..')]
import numpy as np, scan
J = os.path.join(H, '../../../js/city/landmarks/'); s = open(J + 'villagedata.js').read(); G = dict((k, float(v)) for k, v in re.findall(r'"([-\d.]+,[-\d.]+)":([\d.]+)', open(J + 'villageironfloors.js').read()))
rows = json.loads(subprocess.run(['node', '-e', "global.RP={Villages:{},Landmarks:{style(){},add(){},before:[]}};try{eval(require('fs').readFileSync(process.argv[1],'utf8'))}catch(e){};console.log(JSON.stringify([].concat(...RP.Villages.IRON)))", J + 'villagedata.js'], capture_output=True, text=True, check=True).stdout)
def ys(g, top, n, r): f = [r ** i for i in range(n)]; k = (top - g) / sum(f); return [g + k * sum(f[:i]) for i in range(1, n)]
def main():
    R, seen = {}, set(); C = np.arange(.86, 1.021, .005)
    for q in rows:
        at = '%s,%s' % (re.sub(r'\.0$', '', str(q[1])), re.sub(r'\.0$', '', str(q[2])))
        if at in seen or q[5] < 4: continue
        seen.add(at); P = q[3]; n = len(P) // 2; A = sum(P[i * 2] * P[(i + 1) % n * 2 + 1] - P[(i + 1) % n * 2] * P[i * 2 + 1] for i in range(n)); W = []
        for j in q[8][::2]:
            a, b = P[j * 2:j * 2 + 2], P[(j + 1) % n * 2:(j + 1) % n * 2 + 2]; W.append([*a, *b] if A > 0 else [*b, *a])
        X, Z = P[::2], P[1::2]; pts = scan.points(min(X) - 6, min(Z) - 6, max(X) + 6, max(Z) + 6); best = max((scan.storeys(scan.profile(pts, w)[0], q[4]) for w in (W, [[w[2], w[3], w[0], w[1]] for w in W])), key=lambda v: v[3] if v else 0)
        if not best: continue
        F = best[4]; g = G.get(at, 6.2); m = q[5] - 1; score = lambda r: np.mean([math.exp(-(min(abs(f - y) for f in F) / .22) ** 2) for y in ys(g, q[4] - 1.25, m, r)]); S = [score(r) for r in C]; i = int(np.argmax(S)); even = score(1.)
        ok = S[i] > .66 and S[i] > even + .12; print('%-24s %d storeys %.1f high: r %.3f (%.2f, even %.2f) %s' % (q[0][:24], q[5], q[4], C[i], S[i], even, 'yes' if ok else '')); 
        if ok: R[at] = round(max(.88, float(C[i])), 3)   # (below that a fit has caught something else)
    mid = float(np.median(list(R.values()))); print(len(seen), 'houses,', len(R), 'measured, middle', mid, 'quarters', np.percentile(list(R.values()), [25, 75])); return R, mid
if __name__ == '__main__':
    R, mid = main()
    open(J + 'villageironstoreys.js', 'w').write("""/* Made by tools/landmarks/villages/ironstoreys.py from the public laser scan of 2017 (NOAA, public domain): how fast the storeys of SoHo's iron fronts get lower toward the top. Each is q.r times the
   one below it; houses the scan did not show clearly have the middle of the others. Don't edit. */
(function () {
  'use strict';
  var R = %s;
  RP.Villages.IRON.forEach(function (G) { G.forEach(function (q) { q.r = R[q[1] + ',' + q[2]] || %s; }); });
})();
""" % (json.dumps(R, separators=(',', ':')), mid))
