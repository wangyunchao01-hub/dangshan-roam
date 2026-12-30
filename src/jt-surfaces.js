import course from './river-course.json' with {type:'json'}
// Shared ground materials. Only the standalone pilot fades by district.
// Poly Haven CC0 assets, source URLs and credit in jt-surface-sources.md.
import * as T from 'three'
import park from './parks.json'
import city from './data.json'
import {atlas,detailFade} from './city-atlas.js'
import {network} from './region.js'
import {schools} from './satellites.js'
import {yardTrees,trees,furniture} from './environment.js'
import {cityWide,jtLite,jtWeight} from './jt-mode.js'
import turf from './jt-surface-grass_ground_diff.webp'
import turfN from './jt-surface-grass_ground_nor_gl.webp'
import verge from './jt-surface-leafy_grass_diff.webp'
import soil from './jt-surface-park_dirt_diff.webp'
import deck from './jt-surface-weathered_brown_planks_diff.webp'
import deckN from './jt-surface-weathered_brown_planks_nor_gl.webp'
import tile from './jt-surface-concrete_pavement_02_diff.webp'
import tileN from './jt-surface-concrete_pavement_02_nor_gl.webp'
import tar from './jt-surface-asphalt_02_diff.webp'
import tarN from './jt-surface-asphalt_02_nor_gl.webp'

// World-aligned, static wear masks, projected directly onto existing surfaces.
// Red follows the park verge, green marks the paired wheel tracks and repairs,
// blue follows the trunks. No subdivided meshes or decals in the shadow pass.
function weathering(){
 const canvas=document.createElement('canvas')
 atlas(canvas,cityWide?1.22:3.2,(ctx,within,campus)=>{
 ctx.globalCompositeOperation='lighten'
 ctx.lineCap='round'
 ctx.lineJoin='round'
 const line=(p,width,color,closed=false)=>{
   ctx.strokeStyle=color
   ctx.lineWidth=width
   ctx.beginPath()
   for(const [x,z] of p)ctx.lineTo(x,z)
   if(closed)ctx.closePath()
   ctx.stroke()
 }
 if(!campus)for(const [,points,width] of park.paths){
   if(!points.some(([x,z])=>jtWeight(x,z)))continue
   line(points,width+2.4,'#330000')
   line(points,width+1.15,'#660000')
   line(points,width+.38,'#bc0000')
 }
 if(!campus)for(const bank of [city.river,course.land,...city.islets]){
   line(bank,3.5,'#380000',true)
   line(bank,1.37,'#9e0000',true)
 }
 const trunks=campus?schools.flatMap(s=>s.trees):cityWide?[...yardTrees,...trees.map(p=>['tree',...p]),...furniture.filter(f=>f[0]!=='light')]:yardTrees
 for(const [,x,z] of trunks){
   if(!within(x,z,2)||!jtWeight(x,z))continue
   const shade=ctx.createRadialGradient(x,z,.38,x,z,1.82)
   shade.addColorStop(0,'#0000ff')
   shade.addColorStop(.32,'#00009e')
   shade.addColorStop(1,'#000000')
   ctx.fillStyle=shade
   ctx.fillRect(x-2,z-2,4,4)
 }
 for(const {p,w} of network){
   if(!p.some(([x,z])=>within(x,z,20)))continue
   if(!p.some(([x,z])=>jtWeight(x,z)))continue
   const n=w<6?1:w<14?2:w<21?4:6
   for(let i=1;i<p.length;i++){
     const [x,z]=p[i-1],[u,v]=p[i]
     const len=Math.hypot(u-x,v-z)
     if(len<.01)continue
     ctx.save()
     ctx.translate(x,z)
     ctx.rotate(Math.atan2(v-z,u-x))
     for(let k=0;k<n;k++){
       const middle=w*((k+.5)/n-.5)
       for(const s of [-1,1]){
         const y=middle+.79*s
         line([[0,y],[len,y]],.95,'#002500')
         line([[0,y],[len,y]],.4,'#006600')
       }
       if(len>14&&Math.sin(x+v+k*3)>0){
         ctx.fillStyle='#00b900'
         ctx.fillRect(len*.38,middle-1.27,Math.min(6,len*.37),2.52)
       }
     }
     ctx.restore()
   }
 }
 })
 const t=new T.CanvasTexture(canvas)
 t.flipY=false
 return t
}

