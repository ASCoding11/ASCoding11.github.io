"""assets/rooms/spots.json: where every room stands and the places in it by name, so that the game knows them before a room has come in. bake.py runs it."""
import glob, gzip, json, os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/rooms')
def main():
    L = {}
    for p in sorted(glob.glob(OUT + '/*.bin')):
        d = gzip.open(p).read(); h = json.loads(d[4:4 + int.from_bytes(d[:4], 'little')]); v = h['vol']; L[h['id']] = dict(at=h['at'], lo=[round(float(x), 2) for x in v['lo']], hi=[round(float(x), 2) for x in v['hi']], fronts=h.get('fronts') or [dict(x=0, z=0, yaw=0, w=h['hole']['w'], h=h['hole']['h'])], points=h['points'])
    json.dump(L, open(OUT + '/spots.json', 'w'), separators=(',', ':')); return L
if __name__ == '__main__': print({k: len(v['points']) for k, v in main().items()})
