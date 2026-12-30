# /// script
# requires-python = ">=3.10"
# dependencies = ["pyarrow>=18", "shapely>=2", "numpy>=1.26"]
# ///
"""更新砀山县城扩大范围建筑轮廓。uv run extract.py --release YYYY-MM-DD.0 --output buildings-new.geojson"""
import argparse
from collections import Counter
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import subprocess

import pyarrow.parquet as pq
import shapely
from shapely.geometry import box, mapping, shape

BASE = Path(__file__).resolve().parent
DEFAULT_RELEASE = '2026-12-16.0'
DEFAULT_BOX = (116.318, 34.405, 116.373, 34.444)


def download(url, start=None, stop=None):
    """按字节范围获取，限制请求大小以免误取整个数据分区。"""
    args = ['curl', '--retry', '2', '--max-time', '45', '-fsSL', '--proto', '=https']
    if start is None:
        args += ['--max-filesize', '5000000']
    else:
        if not (0 < stop-start <= 15_000_000):
            raise ValueError('数据分块大小异常')
        args += ['--max-filesize', str(stop-start), '-r', f'{start}-{stop-1}']
    result = subprocess.check_output([*args, url])
    if start is not None and len(result) != stop-start:
        raise ValueError('服务器没有返回指定长度的数据')
    return result


def candidates(release, bbox):
    url = f'https://stac.overturemaps.org/{release}/buildings/building/collection.json'
    catalog = json.loads(download(url))
    links = [x['href'] for x in catalog['links'] if x['rel'] == 'item']
    bounds = catalog['extent']['spatial']['bbox'][1:]
    if len(links) != len(bounds):
        raise ValueError('STAC 目录格式变化，请检查候选分区索引')
    area = box(*bbox)
    for link, extent in zip(links, bounds):
        if area.intersects(box(*extent)):
            item = json.loads(download(link))
            if not area.intersects(box(*item['bbox'])):
                raise ValueError('STAC 目录分区顺序变化，请检查')
            yield item


def matching_groups(metadata, bbox):
    west, south, east, north = bbox
    for i in range(metadata.num_row_groups):
        group = metadata.row_group(i)
        cols = [group.column(k) for k in range(group.num_columns)]
        stats = {c.path_in_schema: c.statistics for c in cols}
        if (stats['bbox.xmin'].min <= east and stats['bbox.xmax'].max >= west and
                stats['bbox.ymin'].min <= north and stats['bbox.ymax'].max >= south):
            chunks = [(min(c.dictionary_page_offset or c.data_page_offset, c.data_page_offset),
                       c.total_compressed_size) for c in cols]
            yield i, min(x for x, _ in chunks), max(x + l for x, l in chunks)


def extract(item, bbox):
    source = item['assets']['aws']
    url = source['href']
    size = source['file:size']
    bounds = box(*bbox)
    # 仅写入表尾及匹配行组到临时稀疏文件。不下载整个分区。
    with TemporaryDirectory(dir=BASE) as tmp:
        f = Path(tmp) / 'subset.parquet'
        footer = download(url, max(0, size-1_200_000), size)
        if footer[-4:] != b'PAR1':
            raise ValueError('GeoParquet 文件尾无效')
        needed = int.from_bytes(footer[-8:-4], 'little') + 8
        if needed > len(footer):
            footer = download(url, size-needed, size-len(footer)) + footer
        with f.open('wb') as out:
            out.write(b'PAR1')
            out.seek(size-len(footer))
            out.write(footer)
        groups = list(matching_groups(pq.read_metadata(f), bbox))
        with f.open('r+b') as out:
            for i, start, end in groups:
                print(f"分区 {item['id']} 行组 {i} 获取 {end-start:,} 字节")
                out.seek(start)
                out.write(download(url, start, end))
        with pq.ParquetFile(f) as file:
            columns = ['id', 'geometry', 'height', 'num_floors', 'sources', 'names', 'class', 'subtype']
            for i, _, _ in groups:
                data = file.read_row_group(i, columns=columns)
                polys = shapely.from_wkb(data['geometry'].to_numpy())
                ids = shapely.intersects(polys, bounds).nonzero()[0]
                for row in data.take(ids).to_pylist():
                    geom = shapely.from_wkb(row.pop('geometry'))
                    if not geom.is_valid:
                        raise ValueError(f"需人工核对无效轮廓 {row['id']}")
                    yield dict(type='Feature', properties={k:v for k,v in row.items() if v is not None},
                               geometry=mapping(geom))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--release', default=DEFAULT_RELEASE)
    parser.add_argument('--bbox', nargs=4, type=float, default=DEFAULT_BOX)
    parser.add_argument('--output', type=Path, default=BASE / 'buildings-new.geojson')
    parser.add_argument('--input', type=Path, help='可选输入，同一版本、更大范围的原始 GeoJSON 摘录')
    args = parser.parse_args()
    west, south, east, north = args.bbox
    if not (0 < east-west <= .08 and 0 < north-south <= .12):
        parser.error('请指定砀山县城附近的经纬度小范围，以西、南、东、北为序')
    if args.output.exists():
        parser.error('输出文件已存在。请另选文件名')
    if args.input:
        with args.input.open(encoding='utf8') as f:
            raw = json.load(f)
        if not raw['name'].endswith('_' + args.release):
            parser.error('输入文件与所选版本不符')
        area = box(*args.bbox)
        features = [ft for ft in raw['features'] if shape(ft['geometry']).intersects(area)]
    else:
        features = [feature for item in candidates(args.release, args.bbox) for feature in extract(item, args.bbox)]
    if len(features)!=len({ft['properties']['id'] for ft in features}):
        raise ValueError('存在重复建筑 ID，须检查分区')
    for ft in features:
        if ft['geometry']['type'] != 'Polygon' or not shape(ft['geometry']).is_valid:
            raise ValueError(f"需检查无效或多部件轮廓 {ft['properties']['id']}")
        for src in ft['properties']['sources']:
            for key in list(src):
                if not src[key] or key in {'provider','resource','version'}:
                    src.pop(key)
    features.sort(key=lambda ft:ft['properties']['id'])
    if not features:
        raise ValueError('未找到建筑轮廓，请检查范围或目录结构')
    print(f'{len(features)} 栋', Counter(src['dataset'] for ft in features for src in ft['properties']['sources']))
    out = dict(type='FeatureCollection', name='Dangshan_Urban_District_buildings_' + args.release,
               extraction_window=list(args.bbox),attribution='© OpenStreetMap contributors, Overture Maps Foundation, ODbL 1.0. '
                           'Qian Shi et al. East Asian Buildings (doi:10.5281/zenodo.8174931), CC BY 4.0. '
                           'https://docs.overturemaps.org/attribution/', features=features)
    with args.output.open('x', encoding='utf8') as fp:
        json.dump(out, fp, separators=(',', ':'), ensure_ascii=False)


if __name__ == '__main__':
    main()
