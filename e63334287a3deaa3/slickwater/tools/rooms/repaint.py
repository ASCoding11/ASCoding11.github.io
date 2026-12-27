"""Puts a room's own pictures (signs, posters, labels) into its pack again, without lighting the room:  ROOMS=/tmp/rooms python3 tools/rooms/repaint.py auction.i3 [bakery.i5 ...] [--look]
Change the sign in the room's script or in stuff.py first, then run this. It draws every picture as bake.py would, on a sheet laid out the same way, and swaps the ones you name (several of
one room: auction.i3,i4). --look swaps nothing, lists what differs and writes /tmp/<id>-old.png and -new.png: look at them and name what you want. Just auction swaps all that differs, and that takes in
paintings that only drew their leaves elsewhere, and in the tailor's the mirrors, which come out black here.
The rest of the sheet is packed a second time too, so do a room once, not ten times. It needs what bake.py needs, less the props. A picture must keep its size, or the others move: then the room has to be baked."""
import gzip, io, json, os, sys
import numpy as np
from PIL import Image
import kit
kit.Room.lib = lambda R, name: dict(P=np.array([[-.2, 0, -.2], [.2, .4, .2], [.2, 0, -.2]]), N=np.zeros((3, 3)), U=np.zeros((3, 2)), I=np.array([[0, 1, 2]]), L=np.zeros(3, int), C=np.ones((3, 3)), page='home')   # (a prop's shape is no matter here)
import bake, importlib.util
OUT = bake.OUT
def read(i):
    raw = gzip.decompress(open(f'{OUT}/{i}.bin', 'rb').read()); n = int.from_bytes(raw[:4], 'little'); h = json.loads(raw[4:4 + n]); b = raw[4 + n:]; return h, [[k, b[o:o + l]] for k, o, l in h['a']]
def write(i, h, A):   # the same layout as bake.py's pack()
    h['a'] = []; body = b''
    for k, d in A: h['a'].append([k, len(body), len(d)]); body += d + b'\0' * (-len(d) % 4)
    j = json.dumps(h, separators=(',', ':')).encode(); j += b' ' * (-(len(j) + 4) % 4); open(f'{OUT}/{i}.bin', 'wb').write(gzip.compress(len(j).to_bytes(4, 'little') + j + body, 9, mtime=0))
def one(i, only, look):
    sp = importlib.util.spec_from_file_location('room_' + i, f'{kit.HERE}/rooms/{i}.py'); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); R = m.make(); bake.sheet(R)
    h, A = read(i); q = next(a for a in A if a[0] == 'shw'); old = Image.open(io.BytesIO(q[1])).convert('RGB'); new = R.sheet
    if old.size != new.size: print(f'{i}: the sheet was {old.size} and would be {new.size}: bake it'); return
    S, H = new.size; n = 0; out = old.copy()
    for k, (x, y, w, hh) in R.rects.items():
        x, y, w, hh = round(x * S), round(y * H), round(w * S), round(hh * H); b = (x - 2, y - 2, x + w + 2, y + hh + 2); d = np.abs(np.asarray(old.crop(b), float) - np.asarray(new.crop(b), float)).mean()
        if d > 4 and (not only or k in only): n += 1; out.paste(new.crop(b), b[:2]); print(f'  {i} {k}: {w} x {hh} at {x},{y}, {d:.1f} apart')
    if look: old.save(f'/tmp/{i}-old.png'); new.save(f'/tmp/{i}-new.png'); print(f'{i}: {n} of {len(R.rects)} pictures differ'); return
    if n: b = io.BytesIO(); out.save(b, 'WEBP', quality=90, method=5); print(f'{i}: {n} of {len(R.rects)} pictures swapped, {len(q[1]) // 1024} -> {len(b.getvalue()) // 1024} KB'); q[1] = b.getvalue(); write(i, h, A)
if __name__ == '__main__':
    for i in [a for a in sys.argv[1:] if a[0] != '-']: one(i.split('.')[0], i.split('.')[1].split(',') if '.' in i else None, '--look' in sys.argv)
