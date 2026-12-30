import {flower} from './landmark-plan.js'
import {cycle} from './fountain-plan.js'
// Only an explicit sound action starts the audio. Use the same playback
// time for the choreography so audio stays in step on slow mobile frames.
let phase=0,lastTick=0,lastAudio=-1,start=0,context=null,buffer=null,source=null,volume,loading=false
export function showTime(t){
 // Missing audio hardware or an interrupted context must not stop the jets.
 const sample=source&&context.state==='running'?context.currentTime:-1
 if(sample>=0&&sample!==lastAudio)phase=(sample-start+cycle)%cycle
 else phase=(phase+Math.max(0,t-lastTick))%cycle
 lastTick=t;lastAudio=sample
 return phase
}
export function mixFountain(ctx,track,s){
 const {x,z}=s.free?s.orbit:s
 const distance=Math.hypot(x-flower[0],z-flower[1])
 const weight=Math.max(0,Math.min(1,(275-distance)/130))
 const live=weight>0&&s.sound&&!s.pause&&!document.hidden&&(!s.free||s.orbit.distance<480)
 s.fountainSound=!!(live&&source&&ctx.state==='running')
 if(!live){
  if(source){
   volume.gain.setTargetAtTime(0,ctx.currentTime,.046)
   source.stop(ctx.currentTime+.26);source=null
  }
  return
 }
 if(!buffer&&!loading){
  loading=true
  ctx.decodeAudioData(track.slice().buffer).then(data=>{buffer=data}).catch(e=>console.warn('喷泉音乐解码失败',e))
 }
 if(!buffer)return
 if(!source){
  context=ctx;volume=ctx.createGain();volume.gain.value=0
  source=ctx.createBufferSource();source.buffer=buffer;source.loop=true
  const output=volume
  source.onended=()=>output.disconnect()
  source.loopEnd=cycle;source.connect(volume);volume.connect(ctx.destination)
  start=ctx.currentTime-phase;source.start(0,phase)
 }
 volume.gain.setTargetAtTime(.56*weight,ctx.currentTime,.12)
}
