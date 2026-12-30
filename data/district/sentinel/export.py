# /// script
# requires-python = ">=3.10"
# dependencies = ["rasterio>=1.4", "numpy>=1.26", "pyproj>=3.5"]
# ///
"""Extract the expanded district on the same north-up local grid as sentinel-nov."""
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
ITEM = 'S2B_50SMD_20261129_0_L2A'
SOURCE = P.parents[1] / 'sources' / 'sentinel-nov'
STAC = json.loads((SOURCE / (ITEM + '.json')).read_text())
assert STAC['properties']['earthsearch:boa_offset_applied'] is True
TARGET = P.parents[2] / 'src' / 'district-sat.png'
UTM = 'EPSG:32650'
LON, LAT = 116.34524, 34.42676
DX, DY = 91920, 110930
X0, Z0, X1, Z1, RES = -3000, -2000, 3000, 3000, 10
W, H = (X1-X0)//RES, (Z1-Z0)//RES
GRID = Affine(RES/DX, 0, LON+X0/DX, 0, -RES/DY, LAT-Z0/DY)
BOUNDS = Transformer.from_crs('EPSG:4326', UTM, always_xy=True).transform_bounds(
    *(GRID * (0, H)), *(GRID * (W, 0)), densify_pts=21)
INVALID = [0, 1, 3, 8, 9, 10, 11]


def extract(key):
    # Only read intersecting COG blocks, plus one native pixel for bilinear edges.
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_TIMEOUT='30',
                      GDAL_HTTP_CONNECTTIMEOUT='12', GDAL_HTTP_MAX_RETRY='3',
                      GDAL_HTTP_RETRY_DELAY='1', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif'):
        with rasterio.open(STAC['assets'][key]['href']) as ds:
            assert ds.crs == UTM
            left, bottom, right, top = BOUNDS
            r0, c0 = ds.index(left, top)
            r1, c1 = ds.index(right, bottom)
            win = Window(c0-1, r0-1, c1-c0+3, r1-r0+3)
            arr = ds.read(window=win)
            tr = np.array(ds.window_transform(win))[:6]
            print(key, arr.shape, arr.dtype, flush=True)
            return {key: arr, key+'_grid': tr}


def warp(arr, transform, interpolation=Resampling.bilinear):
    dest = np.zeros((*arr.shape[:-2], H, W), dtype=arr.dtype)
    reproject(arr, dest, src_crs=UTM, src_transform=Affine(*transform),
              dst_crs='EPSG:4326', dst_transform=GRID, resampling=interpolation, num_threads=2)
    return dest


def classify(bands):
    scl = warp(bands['scl'][0], bands['scl_grid'], Resampling.nearest)
    print('SCL at 10 m', dict(zip(*np.unique(scl, return_counts=True))), flush=True)
    if np.isin(scl, INVALID).any():
        raise ValueError('扩展区域存在无效、饱和、云、云影、卷云或积雪标志，请先复核。')
    return scl


def raw_windows():
    source = P / 'native.npz'
    if source.exists():
        with np.load(source, allow_pickle=False) as packed:
            return dict(packed)
    bands = extract('scl')
    classify(bands)  # Check before requesting any of the larger bands.
    with ThreadPoolExecutor(max_workers=4) as pool:
        for block in pool.map(extract, ['red', 'green', 'nir', 'visual']):
            bands.update(block)
    np.savez_compressed(source, **bands)
    return bands


def main():
    bands = raw_windows()
    scl = classify(bands)
    tr = bands['red_grid']
    for key in ('visual', 'nir', 'green'):
        assert np.array_equal(tr, bands[key+'_grid'])
    red, green, nir = [bands[key][0].astype('f4') for key in ('red', 'green', 'nir')]
    if min(red.min(), green.min(), nir.min()) <= 0:
        raise ValueError('源窗口中有异常波段值。')
    ndvi = warp((nir-red)/(nir+red), tr)
    ndwi = warp((green-nir)/(green+nir), tr)
    rgb = warp(bands['visual'], tr)
    assert rgb.shape == (3, H, W) and rgb.dtype == np.uint8
    if not np.isfinite(ndvi).all() or not np.isfinite(ndwi).all():
        raise ValueError('植被或水体指数中存在非有限值。')
    np.savez_compressed(P / 'reference.npz', rgb=rgb.transpose(1, 2, 0),
                        ndvi=ndvi, ndwi=ndwi, scl=scl,
                        bounds_xz=[X0, Z0, X1, Z1], metres_per_pixel=RES)
    with rasterio.Env(GDAL_PAM_ENABLED='NO'):
        with rasterio.open(TARGET, 'w', driver='PNG', height=H, width=W, count=3,
                           dtype='uint8', transform=GRID) as dst:
            dst.write(rgb)
    for key, field in [('ndvi', ndvi), ('ndwi', ndwi)]:
        print(key, np.quantile(field, [0, .05, .25, .5, .75, .95, 1]))
    print('saved', TARGET)


if __name__ == '__main__':
    main()
