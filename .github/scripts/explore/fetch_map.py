# fetch_map.py NAME west,south,east,north : step 1. Downloads the buildings, walks, lawns, water and place names in a box of
# longitudes and latitudes from Overture Maps' public store, one .parquet file each. Credit OpenStreetMap contributors and Overture.
# Update the release date below: old releases are taken down (docs.overturemaps.org/release-calendar).
import sys,time,os
import pyarrow.fs as fs, pyarrow.dataset as ds, pyarrow.compute as pc, pyarrow.parquet as pq
opt={}
if os.environ.get('HTTPS_PROXY'): opt['proxy_options']=os.environ['HTTPS_PROXY']
if os.environ.get('SSL_CERT_FILE'): opt['tls_ca_file_path']=os.environ['SSL_CERT_FILE']
s3=fs.S3FileSystem(anonymous=True,region='us-west-2',request_timeout=60,connect_timeout=20,**opt)
def q(theme,typ,b,out):
    t=time.time()
    d=ds.dataset(f'overturemaps-us-west-2/release/2026-12-16.0/theme={theme}/type={typ}/',filesystem=s3,format='parquet')
    f=(pc.field('bbox','xmin')<b[2])&(pc.field('bbox','xmax')>b[0])&(pc.field('bbox','ymin')<b[3])&(pc.field('bbox','ymax')>b[1])
    tb=d.to_table(filter=f); pq.write_table(tb,out); print(theme,typ,tb.num_rows,round(time.time()-t,1),flush=True)
name=sys.argv[1]; b=[float(x) for x in sys.argv[2].split(',')]
for th,ty in [('buildings','building'),('buildings','building_part'),('transportation','segment'),('base','land_use'),('base','land'),('base','water'),('base','infrastructure'),('places','place')]:
    try: q(th,ty,b,f'{name}_{ty}.parquet')
    except Exception as e: print(th,ty,'ERR',str(e)[:300],flush=True)
