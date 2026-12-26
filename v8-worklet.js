import {PowerUnit,powerBank} from './sonic-power.js'
class Eight extends AudioWorkletProcessor {
 constructor(){
  super()
  const sine=Float32Array.from({length:4096},(_,i)=>Math.sin(i*Math.PI/2048))
  this.unit=new PowerUnit(sampleRate,{sine,cars:powerBank(sampleRate)})
  this.x=new Float32Array(111)
  this.x[0]=675;this.x[10]=this.x[19]=this.x[82]=1
  this.delta=new Float32Array(111);this.next=this.x.slice()
  this.port.onmessage=({data})=>{
   const [rpm,gas,speed,cut,cab,gear,wear,brake]=data,t=this.next
   t[0]=rpm;t[1]=gas;t[2]=gas*(1-.45*cut);t[3]=Math.min(1,Math.abs(speed)/55)
   t[9]=cut;t[13]=+(speed<-.3);t[14]=+cab;t[82]=speed<-.3?-1:gear
   t[83]=+(gas<.1&&rpm>1300);t[85]=brake;t[102]=wear
  }
 }
 process(_,outputs){
  const [l,r]=outputs[0],n=l.length,{delta,x,next}=this
  for(let i=0;i<x.length;i++)delta[i]=(next[i]-x[i])*(1-Math.exp(-n*(i===9?130:41)/sampleRate))/n
  this.unit.process(l,r,x,delta)
  for(let i=0;i<x.length;i++)x[i]+=delta[i]*n
  return true
 }
}
registerProcessor('eight',Eight)
