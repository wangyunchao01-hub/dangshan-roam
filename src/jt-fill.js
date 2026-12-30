// One scene-wide light atlas so skinned figures and instanced plants crossing
// a pool of light receive the same local colour as the surface below them.
import {atlasUV} from './city-atlas.js'
export const jtFill={jtPools:{value:null},jtLightK:{value:0}}
export function underLamps(shader){
 Object.assign(shader.uniforms,jtFill)
 shader.vertexShader='varying vec3 lampPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   vec4 jtLampVertex=vec4(transformed,1.);
   #ifdef USE_INSTANCING
    jtLampVertex=instanceMatrix*jtLampVertex;
   #endif
   lampPoint=(modelMatrix*jtLampVertex).xyz;
 `)
 shader.fragmentShader=atlasUV+'varying vec3 lampPoint; uniform sampler2D jtPools;uniform float jtLightK;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  if (jtLightK>.01){
   vec2 flux=texture2D(jtPools,cityUV(lampPoint.xz)).rg;
   vec3 warm=vec3(1.23,.72,.29)*flux.r*(1.-smoothstep(2.,5.7,lampPoint.y));
   warm+=vec3(1.1,.8,.53)*flux.g*(1.-smoothstep(5.,10.1,lampPoint.y));
   outgoingLight+=jtLightK*warm*(diffuseColor.rgb+vec3(.006))*(.51+.20*normal.y);
  }
  #include <opaque_fragment>`)
}
