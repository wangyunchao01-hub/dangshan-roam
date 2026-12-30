import * as THREE from 'three';

// S9T 21" 星辉锻铣轮毂 · 黑曜套件. Local +X faces outboard.
// Dimensions below are millimetres, the resulting wheel is in metres.
// 255/40 R21 = 266.7 mm bead radius + 102 mm sidewall.
export function wheelGeometry(batch, env = null) {
  const b = batch(), tau = 2 * Math.PI;
  const v = (x,y,z) => new THREE.Vector3(x*.001,y*.001,z*.001);
  const polar = (x,r,a) => v(x,r*Math.cos(a),r*Math.sin(a));
  const rubber = new THREE.MeshPhongMaterial({
    vertexColors:true, specular:0x141519, shininess:18
  });
  const alloy = new THREE.MeshPhongMaterial({
    vertexColors:true, specular:0x53575d, shininess:94,
    envMap:env, combine:THREE.AddOperation, reflectivity:.052
  });
  // Travel from the inboard flange, over the tread, towards the centre cap.
  // Keep continuous normals on curves, hard edges between separate passes.
  function turn(profile, mat, color, segments=50) {
    b.skin(profile.map(([x,r]) => Array.from({length:segments+1},
      (_,j) => polar(x,r,j*tau/segments))),mat,color);
  }
  const tyre=0x1b1c20, seam=0x101115, black=0x090a0d;
  turn([[-112,268],[-127.5,307],[-124,333],[-114,356],[-102,365],[-90,367.6],[-74,368]],
    rubber,tyre);
  // The four circumferential channels are recessed so they also read edge-on.
  const crown = x => 368.7 - .7*(x/74)**2;
  const grooves=[-68,-23,23,68];
  grooves.forEach((x,i)=>{
    turn([[x-6,crown(x-6)],[x-3,361],[x+3,361],[x+6,crown(x+6)]],rubber,seam);
    if(i<3){
      const next=grooves[i+1];
      turn([[x+6,crown(x+6)],[(x+next)/2,crown((x+next)/2)],[next-6,crown(next-6)]],rubber,tyre);
    }
  });
  turn([[74,368],[90,367.6],[102,365],[114,356],[123,338],[126,331],
    [126,310],[125,305],[123,295]],rubber,tyre);
  turn([[123,295],[125,293],[125,289],[119,284],[115,268]],rubber,0x121317);
  // Staggered cuts across each rounded shoulder.
  for(let i=0;i<50;i++) for(const sign of [-1,1]) {
    const a=tau*(i+(sign<0?.5:0))/50;
    const rows=[[80,368.4,0],[102,365.8,.021],[114.7,356,.046]].map(([x,r,k])=>
      [polar(sign*x,r,a+k),polar(sign*x,r,a+k+.009)]);
    b.skin(rows,rubber,seam,sign<0);
  }

  // Low-contrast moulded bead lines and size code. These use the same
  // material as the casing and need no texture or extra draw call.
  turn([[122.8,340],[124.5,337],[123,336]],rubber,0x121317);
  turn([[125.6,305],[126.5,303],[123.8,300]],rubber,0x14151a);
  const glyphs={
    '2':[[0,2,1,2,1,1,0,1,0,0,1,0]],
    '5':[[1,2,0,2,0,1,1,1,1,0,0,0]],
    '/':[[0,0,1,2]],
    '4':[[.25,2,0,.72,1,.72],[.8,1.35,.8,0]],
    '0':[[0,0,0,2,1,2,1,0,0,0]],
    'R':[[0,0,0,2,1,2,1,1,0,1],[.3,1,1,0]],
    '1':[[0,1.75,.55,2,.55,0]]
  };
  for(const [i,char] of [...'255/40 R21'].entries()){
    for(const path of glyphs[char] || []){
      for(let n=2;n<path.length;n+=2){
        const [x,y,u,w]=path.slice(n-2,n+2), a=Math.atan2(w-y,u-x);
        const stroke=(q,h,s)=>{
          const r=312+8.5*(h+.15*s*Math.cos(a));
          const depth=127.5;
          return polar(depth,r,.23-(i*15+9*(q-.15*s*Math.sin(a)))/321);
        };
        b.skin([[stroke(x,y,1),stroke(x,y,-1)],[stroke(u,w,1),stroke(u,w,-1)]],rubber,0x303137);
      }
    }
  }
  for(const start of [.28,-.47,Math.PI-.31,Math.PI+.11]){
    for(let i=0;i<10;i++){
      const a=start+.019*i;
      b.skin([[127.5,313,0],[127.5,322,.012],[126.8,332,.027]].map(([x,r,k])=>
        [polar(x,r,a+k),polar(x,r,a+k+.01)]),rubber,0x111216,true);
    }
  }

  // Inner barrel, turned outer lip and the brake rotor. The stationary caliper
  // mounts separately between the disc face at x=34 and the backs of the spokes.
  turn([[101,265],[78,247],[-104,247],[-112,256],[-112,268]],rubber,0x121318);
  turn([[115,268],[121,282],[121,273],[118,268],[101,265]],alloy,0x1c1e24);
  turn([[121.4,278],[121.4,280]],alloy,0x47494e);
  turn([[121,282],[122,284],[121,287],[118,288],[115,268]],alloy,black);
  turn([[-20,.01],[-20,103],[7,113],[7,188],[12,190],[33,190]],rubber,0x292a2e,36);
  turn([[33,190],[34,187],[34,116],[32,111]],rubber,0x434444,48);
  for(const r of [117,143,169,185])turn([[34.1,r],[34.1,r+1.4]],rubber,0x303134,48);
  // Drilled holes follow the disc rather than the fixed caliper.
  for(let i=0;i<30;i++)for(const r of [154,176]){
    const a=i*tau/30+r*.002;
    b.skin([[-2.2,0],[0,2.3],[2.2,0]].map(([y,w])=>
      [polar(34.3,r+y,a-w/r),polar(34.3,r+y,a+w/r)]),rubber,seam);
  }
  turn([[32,111],[43,103],[47,97],[47,57]],rubber,0x2e3136,36);

  // 25 separate tapered blades. Their rounded feet widen into the lip,
  // leaving real openings and a clear line of sight through to the brakes.
  const spokes=25, pitch=tau/spokes;
  // [radius, front x, half-width measured along the arc, back x]
  const section=[[75,104,9.4,74],[87,110,5.5,76],[158,120,7.1,82],
    [232,122,9.3,87],[256,121,12,92],[265,120,17,95],[272,119,28,101]];
  for(let j=0;j<spokes;j++){
    const a=(j+.5)*pitch;
    const rows=section.map(([r,x,w,back])=>{
      // Sweep each forged blade towards the rolled lip.
      const sweep=.106*Math.sin((r-75)*.0107);
      const p=(depth,t)=>polar(depth,r,a+sweep+t/r);
      return [p(back,-w-1.5),p(x-4,-w),p(x-1,-w+2.7),p(x,-.36*w),
        p(x-1,w-1.4),p(x-4,w),p(back,w+1.5)];
    });
    b.skin(rows.map(row=>row.slice(1,3)),alloy,0x67696c,true);
    b.skin(rows.map(row=>row.slice(2,6)),alloy,0x1d1f22,true);
    b.skin(rows.map(row=>[row[5],row[6],row[0],row[1]]),alloy,black,true);
  }

  // Dished black centre cover with a recessed, polished octagonal crest.
  turn([[47,57],[72,74],[102,78],[105,76],[104,72]],alloy,0x17191c);
  turn([[104,72],[99,67],[95,51],[96,43],[98,40]],alloy,0x1e2027,40);
  turn([[98,40],[101,39],[102,37]],alloy,0x51555e,32);
  turn([[102,37],[103,35],[105,.01]],alloy,black,32);
  for(const sign of [-1,1]){
    const outline=[[29,0],[16,11],[10,13],[-10,13],[-16,11],[-29,0]];
    b.skin(outline.map(([y,z]) => [v(105,y,sign*z),v(106,.88*y,sign*.84*z)]),
      alloy,0xc4cbd2,sign>0);
    for(const direction of [-1,1]) {
      b.skin([[v(106,24*direction,0),v(106,3*direction,sign*1.8)],
        [v(106,2*direction,sign*9),v(106,0,0)]],
        alloy,direction>0?0xb8bdc5:0x818997,sign*direction>0);
    }
  }
  for(let i=0;i<5;i++){
    const a=tau*i/5;
    const hole=(d,r)=>Array.from({length:9},(_,j)=>polar(d,57+r*Math.cos(j*tau/8),a+r/57*Math.sin(j*tau/8)));
    b.skin([hole(100,10),hole(99,8),hole(99,0)],alloy,black,true);
    b.skin([hole(100,6),hole(101,5),hole(101,0)],alloy,0x353639,true);
  }
  // A single dark valve with a machined collar in one of the open slots.
  b.box([.101,.253,0],[.012,.026,.011],rubber,black);
  b.box([.101,.245,0],[.013,.004,.012],alloy,0x55575c);

  const wheel=new THREE.Group();
  wheel.name='21 英寸黑曜星辉锻铣轮毂 · 255/40 R21';
  b.finish(wheel);
  return wheel;
}
