import * as T from 'three'
import {finish as reflectSky} from './blender-hall.js'
import {unpack} from './blender-assets.js'
import {takeBaseline} from './geom.js'
import gate from './northgate.glb'
import pavilion from './liwang.glb'
import mall from './wanda.glb'
import rail from './southstation.glb'

const models=[
 ['NorthGate',gate,-69,-686.963,285],
 ['Liwang',pavilion,-78.7,-556.7,335],
 ['Wanda',mall,49,47,480],
 ['SouthStation',rail,-4349,4366,620]
]
export function attachExteriors(scene,source){
 const mats={...source}
 for(const [key,roughness,metalness] of [['foldedAlloy',.39,.22],['zinc',.46,.18],['aluminium',.32,.21],['smoke',.18,.01]]){
  mats[key]=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,side:T.DoubleSide})
 }
 // The other gates keep the old gold and stone, and the mall keeps the
 // lighting of the surrounding shopfronts. Only the north portal is grey.
 const stone=mats.paifangStone.clone(),bracket=mats.paifangGold.clone()
 stone.vertexColors=true;stone.emissive.set(0xffddad)
 bracket.vertexColors=true;bracket.color.set(0xffffff)
 const tiles=mats.pavilionTile.clone();tiles.vertexColors=true
 mats.zinc.color.set(0x94a6c6);mats.zinc.roughness=.72
 const sky=scene.getObjectByName('TownSky')?.material
 const glass=new T.MeshStandardMaterial({name:'DS_Glass',map:mats.shopGlass.map,color:0x91bbb3,roughness:.19,metalness:.09,emissiveMap:mats.shopGlass.map,emissive:0xffefcf})
 const silk=new T.MeshLambertMaterial({vertexColors:true,emissive:0xff1024,side:T.DoubleSide})
 const alloy=mats.foldedAlloy
 alloy.name='DS_Alloy';alloy.roughness=.26;alloy.metalness=.13
 reflectSky(alloy,sky,[]);reflectSky(glass,sky,[])
 stone.customProgramCacheKey=()=> 'carvedStone'
 stone.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
  #include <map_fragment>
  vec3 baseStone=diffuseColor.rgb;
  float luma=dot(baseStone,vec3(.299,.587,.114));
  float gold=smoothstep(.31,.62,baseStone.r-baseStone.b);
  diffuseColor.rgb=mix(vec3(.92,.985,1.08)*luma,baseStone,gold);
  totalEmissiveRadiance+=vec3(.65,.39,.075)*gold;`)
 }
 const updates=models.map(([name,data,cx,cz,radius])=>{
  const {node,update}=takeBaseline(name)
  const detail=new T.Group()
  detail.name=name+'_Blender';detail.visible=false
  scene.add(detail,node)
  let pending=false,ready=false
  async function load(){
   const model=await unpack(data)
   model.traverse(o=>{
    if(!o.isMesh)return
    const k=o.userData.surface,g=o.geometry
    if(!mats[k]||!g.attributes.color)throw Error(name+' '+k)
    g.applyMatrix4(o.matrixWorld).translate(cx,0,cz)
    // The native Blender UV domain has its origin at bottom left, as do
    // the original canvas atlases. Undo glTF's top-left conversion.
    const uv=g.attributes.uv
    if(uv)for(let j=0;j<uv.count;j++)uv.setY(j,1-uv.getY(j))
    const m=k==='shopGlass'?glass:k==='glow'&&name==='NorthGate'?silk:k==='paifangStone'?stone:k==='paifangGold'?bracket:k==='pavilionTile'?tiles:mats[k]
    const part=new T.Mesh(g,m);part.name=k
    part.receiveShadow=!['glow','frontGlow','rimLight'].includes(k)
    part.castShadow=part.receiveShadow&&!['railText','redLetters','paving','paifangStone'].includes(k)
    detail.add(part)
   })
   if(!detail.children.length)throw Error(name)
   ready=true
  }
  return (x,z,y)=>{
   const d=Math.hypot(x-cx,z-cz)
   if(!pending&&d<radius+116&&y<590){
    pending=true;load().catch(e=>console.warn('沿用简化楼体',name,e))
   }
   detail.visible=ready&&d<radius&&y<420
   node.visible=!detail.visible&&(y>230||d<Math.max(1000,radius*2))
   if(node.visible)update(x,z,y)
  }
 })
 return (x,z,y,n)=>{
  silk.emissiveIntensity=.045+n*.91
  glass.emissiveIntensity=.052+n*.92
  stone.emissiveIntensity=.029+n*.32
  bracket.emissiveIntensity=.015+n*.85
  for(const update of updates)update(x,z,y)
 }
}
