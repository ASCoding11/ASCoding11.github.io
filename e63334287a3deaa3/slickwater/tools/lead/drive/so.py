import sys, json, numpy as np, importlib.util
sys.argv=[sys.argv[0]]+sys.argv[1:]
sp=importlib.util.spec_from_file_location('drv','/home/user/ASCoding11.github.io/e63334287a3deaa3/slickwater/tools/city/drive.py'); d=importlib.util.module_from_spec(sp); sp.loader.exec_module(d)
D=json.load(open('/home/user/ASCoding11.github.io/e63334287a3deaa3/slickwater/tools/city/drive.json'))
w=d.Way(D,sys.argv[1])
for a in sys.argv[2:]:
    x,z=map(float,a.split(',')); print(a,[round(v,2) for v in w.so(np.array([x,z]))])
