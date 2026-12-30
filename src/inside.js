export function inside(x,z,p){
 let ok=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [u,v]=p[i],[a,b]=p[j]
  if((v>z)!==(b>z)&&x<(a-u)*(z-v)/(b-v)+u)ok=!ok
 }
 return ok
}
