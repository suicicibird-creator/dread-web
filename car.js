import {V,pi,lit,flat,mesh,group,disc,box,ring,tube,panel,texture,geo,bake,sign,glow} from './mesh.js'
const T=THREE
export function buildCar(opt,env,mirror){
 let car=group(),body=group(car),shell=group(body),inside=group(body),glass=group(body),wheels=[],needles=[],signals=[group(body),group(body)],length=opt.length/100
 const paint=new T.MeshPhysicalMaterial({color:opt.paint,metalness:.62,roughness:.165,clearcoat:1,clearcoatRoughness:.065,envMap:env,envMapIntensity:2.05,side:T.DoubleSide})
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
 const nickel=lit(opt.chrome?0xd4d8de:0x565a64,.91,.18,{envMap:env,envMapIntensity:2,side:2}),black=lit(0x080a0c,.15,.39,{side:2}),rubber=lit(0x101114,0,.81),steel=lit(0x57595b,.78,.31),leather=lit(opt.seat,.08,.56),wood=lit(opt.wood?0x793420:0x19191c,.17,.28),glassMat=lit(0x101723,.41,.095,{envMap:env,transparent:true,opacity:opt.tint/100,side:2}),light=flat(opt.lamps),tail=flat(0xff1714),amber=flat(0xff750e)
 const muscle=opt.type===1,limo=opt.type===2,roof=muscle?1.31:limo?1.5:1.415
 // Transverse curves are lofted from sill to sill. The bottom edge follows both wheel wells.
 let aFloor=limo?-1.85:muscle?-1.05:-1.5,pos=[],ix=[],N=156,M=0
 for(let j=0;j<=N;j++){
  let z=-2.93+5.86*j/N,r=Math.abs(z)/2.93,w=1.048-.067*r**7+.026*Math.cos((z-1.74)*1.8)
  let d=Math.min(Math.abs(z+1.79),Math.abs(z-1.77))
  let bottom=d<.456?.341+Math.sqrt(.456**2-d*d):.115
  let f=.925+.066*Math.exp(-((z-1.96)**2))+.067*Math.exp(-((z+2.35)**2))-.033*r**10
  let t=.936-.046*r**8+(muscle?.042:0)
  let half=[[w-.088,bottom],[w-.03,bottom+.018],[w-.004,bottom+.075],[w,.88*(f-bottom)+bottom],[w-.006,f-.025],[w-.024,f],[w-.054,f+.014],[w-.135,f+.009],[w-.25,t],[.37,t+.024],[.13,t+.035],[.025,t+.044]]
  let row=half.concat(half.slice().reverse().map(([x,y])=>[-x,y]));M=row.length
  row.forEach(([x,y],i)=>{pos.push(x,y,z);let k=j*M+i;if(i&&j&&!(z>aFloor&&z<.92&&i>=8&&i<=M-8))ix.push(k-M-1,k-M,k,k-M-1,k,k-1)})
 }
 mesh(shell,geo(pos,null,ix),paint)
 // Tubular seals, side glass, door cuts, flared fenders and rocker trim.
 let a=limo?-1.87:muscle?-1.08:-1.52,b=.99,c=limo?-1.49:muscle?-.68:-1.04,e=.54
 let corners=(s)=>[[s*.957,.933,a],[s*.953,.942,b],[s*.768,roof-.042,e],[s*.766,roof-.042,c]]
 let top=[]
 for(let s of [-1,1]){
  let pp=corners(s);panel(glass,glassMat,pp)
  for(let i=0;i<4;i++){let p=pp[i],q=pp[(i+1)%4];tube(shell,i===2?nickel:black,[p,q],.021)}
  panel(shell,paint,[pp[0],[s*.951,.935,a+.28],[s*.765,roof-.04,c+.17],pp[3]])
  tube(shell,paint,[pp[1],pp[2]],.036);tube(shell,black,[[s*.96,.94,-.66],[s*.77,roof-.04,-.59]],.024)
  tube(shell,nickel,[[s*.956,.948,a],[s*.961,.954,b]],.012)
  for(let z of [1.77,-1.79]){
    let arch=[[s*1.04,.134,z-.461]]
    for(let i=0;i<=28;i++)arch.push([s*(1.056+.015*Math.cos(i*pi/14)),.337+.466*Math.sin(i*pi/28),z-.463*Math.cos(i*pi/28)])
    arch.push([s*1.04,.134,z+.461]);tube(shell,paint,arch,.018)
  }
  for(let z of [-.76,.94])tube(shell,black,[[s*1.028,.168,z],[s*1.044,.57,z],[s*1.034,.9,z-.04]],.007)
  tube(shell,nickel,[[s*1.032,.147,-1.3],[s*1.003,.14,0],[s*1.047,.147,1.3]],.021)
  box(shell,nickel,s*1.053,.839,-.56,.034,.027,.206)
  tube(shell,nickel,[[s*.931,.94,.674],[s*1.12,1.015,.716]],.024)
  disc(shell,paint,s*1.128,1.046,.71,.086,.102);disc(shell,nickel,s*1.128,1.046,.655,.076,.008)
  tube(shell,black,[[s*.735,.929,2.926],[s*.768,.943,2.44],[s*.785,.938,1.012]],.008)
  tube(shell,nickel,[[s*.98,.96,-2.87],[s*1.04,1.008,-2.4],[s*1.047,.975,-1.45]],.011)
  if(opt.fin)panel(shell,paint,[[s*.947,.965,-2.91],[s*.947,1.122,-2.91],[s*.963,.982,-1.66],[s*.951,.927,-1.82]])
 }
 for(let [lo,hi] of [[a,c],[b,e]]){
   panel(glass,glassMat,[[-.956,.932,lo],[.956,.932,lo],[.771,roof-.04,hi],[-.771,roof-.04,hi]])
   tube(shell,black,[[-.775,roof-.034,hi],[.775,roof-.034,hi]],.017)
 }
 pos=[];ix=[]
 for(let j=0;j<=20;j++)for(let i=0;i<=36;i++){
   let x=i/18-1,z=j/10-1,k=j*37+i
   pos.push(.797*x,roof+.032-.052*x**6-.026*z**8,(c+e)*.5+z*((e-c)*.5+.047-.031*x**8))
   if(i*j)ix.push(k-38,k-1,k,k-38,k,k-37)
 }
 mesh(shell,geo(pos,null,ix),paint)
 box(shell,black,0,.272,0,1.86,.239,5.7)
 for(let s of [-1,1]){
   box(shell,paint,0,.522,s*2.914,1.94,.76,.045)
   box(shell,black,0,.246,s*2.945,1.99,.148,.137)
   box(shell,nickel,0,.312,s*2.979,1.971,.028,.09)
   box(shell,black,0,.137,s*2.949,1.74,.064,.163)
   box(shell,black,0,.623,s*2.94,1.939,.516,.034)
   box(shell,nickel,0,.879,s*2.957,1.935,.021,.029)
   for(let j=0;j<12;j++)box(shell,nickel,.355*s,.413+j*.039,2.987,.71,.011,.04).rotation.y=s*.091
   for(let j=1;j<=10;j++)box(shell,black,j*.067*s,.615,2.975-.067*j*.095,.014,.439,.018)
   for(let j=0;j<2;j++){
    let x=s*(muscle?.702+.197*j:.85),y=muscle?.663:.506+.232*j
    disc(shell,nickel,x,y,2.969,.113,.082);disc(shell,black,x,y,3.012,.104,.013)
    ring(shell,steel,x,y,3.022,.094,.008);disc(shell,light,x,y,3.024,.083,.01)
    for(let i=-3;i<=3;i++)box(shell,nickel,x+i*.021,y,3.031,.003,Math.sqrt(.083**2-(i*.021)**2)*1.8,.002)
    glow(body,opt.lamps,x,y,3.055,1.58,1.4,.51);glow(body,opt.lamps,x,y,3.061,2.8,.12,.43)
   }
   for(let j=0;j<3;j++){
    let x=s*(.888-j*.113)
    box(shell,tail,x,.66,-2.968,.081,.235,.026)
    for(let k=0;k<4;k++)box(shell,black,x,.58+.05*k,-2.986,.081,.007,.01)
   }
   glow(body,0xff180f,s*.794,.68,-3,2.1,1.38,.69)
   for(let z of [-2.983,3.02])box(signals[s===1?0:1],amber,s*.85,.388,z,.174,.046,.039)
   disc(shell,nickel,s*.679,.155,-3.003,.064,.18);disc(shell,black,s*.679,.155,-3.095,.055,.006)
   if(opt.scoop)box(shell,paint,.165*s,1.009,1.81,.303,.1,.79).rotation.x=.075
 }
 tube(shell,nickel,[[-.076,.799,3.026],[0,.749,3.029],[.076,.799,3.026]],.009)
 sign(shell,'К 031 РС   31','#141619','#d9d8ce',0,.54,-2.978,.49,.109,pi)
 sign(shell,'D R E A D','#e6e2d7','#07080c',0,.749,-2.97,.605,.131,pi)
 let lamp=new T.SpotLight(opt.lamps,96,46,.52,.79,1.86);lamp.position.set(0,.62,3.07);body.add(lamp,lamp.target);lamp.target.position.set(0,-.96,17)
 for(let side of [-1,1])for(let front of [-1,1]){
  let base=group(car,side*.944,.375,front>0?1.77:-1.79),wheel=group(base)
  wheels.push({base,wheel,front:front>0})
  let r=opt.rims===1?.232:.28
  disc(wheel,rubber,0,0,0,.369,.211,'x');ring(wheel,rubber,side*.067,0,0,.32,.055,'x')
  disc(wheel,black,side*.11,0,0,r,.032,'x');disc(wheel,steel,side*.132,0,0,.192,.01,'x')
  ring(wheel,nickel,side*.137,0,0,r,.014,'x')
  if(opt.rims===1){ring(wheel,flat(0xc9c6bc),side*.122,0,0,.312,.014,'x');disc(wheel,nickel,side*.15,0,0,.133,.04,'x')}
  let count=[5,24,10][opt.rims]
  for(let k=0;k<count;k++){let a=2*pi*k/count;box(wheel,opt.rims===1?nickel:black,side*.149,.5*r*Math.cos(a),.5*r*Math.sin(a),.041,r,opt.rims===1?.012:.047).rotation.x=a}
  disc(wheel,nickel,side*.165,0,0,.064,.041,'x')
  for(let i=0;i<5;i++)disc(wheel,black,side*.188,.044*Math.cos(i*1.257),.044*Math.sin(i*1.257),.009,.008,'x')
  box(base,lit(0x98211d),side*.137,.05,.18,.017,.155,.069);bake(wheel)
 }
 // Dashboard, bench upholstery, wheel and active dials.
 box(inside,leather,0,.794,.68,1.858,.25,.454)
 box(inside,wood,0,.82,.442,1.795,.158,.044)
 box(inside,nickel,0,.724,.409,1.774,.013,.024)
 for(let s of [-1,1]){
  box(inside,leather,s*.484,.54,-.48,.76,.619,.228).rotation.x=-.14
  for(let i=0;i<10;i++)box(inside,leather,s*(.153+i*.074),.554,-.353,.065,.551,.047).rotation.x=-.14
  box(inside,leather,s*.484,.397,-.018,.756,.129,.73)
  box(inside,leather,s*.924,.694,0,.09,.464,1.92)
  box(inside,nickel,s*.864,.782,0,.031,.011,1.81)
 }
 // Padded dash lip, stitched vinyl, defroster slots and a hooded instrument binnacle.
 const hide=texture(512,256,(c,w,h)=>{
 c.fillStyle='#ccc';c.fillRect(0,0,w,h)
 for(let i=0;i<22000;i++){c.fillStyle=Math.random()>.5?'#ffffff49':'#18120c41';c.fillRect(Math.random()*w,Math.random()*h,2,1)}
 c.setLineDash([6,4]);c.strokeStyle='#ffefe7';c.lineWidth=1.5;c.strokeRect(4,4,w-8,h-8)})
 leather.map=hide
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
 sign(inside,'V O R O N    /    6 8','#dab88d','#14100e',-.43,.818,.417,.218,.04,pi)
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
 return {wet,car,body,inside,signals,glass,steering,needles,wheels,tail,paint,roof,length}
}
