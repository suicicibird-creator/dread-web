// Sample Terrarium at pixel centres. Bounded Hermite tangents round off
// quantisation steps without inventing peaks above or below the DEM.
const slope=(a,b)=>a*b<=0?0:2*a*b/(a+b)
function hermite(a,b,c,d,t){
 const s=1-t
 return b+(c-b)*t*t*(3-2*t)+s*t*(s*slope(b-a,c-b)-t*slope(c-b,d-c))
}
export function elevation(tiles,u,v){
 const i=Math.floor(u/4),j=Math.floor(v/4),main=tiles.get(i+'/'+j)
 if(!main)return null
 const x=(u-4*i)*64-.5,y=(v-4*j)*64-.5,k=Math.floor(x),l=Math.floor(y)
 const lookup=(r,q)=>{
  if(r>=0&&q>=0&&r<256&&q<256)return main[r+256*q]
  const tile=tiles.get((i+(r>>8))+'/'+(j+(q>>8)))
  return tile?tile[(r&255)+256*(q&255)]:main[Math.min(255,Math.max(0,r))+Math.min(255,Math.max(0,q))*256]
 }
 const row=q=>hermite(lookup(k-1,q),lookup(k,q),lookup(k+1,q),lookup(k+2,q),x-k)
 return hermite(row(l-1),row(l),row(l+1),row(l+2),y-l)
}
// Bucket street segments so the verge and planting tests stay local.
export function clearance(roads){
 const cells=new Map(),cell=x=>Math.floor(x/16)
 for(const r of roads){
  const u=r.x+r.dx*r.len,v=r.z+r.dz*r.len,d=r.w/2+9
  for(let i=cell(Math.min(r.x,u)-d);i<=cell(Math.max(r.x,u)+d);i++)
  for(let j=cell(Math.min(r.z,v)-d);j<=cell(Math.max(r.z,v)+d);j++){
   const key=i+':'+j
   if(!cells.has(key))cells.set(key,[])
   cells.get(key).push(r)
  }
 }
 return (x,z)=>{
  let min=10
  const list=cells.get(cell(x)+':'+cell(z))
  if(list)for(const r of list){
   const a=x-r.x,b=z-r.z,t=Math.max(0,Math.min(r.len,a*r.dx+b*r.dz))
   min=Math.min(min,Math.sqrt((a-t*r.dx)**2+(b-t*r.dz)**2)-r.w*.5)
  }
  return min
 }
}
export function landGrid(player,Y,gap,snow){
 const p=[],ix=[],axis=[0]
 for(let x=0;x<468;){x+=x<96?2:x<216?5:12;axis.push(x);axis.unshift(-x)}
 const n=axis.length,cx=Math.round(player.x/2)*2,cz=Math.round(player.z/2)*2
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=cx+axis[i],z=cz+axis[j],k=j*n+i
  const d=gap(x,z),fade=Math.max(0,Math.min(1,(d-1.6)/4))
  const rough=.045*Math.sin(x*1.28+z*.7)+.09*Math.cos(z*.44-x*.28)
  const detail=Math.max(0,Math.min(1,(125-Math.max(Math.abs(axis[i]),Math.abs(axis[j])))/30))
  const offset=-.12-(1-detail)*.34+detail*fade*((snow?.27:.14)+rough)
  p.push(x,Y(x,z)+offset,z)
  if(i&&j)ix.push(k-n-1,k-1,k,k-n-1,k,k-n)
 }
 return {p,ix}
}