// A mitered bend stretches the original ribbon UVs into a chevron. Lay each
// span in its own metric frame so a single board stays straight across the
// bridge. Board grain runs from one rail to the other, regardless of yaw.
function spanProjection(){
 const pts=park.paths[9][1]
 const projected=(x,z,u,v)=>{
   const len=Math.hypot(u-x,v-z),a=(u-x)/len,b=(v-z)/len
   return `vec2 p=jtSurfCoord.xz-vec2(${x},${z});
       jtBoard=vec2(dot(p,vec2(${-b},${a})),dot(p,vec2(${a},${b})))/1.92;`
 }
 let next=0,shader=''
 for(let i=1;i<pts.length;i++){
   const [x,z]=pts[i-1],[u,v]=pts[i]
   next+=Math.hypot(u-x,v-z)
   shader+=`if(vMapUv.x<=${(next/3.2).toFixed(7)}+0.0001){${projected(x,z,u,v)}}else `
 }
 const [a,b]=park.paths[8][1]
 return `vec2 jtBoard=jtDetailUv;
   if(jtSurfCoord.x>70.&&jtSurfCoord.x<150.&&jtSurfCoord.z>-460.&&jtSurfCoord.z< -417.){
     ${shader}{}
   }else if(jtSurfCoord.x>150.&&jtSurfCoord.x<161.&&jtSurfCoord.z> -552.&&jtSurfCoord.z< -508.){
     ${projected(...a,...b)}
   }
   jtSample=jtBoard;`
}

