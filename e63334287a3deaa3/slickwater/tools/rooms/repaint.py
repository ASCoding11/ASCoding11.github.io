"""Corrects a picture in a room that is already packed, without lighting the room again:  ROOMS=/tmp/rooms python3 tools/rooms/repaint.py clock.names [--look]
--look only writes /tmp/<id>-sheet.png. Needs pillow, numpy and the fonts ($ROOMS/fonts/<Name>.ttf or .woff2, see README.md).
A picture's place on the sheet is not in the pack, so FIX holds it: x, y, width and height in sheet pixels, as --look shows them. The room's own script must make the same picture (drawn.py),
or the next bake brings the old one back. The rest of the sheet is packed a second time too, so correct one room once, not ten times."""
import gzip, io, json, os, sys
from PIL import Image, ImageFont
import drawn
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../assets/rooms'); WORK = os.environ.get('ROOMS', '/tmp/rooms')
def font(n, s): p = f'{WORK}/fonts/{n}'; return ImageFont.truetype(p + ('.ttf' if os.path.exists(p + '.ttf') else '.woff2'), int(s))
FIX = {'clock.names': ((766, 2, 600, 306), lambda: drawn.names(font))}
def read(i):
    raw = gzip.decompress(open(f'{OUT}/{i}.bin', 'rb').read()); n = int.from_bytes(raw[:4], 'little'); h = json.loads(raw[4:4 + n]); b = raw[4 + n:]; return h, [[k, b[o:o + l]] for k, o, l in h['a']]
def write(i, h, A):   # the same layout as bake.py's pack()
    h['a'] = []; body = b''
    for k, d in A: h['a'].append([k, len(body), len(d)]); body += d + b'\0' * (-len(d) % 4)
    j = json.dumps(h, separators=(',', ':')).encode(); j += b' ' * (-(len(j) + 4) % 4); open(f'{OUT}/{i}.bin', 'wb').write(gzip.compress(len(j).to_bytes(4, 'little') + j + body, 9, mtime=0))
if __name__ == '__main__':
    what = sys.argv[1]; i = what.split('.')[0]; h, A = read(i); q = next(a for a in A if a[0] == 'shw'); im = Image.open(io.BytesIO(q[1])).convert('RGB')
    if '--look' in sys.argv: im.save(f'/tmp/{i}-sheet.png'); print(f'/tmp/{i}-sheet.png', im.size); sys.exit()
    (x, y, w, hh), make = FIX[what]; new = make().resize((w, hh), Image.LANCZOS); im.paste(new.resize((w + 4, hh + 4)), (x - 2, y - 2)); im.paste(new, (x, y))
    b = io.BytesIO(); im.save(b, 'WEBP', quality=90, method=5); print(f'{i}: pictures {len(q[1]) // 1024} -> {len(b.getvalue()) // 1024} KB'); q[1] = b.getvalue(); write(i, h, A)
