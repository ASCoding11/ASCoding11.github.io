# Parse the NYC DoITT CityGML (LOD2) into compact per-building records: python3 gml.py DA12 -> da12.pkl
import re, sys, zipfile, pickle, time, math
import numpy as np
name = sys.argv[1]; box = tuple(float(v) for v in sys.argv[2:6]) if len(sys.argv) > 5 else None
z = zipfile.ZipFile('DA_WISE_GML.zip'); f = z.open('DA_WISE_GMLs/%s_3D_Buildings_Merged.gml' % name)
FT = 0.3048
reB = re.compile(rb'<bldg:Building .*?</bldg:Building>', re.S)
reId = re.compile(rb'<gen:stringAttribute name="(BIN|DOITT_ID)">\s*<gen:value>([^<]*)</gen:value>')
reS = re.compile(rb'<bldg:(Ground|Roof|Wall)Surface .*?</bldg:\1Surface>', re.S)
reP = re.compile(rb'<gml:Polygon.*?</gml:Polygon>', re.S)
reL = re.compile(rb'<gml:posList[^>]*>([^<]*)</gml:posList>')
out = []; buf = b''; t0 = time.time(); nb = nw = nr = 0
def handle(b):
    global nb, nw, nr
    ids = dict(reId.findall(b[:1500])); rec = {'bin': ids.get(b'BIN', b'').decode(), 'id': ids.get(b'DOITT_ID', b'').decode(), 'g': [], 'r': [], 'w': []}
    first = True
    for m in reS.finditer(b):
        kind = m.group(1)[:1].lower().decode()
        for p in reP.finditer(m.group(0)):
            rings = []
            for l in reL.findall(p.group(0)):
                a = np.array(l.split(), dtype=np.float64).reshape(-1, 3) * FT
                if len(a) > 1 and np.allclose(a[0], a[-1]): a = a[:-1]
                if len(a) >= 3: rings.append(a)
            if not rings: continue
            if first and box:
                c = rings[0].mean(0) / FT
                if not (box[0] < c[0] < box[2] and box[1] < c[1] < box[3]): return
                first = False
            rec[kind].append(rings)
    nb += 1; nw += len(rec['w']); nr += len(rec['r']); out.append(rec)
while True:
    d = f.read(1 << 24)
    buf += d
    last = 0
    for m in reB.finditer(buf): handle(m.group(0)); last = m.end()
    buf = buf[last:]
    if not d: break
pickle.dump(out, open(name.lower() + '.pkl', 'wb'), protocol=5)
print(name, 'buildings', nb, 'walls', nw, 'roofs', nr, '%.0fs' % (time.time() - t0))
