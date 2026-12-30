"""Rebuild cnbh.npy from Wu's CC BY 4.0 CNBH-10m (2020) tile.

Wanben Wu (2023). CNBH-10 m: A first Chinese building height at 10 m resolution.
https://doi.org/10.5281/zenodo.7827315
https://creativecommons.org/licenses/by/4.0/
Changes: window, nearest-neighbour reprojection to the game's local 10 m grid.
Requires requests, rasterio, pyproj, numpy. Run with a Python venv.
"""
from pathlib import Path
import struct
import tempfile
import numpy as np
import rasterio as rio
import requests
from pyproj import Transformer

URL = 'https://zenodo.org/api/records/7827315/files/CNBH10m_X117Y35.tif/content'

def piece(start, end):
    with requests.get(URL, headers={'Range':f'bytes={start}-{end-1}'}, timeout=60, stream=True) as response:
        response.raise_for_status()
        if response.status_code != 206 or int(response.headers['Content-Length']) != end-start:
            raise RuntimeError('Expected byte-range response for TIFF subset')
        return response.content

def extract(path):
    data = piece(0, 131072)
    path.write_bytes(data)
    with rio.open(path) as src:
        x,z = np.meshgrid(np.arange(-895,900,10), np.arange(-745,750,10))
        lon,lat = 116.34524+x/91920, 34.42676-z/110930
        X,Y = Transformer.from_crs(4326,src.crs,always_xy=True).transform(lon,lat)
        col,row = (~src.transform)*(X,Y)
        row,col = np.floor(row).astype(int), np.floor(col).astype(int)
        assert row.min()>=0 and col.min()>=0 and row.max()<src.height and col.max()<src.width
        ny,nx = src.block_shapes[0]
        ids = np.unique((row//ny)*((src.width+nx-1)//nx) + col//nx)
    # Retrieve just the TIFF directory and overlapping compressed blocks.
    ifd = struct.unpack_from('<I',data,4)[0]
    count = struct.unpack_from('<H',data,ifd)[0]
    vals = {}
    for i in range(count):
        tag,dtype,n,off = struct.unpack_from('<HHII',data,ifd+2+12*i)
        if tag in [324,325]:
            assert dtype==4
            vals[tag] = np.frombuffer(data,dtype='<u4',offset=off,count=n)
    with path.open('r+b') as f:
        for i in ids:
            start = int(vals[324][i])
            f.seek(start)
            f.write(piece(start,start+int(vals[325][i])))
    with rio.open(path) as src:
        a,b = row.min(),col.min()
        return src.read(1,window=((a,row.max()+1),(b,col.max()+1)))[row-a,col-b]

if __name__ == '__main__':
    with tempfile.TemporaryDirectory(dir=Path(__file__).parent) as folder:
        h = extract(Path(folder)/'cnbh.tif')
    assert h.shape == (150,180) and np.isfinite(h).sum() == 13423
    np.save(Path(__file__).with_suffix('.npy'),h)
