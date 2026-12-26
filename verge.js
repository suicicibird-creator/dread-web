import {lit,flat,texture,mesh,geo,rand,panel,box} from './mesh.js'
const bark=lit(0x342c28,0,.91,{side:2})
const sprays=[0,1,2].map(k=>lit(0xadb696,.01,.89,{side:2,alphaTest:.39,map:texture(256,256,c=>{
 const stem=(x,y,r,a,n)=>{
  let u=x+Math.sin(a)*r,v=y-Math.cos(a)*r
  c.strokeStyle=k===2?'#605754':'#403a29';c.lineWidth=.6+n*.51;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  if(n>0)for(let s of [-1,0,1])stem(u,v,r*(.5+.25*Math.random()),a*.73+s*(.41+Math.random()*.69),n-1)
  if(k!==2&&n<3)for(let j=0;j<20;j++){
    const bright=.4+Math.random()*.7+.38*(1-v/256)
    c.fillStyle='rgb('+[k?61:42,k?72:62,k?32:47].map(a=>Math.round(a*bright)).join(',')+')'
    c.beginPath();c.ellipse(u+30*Math.random()-15,v+30*Math.random()-15,2+Math.random()*5,1+Math.random()*3,Math.random()*3,0,7);c.fill()
  }
 }
 for(let a of [-.65,-.12,.52])stem(128,255,67,a,4)
})}))
export function sapling(g,x,y,z,h,snow=false){
 let P=[],I=[],uv=[],p=[],ix=[],k=x*79+z,random=()=>rand(k+=1.638)
 const limb=(u,b,v,X,B,Z,r,R)=>{
 let i=p.length/3
 for(let j=0;j<=5;j++){
 const a=j*1.256637,c=Math.cos(a),s=Math.sin(a)
 p.push(u+r*c,b,v+r*s,X+R*c,B,Z+R*s)
 if(j){let l=i+j*2;ix.push(l-2,l-1,l,l,l-1,l+1)}
 }
 }
 const foliage=snow?2:random()>.74?1:0
 const lean=(random()-.5)*h*.086
 limb(x,y,z,x+lean,y+h*.68,z,h*.018,h*.004)
 const width=h*(.12+random()*.19)
 for(let j=0;j<14;j++){
 const a=2.4*j+random()*.74,b=h*(.24+j*.032),spread=width*(.36+.65*Math.sin((j+2)*.195))
 let tx=x+lean+spread*Math.sin(a),tz=z+spread*Math.cos(a),ty=y+b+h*.125
 limb(x+lean*b/(h*.68),y+b,z,tx,ty,tz,.009*h,.002*h)
 for(let q=0;q<3;q++){
 let r=a+q*2.0914,w=width*(.46+.47*random()),dh=h*(.177+random()*.186)
 let dx=w*Math.sin(r),dz=w*Math.cos(r),u=tx-dz*.53,v=tz+dx*.53,j=P.length/3
 P.push(tx-dx,ty-.09,tz-dz,tx+dx,ty-.09,tz+dz,u+dx,ty+dh,v+dz,u-dx,ty+dh,v-dz)
 uv.push(0,0,1,0,1,1,0,1);I.push(j,j+1,j+2,j,j+2,j+3)
 }
 }
 mesh(g,geo(P,uv,I),sprays[foliage]);mesh(g,geo(p,null,ix),bark)
}
const weeds=lit(0x656941,0,.87,{side:2,alphaTest:.32,map:texture(512,80,c=>{
 for(let j=0;j<2100;j++){
 const x=Math.random()*512,h=7+Math.pow(Math.random(),3)*64
 c.strokeStyle=Math.random()>.5?'#bbc79b':'#9a934c';c.lineWidth=Math.random()*3.5
 c.beginPath();c.moveTo(x,80);c.quadraticCurveTo(x,80-h*.74,x+Math.random()*25-12,80-h);c.stroke()
 }
})})
export function tufts(g,x,y,z,dx,dz,b){
 const w=.38+rand(x)*.25
 panel(g,weeds,[[x,y,z],[x+dx,b,z+dz],[x+dx,b+w,z+dz],[x,y+w,z]])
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