const recipes={
  lawn:[turf,turfN,.61,'jtPos.xz/2.73',`
    vec3 herbs=texture2D(jtHerbs,vec2(.86*jtP.x+.51*jtP.y,.51*jtP.x-.86*jtP.y)/2.38).rgb;
    vec3 loam=texture2D(jtSoil,jtP/3.16).rgb;
    float roots=jtWear.b;
    float dirt=smoothstep(.34,.92,roots+jtWear.r*1.15+.85*(jtPatch-.5)+.39*(jtSmall-.5)+.28*(jtCloud(jtP*4.2)-.5));
    float yellow=smoothstep(.22,.74,jtPatch*.58+.42*jtSmall);
    vec3 grass=jtTex*mix(vec3(.59,1.04,.78),vec3(1.38,1.54,1.04),yellow);
    float flecks=smoothstep(.41,.81,jtSmall*.59+.41*jtMid);
    grass=mix(grass,herbs*vec3(.53,.83,.55),.13+flecks*.53+jtWear.r*.35);
    float tufts=jtCloud(jtP*4.65)*.54+jtCloud(jtP*11.83)*.46;
    grass*=.74+.43*jtMid+.45*(jtSmall-.5)+.55*(tufts-.5);
    grass=mix(grass,grass*vec3(1.32,1.14,1.15),smoothstep(.44,.92,tufts*.6+jtSmall*.4));
    jtColor=mix(grass,loam*vec3(.73,.74,.72),min(1.,dirt*.91+roots*.24));
    jtColor*=1.-roots*.39;
  `],
  districtLand:[turf,turfN,.39,'jtPos.xz/3.37',`
    vec3 bank=jtTex*vec3(.87,1.27,.86)*(.71+.61*jtPatch+.26*jtMid);
    float meadow=smoothstep(.009,.075,diffuseColor.g-diffuseColor.r);
    jtColor=mix(diffuseColor.rgb,bank,.93*meadow);
  `],
  woodwalk:[deck,deckN,.73,'vec2(uv.y*1.75,uv.x*1.56)',`
    float edge=min(vMapUv.y,1.-vMapUv.y);
    float underRail=1.-smoothstep(.0,.162,edge);
    float feet=smoothstep(.12,.48,edge);
    jtColor=jtTex*vec3(1.48,1.37,1.28)*(.77+.38*jtPatch+.19*jtMid+.20*feet);
    jtColor=mix(jtColor,vec3(.37,.31,.25),.08*feet);
    jtColor*=mix(vec3(1.),vec3(.54,.62,.54),underRail);
  `],
  paving:[tile,tileN,.61,'(jtPos.y>.055&&jtPos.y<.065)?uv*vec2(1.32,1.3):jtPos.xz/2.35',`
    float path=float(jtSurfCoord.y>.055&&jtSurfCoord.y<.065);
    float kerb=path*(1.-smoothstep(.0,.105,min(vMapUv.y,1.-vMapUv.y)));
    jtColor=jtTex*vec3(1.34,1.43,1.59)*(.77+.40*jtMid+.18*jtPatch);
    jtColor*=1.-kerb*(.24+.39*jtSmall)-.29*jtWear.b;
  `],
  walk:[tar,tarN,.27,'jtPos.xz/3.8',`
    vec3 rubber=diffuseColor.rgb*vec3(.82,.86,.88);
    vec3 gravel=texture2D(jtSoil,jtP/2.13).rgb;
    float edge=min(vMapUv.y,1.-vMapUv.y);
    float wear=(1.-smoothstep(0.,.18,edge))*.42+.20*jtSmall;
    float grit=clamp(dot(jtTex,vec3(2.2,3.9,1.7)),.47,1.87);
    jtColor=mix(rubber*grit,gravel*vec3(1.22,1.13,.97),wear);
    jtColor*=.76+.36*jtMid+.16*jtPatch;
  `],
  paint:[tar,tarN,.23,'jtPos.xz/4.65',`
    float faded=smoothstep(.4,.62,jtSmall*.72+.28*jtPatch);
    float grains=smoothstep(.03,.11,jtTex.g);
    float jtOpacity=.52+.31*grains-.25*faded-.18*jtWear.g;
    vec3 paint=mix(jtTex,diffuseColor.rgb,jtOpacity);
    jtColor=mix(diffuseColor.rgb,paint,1.-smoothstep(.10,.13,abs(jtSurfCoord.y)));
  `],
  road:[tar,tarN,.58,'jtPos.xz/4.65',`
    float strip=jtWear.g;
    float older=smoothstep(.48,.70,strip);
    float seam=smoothstep(.42,.59,strip)*(1.-smoothstep(.61,.70,strip));
    vec3 tar2=texture2D(jtDetail,jtP.yx/vec2(7.27,6.91)+vec2(.19,.73)).rgb;
    vec3 dusty=mix(jtTex,tar2,.65*smoothstep(.26,.73,jtMid));
    jtColor=mix(dusty,diffuseColor.rgb,.29)*vec3(.92,.95,1.);
    jtColor*=(.80+.30*jtPatch+.19*jtSmall);
    jtColor*=1.-.45*strip-.11*older-.16*seam;
  `]
}

const fragment=`
 varying vec3 jtSurfCoord;
 varying vec2 jtDetailUv;
 uniform sampler2D jtDetail, jtWeather;
 uniform float jtSurfaceReady;
 float jtGrain(vec2 p){
   vec3 v=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
   v+=dot(v,v.yzx+23.73);
   return fract((v.x+v.y)*v.z);
 }
 float jtCloud(vec2 p){
   vec2 s=floor(p), f=fract(p);
   f=f*f*(3.-2.*f);
   return mix(mix(jtGrain(s),jtGrain(s+vec2(1.,0.)),f.x),
              mix(jtGrain(s+vec2(0.,1.)),jtGrain(s+1.),f.x),f.y);
 }
`

