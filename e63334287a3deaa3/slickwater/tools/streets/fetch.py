"""fetch.py: downloads the photographs that leaves.py and surf.py are made from into the current folder.
   ambientCG leaves and foliage, Poly Haven barks, all CC0 (credits/streets.md).   mkdir src; cd src; python3 -I ../fetch.py
"""
import urllib.request,zipfile,io,os,sys,json,concurrent.futures as cf
UA={'User-Agent':'texture-fetch/1.0'}
def g(u): return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=100).read()
def leaf(n):
    if os.path.exists(n+'/%s_1K-JPG_Color.jpg'%n): return
    z=zipfile.ZipFile(io.BytesIO(g('https://ambientcg.com/get?file=%s_1K-JPG.zip'%n))); os.makedirs(n,exist_ok=True)
    for f in z.namelist():
        b=os.path.basename(f)
        if b.endswith(('_Color.jpg','_Opacity.jpg','_NormalGL.jpg')): open(n+'/'+b,'wb').write(z.read(f))
def bark(n):
    f=json.loads(g('https://api.polyhaven.com/files/'+n)); os.makedirs('b_'+n,exist_ok=True)
    for k,t in (('Diffuse','color'),('nor_gl','normal'),('Rough','rough'),('Displacement','height'),('AO','ao')):
        if f.get(k): open('b_%s/%s.jpg'%(n,t),'wb').write(g((f[k]['1k'].get('jpg') or f[k]['1k'].get('png'))['url']))
L=['LeafSet%03d'%i for i in (1,2,4,10,13,14,16,17,18,19,20,24,29)]+['Foliage%03d'%i for i in (1,2,4,6,8)]
B=['bark_platanus','sakura_bark','bark_brown_02','trident_maple_bark']
def w(a):
    try: a[0](a[1]); return a[1]+' ok'
    except Exception as e: return a[1]+' '+repr(e)
with cf.ThreadPoolExecutor(12) as p:
    for r in p.map(w,[(leaf,x) for x in L]+[(bark,x) for x in B]): 
        if not r.endswith('ok'): print(r)
