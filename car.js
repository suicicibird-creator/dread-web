import {importedCar} from './coach-pack.js'
import {shapeCar,fillet} from './coachwork.js'
import {wheelsFor} from './running-gear.js'
import {V,pi,lit,flat,mesh,group,disc,box,ring,tube,panel,texture,geo,bake,sign,glow} from './mesh.js'
const T=THREE
const leatherGrain=new T.TextureLoader().load('./fabric_leather_01_nor_gl.jpg')
leatherGrain.wrapS=leatherGrain.wrapT=T.RepeatWrapping
leatherGrain.repeat.set(2,1)
export function buildCar(opt,env,mirror,usePack=false){
 let car=group(),body=group(car),shell=group(body),inside=group(body),glass=group(body),needles=[],signals=[group(body),group(body)],length=opt.length/100
 const paint=new T.MeshPhysicalMaterial({color:opt.paint,metalness:.43,roughness:.199,clearcoat:1,clearcoatRoughness:.052,envMap:env,envMapIntensity:2.34,side:T.DoubleSide})
 const wet={value:0}
 paint.onBeforeCompile=shader=>{
 shader.uniforms.rainCoat=wet
 shader.vertexShader='varying vec3 localPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalPos=position;')
 shader.fragmentShader='varying vec3 localPos;uniform float rainCoat;\n'+shader.fragmentShader.replace('#include <clearcoat_normal_fragment_maps>',`#include <clearcoat_normal_fragment_maps>
 if(rainCoat>.01){
 vec2 panelUV=localPos.xz+localPos.y*vec2(.793,.38);
 vec2 grid=panelUV*104.;
 vec2 center=fract(grid)-.5;
 float seed=fract(sin(dot(floor(grid),vec2(42.18,13.21)))*7824.);
 float radius=.07+.21*seed;
 float drop=(1.-smoothstep(.0,radius,length(center)))*step(.81-.58*rainCoat,seed);
 clearcoatNormal=normalize(clearcoatNormal+vec3(center*drop*2.93,0.));
 }`)
 }
 if(usePack)return importedCar(opt,env,mirror,paint,wet)
 const nickel=lit(opt.chrome?0xd4d8de:0x565a64,.91,.18,{envMap:env,envMapIntensity:2,side:2}),black=lit(0x080a0c,.15,.39,{side:2}),rubber=lit(0x101114,0,.81),steel=lit(0x57595b,.78,.31),leather=lit(opt.seat,.08,.56),wood=lit(opt.wood?0x793420:0x19191c,.17,.28),glassMat=lit(0x090d14,.56,.056,{envMap:env,envMapIntensity:1.55,transparent:true,opacity:opt.tint/100,side:2}),tail=flat(0xff1714),amber=flat(0xff750e)
 const muscle=opt.type===1,limo=opt.type===2,roof=muscle?1.31:limo?1.5:1.415
 const shared={opt,car,body,glass,shell,paint,nickel,steel,rubber,black,glassMat,tail,signals,amber,env,roof}
 const {c,e,front,rear,half,head}=shapeCar(shared)
 const wheels=wheelsFor({...shared,front,rear})
 // Dashboard, bench upholstery, wheel and active dials.
 fillet(inside,leather,0,.794,.68,1.858,.25,.454,.037)
 fillet(inside,wood,0,.82,.442,1.795,.158,.044,.009)
 box(inside,nickel,0,.724,.409,1.774,.013,.024)
 for(let s of [-1,1]){
  fillet(inside,leather,s*.484,.54,-.48,.76,.619,.228,.086).rotation.x=-.14
  for(let i=0;i<10;i++)fillet(inside,leather,s*(.153+i*.074),.554,-.353,.065,.551,.047,.021).rotation.x=-.14
  fillet(inside,leather,s*.484,.397,-.018,.756,.129,.73,.053)
  fillet(inside,leather,s*.454,.508,c+.08,.89,.655,.288,.083).rotation.x=.17
  fillet(inside,leather,s*.867,.625,.007,.133,.067,.58,.032)
  tube(inside,nickel,[[s*.852,.668,-.21],[s*.824,.723,-.12],[s*.824,.723,.049],[s*.854,.671,.123]],.012)
  for(let k=0;k<8;k++)box(inside,black,s*.873,.546,.262+k*.019,.017,.114,.007)
  tube(inside,nickel,[[s*.851,.691,.416],[s*.819,.691,.416],[s*.812,.734,.352]],.009)
  disc(inside,black,s*.802,.734,.35,.015,.029,'x')
  box(inside,leather,s*.924,.694,0,.09,.464,1.92)
  box(inside,nickel,s*.864,.782,0,.031,.011,1.81)
 }
 // Padded dash lip, stitched vinyl, defroster slots and a hooded instrument binnacle.
 const hide=texture(512,256,(c,w,h)=>{
 c.fillStyle='#ccc';c.fillRect(0,0,w,h)
 for(let i=0;i<22000;i++){c.fillStyle=Math.random()>.5?'#ffffff49':'#18120c41';c.fillRect(Math.random()*w,Math.random()*h,2,1)}
 c.setLineDash([6,4]);c.strokeStyle='#ffefe7';c.lineWidth=1.5;c.strokeRect(4,4,w-8,h-8)})
 leather.map=hide;leather.normalMap=leatherGrain;leather.normalScale.set(.17,.17)
 const veneer=texture(512,256,(c,w,h)=>{
 c.fillStyle='#bd9571';c.fillRect(0,0,w,h)
 for(let j=0;j<620;j++){let y=Math.random()*h;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(120,y+18,350,y-15,512,y);c.strokeStyle=Math.random()>.52?'#ffcd9930':'#10040142';c.stroke()}
 })
 if(opt.wood)wood.map=veneer
 box(inside,black,0,.922,.882,1.916,.061,.215)
 box(inside,nickel,0,.9,.403,1.768,.009,.023)
 box(inside,black,.427,.852,.413,.531,.199,.048)
 box(inside,black,.427,.958,.478,.54,.026,.26)
 for(let s of [-1,1]){
  for(let j=0;j<8;j++)box(inside,black,.459*s,.922,.649+.015*j,.442,.005,.009)
  disc(inside,nickel,.149*s,.84,.398,.024,.044);disc(inside,black,.149*s,.84,.372,.02,.018)
  for(let j=0;j<10;j++)box(inside,black,s*(.725+j*.013),.827,.416,.008,.088,.016)
 }
 for(let x of [-.57,-.29])disc(inside,nickel,x,.819,.408,.013,.028)
 sign(inside,['В О Р О Н   /  6 8','Г Р О М   /  7 1','Р Е Г Е Н Т    /  6 3'][opt.type],'#dab88d','#14100e',-.43,.818,.417,.218,.04,pi)
 box(inside,black,0,roof-.086,.6,.018,.14,.015)
 box(inside,black,0,roof-.049,.498,1.61,.045,.112)
 box(inside,black,0,roof-.022,(e+c)*.5,1.508,.022,e-c)
 tube(inside,nickel,[[.447,.765,.269],[.622,.786,.222],[.675,.815,.204]],.006)
 disc(inside,black,.683,.82,.204,.014,.057,'x')
 let steering=group(inside,.427,.851,.174)
 ring(steering,wood,0,0,0,.194,.014);ring(steering,nickel,0,0,-.013,.194,.0016);tube(steering,nickel,Array.from({length:25},(_,j)=>[.139*Math.cos(j*pi/24),-.139*Math.sin(j*pi/24),-.013]),.004);disc(steering,black,0,0,0,.054,.072)
 for(let s of [-1,1])box(steering,nickel,s*.113,.005,0,.164,.021,.016).rotation.z=s*.07
 sign(steering,'V8','#efc17d','#191614',0,0,-.037,.067,.028,pi)
 for(let i=-1;i<=1;i++){
   let x=.427+i*.162,r=i===0?.084:.065
   disc(inside,black,x,.865,.402,r,.048);ring(inside,nickel,x,.865,.374,r,.006)
   let tex=texture(256,256,ctx=>{let edge=ctx.createRadialGradient(128,128,50,128,128,125);edge.addColorStop(0,'#1b1916');edge.addColorStop(.9,'#0e0b0a');edge.addColorStop(1,'#655749');ctx.fillStyle=edge;ctx.fillRect(0,0,256,256);ctx.translate(128,128);ctx.font='bold 17px Arial';ctx.textAlign='center';ctx.fillStyle='#ffe2ad';ctx.fillText(['FUEL','КМ/Ч','RPM'][i+1],0,62)
   for(let n=0;n<=40;n++){let a=(n/40-.5)*4.6;ctx.save();ctx.rotate(a);ctx.fillRect(-1,-114,n%4?2:4,n%4?7:14);ctx.restore();if(n%4===0)ctx.fillText(Math.round(n*[2.5,6,.2][i+1]),Math.sin(a)*84,-Math.cos(a)*84+6)}})
   mesh(inside,new T.CircleGeometry(r,56),flat(0xffffff,{map:tex}),x,.865,.372).rotation.y=pi
   disc(inside,steel,x,.865,.362,.008,.011)
   let pivot=group(inside,x,.865,.369);box(pivot,flat(0xff4718),0,r*.39,0,.003,r*.84,.003);needles.push(pivot)
 }
 sign(inside,'88  94  100  106','#ffbe71','#100f11',-.015,.852,.414,.224,.056,pi)
 for(let j=0;j<7;j++)box(inside,nickel,-.11+j*.032,.794,.399,.024,.021,.038)
 box(inside,black,0,roof-.159,.59,.337,.105,.032)
 let mm=mesh(inside,new T.PlaneGeometry(.315,.089),flat(0xffffff,{map:mirror}),0,roof-.159,.571);mm.rotation.y=pi
 for(let side of [-1,1]){
 const m=mesh(inside,new T.CircleGeometry(.071,28),flat(0xffffff,{map:mirror}),side*1.128,1.046,.648)
 m.rotation.y=pi
 }
 box(inside,black,0,.32,0,1.96,.04,3.8)
 let dashGlow=new T.PointLight(0xffc482,.29,1.08);dashGlow.position.set(.248,1.047,.042);inside.add(dashGlow)
 bake(shell);bake(inside);bake(steering)
 return {wet,head,half,car,body,inside,signals,glass,steering,needles,wheels,tail,paint,roof,length}
}
