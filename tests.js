import assert from 'node:assert/strict'
import {step,reset} from './drive.js'
import {PowerUnit,powerBank} from './sonic-power.js'
import {near} from './math.js'
const road={x:0,z:-100,dx:0,dz:1,len:900,w:10,kind:'primary'}
assert.equal(near(2,10,road).d,2)
const level={roads:[road],height:()=>0,houses:[],areas:[]}
function test(hz,weather,secs=10){
 const a={},car={damage:0,length:100,type:0,drive:0,fuel:52},opt={force:75,weather,money:0},snd={tick(){}}
 reset(a,{x:0,z:0,angle:0})
 function run(keys){
  const n=Math.ceil(120/hz)
  for(let i=0;i<n;i++)step(a,1/hz/n,keys,level,opt,car,snd)
 }
 for(let i=0;i<secs*hz;i++)run({KeyW:true})
 let speed=a.v*3.6,dist=a.z,gear=a.gear
 for(let i=0;i<hz*25&&a.v>.1;i++)run({KeyS:true})
 assert(a.v<=.1)
 return {hz,weather,speed,dist,gear,brake:a.z-dist}
}
let d=test(60,2),b=test(30,2),rain=test(60,0),snow=test(60,1)
console.table([b,d,rain,snow])
assert(Math.abs(d.speed-b.speed)<.01)
assert(d.speed>45&&d.speed<106)
assert(d.speed>snow.speed&&test(60,1,1).speed===0)
assert(test(60,2,1).speed>3)
for(const rate of [44100,48000]){
 const motor=new PowerUnit(rate,{sine:Float32Array.from({length:4096},(_,i)=>Math.sin(i*Math.PI/2048)),cars:powerBank(rate)})
 const x=new Float32Array(111),dx=x.slice(),L=new Float32Array(128),R=L.slice()
 x[10]=x[19]=x[82]=1
 for(const rpm of [675,1800,3900]){
  x[0]=rpm;x[1]=x[2]=rpm===675?0:.85
  let sum=0
  for(let i=0;i<300;i++){
   motor.process(L,R,x,dx)
   for(let j=0;j<L.length;j++)sum+=L[j]*L[j]+R[j]*R[j]
  }
  let rms=Math.sqrt(sum/(300*256));console.log({rate,rpm,rms})
  assert(Number.isFinite(rms)&&rms>.003&&rms<.85)
 }
}
import {elevation,clearance,landGrid} from './terrain.js'
const dem=new Map()
for(let i=0;i<2;i++){
 const a=new Float32Array(65536)
 for(let k=0;k<a.length;k++)a[k]=(k%256)+256*i+.5
 dem.set(i+'/0',a)
}
for(const t of [2.41,3.98,3.9999,4,4.0001,4.4]){
 assert(Math.abs(elevation(dem,t,1)-t*64)<1e-5,'DEM seam')
}
assert.equal(elevation(dem,11,11),null)
const gap=clearance([road])
assert.equal(gap(0,0),-5)
assert.equal(gap(-7,22),2)
assert.equal(gap(0,-108),3)
const {p,ix}=landGrid({x:0,z:0},()=>5,gap,false)
assert(p.every(Number.isFinite)&&ix.every(i=>i>=0&&i*3<p.length))
assert.equal(new Set(p.filter((_,i)=>i%3===0)).size**2,p.length/3)
console.log('DEM interpolation, road clearance and terrain mesh passed')
