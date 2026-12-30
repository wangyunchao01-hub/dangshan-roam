// Normal builds cover all areas. --jiatai or ?jt=1 retains the local pilot.
// Outside the browser importers also run in the geometry and route tests.
const params=new URLSearchParams(globalThis.location?.search||'')
export const cityWide=typeof __CITY_EDITION__!=='undefined'&&__CITY_EDITION__&&!params.has('jt')
export const jtPreview=cityWide||(typeof __JT_PREVIEW__!=='undefined'&&__JT_PREVIEW__)||params.has('jt')
export const jtLite=params.get('quality')==='lite'||(!params.has('quality')&&(globalThis.navigator?.maxTouchPoints||0)>0)
export function jtWeight(x,z){
 if(cityWide)return 1
 const f=Math.max(0,Math.min(1,(305-Math.hypot(x-160,z+490))/85))
 return f*f*(3-2*f)
}