export function enhanceSurfaces(mats){
 const loader=new T.TextureLoader(),cache=new Map()
 const weather=jtLite?null:weathering(),ready={value:0}
 let pending=0
 function load(url,isNormal=false){
   if(cache.has(url))return cache.get(url)
   pending++
   const t=loader.load(url,()=>{if(--pending===0)ready.value=1})
   if(!isNormal)t.colorSpace=T.SRGBColorSpace
   t.wrapS=t.wrapT=T.RepeatWrapping
   t.anisotropy=isNormal?2:4
   cache.set(url,t)
   return t
 }
 function install(mats,keys){
 for(const key of keys){
   const name=key==='newRoad'||key==='oldAsphalt'?'road':key
   const [url,normal,gain,coords,body]=recipes[name]
   const mat=mats[key]
   if(jtLite){
     // Use colour only. No normal maps, procedural noise or 4MP wear atlas.
     if(!['lawn','woodwalk','road','paving'].includes(name))continue
     const detail=load(url)
     const color={lawn:'jtTex*vec3(.92,1.33,.83)',woodwalk:'jtTex*1.31+vec3(.021,.015,.012)',road:'mix(jtTex,diffuseColor.rgb,.34)',paving:'jtTex*vec3(1.28,1.32,1.47)'}[name]
     mat.customProgramCacheKey=()=> 'jt-lite-'+name
     mat.onBeforeCompile=shader=>{
       Object.assign(shader.uniforms,{jtDetail:{value:detail},jtSurfaceReady:ready})
       shader.vertexShader='varying vec3 jtSurfCoord; varying vec2 jtDetailUv;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
          #include <uv_vertex>
          vec3 jtPos=(modelMatrix*vec4(position,1.)).xyz;
          jtSurfCoord=jtPos;jtDetailUv=${coords};`)
       shader.fragmentShader='varying vec3 jtSurfCoord; varying vec2 jtDetailUv; uniform sampler2D jtDetail; uniform float jtSurfaceReady;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 jtSample=jtDetailUv;
          ${name==='woodwalk'?spanProjection():''}
          float blend=jtSurfaceReady*${detailFade};
          vec3 jtTex=texture2D(jtDetail,jtSample).rgb;
          diffuseColor.rgb=mix(diffuseColor.rgb,${color},blend);`)
     }
     continue
   }
   const uniforms={jtDetail:{value:load(url)},jtWeather:{value:weather},jtSurfaceReady:ready}
   if(name==='lawn'||name==='walk')uniforms.jtSoil={value:load(soil)}
   if(name==='lawn')uniforms.jtHerbs={value:load(verge)}
   mat.normalMap=load(normal,true)
   mat.normalScale.setScalar(gain)
   mat.customProgramCacheKey=()=> 'jt-surface-'+name
   mat.onBeforeCompile=shader=>{
     Object.assign(shader.uniforms,uniforms)
     shader.vertexShader='varying vec3 jtSurfCoord; varying vec2 jtDetailUv;\n'+shader.vertexShader.replace(
       '#include <uv_vertex>',`#include <uv_vertex>
       vec3 jtPos=(modelMatrix*vec4(position,1.)).xyz;
       jtSurfCoord=jtPos;
       jtDetailUv=${coords};
       vNormalMapUv=jtDetailUv;`)
     shader.fragmentShader=fragment+'uniform sampler2D jtHerbs,jtSoil;\n'+shader.fragmentShader
       .replace('#include <color_fragment>',`#include <color_fragment>
          vec2 jtP=jtSurfCoord.xz;
          vec2 jtSample=jtDetailUv;
          ${name==='woodwalk'?spanProjection():''}
          float jtWeightHere=jtSurfaceReady*${detailFade};
          if(jtWeightHere>0.){
            vec3 jtWear=texture2D(jtWeather,cityUV(jtP)).rgb;
            float jtLarge=jtCloud(jtP*.046);
            float jtMid=jtCloud(jtP*.183);
            float jtSmall=jtCloud(jtP*.726);
            float jtPatch=jtLarge*.53+jtMid*.34+jtSmall*.13;
            vec3 jtTex=texture2D(jtDetail,jtSample).rgb;
            vec3 jtColor;
            ${body}
            diffuseColor.rgb=mix(diffuseColor.rgb,jtColor,jtWeightHere);
          }`)
       .replace('#include <normal_fragment_maps>',`
          if(jtWeightHere>0.){
            vec3 jtMapN=texture2D(normalMap,jtSample).xyz*2.-1.;
            jtMapN.xy*=normalScale*jtWeightHere;
            normal=normalize(tbn*jtMapN);
          }`)
   }
 }
 }
 install(mats,Object.keys(recipes))
 return local=>install(local,Object.keys(local).filter(k=>k==='newRoad'||k==='oldAsphalt'))
}
