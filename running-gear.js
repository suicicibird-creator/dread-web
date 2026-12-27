import {V,pi,lit,flat,mesh,group,disc,box,ring,tube,texture,bake} from './mesh.js'
import {skin,fillet} from './coachwork.js'
export function wheelsFor({car,opt,env,steel,rubber,nickel,black,front,rear}){
 const wheels=[],caliper=lit(opt.rims===1?0x35312d:0x9c140e,.42,.29)
 const r=[.266,.213,.252][opt.rims],wire=opt.rims===1
 const alloy=lit(wire||opt.chrome?0xd4d7da:0x37393c,.89,.158,{envMap:env,envMapIntensity:2,side:2})
 const rim=lit(0xc0c0be,.87,.13,{envMap:env,envMapIntensity:2,side:2})
 const wall=lit(0xdcd9c8,0,.6)
 rubber.side=2
 const lettering=texture(512,512,c=>{
  c.translate(256,256);c.textAlign='center';c.font='bold 14px Arial'
  for(const word of ['S E V E R   •   T O U R I N G',opt.winter?'W I N T E R   M + S':'2 5 5    /    4 0    R 2 0']){
   c.save();c.rotate(-word.length*.022)
   for(let ch of word){c.fillStyle='#484a4b';c.fillText(ch,0,-218);c.fillStyle='#222326';c.fillText(ch,1,-217);c.rotate(.044)}
   c.restore();c.rotate(Math.PI)
  }
 })
 const label=flat(0x929292,{map:lettering,transparent:true,depthWrite:false,side:2})
 for(const s of [-1,1])for(const hub of [front,rear]){
  const base=group(car,s*(hub===rear?.927:.918),.373,hub),wheel=group(base)
  wheels.push({base,wheel,front:hub===front,hub})
  // Lathed sidewall, rounded shoulders and recessed circumferential grooves.
  const profile=[[-.105,r],[-.121,r+.025],[-.124,.303],[-.119,.33],[-.108,.353],[-.096,.369],[-.084,.373]]
  for(let i of [-.058,-.019,.019,.058])profile.push([i-.004,.373],[i-.003,.364],[i+.003,.364],[i+.004,.373])
  profile.push([.084,.373],[.098,.367],[.112,.352],[.124,.321],[.126,.297],[.118,r+.011],[.104,r])
  skin(wheel,rubber,76,profile.length-1,(u,t)=>{
   const [x,y]=profile[Math.round(t*(profile.length-1))]
   return [s*x,y*Math.cos(u*2*pi),y*Math.sin(u*2*pi)]
  })
  for(let j=0;j<52;j++){
   const a=j*pi/26
   for(let k of [-1,1]){
    const cut=box(wheel,black,k*.077,.371*Math.cos(a),.371*Math.sin(a),.049,.003,opt.winter?.007:.003)
    cut.rotation.order='XYZ';cut.rotation.set(a,.31*k,0)
   }
  }
  for(const rad of [r+.012,.334,.345])ring(wheel,rubber,s*(rad>.33?.116:.124),0,0,rad,.0025,'x',56)
  mesh(wheel,new THREE.PlaneGeometry(.72,.72),label,s*.128).rotation.y=s*pi/2
  disc(wheel,black,-s*.069,0,0,r,.051,'x')
  disc(wheel,steel,s*.061,0,0,.187,.024,'x')
  ring(wheel,steel,s*.075,0,0,.159,.003,'x',40)
  for(let i=0;i<26;i++){
   const a=pi*i/13
   mesh(wheel,new THREE.CircleGeometry(.0052,6),black,s*.074,.15*Math.cos(a),.15*Math.sin(a)).rotation.y=s*pi/2
  }
  fillet(base,caliper,s*.071,0,.159,.061,.192,.076,.026)
  ring(wheel,rim,s*.112,0,0,r,.009,'x',72)
  ring(wheel,alloy,s*.097,0,0,r-.012,.013,'x',64)
  if(wire){
   ring(wheel,wall,s*.124,0,0,.293,.012,'x',72)
   disc(wheel,alloy,s*.139,0,0,.092,.047,'x')
  }
  const count=[5,36,10][opt.rims]
  for(let j=0;j<count;j++){
   const a=j*2*pi/count
   if(wire){
    for(let k of [-1,1])tube(wheel,alloy,[[s*.127,.072*Math.cos(a),.072*Math.sin(a)],[s*.101,(r-.01)*Math.cos(a+.33*k),(r-.01)*Math.sin(a+.33*k)]],.0026)
   }else{
    for(let k of [-1,1])skin(wheel,alloy,7,9,(v,t)=>{
     const R=.045+(r-.048)*t,A=a+k*(.04+Math.pow(t,1.9)*(opt.rims===2?.093:.159))
     const wide=(opt.rims===2?.009:.016)*Math.cos(v*pi*2)
     return [s*(.113+.023*Math.sin(t*pi)+.009*Math.sin(v*pi*2)),R*Math.cos(A)-wide*Math.sin(A),R*Math.sin(A)+wide*Math.cos(A)]
    })
   }
  }
  disc(wheel,alloy,s*.127,0,0,.068,.066,'x')
  disc(wheel,nickel,s*.162,0,0,.038,.009,'x')
  ring(wheel,rim,s*.168,0,0,.028,.002,'x',28)
  for(let i=0;i<5;i++){
   const a=i*pi*.4
   mesh(wheel,new THREE.CylinderGeometry(.009,.009,.012,6),rim,s*.164,.05*Math.cos(a),.05*Math.sin(a)).rotation.z=pi/2
  }
  bake(wheel)
 }
 return wheels
}
