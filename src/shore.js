import park from './parks.json' with {type:'json'}

// Follow the rendered polylines, including the north bridge's island landing.
const trail=i=>park.paths[i][1]
const west=trail(9),island=trail(7),north=trail(8),bank=trail(6)
const spur=trail(63)
const same=([x,z],[u,v])=>x===u&&z===v
const landing=island.findIndex(p=>same(p,spur.at(-1)))
const pier=bank.findIndex(p=>same(p,west[0]))
export const circuit=[...west,...spur.slice(1),...island.slice(landing+1,-1),
 [156.9152429554,-514.1360106501],north[0],...bank.slice(pier,-1).reverse()]
export const loop=['嘉泰广场','两桥步行环线',null,circuit]
export const walkSites=[...park.connections,loop]

// Keep the player's parked car clear of the selected walking line.
const parking=[[-716,127.55],[136,-572],[150,-611],[67.6,-440],[-1145,254.1],
 [-289.868,-552.613],[42,-414],[-1248,740.226],[-340.78,800.8],[67.6,-445]]
export function enterTrail(s,link,jump,walk){
 const [a,b]=link[3]
 jump(...parking[walkSites.indexOf(link)])
 walk()
 s.x=a[0];s.z=a[1]
 s.a=s.cam=Math.atan2(b[1]-a[1],b[0]-a[0])
}
