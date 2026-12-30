"""Run after test-geometry.py to check the final combined mesh and export both registers."""
from pathlib import Path
import json, csv
from shapely import Polygon, Point, LineString, STRtree, union_all, prepare

d, ext = [json.loads(Path('src',file+'.json').read_text()) for file in ('data','district')]
lanes,park = [json.loads(Path('src',file+'.json').read_text()) for file in ('lanes','parks')]
inner = [Polygon(b[1]) for b in d['bld']]+[Polygon(d['mall'])]
outer = [Polygon(b[0]) for b in ext['bld']]
footprints=inner+outer
edge=Polygon(ext['streetOutline'])
water=union_all([Polygon(d['river'])]+[Polygon(q) for q in ext['creek']])
assert edge.is_valid and water.is_valid
assert Polygon(ext['bounds']).covers(Polygon(ext['limit'])) and Polygon(ext['limit']).covers(edge)
def layer(name):
    parts=[Polygon(p[0],p[1:]) for p in (lanes if name in ('asphalt','sidewalk') else ext)[name]]
    assert all(p.is_valid for p in parts),name
    return union_all(parts)
paved=layer('plaza')
asphalt=layer('asphalt')
walk=layer('sidewalk')
assert paved.disjoint(water), 'plaza extends beyond the riverbank'
assert paved.intersection(asphalt).area<.01
streets=union_all([asphalt,walk])
for area in (edge,water,streets,asphalt,paved):
    prepare(area)
tree=STRtree(footprints)
for i,p in enumerate(footprints):
    assert p.is_valid and edge.covers(p) and streets.disjoint(p),i
    if i>=len(inner):
        assert water.disjoint(p) and paved.disjoint(p),i
    for j in tree.query(p):
        if i<j:
            assert p.intersection(footprints[j]).area<1e-6,(i,j)
for r in ext['roads']+d['roads']+lanes['roads']:
    path=LineString(r['p'])
    assert asphalt.covers(path),r['name']
    if r['name'].startswith('古城'):
        assert path.distance(water)>r['w']/2+2.8
for group,r in [('lanterns',.24),('trees',.2),('lights',.15)]:
    omit=set(lanes['remove'].get(group,[])+park['remove'].get(group,[]))
    for ident,(x,z,*_) in enumerate(ext[group]):
        if ident in omit:continue
        pt=Point(x,z)
        disk=pt.buffer(r)
        assert water.disjoint(pt) and asphalt.disjoint(disk) and edge.buffer(15).covers(pt),(group,x,z)
        assert not len(tree.query(disk,predicate='intersects')),(group,x,z)
        if group=='lanterns':assert walk.covers(disk)
for rails in ('banks','far','canal'):
    for line in ext[rails]:
        assert LineString(line).distance(asphalt)>.5,(rails,line[0])
for x,z,*_ in ext['cross']:assert asphalt.covers(Point(x,z))
def read_rows(file):
    with open(file,newline='',encoding='utf-8-sig') as f:return list(csv.reader(f))
header,*rows=read_rows('work/建筑校对明细.csv')
index=read_rows('data/district/建筑索引.csv')[1:]
assert len(inner)==len(rows) and len(outer)==len(index)==ext['info']['outer']
header+=['区域','外区原始标识']
for q in rows:
    if q[0]=='407':q[8]='按校园布局和照片调整校舍，校门样式和楼高为估计'
    if q[0]=='363':q[8]='香港商城南侧示意入口，位置和开间仍待现场核实'
    q+=['老城','']
styles={'pavilion':'梨王阁与平台','old':'古城仿古商业楼','tower':'高层楼体','base':'多层楼体','low':'低层楼体'}
notes={'多源影像校绘':'按导航、卫星屋顶走向或近期影像建成范围推绘，具体楼栋、层数与入口待核','专项地标':'含平台和东侧台阶，按可见的三重檐表现，位置和尺寸为估计','古城里巷示意':'依据古城街区风貌推绘，开间、门窗、檐口及店面为示意','公开轮廓':'公开建筑轮廓经过裁剪、简化和避让处理，层数与立面为估计','按影像楼列推绘':'依据可见建成区模拟楼列，具体座落、楼数、层数和外观待核'}
for j,(num,source,ref,x,z,f,style,area) in enumerate(index):
    p=outer[j]
    assert str(j)==num and round(p.area,1)==float(area)
    assert [int(f),style]==ext['bld'][j][1:3] and round(p.centroid.x,1)==float(x) and round(p.centroid.y,1)==float(z)
    rows.append(['ext-'+num.zfill(4),source,styles[style],x,z,area,'三重檐' if style=='pavilion' else f,'通过',notes[source],'扩建区',ref])
assert len({q[0] for q in rows})==len(footprints)
with open('建筑校对明细.csv','w',newline='',encoding='utf-8-sig') as f:
    writer=csv.writer(f)
    writer.writerow(header)
    writer.writerows(rows)
print('复核通过，老城',len(inner),'外围',len(outer),'合计',len(rows),'个地面轮廓。外区',len(ext['trees'])-len(lanes['remove']['trees'])-len(park['remove']['trees']),'棵树、',len(ext['lights'])-len(lanes['remove']['lights'])-len(park['remove']['lights']),'根路灯和',len(ext['lanterns']),'座灯笼架。')
