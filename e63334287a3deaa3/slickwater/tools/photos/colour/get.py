# the NAIP pictures of Manhattan, cut out and turned like the game: <year state>.npy  uint8 [H, W, 4] (red, green, blue, near infrared), 0.5 m (or 0.3 m) a pixel, x right, z down
import os; WORK = os.environ.get('WORK', '/tmp/colour') + '/'; GAME = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '')
import sys, json, math, os, urllib.request, numpy as np
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif', GDAL_HTTP_MULTIRANGE='YES', GDAL_HTTP_MAX_RETRY='5', GDAL_HTTP_RETRY_DELAY='2', VSI_CACHE='TRUE', GDAL_HTTP_USERAGENT='map-tools/1.0', GDAL_CACHEMAX='900')
import rasterio
from rasterio.warp import reproject, Resampling
from rasterio.transform import Affine
S = WORK + ''
def j(u): return json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'map-tools/1.0'}), timeout=60))
A = math.radians(29.009); SA, CA = math.sin(A), math.cos(A); FT = .3048
X0, Z0, X1, Z1 = -1500., -1300., 2900., 7200.          # the part of the world (south of 61st Street)
def main(which, res):
    f = S + 'list.json'
    if not os.path.exists(f): json.dump(j('https://planetarycomputer.microsoft.com/api/stac/v1/search?collections=naip&bbox=-74.02,40.70,-73.96,40.77&limit=100')['features'], open(f, 'w'))
    L = [q for q in json.load(open(f)) if q['id'].startswith(which[:2]) and '/%s_' % which.replace('_', '/%s/' % which[3:], 0) or True]
    L = [q for q in L if '/v002/%s/%s/' % (which[:2], which[3:]) in q['assets']['image']['href']]
    tok = j('https://planetarycomputer.microsoft.com/api/sas/v1/token/naip')['token']; W, H = int((X1 - X0) / res), int((Z1 - Z0) / res)
    # pixel (u, v) -> world (X0 + u res, Z0 + v res) -> state plane feet (EPSG:2263)
    def plane(x, z): return 988250 + (x * CA - z * SA) / FT, 215400 + (-x * SA - z * CA) / FT
    a, b, c = plane(X0, Z0), plane(X0 + res, Z0), plane(X0, Z0 + res); T = Affine(b[0] - a[0], c[0] - a[0], a[0], b[1] - a[1], c[1] - a[1], a[1])
    out = np.lib.format.open_memmap(S + which + '.npy', mode='w+', dtype=np.uint8, shape=(H, W, 4)); seen = np.zeros((H, W), bool)
    for q in L:
        u = '/vsicurl/' + q['assets']['image']['href'] + '?' + tok
        with rasterio.open(u) as ds:
            t = np.zeros((4, H, W), np.uint8); reproject(rasterio.band(ds, [1, 2, 3, 4]), t, dst_transform=T, dst_crs='EPSG:2263', resampling=Resampling.cubic, src_nodata=None, num_threads=3)
            m = t.any(0) & ~seen; seen |= m
            for r in range(0, H, 500): out[r:r + 500] = np.where(m[r:r + 500, :, None], t[:, r:r + 500].transpose(1, 2, 0), out[r:r + 500])
            print(q['id'], ds.width, ds.height, ds.res, 'new %.1f%%' % (m.mean() * 100), flush=True)
    out.flush(); print(which, out.shape, 'covered %.1f%%' % (seen.mean() * 100), flush=True)
main(sys.argv[1], float(sys.argv[2]))
