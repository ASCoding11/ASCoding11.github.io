"""Move a baked room to another wall without baking it again:  python tools/rooms/move.py garage 1886.31 4762.645 .61422
Everything in a room is kept in its own frame, so only `at` in the file's head changes. Change it in rooms/<id>.py and js/rooms/<id>.js too, then run spots.py."""
import gzip, json, os, sys
id, x, z, yaw = sys.argv[1], *map(float, sys.argv[2:5]); p = os.path.join(os.path.dirname(__file__), '../../assets/rooms', id + '.bin')
d = gzip.open(p).read(); n = int.from_bytes(d[:4], 'little'); h = json.loads(d[4:4 + n]); print(id, h['at'], '->', [x, z, yaw]); h['at'] = [x, z, yaw]
s = json.dumps(h, separators=(',', ':')).encode(); s += b' ' * (n % 4 - len(s) % 4 & 3)   # (what follows keeps its place in a word)
open(p, 'wb').write(gzip.compress(len(s).to_bytes(4, 'little') + s + d[4 + n:], 9, mtime=0))
