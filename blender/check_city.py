from pathlib import Path
import bpy, json, struct
from collections import Counter
root=Path(__file__).resolve().parent
src=root.parent/'src'
bpy.ops.wm.open_mainfile(filepath=str(root/'City.blend'),load_ui=False)
s=bpy.context.scene
panels=[o for o in s.objects if 'batch' in o]
regions=Counter(o['region'] for o in panels)
print('Regions',regions)
assert all(regions[k]>0 for k in ['city','bridges','old','new','secondNew','secondOld','first','fourth','fifth','experimental','westPrimary','sixth','gucheng','fuxiao','third','wenhua','jinyue','layout'])
assert regions['trees']==8
assert len(s.timeline_markers)==17 and s.frame_end==510
for item in ['万达广场','北关牌楼','梨王阁','砀山南站','梨花广场']:
 assert any(o.name.startswith(item) and o.type=='EMPTY' and len(o.children)>0 for o in s.objects),item
assets=json.loads((src/'streets.dsm').read_text())
count=sum(len(d['at']) for d in assets.values())
placed=[m for m in s.objects if any(o.type=='NODES' for o in m.modifiers)]
assert len(placed)==len(assets)
assert sum(len(m.data.vertices) for m in placed)==count
assert all(m.modifiers[0].node_group for m in placed)
print('Parts',len(assets),count)
with open(src/'districts.dsm','rb') as f:
 magic,n=struct.unpack('<II',f.read(8))
 assert magic==0x44534d31 and n==len(panels)-regions['layout']
 for o in sorted(panels,key=lambda q:q['batch']):
  if o['region']=='layout': continue
  count,tri=struct.unpack('<II',f.read(8))
  assert count==len(o.data.vertices) and tri==len(o.data.polygons)
  f.seek(count*18+2*(count%2),1)
 assert f.tell()==(src/'districts.dsm').stat().st_size
for img in bpy.data.images:
 if img.source=='FILE' and img.users and img.filepath:
  assert img.packed_file or Path(bpy.path.abspath(img.filepath)).exists(),img.filepath
print('PASS',len(panels),n,'batches')
