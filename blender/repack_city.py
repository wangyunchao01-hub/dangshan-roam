"""Re-export local point edits from a saved City.blend copy without regenerating it.
Usage: Blender -b edited.blend --python-exit-code 1 -P blender/repack_city.py
Results go to work/edited/. Compare with the player before promoting to src/.
"""
import json,struct
import bpy
import numpy as np
from pathlib import Path
root=Path(__file__).resolve().parent.parent
dest=root/'work/edited'
dest.mkdir(parents=True,exist_ok=True)
scene=bpy.context.scene
objects=[o for o in scene.objects if 'batch' in o and o['region']!='layout']
def colors(mesh,n):
 data=np.empty((n,4),'f')
 mesh.color_attributes['Tint'].data.foreach_get('color',data.ravel())
 return data[:,:3]
with (root/'src/districts.dsm').open('rb') as original,(dest/'districts.dsm').open('wb') as target:
 header=original.read(8)
 assert struct.unpack('<II',header)==(0x44534d31,len(objects))
 target.write(header)
 for o in sorted(objects,key=lambda o:o['batch']):
  m=o.data
  h=original.read(8);n,nf=struct.unpack('<II',h)
  assert (len(m.vertices),len(m.polygons))==(n,nf),o.name
  original.seek(n*18+2*(n%2),1)
  p=np.empty((n,3),'f');m.vertices.foreach_get('co',p.ravel())
  c=colors(m,n)
  assert np.isfinite(c).all() and np.isfinite(p).all()
  target.write(h)
  target.write(np.column_stack([p[:,0],p[:,2],-p[:,1]]).astype('<f').tobytes())
  target.write(np.clip(np.rint(c*8192),0,65535).astype('<u2').tobytes())
  if n%2:target.write(bytes(2))
 assert original.read(1)==b''
doc=json.loads((root/'src/streets.dsm').read_text())
for key,entry in doc.items():
 o=scene.objects[entry['title']]
 m=o.data
 m.calc_loop_triangles()
 entry['p']=[[round(u,5) for u in (v.co.x,v.co.z,-v.co.y)] for v in m.vertices]
 entry['idx']=[list(t.vertices) for t in m.loop_triangles]
 entry['c']=[[round(float(u),5) for u in color] for color in colors(m,len(m.vertices))]
 m=scene.objects[entry['title']+' · 布点'].data
 rotation=m.attributes['angles'].data;scale=m.attributes['sizes'].data
 # Preserve the precise placement table for values unchanged by the editor.
 previous=entry['at']
 def point(i,v):
  record=(v.co.x,-v.co.y,-rotation[i].vector.z,v.co.z,*scale[i].vector)
  return [previous[i][j] if i<len(previous) and float(np.float32(previous[i][j]))==q else round(float(q),5) for j,q in enumerate(record)]
 entry['at']=[point(i,v) for i,v in enumerate(m.vertices)]
(dest/'streets.dsm').write_text(json.dumps(doc,ensure_ascii=False,separators=(',',':')))
print('Exported',len(objects),len(doc))
