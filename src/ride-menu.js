// Side elevations kept in SVG for an immediate, resolution-independent picker.
const circle=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>'
const tyres=(x,y,r)=>[x,y].map(p=>circle(p,52,r)+circle(p,52,r*.46)).join('')
const rides=[
 ['car','汽车','城市驾驶',tyres(32,107,10)+'<path d="M21 53H8L6 44l4-15 9-3 51-2q14 1 28 12l20 4 11 6v7h-11M43 53h53M23 27l1 9 68 2-15-10M53 26l-1 11M9 38h9M115 43l11 3"/>'],
 ['bike','自行车','城市骑行',tyres(34,104,18)+'<path d="M34 52l21-23 10 23H34m31 0 28-24-37 2m48 22L90 20h9m-45 8-4-8m-7 0h15m6 26 1 6 3 7h5"/>'],
 ['moto','摩托车','街道骑行',tyres(30,108,13)+'<path d="M30 52l35-5-18-17-29-4 14 9 19 1m-5 4 13 15h20l12-21-15-6q-9-2-18 6l-12-1M108 52 88 20H76m16 6 10-1 4 8H96M25 44l27 9"/>'],
 ['speedboat','快艇','北关下水','<path d="M11 40q62 1 117-9l-20 16q-11 7-22 7H25zM56 39l-7-14h18l25 11M14 42l-6-4-3 9 11 4m6-5 85-4M6 60q13-4 27 0t27 0 27 0 27 0"/>'],
 ['launch','游船','低速观景','<path d="M10 41h111l-10 12H20zM26 41V27h21v14m35 0V23l12 6v12M15 34h107m-12 0v7m-51 0v-7M5 61q13-4 27 0t27 0 27 0 27 0"/>']
]
export function rideMenu(choose){
 const list=document.getElementById('rides')
 for(const [i,[id,name,tag,svg]] of rides.entries()){
  const b=document.createElement('button')
  b.dataset.ride=id
  b.innerHTML='<small>0'+(i+1)+'</small><svg viewBox="0 0 136 80" aria-hidden="true">'+svg+'</svg><b>'+name+'</b><span>'+tag+'</span>'
  b.onclick=()=>choose(id)
  list.append(b)
 }
}
