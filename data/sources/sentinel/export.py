# /// script
# requires-python = ">=3.10"
# dependencies = ["rasterio>=1.4", "numpy>=1.26", "pyproj>=3.5"]
# ///
"""从 Copernicus Sentinel-2 的云优化 GeoTIFF 抽取老城卫星真彩色、植被和水体指数。"""
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import rasterio
from rasterio import Affine
from rasterio.windows import Window
from rasterio.warp import reproject, Resampling
from pyproj import Transformer

P = Path(__file__).resolve().parent
ITEM = 'S2B_50SMD_20260831_0_L2A'
data = json.loads((P / (ITEM + '.json')).read_text())
assert data['properties']['earthsearch:boa_offset_applied'] is True
lon, lat = 116.34524, 34.42676
dx, dy = 91920, 110930
utm = 'EPSG:32650'
xc, yc = Transformer.from_crs('EPSG:4326', utm, always_xy=True).transform(lon, lat)
grid = Affine(1/dx, 0, lon-900/dx, 0, -1/dy, lat+750/dy)

def extract(key):
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_TIMEOUT='25',
                      GDAL_HTTP_CONNECTTIMEOUT='10', GDAL_HTTP_MAX_RETRY='2',
                      GDAL_HTTP_RETRY_DELAY='1', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif'):
        with rasterio.open(data['assets'][key]['href']) as ds:
            assert ds.crs == utm
            r, c = ds.index(xc, yc)
            h, w = (45, 50) if key == 'scl' else (90, 100)
            win = Window(c-w, r-h, 2*w, 2*h)
            arr = ds.read(window=win)
            transform = ds.window_transform(win)
            print(key, arr.shape, np.quantile(arr,[0,.05,.25,.5,.95,1]), flush=True)
            return key, arr, transform

def get_windows():
    source = P / 'native.npz'
    if not source.exists():
        bands = {}
        with ThreadPoolExecutor(max_workers=4) as pool:
            for k, arr, tr in pool.map(extract, ['red','nir','scl','visual','green']):
                bands[k] = arr
                bands[k+'_grid'] = np.array(tr)[:6]
        np.savez_compressed(source, **bands)
    return np.load(source)


def warp(arr, transform, res=1, interp=Resampling.bilinear):
    dest = np.empty((*arr.shape[:-2],1500//res,1800//res),dtype=arr.dtype)
    reproject(arr, dest, src_crs=utm, src_transform=Affine(*transform),
              dst_crs='EPSG:4326', dst_transform=grid*Affine.scale(res),
              resampling=interp, num_threads=2)
    return dest


def main():
    bands = get_windows()
    tr = bands['red_grid']
    for key in ('visual','nir','green'):
        assert np.allclose(tr,bands[key+'_grid'])
    scl = warp(bands['scl'][0],bands['scl_grid'],res=10,interp=Resampling.nearest)
    print('Scene classes at 10m grid:', np.unique(scl,return_counts=True))
    if np.any(np.isin(scl,[0,1,3,8,9,10,11])):
        raise ValueError('存在云、云影、积雪、无效或饱和像元，请复核。')
    red, nir, green = [bands[key][0].astype('f4') for key in ('red','nir','green')]
    if min(red.min(), nir.min(), green.min()) <= 0:
        raise ValueError('存在无效波段值')
    for key, field in [('ndvi', (nir-red)/(nir+red)), ('ndwi', (green-nir)/(green+nir))]:
        arr = warp(field,tr)
        print(key,np.quantile(arr,[0,.05,.25,.5,.75,.95,1]))
        np.save(P / (key+'.npy'), arr.astype('f2'))
    for res in [1,10]:
        rgb = warp(bands['visual'],tr,res=res)
        with rasterio.Env(GDAL_PAM_ENABLED='NO'):
            with rasterio.open(P / ('truecolor.png' if res==1 else 'truecolor_10m.png'),
                               'w',driver='PNG',height=rgb.shape[1],width=rgb.shape[2],
                               count=3,dtype='uint8',transform=grid*Affine.scale(res)) as ds:
                ds.write(rgb)

if __name__ == '__main__':
    main()
