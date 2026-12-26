import {select,contains,clamp} from './math.js'
export function reset(a,p){
 Object.assign(a,{...p,v:0,side:0,steer:0,yaw:0,gear:1,rpm:690,spin:0,slip:0,ax:0,gas:0,shift:0,impact:0,launch:0,skid:0,pedal:0,brake:false,roll:0,nod:0,rollV:0,nodV:0,hold:0})
 a.safe={x:a.x,z:a.z,angle:a.angle}
}
export function step(a,dt,keys,world,opt,car,snd){
 if(!(dt>0))return
 let {x,z,angle,v,side}=a
 let road=select(x,z,world.roads),dirt=road.score>0||['path','track'].includes(road.r?.kind)
 let snow=opt.weather===1,rain=opt.weather===0,w=opt.force/100,patch=Math.sin(x*.29+z*.13)*Math.sin(z*.41-x*.07)*.71+.245*Math.sin(.93*x-.79*z)*Math.cos(.33*x+.41*z),ice=snow&&patch>.46,puddle=rain&&patch>.4
 let grip=(ice?.128:snow?.34-.095*w:rain?.82-(puddle?.43:.19)*w:1)*(dirt?.69:1)*(car.winter?(snow?1.55:.91):1)
 a.surface=ice?'Лёд':snow?'Снег':dirt?'Грунт':puddle?'Лужа':rain?'Мокрый асфальт':'Асфальт'
 let gas=(+!!keys.KeyW)-(+!!keys.KeyS),brake=gas*v<-.24,hand=keys.Space,turn=(+!!keys.KeyA)-(+!!keys.KeyD)
 if(!a.gas&&gas&&Math.abs(v)<.8&&snow)a.launch=(1.68+w*.84)*(car.drive===2?.52:1)*(car.winter?.63:1)
 if(!gas)a.launch=0
 a.gas=gas;a.launch=Math.max(0,a.launch-dt);a.shift=Math.max(0,a.shift-dt)
 a.brake=brake
 a.pedal+=((brake?0:Math.abs(gas))-a.pedal)*(1-Math.exp(-dt*(gas?2.45:5)))
 a.steer+=(turn-a.steer)*(1-Math.exp(-(turn?3.05:4.7)*dt))
 // Three-speed hydraulic automatic, 3.08 final drive, 37.5 cm effective wheel radius.
 const mass=[2150,1850,2360][car.type]+(car.length-100)*5
 const drive=[.55,.44,.89][car.drive],gears=[0,2.48,1.48,1],speed=Math.abs(v)
 const shaft=speed*3.08*60/(2*Math.PI*.375)
 a.hold=Math.max(0,a.hold-dt)
 if(!a.hold&&v>0){
  const high=2120+1600*a.pedal,low=875+590*a.pedal
  let change=shaft*gears[a.gear]>high&&a.gear<3?1:shaft*gears[a.gear]<low&&a.gear>1?-1:0
  if(change){a.gear+=change;a.shift=.44;a.hold=1.05;snd.tick(89,.16,.22)}
 }
 if(speed<2)a.gear=1
 const ratio=v<-.3?2.08:gears[a.gear],rpm=shaft*ratio
 const torque=[431,478,461][car.type]*(1-.23*((a.rpm-2450)/2600)**2)
 const converter=1+.22*clamp(1-speed/8)
 const wheelForce=torque*converter*ratio*3.08*.84/.375
 let demand=brake?gas*7.9:gas*a.pedal*wheelForce/mass*(1-car.damage*.004)*(1-.68*Math.sin(Math.PI*a.shift/.44))
 if(gas<0&&v< -9)demand=0
 let traction=grip*9.81*(brake?1:drive),spin=Math.abs(demand)>traction&&!brake?clamp((Math.abs(demand)-traction)*.106)*clamp(1-Math.abs(v)/17):0
 a.slip=a.launch?1:Math.max(hand&&Math.abs(v)>4?.92:0,spin,clamp(Math.abs(side)/5))
 a.rpm+=(Math.min(5050,Math.max(675+a.pedal*790,rpm+a.pedal*180)+a.slip*1770)-a.rpm)*clamp(dt*11)
 let acc=clamp(demand,-traction,traction)-v*Math.abs(v)*.00039-v*(gas?.009:.029)-Math.sign(v)*(dirt?.62:.18)
 let sn=Math.sin(angle),cs=Math.cos(angle)
 let slope=(world.height(x+sn*2,z+cs*2)-world.height(x-sn*2,z-cs*2))*.25
 acc-=9.81*clamp(slope,-.23,.23)
 if(hand)acc=-Math.sign(v)*grip*6.6
 if(!gas&&Math.abs(v)<.19||hand&&Math.abs(v)<.18)acc=-v/dt
 if(a.launch>0)acc=-v/dt
 a.ax+=(acc-a.ax)*dt*6
 let yaw=v*Math.tan(a.steer*.53/(1+speed*.103+speed*speed*.006))/3.39
 yaw*=hand?1.34:car.drive===1?1-spin*.36:1+spin*.28
 a.yaw+=(clamp(yaw,-.92,.92)-a.yaw)*(1-Math.exp(-dt*grip*9))
 a.angle+=a.yaw*dt
 // Damped pitch and roll independent of camera and tyre motion.
 a.rollV+=(clamp(-a.yaw*v*.012,-.094,.094)-a.roll)*41*dt-7.65*dt*a.rollV
 a.nodV+=(clamp(-acc*.007,-.045,.056)-a.nod)*38*dt-7.2*dt*a.nodV
 a.roll+=a.rollV*dt;a.nod+=a.nodV*dt
 a.v=v+acc*dt
 let lateral=side-v*a.yaw*dt,friction=grip*(hand?.17:car.drive===0?1-spin*.64:1)
 a.side=lateral-clamp(lateral,-dt*9.81*friction,dt*9.81*friction)
 a.side*=1-dt*(.36+friction)
 a.spin+=dt*(a.v+spin*gas*15+(a.launch?gas*28:0))/.375
 a.x+=dt*(sn*a.v+cs*a.side);a.z+=dt*(cs*a.v-sn*a.side)
 a.impact=Math.max(0,a.impact-dt)
 let hit=world.houses.some(b=>contains(b,a.x+sn*Math.sign(a.v)*2.8,a.z+cs*Math.sign(a.v)*2.8)||contains(b,a.x,a.z))
 if(hit||world.areas.some(b=>b.kind==='water'&&road.score>0&&contains(b,a.x,a.z))){
  if(!a.impact&&Math.abs(v)>2){car.damage=Math.min(100,car.damage+Math.abs(v)*.72);snd.tick(52,.32,.6);a.impact=.5}
  a.x=x-Math.sign(a.v)*sn*.12;a.z=z-Math.sign(a.v)*cs*.12;a.side=0;a.v*=-.23
 }else if(road.score<-.7&&Math.abs(side)<1&&road.r.w>=5)a.safe={x,z,angle}
 let ds=Math.abs(v)*dt
 car.fuel=Math.max(0,car.fuel-(.0007+Math.abs(gas)*.004+ds/dt*.00027)*dt)
 opt.money+=ds*.91
}
export class Sound{
 init(){
 if(this.ctx){this.ctx.resume();return}
 let c=this.ctx=new AudioContext(),master=this.out=c.createGain();master.gain.value=0;master.connect(c.destination)
 this.filter=c.createBiquadFilter();this.filter.connect(master)
 if(c.audioWorklet)c.audioWorklet.addModule('./v8-worklet.js').then(()=>{
   let motor=new AudioWorkletNode(c,'eight',{numberOfInputs:0,outputChannelCount:[2]})
   motor.onprocessorerror=()=>{motor.disconnect();this.motor=null}
   motor.connect(this.filter);this.motor=motor
 }).catch(e=>console.warn('Резервный синтез мотора',e))
 this.tones=[.5,1,1.5,2,3,4,6,8].map((r,i)=>{
 let o=c.createOscillator(),g=c.createGain();o.type=i%3?'triangle':'sine';o.connect(g);g.connect(this.filter);o.start();return {o,g,r}})
 let b=c.createBuffer(1,c.sampleRate*3,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
 this.noises=[320,1600,3380,90].map(f=>{let src=c.createBufferSource(),bp=c.createBiquadFilter(),g=c.createGain();src.buffer=b;src.loop=true;bp.type='bandpass';bp.frequency.value=f;src.connect(bp);bp.connect(g);g.connect(master);src.start();return g})
 }
 tick(freq,len,amp){
 let c=this.ctx;if(!c)return
 let o=c.createOscillator(),g=c.createGain(),t=c.currentTime;o.type='triangle';o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(freq*.34,t+len);g.gain.setValueAtTime(amp,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g);g.connect(this.out);o.start();o.stop(t+len)
 }
 run(a,opt,cabin,active){
 let c=this.ctx;if(!c)return
 let t=c.currentTime,l=Math.abs(a.gas),v=Math.abs(a.v)
 this.out.gain.setTargetAtTime(active&&!opt.mute?opt.volume*.007:0,t,.045)
 this.filter.frequency.setTargetAtTime(cabin?830:5400,t,.06)
 this.motor?.port.postMessage([a.rpm,Math.max(0,a.pedal||0),a.v,clamp(a.shift*5),cabin,a.gear,opt.cars[opt.index].damage/100,+!!a.brake])
 if(this.prev&&!l&&a.rpm>1650){this.tick(119,.21,.42);setTimeout(()=>this.tick(77,.156,.23),125)}
 this.prev=l
 this.tones.forEach(({o,g,r},i)=>{o.frequency.setTargetAtTime(Math.max(28,a.rpm/15)*r*(1+.013*Math.sin(t*23+i)),t,.023);g.gain.setTargetAtTime([.13,.21,.13,.115,.07,.045,.03,.025][i]*(.64+l*.56)*(this.motor?.055:cabin?.65:1),t,.038)})
 const wet=opt.weather===0,loose=a.surface==='Грунт',snow=opt.weather===1
 const wash=(a.surface==='Лужа'?.12:wet?.031:0)*clamp(v/11)
 let levels=[.01+v*(loose?.006:snow?.0015:.0025),a.slip*(snow?.081:.17)+wash,wet?.067*opt.force/100:.004,.047+.012*Math.sin(t*.4)]
 this.noises.forEach((g,i)=>g.gain.setTargetAtTime(levels[i]*(cabin?.56:1),t,.04))
 }
}
