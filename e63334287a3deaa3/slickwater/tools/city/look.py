# To look at corrections of ordinary houses (fixes/*.json) without the lead's big tables: lays every entry that has no `tiers` over the City's buildings, in assets/city/seen.bin and tools/looks/measured.bin.
#
#   python3 -B tools/city/fixes.py; python3 -B tools/city/look.py         (fixes.py: floors, ground, storey, shop, bal, keep, escape and new shapes go into the tiles; look.py: mat, form, trim, dark, dice)
#   ... look at it (tools/photos/byaddress.py) ...      then:  git checkout -- assets/city tools/looks/measured.bin        and commit only your fixes/<part>.json
#
# Neither the tiles nor these two files merge: the lead makes them when the branch comes in (seenbin.py). A house that somebody built by hand (byaddress.py names it) is put right in that part's own file, not here.
import glob, gzip, json, math, os, struct, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = HERE + '/../../'; sys.path[:0] = [ROOT + 'tools/landmarks']
import re, tile
FORMS = re.search(r"^FORMS = '([^']*)'", open(HERE + '/fixes.py').read(), re.M)[1].split(','); MATS = re.findall(r"^    '([a-z]+):", open(ROOT + 'js/city/walls.js').read(), re.M); FILES = [ROOT + 'assets/city/seen.bin', ROOT + 'tools/looks/measured.bin']


def read(f):
    b = gzip.decompress(open(f, 'rb').read()); o = {}; i = 0
    while i < len(b):
        x, z, n = struct.unpack_from('<bbI', b, i); i += 6; o[x, z] = b[i:i + n] if (x, z) == (127, 127) else {struct.unpack_from('<HBBB', b, j)[0]: struct.unpack_from('<HBBB', b, j)[1:] for j in range(i, i + n, 5)}; i += n
    return o


def write(f, o):
    b = b''
    for (x, z), v in sorted(o.items()):
        d = v if isinstance(v, bytes) else b''.join(struct.pack('<HBBB', k, *v[k]) for k in sorted(v)); b += struct.pack('<bbI', x, z, len(d)) + d if d else b''
    open(f, 'wb').write(gzip.compress(b, 9, mtime=0))


def main():
    fix = [q for f in sorted(glob.glob(HERE + '/fixes/*.json')) for q in json.load(open(f, encoding='utf-8')) if 'at' in q and not q.get('tiers') and any(k in q for k in ('mat', 'form', 'trim', 'dark', 'dice'))]; O = [read(f) for f in FILES]; n = 0; T = {}
    for q in fix:
        x, z = q['at']; k = (math.floor(x / 256), math.floor(z / 256)); best = (9e9, None, None)
        for tx in (k[0] - 1, k[0], k[0] + 1):   # (a building is in the tile that has its middle, and the point it goes by can lie over the border)
            for tz in (k[1] - 1, k[1], k[1] + 1):
                if (tx, tz) not in T:
                    try: T[tx, tz] = tile.load(tx, tz, bare=True)
                    except FileNotFoundError: T[tx, tz] = None
                t = T[tx, tz]
                if t is None or not len(t['bX']): continue
                d = np.hypot(*(t['bX'] / 64. + [tx * 256 + 128 - x, tz * 256 + 128 - z]).T); i = int(d.argmin()); best = min(best, (float(d[i]), (tx, tz), i))
        if best[0] > .15: print('no building goes by this place:', q.get('name'), q['at'], '(nearest %.1f m)' % best[0]); continue
        for o in O:
            was = o.setdefault(best[1], {}).get(best[2]) or tuple(int(v) for v in T[best[1]]['bI'][best[2]][[1, 0, 2]]); t, f, g = was
            if 'mat' in q: t = MATS.index(q['mat']) + 8
            if 'form' in q: f = FORMS.index(q['form'])
            o[best[1]][best[2]] = (t, f, (q['dice'] << 4 if 'dice' in q else g & 240) | q.get('trim', g) & 3 | (q.get('dark', g >> 2) & 3) << 2)
        n += 1
    for f, o in zip(FILES, O): write(f, o)
    print(n, 'of', len(fix), 'corrections laid over the City\'s buildings')


if __name__ == '__main__': main()
