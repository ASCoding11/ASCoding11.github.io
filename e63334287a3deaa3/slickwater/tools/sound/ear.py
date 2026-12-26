"""What tests/ear.js recorded, listened to in numbers: python3 -I tools/sound/ear.py <folder> [<folder of a second take>]
For each place: how loud (dBFS; LUFS-like, K-weighted), the loudest and the quietest seconds, how many sounds began and how many at once, what came back too soon (the same one within 6 s, over and over).
Then how far apart any two places are to an ear (24 bands of the average sound, how much each band moves, left and right, how many events of which kind), measured against how far a place is from itself in the other take:
below 1.5 times that, one can't tell them apart with eyes closed."""
import glob, json, os, sys, wave
import numpy as np
from scipy import signal
STEPS = ('step', 'cloth')
def load(p):
    w = wave.open(p); r = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2) / 32768.; return r, x
def kw(x, r):
    b, a = signal.butter(2, 60 / (r / 2), 'high'); y = signal.lfilter(b, a, x, axis=0); b, a = signal.butter(1, 1700 / (r / 2), 'high'); return y + 0.58 * signal.lfilter(b, a, y, axis=0)
def feats(r, x, J):
    f, t, S = signal.stft(x.mean(1), r, nperseg=2048, noverlap=1024); P = np.abs(S) ** 2; e = np.geomspace(60, 12000, 25); B = np.array([P[(f >= a) & (f < b)].sum(0) if ((f >= a) & (f < b)).any() else P[np.argmin(abs(f - a))] for a, b in zip(e, e[1:])]); D = 10 * np.log10(B + 1e-11)
    med, up = np.median(D, 1), np.percentile(D, 95, 1) - np.median(D, 1); return np.concatenate([med / 6, up / 6])
def one(d, k):
    r, x = load(f'{d}/{k}.wav'); J = json.load(open(f'{d}/{k}.json')); y = kw(x, r); n = len(y) // r; s = np.array([10 * np.log10((y[i * r:(i + 1) * r] ** 2).mean() + 1e-12) for i in range(n)]); L = [q for q in J['L'] if not q[0].startswith(STEPS)]; T = {}
    for q in L: T.setdefault(q[0], []).append(q[1])
    soon = {a: round(float(np.median(np.diff(b))), 1) for a, b in T.items() if len(b) > 3 and np.median(np.diff(b)) < 6}
    return dict(name=J['name'], lev=10 * np.log10((y ** 2).mean() + 1e-12), lo=np.percentile(s, 10), hi=s.max(), pk=20 * np.log10(abs(x).max() + 1e-9), n=len(L), T={a: len(b) for a, b in T.items()}, soon=soon, F=feats(r, x, J), beds=J['beds'], game=J.get('game'))
def main():
    D = sys.argv[1:]; K = [os.path.basename(p)[:-4] for p in sorted(glob.glob(D[0] + '/*.wav'))]; R = [{k: one(d, k) for k in K if os.path.exists(f'{d}/{k}.wav')} for d in D]; K = [k for k in K if all(k in q for q in R)]
    for k in K:
        q = R[0][k]; print(f"{q['name'][:38]:38s} {q['lev']:6.1f} dB  quiet {q['lo']:6.1f}  loudest second {q['hi']:6.1f}  peak {q['pk']:5.1f}  {q['n']:3d} sounds  " + ', '.join(f'{a} {b}' for a, b in sorted(q['T'].items(), key=lambda z: -z[1])[:9]) + ('   TOO SOON: ' + str(q['soon']) if q['soon'] else ''))
    if len(R) < 2: return
    def dist(a, b): return float(np.sqrt(((a - b) ** 2).mean()))
    own = {k: dist(R[0][k]['F'], R[1][k]['F']) for k in K}; mid = float(np.median(list(own.values()))); print('\na place from itself, two takes: ' + ', '.join(f'{k} {v:.2f}' for k, v in own.items()) + f'   middle {mid:.2f}\n')
    A = []
    for i, a in enumerate(K):
        for b in K[i + 1:]: A.append((np.mean([dist(R[u][a]['F'], R[v][b]['F']) for u in (0, 1) for v in (0, 1)]) / max(mid, own[a], own[b]), a, b))
    A.sort(); print('closest pairs (times a place from itself):'); [print(f'  {v:4.1f}  {a} / {b}' + ('   CAN\'T TELL' if v < 1.5 else '')) for v, a, b in A[:16]]
main()
