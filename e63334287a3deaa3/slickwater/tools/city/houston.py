# East Houston Street goes over the FDR Drive: its pieces of road round the loop on the platform, in assets/city/roads.json and assets/streets/paint.json.
#
#   python3 -B tools/city/houston.py && python3 -B tools/city/drive.py lanes        (may be run again; after it raise VERSION in js/city/roads.js, WORK in js/city/city.js and paint.json's in js/city/paint.js)
#
# No junction and no piece is added, so every number stays. The drive's own junctions there (6641, 6642, 5438, 6636) become plain points of the drive, without lights; the street goes round the loop:
# along its south side to 6643, where the exit from downtown (6487, shut until now) comes up, and from there along its north side back to 6637. What crossed the drive on the ground is cut off (-1).
# How high the street is anywhere, the platform and the walls: js/city/overpass.js.
import json, os

HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.dirname(os.path.dirname(HERE)); F = os.path.join(GAME, 'assets/city/roads.json'); FP = os.path.join(GAME, 'assets/streets/paint.json')
SOUTH = [(2884.4, 3366.9), (2889.6, 3364.4), (2894.2, 3360.6), (2898.2, 3355.6)]; NORTH = [(2898.2, 3345.4), (2893.4, 3343.6), (2887.2, 3343.4), (2880.6, 3344.8), (2875.0, 3347.0)]
J = json.load(open(F)); N, E = J['N'], J['E']; HOUSTON = J['names'].index('E Houston St')


def path(k, a, b, P, f, r, ok=1, name=None, kind=0, wl=300, wr=300, ends=None):   # wl, wr: metres/100 from its middle to either edge; ends: what waits there, metres that belong to the junctions, to the far side of the crossings
    e = E[k]; x, z = N[a * 4], N[a * 4 + 1]; q = []
    for u, v in P: u, v = round(u * 10, 1), round(v * 10, 1); q += [round(u - x, 1), round(v - z, 1)]; x, z = u, v
    e[0], e[1], e[3], e[4], e[5], e[6], e[7], e[16], e[17], e[18] = a, b, kind, ok, wl, wr, 0, f, r, q
    if name is not None: e[2] = name
    e[9:15] = ends or [0, 0, 0, 0, 0, 0]


for k in ('9459', '9460', '9468', '5144', '9448', '9463', '6487'): assert J['names'][E[int(k)][2]] in ('E Houston St', 'FDR Drive'), k
path(9459, 6635, 6643, SOUTH, [-170, 170], [], name=HOUSTON, ends=[2, 0, 444, 0, 444, 0])
path(9463, 6643, 6637, NORTH, [0], [], name=HOUSTON, wl=280, wr=280)
for k in (9460, 9468, 5144, 9448): E[k][4] = -1
EXIT = [(2961.2, 3526.5), (2957.4, 3500), (2952, 3474.2), (2945.7, 3454.4), (2940.5, 3440.5), (2935.7, 3426.3), (2932.1, 3416.9), (2928.4, 3407.6), (2924.7, 3398.3), (2918.8, 3384.5), (2913.4, 3372.6), (2907.1, 3361.2)]
e = E[6487]; path(6487, e[0], 6643, EXIT, e[16], e[17], kind=2, wl=e[5], wr=e[6], ends=[0, 3, 0, 0, 0, 150])   # (up the middle of its slope; it gives way to who is on the loop)
for n in (6641, 6642, 5438, 6636): N[n * 4 + 3] = 0
for k in (9692, 9721, 8759, 8735, 9830, 8693):
    e = E[k]
    if e[0] in (6641, 6642, 5438, 6636): e[9] = 0; e[11] = 0; e[13] = 0
    if e[1] in (6641, 6642, 5438, 6636): e[10] = 0; e[12] = 0; e[14] = 0
json.dump(J, open(F, 'w'), separators=(',', ':'), ensure_ascii=False)
# no paint of the City's round the loop: js/city/overpass.js draws its lines
D = json.load(open(FP)); at = {q[0]: i for i, q in enumerate(D['R'])}
for k in (9459, 9463):
    P = SOUTH if k == 9459 else NORTH; m = P[len(P) // 2]; q = [k, round(m[0] * 10), round(m[1] * 10), E[k][16], E[k][17], 0, 0, []]
    if k in at: D['R'][at[k]] = q
    else: D['R'].append(q)
json.dump(D, open(FP, 'w'), separators=(',', ':'), ensure_ascii=False); print('the loop at East Houston Street is laid')
