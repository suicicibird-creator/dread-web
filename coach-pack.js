import {V,pi,lit,flat,mesh,group,disc,box,ring,panel,texture,geo,bake,sign,glow,clamp} from './mesh.js'
import {skin,fillet} from './coachwork.js'
import {wheelsFor} from './running-gear.js'
const T=THREE
let parts
const sets=new Map()
export async function readPack(){
 try{
  const res=await fetch('./local-impala.js')
  if(!res.ok)return false
  const data=await res.json()
  if(!data.CarUP||!data.Wheel||!data.Desktop)return false
  const loader=new T.TextureLoader()
  await Promise.all([...new Set(Object.values(data).map(t=>t.m))].map(async name=>{
   const [map,normalMap,orm]=await Promise.all(['base','normal','orm'].map(k=>new Promise((resolve,reject)=>{
    loader.load('./local-'+name+'-'+k+'.jpg',resolve,undefined,reject)
   })))
   map.colorSpace=T.SRGBColorSpace
   for(const t of [map,normalMap,orm]){
    t.anisotropy=4;t.wrapS=t.wrapT=T.RepeatWrapping;t.userData.shared=true
   }
   sets.set(name,{map,normalMap,roughnessMap:orm,metalnessMap:orm,aoMap:orm})
  }))
  parts=data;return true
 }catch(e){console.warn('Optional vehicle pack unavailable',e);return false}
}
function dial(g,x,y,z,r,index){
 const tex=texture(256,256,c=>{
  c.translate(128,128);c.fillStyle='#111416';c.fillRect(-128,-128,256,256)
  c.fillStyle='#efda9d';c.font='bold 17px Arial';c.textAlign='center'
  for(let n=0;n<=40;n++){
   const a=(n/40-.5)*4.6
   c.save();c.rotate(a);c.fillRect(-1,-114,n%4?2:4,n%4?7:13);c.restore()
   if(n%4===0)c.fillText(Math.round(n*[2.5,6,.2][index]),Math.sin(a)*82,-Math.cos(a)*82+5)
  }
  c.fillText(['FUEL','КМ/Ч','RPM'][index],0,58)
 })
 mesh(g,new T.CircleGeometry(r,36),flat(0xffffff,{map:tex}),x,y,z).rotation.y=pi
 const pivot=group(g,x,y,z-.002)
 box(pivot,flat(0xff6a38),0,r*.39,0,.002,r*.82,.001)
 return pivot
}
export function importedCar(opt,env,mirror,paint,wet){
 const car=group(),body=group(car),shell=group(body),glass=group(body),inside=group(body)
 const steering=group(inside),signals=[group(body),group(body)],wheels=[],needles=[]
 const sport=opt.type===1,regal=opt.type===2
 const X=x=>x*(sport?.0341:.033)
 const Y=y=>(y+11.44)*.034+(sport?-.083:regal?.025:0)*clamp((y-19)/12)
 // Stretch only the broad panels between the arches, keeping wheels circular.
 const Z=z=>(z+6.25)*.0338+(regal?.263:sport?-.076:0)*clamp((z+2)/26,-1,1)
 const half=Z(75.275),front=Z(47.52),rear=Z(-44.52),roof=Y(32.692)
 const mats=new Map()
 function finish(name,tint=0xffffff,rough=1,reflect=1.5){
  const key=name+tint+':'+rough+':'+reflect
  if(!mats.has(key))mats.set(key,lit(tint,1,rough,{...sets.get(name),envMap:env,envMapIntensity:reflect,side:2,normalScale:new T.Vector2(.82,-.82)}))
  return mats.get(key)
 }
 const cockpit={value:0}
 const coat=paint.onBeforeCompile
 Object.assign(paint,sets.get('UpCar_M1'))
 paint.normalScale.set(.66,-.66);paint.roughness=.68;paint.metalness=.53
 paint.onBeforeCompile=shader=>{
  coat(shader)
  shader.uniforms.cabinView=cockpit
  shader.fragmentShader='uniform float cabinView;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   if(cabinView>.5&&localPos.z<.96&&localPos.z> -1.68&&abs(localPos.x)<.884){
    float lining=smoothstep(1.235,1.323,localPos.y)+1.-smoothstep(.42,.64,localPos.y);
    outgoingLight=mix(outgoingLight,vec3(.006,.005,.005)+diffuseColor.rgb*.14,clamp(lining,0.,1.));
   }
   #include <opaque_fragment>`)
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   vec3 base=texture2D(map,vMapUv).rgb;
   float lum=dot(base,vec3(.21,.72,.07));
   diffuseColor.rgb=diffuseColor.rgb*(.85+.9*lum)+base*.09;
  `)
 }
 const chrome=finish('Chrome_M',opt.chrome?0xffffff:0x525964,.89,opt.chrome?2.1:1.04)
 const dark=lit(0x090b0d,.1,.61),steel=lit(0x808183,.72,.26)
 const tint=finish('Window_M',0x222936,.42,1.67)
 tint.metalness=.24;tint.transparent=true;tint.opacity=opt.tint/100;tint.normalScale.set(.04,-.04)
 const beam=flat(opt.lamps,{map:sets.get('Window_M').map,side:2})
 const tail=flat(0xd7180b),amber=flat(0xff9b23)
 const center=V(X(11.714),Y(16.013),Z(10.43))
 steering.position.copy(center)
 for(const [name,q] of Object.entries(parts)){
  if(q.m==='wheel_M'||name==='ArrowClock')continue
  let dest=q.m==='Indoor_M'?inside:shell,material
  if(name==='CarUP')material=paint
  else if(name==='GlassLapm')material=beam
  else if(q.m==='Chrome_M')material=chrome
  else if(q.m==='Window_M'){material=tint;dest=glass}
  else if(name.startsWith('Couch')){
   material=finish(q.m,opt.seat,1,.65)
   material.onBeforeCompile=s=>s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb*=.55+texture2D(map,vMapUv).rgb*8.;')
  }else if(name==='DonutDrive'&&opt.wood)material=finish(q.m,0xdf9a5d,.67)
  else material=finish(q.m)
  if(['DonutDrive','BracketDrive'].includes(name))dest=steering
  const P=q.p.map((v,i)=>[X,Y,Z][i%3](v*.001)-(dest===steering?center.getComponent(i%3):0))
  const b=geo(P,q.u.map(f=>f/65535),q.i)
  b.setAttribute('normal',new T.Float32BufferAttribute(q.n.map(f=>f/32767),3))
  mesh(dest,b,material)
 }
 const original=opt.packWheels!==false
 if(original){
  const wheelsMat=finish('wheel_M',opt.chrome?0xffffff:0x686b72,opt.winter?1.19:.98,opt.chrome?1.7:.82)
  for(const s of [-1,1])for(const f of [true,false]){
   const hub=f?front:rear,base=group(car,s*X(25.668),.351,hub),wheel=group(base)
   const P=[],N=[],U=[],I=[]
   for(const q of Object.values(parts))if(q.m==='wheel_M'){
    const table=new Map()
    for(const i of q.i){
     const x=q.p[3*i]*.001,y=q.p[3*i+1]*.001,z=q.p[3*i+2]*.001
     if(x*s<=0||f!==(z>0))continue
     if(!table.has(i)){
      table.set(i,P.length/3)
      P.push(X(x)-base.position.x,Y(y)-base.position.y,Z(z)-hub)
      N.push(q.n[i*3]/32767,q.n[i*3+1]/32767,q.n[i*3+2]/32767)
      U.push(q.u[i*2]/65535,q.u[i*2+1]/65535)
     }
     I.push(table.get(i))
    }
   }
   const b=geo(P,U,I);b.setAttribute('normal',new T.Float32BufferAttribute(N,3))
   mesh(wheel,b,wheelsMat);wheels.push({base,wheel,front:f,hub})
  }
 }else{
  wheels.push(...wheelsFor({car,opt,env,steel,rubber:lit(0x131516,0,.83),nickel:chrome,black:dark,front,rear}))
  for(const w of wheels)w.base.position.x*=.967
 }
 // Upholstered headliner and carpet keep exterior clearcoat out of the cabin.
 const cloth=lit(0x252326,0,.94,{side:2})
 skin(inside,cloth,14,12,(u,v)=>[X((u-.5)*45.3),Y(29.51+.91*Math.sin(pi*u)*Math.sin(pi*v)),Z(-32.8+v*42.74)])
 box(inside,cloth,0,Y(1.09),Z(-2),1.53,.031,1.9)
 const glints=[]
 const sideGlass=lit(0x0a1018,.33,.083,{envMap:env,envMapIntensity:1.75,side:2,transparent:true,opacity:opt.tint/100})
 for(const s of [-1,1]){
  const win=(x,y,z)=>[s*X(x),Y(y),Z(z)]
  panel(glass,sideGlass,[win(27.5,20.44,-32),win(25.71,17.5,11.12),win(22.4,29.38,6.65),win(23.8,29,-23)])
  panel(glass,sideGlass,[win(27.5,20.44,-32),win(23.8,29,-23),win(25.9,24.5,-30),win(27.5,21,-32)])
  if(opt.skirt)skin(shell,paint,12,4,(t,k)=>[s*X(30.42+.41*Math.sin(pi*t)),Y(.73+k*9.15),Z(-56.8+t*24.3)])
  if(opt.scoop){
   fillet(shell,paint,s*.208,Y(17.16),Z(47),.31,.136,.92,.028).rotation.x=.089
   fillet(shell,dark,s*.208,Y(16.05),Z(47)+.46,.252,.073,.014,.006)
  }
  if(opt.fin)skin(shell,paint,12,18,(u,t)=>[s*X(29.72+.57*Math.cos(u*pi)),Y(13.45+5.73*t*t*Math.sin(u*pi)),Z(-54-t*32)])
  for(const a of [18.09,22.94]){
   const x=s*X(a),y=Y(6.46),z=Z(72.5)
   glints.push(glow(body,opt.lamps,x,y,z,.89,.64,.59),glow(body,opt.lamps,x,y,z,2.2,.047,.31))
  }
  for(const a of [13.35,19.37,25.44]){
   const x=X(a)*s
   box(shell,tail,x,Y(11.29),Z(-87.25),.15,.048,.011)
   glow(body,0xff2411,x,Y(11.29),Z(-87.67),.62,.321,.29)
  }
  for(const dir of [-1,1])box(signals[s===1?0:1],amber,s*.816,dir===1?.423:.839,dir*(half+.024),.108,.039,.017)
  mesh(inside,new T.CircleGeometry(.054,32),flat(0xffffff,{map:mirror}),s*X(28.86),Y(20.5),Z(13.31)).rotation.y=pi
 }
 mesh(inside,new T.PlaneGeometry(.21,.051),flat(0xffffff,{map:mirror}),0,Y(27.24),Z(12.37)).rotation.y=pi
 for(const [i,x] of [7.347,11.65,16.01].entries()){
  const z=Z([20.121,19.926,19.34][i]),y=Y([15.077,14.988,14.944][i])
  needles.push(dial(inside,X(x),y,z,.059,i))
  ring(inside,steel,X(x),y,z,.062,.0027,'z',36)
 }
 const lamp=new T.SpotLight(opt.lamps,102,49,.494,.74,1.88)
 lamp.position.set(0,.63,half+.15);body.add(lamp,lamp.target);lamp.target.position.set(0,-.96,17)
 const dash=new T.PointLight(0xffcd94,.33,.95)
 dash.position.set(.366,1.086,.352);inside.add(dash)
 bake(shell);bake(inside);bake(steering)
 return {wet,cockpit,head:{lamp,beam,glints},car,body,inside,signals,glass,steering,needles,wheels,tail,paint,roof,half,imported:true}
}

// Keep one copy of the imported geometry shared by all nearby traffic.
// A complete vehicle only participates in draws while inside the near radius.
let traffic
function trafficParts(){
 const bins=new Map()
 for(const [name,q] of Object.entries(parts)){
  if(name==='ArrowClock')continue
  const wheel=q.m==='wheel_M'
  for(let i=0;i<q.i.length;i+=3){
   const f=q.p[3*q.i[i]+2]>0,side=q.p[3*q.i[i]]>0?1:-1
   const key=wheel?'wheel'+side+(f?'F':'R'):name==='GlassLapm'?'lights':q.m
   if(!bins.has(key))bins.set(key,{P:[],N:[],U:[],I:[],table:new Map(),wheel,f,side})
   const {P,N,U,I,table}=bins.get(key)
   for(let j=i;j<i+3;j++){
    const n=q.i[j],id=name+":"+n
    if(!table.has(id)){
     table.set(id,P.length/3)
     P.push((q.p[3*n]*.001-(wheel?25.668*side:0))*.033,(q.p[n*3+1]*.001+(wheel?1.113:11.44))*.034,(q.p[n*3+2]*.001+(wheel?(f?-47.52:44.52):6.25))*.0338)
     N.push(...q.n.slice(n*3,n*3+3).map(v=>v/32767));U.push(q.u[n*2]/65535,q.u[n*2+1]/65535)
    }
    I.push(table.get(id))
   }
  }
 }
 return [...bins].map(([key,{P,N,U,I,wheel,f,side}])=>{
  const b=geo(P,U,I);b.setAttribute('normal',new T.Float32BufferAttribute(N,3))
  b.userData.shared=true
  return {key,b,wheel,f,side}
 })
}
export function localTraffic(g,color,variant,env,parked=false){
 if(!parts)return null
 traffic??=trafficParts()
 const t=group(g),rims=[]
 const trim=lit(0xb4b9bf,.77,.24,{envMap:env,envMapIntensity:1.1})
 const paint=lit(color,.43,.21,{envMap:env,envMapIntensity:1.94,side:2,normalMap:sets.get('UpCar_M1').normalMap,normalScale:new T.Vector2(.54,-.54)})
 const lights=flat(parked?0x4d5256:0xffe6be),red=flat(parked?0x661913:0xff2810)
 const wheel=lit(0xa6a7a9,.68,.78,{...sets.get('wheel_M'),normalScale:new T.Vector2(.7,-.7),side:2})
 t.scale.set(.91,variant===1?.91:.985,variant===0?.89:1)
 for(const q of traffic){
  const m=q.wheel?wheel:q.key==='UpCar_M1'?paint:q.key==='lights'?lights:q.key==='Window_M'?lit(0x10141b,.34,.099,{envMap:env,side:2}):q.key==='Chrome_M'?trim:lit(0xbfc4c6,.64,.85,{...sets.get(q.key),side:2,normalScale:new T.Vector2(.7,-.7)})
  const o=mesh(t,q.b,m)
  if(q.wheel){o.position.set(q.side*.847,.351,q.f?1.818:-1.294);rims.push(o)}
 }
 for(const s of [-1,1]){
  panel(t,lit(0x12161a,.35,.098,{envMap:env,side:2}),[[s*.905,1.09,-.87],[s*.852,.983,.56],[s*.74,1.382,.44],[s*.77,1.37,-.61]])
  box(t,red,s*.633,.78,-2.757,.531,.067,.039)
  if(parked)continue
  glow(t,0xff361b,s*.633,.78,-2.78,1.12,.53,.42)
  glow(t,0xffdfac,s*.69,.612,2.675,1.47,.85,.66)
 }
 return {t,rims}
}
