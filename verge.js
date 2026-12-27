import {lit,flat,texture,mesh,geo,rand,panel,box} from './mesh.js'
const T=THREE
function barkMap(channel){
 const m=new T.TextureLoader().load('./bark_brown_02_'+channel+'.jpg')
 m.wrapS=m.wrapT=T.RepeatWrapping
 if(channel==='Diffuse')m.colorSpace=T.SRGBColorSpace
 return m
}
const bark=lit(0xb7a694,0,.91,{side:2,map:barkMap('Diffuse'),normalMap:barkMap('nor_gl')})
const birch=lit(0xceccc8,0,.84,{side:2,map:texture(256,512,c=>{
 c.fillStyle='#eee3d7';c.fillRect(0,0,256,512)
 for(let i=0;i<470;i++){
  c.fillStyle=i%8?'#76695770':'#211f20'
  c.fillRect(rand(i)*256,rand(i+41)*512,rand(i+9)*44,1+rand(i+12)*7)
 }
})})
birch.map.wrapT=T.RepeatWrapping
const sprays=[0,1,2].map(k=>lit(0xd4ddbb,.01,.89,{side:2,alphaTest:.39,map:texture(256,256,c=>{
 const stem=(x,y,r,a,n)=>{
  let u=x+Math.sin(a)*r,v=y-Math.cos(a)*r
  c.strokeStyle=k===2?'#605754':'#403a29';c.lineWidth=.6+n*.51;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  if(n>0)for(let s of [-1,0,1])stem(u,v,r*(.5+.25*Math.random()),a*.73+s*(.41+Math.random()*.69),n-1)
  if(k!==2&&n<3)for(let j=0;j<20;j++){
    const bright=.4+Math.random()*.7+.38*(1-v/256)
    c.fillStyle='rgb('+[k?99:67,k?113:95,k?40:43].map(a=>Math.round(a*bright)).join(',')+')'
    c.beginPath();c.ellipse(u+30*Math.random()-15,v+30*Math.random()-15,2+Math.random()*5,1+Math.random()*3,Math.random()*3,0,7);c.fill()
  }
 }
 for(let a of [-.65,-.12,.52])stem(128,255,61,a,4)
 // Fade the edge of each branch spray so the supporting plane stays invisible.
 c.globalCompositeOperation='destination-in'
 const mask=c.createRadialGradient(128,129,75,128,129,124)
 mask.addColorStop(0,'white');mask.addColorStop(1,'#ffffff00')
 c.fillStyle=mask;c.fillRect(0,0,256,256)
})}))
export function sapling(g,x,y,z,h,snow=false){
 let P=[],I=[],uv=[],p=[],ix=[],buv=[],k=x*79+z,random=()=>rand(k+=1.638)
 const limb=(u,b,v,X,B,Z,r,R)=>{
 let i=p.length/3
 for(let j=0;j<=5;j++){
 const a=j*1.256637,c=Math.cos(a),s=Math.sin(a)
 p.push(u+r*c,b,v+r*s,X+R*c,B,Z+R*s);buv.push(j/5,0,j/5,Math.abs(B-b)*.62)
 if(j){let l=i+j*2;ix.push(l-2,l-1,l,l,l-1,l+1)}
 }
 }
 const foliage=snow?2:random()>.74?1:0
 const lean=(random()-.5)*h*.086
 limb(x,y,z,x+lean,y+h*.68,z,h*.014,h*.003)
 const width=h*(.12+random()*.19)
 for(let j=0;j<17;j++){
 const a=2.4*j+random()*.74,b=h*(.24+j*.026),spread=width*(.36+.65*Math.sin((j+2)*.172))
 let tx=x+lean+spread*Math.sin(a),tz=z+spread*Math.cos(a),ty=y+b+h*.125
 limb(x+lean*b/(h*.68),y+b,z,tx,ty,tz,.005*h,.0013*h)
 for(let q=0;q<3;q++){
 let r=a+q*2.0914,w=width*(.46+.47*random()),dh=h*(.177+random()*.186)
 let dx=w*Math.sin(r),dz=w*Math.cos(r),u=tx-dz*.53,v=tz+dx*.53,j=P.length/3
 P.push(tx-dx,ty-.09,tz-dz,tx+dx,ty-.09,tz+dz,u+dx,ty+dh,v+dz,u-dx,ty+dh,v-dz)
 uv.push(0,0,1,0,1,1,0,1);I.push(j,j+1,j+2,j,j+2,j+3)
 }
 }
 mesh(g,geo(P,uv,I),sprays[foliage]);mesh(g,geo(p,buv,ix),h>6&&rand(x+z)>.65?birch:bark)
}
// Crossed tufts, darker at the roots and sparse at their upper edge.
const bladeMaps=[0,1,2].map(n=>lit(0xc8cdab,0,.91,{side:2,alphaTest:.32,map:texture(384,160,c=>{
 let k=366*n,random=()=>rand(k+=1.346)
 for(let i=0;i<395;i++){
  const x=random()*384,h=(.06+random()**2*.91)*150*Math.sin(x/384*Math.PI)**.56,dx=(random()-.42)*69
  const gradient=c.createLinearGradient(0,160,0,160-h)
  gradient.addColorStop(0,'#444a24')
  gradient.addColorStop(1,['#96b64b','#a8a247','#7aa14d'][n])
  c.fillStyle=gradient;c.beginPath();c.moveTo(x,160)
  c.quadraticCurveTo(x+.13*dx,160-h*.71,x+dx,160-h)
  c.quadraticCurveTo(x+4+.13*dx,160-h*.69,x+2+random()*5,160)
  c.fill()
  if(n===1&&h>112){c.fillStyle='#d5bc83';c.fillRect(x+dx,160-h,2,9)}
 }
})}))
const conifer=[false,true].map(snow=>lit(0xbcc9c1,0,.94,{side:2,alphaTest:.28,map:texture(256,256,c=>{
 for(let i=0;i<82;i++){
  const u=rand(i)*222+17,y=42+rand(i+30)*174
  c.strokeStyle=snow&&i%3?'#d8dee8':i%2?'#325942':'#486950'
  c.lineWidth=1.5
  c.beginPath();c.moveTo(128,244);c.lineTo(u,y)
  for(let j=0;j<35;j++){
   const k=j/35,x=128+(u-128)*k,v=244+(y-244)*k
   c.moveTo(x,v);c.lineTo(x+(j%2?1:-1)*15,v-19)
  }
  c.stroke()
 }
})}))
export function spruce(g,x,y,z,h,snow){
 const p=[],uv=[],ix=[]
 for(let j=0;j<43;j++){
  const a=j*2.39,b=j/43,w=(1-b*.84)*h*.21,dy=y+h*(.081+.808*b)
  const X=Math.cos(a)*w,Z=Math.sin(a)*w,i=p.length/3
  p.push(x+.28*X,dy+.09*h,z+.28*Z,x-.28*X,dy+.09*h,z-.28*Z,
    x-.73*X+Z,dy+h*(.09*b-.032),z-.73*Z-X,x+.73*X+Z,dy+h*(.09*b-.032),z+.73*Z-X)
  uv.push(0,0,1,0,1,1,0,1);ix.push(i,i+1,i+2,i,i+2,i+3)
 }
 mesh(g,geo(p,uv,ix),conifer[+snow]);box(g,bark,x,y+h*.34,z,.15,h*.68,.15)
}
export function plantBeds(g,player,Y,gap,blocked,snow){
 const bins=bladeMaps.map(()=>({p:[],uv:[],ix:[]}))
 const X=Math.round(player.x),Z=Math.round(player.z)
 for(let a=X-126;a<=X+126;a++)for(let b=Z-126;b<=Z+126;b++){
  const d=(X-a)**2+(Z-b)**2
  if(d>15876)continue
  let k=a*17.331+b*1.72,random=()=>rand(k+=.927)
  if(d>4600&&random()>.115)continue
  const x=a+random(),z=b+random(),edge=gap(x,z)
  if(edge<.53||blocked(x,z))continue
  const y=Y(x,z)
  if(d>320&&edge>2.8&&random()<.009){
   const h=3+random()*8
   if(random()>.64)spruce(g,x,y-.29,z,h,snow)
   else sapling(g,x,y-.28,z,h,snow)
  }else if(d<6600&&edge>1.3&&random()<.021){
   for(let j=0;j<2;j++)sapling(g,x+j*.71,y-.21,z,1.05+random()*1.34,snow)
  }
  if(snow||d>4600)continue
  const lush=.5+.24*Math.sin(x*.74+z*.37)+.19*Math.sin(x*.31-z*.64)
  if(random()>lush+.19)continue
  const bin=bins[Math.floor(random()*3)],w=.29+random()*.38,h=.235+lush*.212+random()*.141
  const base=y-.128+(edge>4?.06:0)
  for(let j=0;j<2;j++){
   const t=k+j*1.57,dx=w*Math.cos(t),dz=w*Math.sin(t),i=bin.p.length/3
   bin.p.push(x-dx,base,z-dz,x+dx,base,z+dz,x+dx+.075,base+h,z+dz,x-dx+.075,base+h,z-dz)
   bin.uv.push(0,0,1,0,1,1,0,1);bin.ix.push(i,i+1,i+2,i,i+2,i+3)
  }
 }
 bins.forEach(({p,uv,ix},i)=>{if(ix.length)mesh(g,geo(p,uv,ix),bladeMaps[i])})
}
const crossing=flat(0xc8d7e5,{side:2,map:texture(256,256,c=>{
 c.fillStyle='#b9cc39';c.fillRect(0,0,256,256);c.fillStyle='#fff';c.fillRect(27,27,202,202);c.fillStyle='#1651a6';c.fillRect(31,31,194,194)
 c.fillStyle='#fff';c.beginPath();c.moveTo(128,40);c.lineTo(216,210);c.lineTo(40,210);c.fill()
 c.fillStyle='#101216';c.beginPath();c.arc(138,102,12,0,7);c.fill();c.strokeStyle='#101216';c.lineWidth=11
 for(let l of [[133,118,121,147,96,185],[120,143,141,158,148,183],[127,120,112,132,95,137],[133,121,151,131,153,148]]){
 c.beginPath();c.moveTo(...l.slice(0,2));c.lineTo(...l.slice(2,4));c.lineTo(...l.slice(4));c.stroke()}
 for(let j=0;j<5;j++)c.fillRect(67+j*26,191,17,9)
})})
const pole=lit(0x868884,.4,.5)
export function crossSign(g,x,y,z,dx,dz){
 box(g,pole,x,y+1.68,z,.068,3.54,.068)
 panel(g,crossing,[[x-dz*.52,y+2.35,z+dx*.52],[x+dz*.52,y+2.35,z-dx*.52],[x+dz*.52,y+3.39,z-dx*.52],[x-dz*.52,y+3.39,z+dx*.52]])
}
