import {V,pi,lit,flat,mesh,group,disc,box,ring,tube,panel,texture,geo,bake,sign,glow,clamp} from './mesh.js'
const T=THREE
const mix=(x,y,t)=>x+(y-x)*t
export function skin(g,m,U,W,sample){
 const P=[],uv=[],I=[]
 for(let j=0;j<=W;j++)for(let i=0;i<=U;i++){
  const k=j*(U+1)+i
  P.push(...sample(i/U,j/W));uv.push(i/U,j/W)
  if(i*j)I.push(k-U-2,k-U-1,k,k-U-2,k,k-1)
 }
 return mesh(g,geo(P,uv,I),m)
}
export function fillet(g,m,x,y,z,w,h,d,r=.015){
 const b=new T.BoxGeometry(w,h,d,5,5,5),pos=b.attributes.position,n=b.attributes.normal
 const inside=V(w/2,h/2,d/2).addScalar(-Math.min(r,w*.49,h*.49,d*.49)),lo=inside.clone().negate()
 r=Math.min(r,w*.49,h*.49,d*.49)
 for(let i=0;i<pos.count;i++){
  const v=V().fromBufferAttribute(pos,i),center=v.clone().clamp(lo,inside)
  v.sub(center).normalize();n.setXYZ(i,v.x,v.y,v.z)
  center.addScaledVector(v,r);pos.setXYZ(i,center.x,center.y,center.z)
 }
 return mesh(g,b,m,x,y,z)
}
export function shapeCar(parts){
 const {opt,shell,body,glass,paint,nickel,steel,black,glassMat,tail,signals,amber,env,roof}=parts
 const sport=opt.type===1,regal=opt.type===2,half=sport?2.708:regal?3.05:2.935
 const front=sport?1.595:regal?1.89:1.75,rear=sport?-1.596:regal?-1.83:-1.73
 const a=regal?-1.91:sport?-1.75:-1.525,b=1.008,c=regal?-1.52:sport?-.56:-.991,e=.538
 const trim=lit(opt.chrome?0xdde1e0:0x85868b,.82,.16,{envMap:env,envMapIntensity:2.4,side:2})
 const flank=z=>{
  const t=z/half,back=Math.exp(-((z-rear)**2)*1.25),nose=Math.exp(-((z-front)**2)*1.32)
  const w=(sport?.973:1.012)+(sport?.118:.06)*back+.051*nose-.043*t**8-.031*t**24
  const shoulder=.952+.056*nose+back*(sport?.118:.049)+.063*Math.max(0,-t)**4-(sport?.103:.036)*t**10
  const deck=.948+(sport?.066:.029)*back-.021*t**6-(sport?.078:.034)*t**10
  const da=Math.abs(z-rear),db=Math.abs(z-front),d=Math.min(da,db),skirt=da<db&&opt.skirt
  const arch=skirt?.474:.46,base=skirt?.415:.34
  let sill=.105+.058*t**6
  if(d<arch) sill=base+(skirt?.123:.459)*Math.sqrt(1-(d/arch)**(skirt?4:2))
  else if(d<arch+.045)sill=mix(base,sill,(d-arch)/.045)
  return {w,sill,shoulder,deck}
 }
 const sideX=(z,k)=>{
  const {w,sill,shoulder}=flank(z)
  return w-.092*(1-k)**4+.021*Math.sin(k*3.13)+.012*Math.exp(-((k-.76)**2)*420)-.012*k**20
 }
 for(const s of [-1,1]){
  skin(shell,paint,23,264,(k,t)=>{
    let z=(t*2-1)*half,{sill,shoulder}=flank(z)
    return [s*sideX(z,k),mix(sill,shoulder,k),z]
  })
  skin(shell,paint,14,140,(v,t)=>{
   const z=(t*2-1)*half,{w,shoulder,deck}=flank(z)
   return [s*mix(sideX(z,1),.746,v*v),mix(shoulder,deck,v**3)+.027*Math.sin(v*pi),z]
  })
  const line=(m,count,lo,hi,f,r)=>tube(shell,m,Array.from({length:count+1},(_,i)=>f(mix(lo,hi,i/count))),r)
  line(opt.chrome?trim:paint,56,-half,half,z=>[s*(sideX(z,1)-.047),flank(z).shoulder+.024,z],.007)
  line(nickel,48,-half+.06,half-.1,z=>[s*.748,flank(z).deck-.002,z],.005)
  for(const hub of [rear,front]){
   const covered=hub===rear&&opt.skirt
   line(covered?trim:paint,58,-.514,.514,t=>{
    const z=hub+t
    return [s*(flank(z).w-.012),flank(z).sill+.012,z]
   },.016)
   skin(shell,black,64,1,(v,k)=>{
    const z=hub+(v-.5)*1.03
    return [s*mix(flank(z).w-.015,.749,k),flank(z).sill+.01,z]
   })
  }
  for(const door of (regal?[-1.268,-.24,.961]:[sport?-1.04:-.874,.947])){
   line(black,15,.08,1,k=>{
     const z=door+(k-.6)*(door>0?.054:-.065),{sill,shoulder}=flank(z)
     return [s*(sideX(z,k)+.003),mix(sill,shoulder,k),z]
   },.005)
   if(door<.1){
    const z=door+.193,x=s*sideX(z,.833)
    fillet(shell,black,x,.818,z,.029,.053,.212,.013)
    fillet(shell,trim,x+s*.016,.828,z,.03,.021,.19,.009)
    disc(shell,nickel,x,.769,z-.041,.014,.028,'x')
   }
  }
  line(trim,16,rear+.54,front-.54,z=>[s*(flank(z).w-.045),.146,z],.018)
  for(const z of [rear-.643,front+.674])fillet(shell,z>0?amber:tail,s*(sideX(z,.54)+.003),.58,z,.012,.024,.135,.005)
  if(opt.fin){
   skin(shell,paint,14,18,(k,t)=>{
    const z=-half+(half+a)*t,h=flank(z).shoulder
    return [s*(sideX(z,1)-.04+.037*Math.cos(k*pi)),h+.009+(1-t)**2*.161*Math.sin(pi*k),z]
   })
   line(trim,18,-half,a,z=>[s*(sideX(z,1)-.04),flank(z).shoulder+.012+.16*((a-z)/(half+a))**2,z],.009)
  }
  const divider=regal?-.24:sport?-.65:-.64
  const side=(u,k)=>{
   const z=mix(mix(a,b,u),mix(c,e,u),k)
   return [s*(.949-.17*k+.017*Math.sin(k*pi)),mix(.951,roof-.025,k),z]
  }
  skin(glass,glassMat,12,8,side)
  skin(shell,paint,8,16,(u,k)=>side(u*(sport?.315:regal?.151:.163)*(1-.29*k),k))
  for(let m of [0,1]){
   line(m?paint:trim,9,0,1,k=>side(m,k),m?.037:.02)
   line(m?nickel:trim,14,0,1,u=>side(u,m),.014)
  }
  line(regal?trim:black,10,0,1,k=>side((divider-a)/(b-a),k),regal?.029:.013)
  tube(shell,nickel,[[s*.957,.947,.684],[s*1.092,1.016,.71],[s*1.131,1.047,.708]],.018)
  disc(shell,paint,s*1.128,1.046,.71,.086,.102)
  ring(shell,trim,s*1.128,1.046,.658,.077,.006)
  disc(shell,nickel,s*1.128,1.046,.655,.076,.008)
 }
 for(const [lo,hi,dir] of [[a,c,-1],[b,e,1]]){
  const window=(u,k)=>[(u*2-1)*mix(.95,.779,k),mix(.951,roof-.024,k)+.018*Math.sin(k*pi),mix(lo,hi,k)+dir*(1-(2*u-1)**2)*(.034+.025*Math.sin(k*pi))]
  skin(glass,glassMat,30,13,window)
  for(const k of [0,1])tube(shell,k?trim:black,Array.from({length:21},(_,i)=>window(i/20,k)),.016)
 }
 skin(shell,paint,40,28,(u,t)=>{
  const x=u*2-1,z=t*2-1
  return [.79*x,roof+.047-.031*x*x-.036*x**8-.023*z**6,mix(c-.058,e+.058,t)-z*.044*x**8]
 })
 const hood=(x,z)=>flank(z).deck+.023*(1-(x/.746)**2)+(sport?.075:.013)*Math.exp(-((x/.363)**6))+.012*Math.exp(-((x/.043)**2))
 for(const [start,end] of [[-half,a-.016],[b+.016,half]]){
  skin(shell,paint,56,40,(v,t)=>{
   const x=(v-.5)*1.492,z=mix(start,end,t)
   return [x,hood(x,z),z]
  })
  for(const s of [-1,1])tube(shell,black,Array.from({length:31},(_,i)=>{
   const z=mix(start,end,i/30)
   return [s*.744,hood(.744,z),z]
  }),.0045)
 }
 if(opt.scoop)for(const s of [-1,1]){
  fillet(shell,paint,s*.208,1.025,1.768,.338,.123,.93,.039).rotation.x=.039
  fillet(shell,black,s*.208,1.024,2.233,.276,.058,.02,.009)
  for(let j=0;j<3;j++)box(shell,nickel,s*.208,1.005+j*.014,2.244,.26,.003,.008)
 }
 box(shell,black,0,.225,0,1.53,.174,half*1.93)
 parts.head=ends({...parts,half,sport,regal,trim,flank})
 return {c,e,front,rear,half,head:parts.head}
}
// The front header, tail panel and bumper all wrap around the end of each fender.
function ends({opt,body,shell,half,sport,regal,trim,nickel,steel,black,paint,tail,signals,amber,env,flank}){
 const reflector=lit(0xc3c6ce,.86,.084,{envMap:env,envMapIntensity:3,side:2})
 const ruby=lit(0x670710,.32,.18,{envMap:env,emissive:0x470203})
 const beam=flat(opt.lamps),reverse=lit(0x858588,.63,.24)
 const lens=texture(256,256,(c,w,h)=>{
  const grad=c.createRadialGradient(124,125,4,126,126,129)
  for(const [at,color] of [[0,'#fff'],[.33,'#f8eadd'],[.67,'#b4b8c2'],[.85,'#66616a'],[1,'#100e12']])grad.addColorStop(at,color)
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  for(let i=0;i<256;i+=9){c.fillStyle='#00000044';c.fillRect(i,0,2,h);c.fillStyle='#ffffff77';c.fillRect(i+3,0,2,h)}
  for(let i=12;i<128;i+=14){c.beginPath();c.arc(128,128,i,0,pi*2);c.strokeStyle='#19150955';c.lineWidth=2;c.stroke()}
 })
 beam.map=lens;beam.side=2
 for(let dir of [-1,1]){
  const front=dir===1,W=flank(dir*half).w
  const crest=x=>(front&&!sport?.116:.038)*(1-Math.abs(x))-.049*x**10
  const end=(x,depth)=>dir*(half+depth+crest(x))
  const belt=(mat,y,h,d,r,w=1.006)=>{
   skin(shell,mat,56,16,(u,v)=>{
    const x=(u*2-1)*w,theta=2*pi*v
    return [x,y+h*Math.sign(Math.sin(theta))*Math.abs(Math.sin(theta))**.45+.036*x**6,end(x,d+r*Math.sign(Math.cos(theta))*Math.abs(Math.cos(theta))**.45-.091*(x/w)**18)]
   })
  }
  fillet(shell,paint,0,.511,dir*(half-.064),W*2,.768,.15,.057)
  skin(shell,paint,60,8,(u,v)=>{
   const x=(u*2-1)*W
   return [x,mix(.166,flank(half*dir).deck+.014+.042*(x/W)**8,v),end(x,.01-.033*(2*v-1)**8)]
  })
  skin(shell,paint,60,6,(u,v)=>{
   const x=(u*2-1)*W
   const h=flank(half*dir).deck+.014+.042*(x/W)**8
   return [x,h+.019*Math.sin(pi*v),mix(dir*(half-.055),end(x,-.018),v)]
  })
  belt(paint,.206,.104,.018,.111,W+.018)
  belt(nickel,.34,.077,.068,.102,W+.045)
  belt(black,.332,.027,.169,.017,W+.021)
  belt(trim,.398,.008,.148,.018,W+.026)
  belt(black,.16,.031,.083,.073,W*.91)
  if(front){
   const b=sport?.536:regal?.728:.704
   belt(black,.62,.207,.04,.026,b+.036)
   for(let j=0;j<(regal?31:21);j++){
    const x=b*(j/(regal?15:10)-1)
    box(shell,regal?trim:nickel,x,.628,end(x,.076),.009,.397,.017)
   }
   for(let j=0;j<=(regal?4:11);j++){
    const v=j/(regal?4:11)
    tube(shell,j===0||v===1?trim:nickel,Array.from({length:29},(_,i)=>{
     const x=b*(i/14-1)
     return [x,.431+v*.39+(sport?0:.036*Math.abs(x)),end(x,.089)]
    }),v===1||!j?.011:.0055)
   }
   for(let s of [-1,1])for(let j=0;j<2;j++){
    const x=s*(sport?.642+.202*j:.839),y=sport?.648:.519+j*.224,z=half+.082,R=sport?.095:.106
    disc(shell,nickel,x,y,z-.038,R+.025,.143)
    disc(shell,black,x,y,z+.035,R+.007,.012)
    ring(shell,reflector,x,y,z+.047,R,.008)
    ring(shell,steel,x,y,z+.052,R*.88,.007)
    skin(shell,reflector,40,9,(a,k)=>[x+R*k*Math.cos(a*2*pi),y+R*k*Math.sin(a*2*pi),z+.043*k*k])
    mesh(shell,new T.CircleGeometry(R*.854,48),beam,x,y,z+.055)
    disc(shell,reflector,x,y,z+.056,.019,.005)
    glow(body,opt.lamps,x,y,z+.08,1.34,.9,.42)
    glow(body,opt.lamps,x,y,z+.09,2.4,.061,.32)
   }
   tube(shell,trim,[[-.072,.757,end(0,.1)],[0,.702,end(0,.11)],[.072,.757,end(0,.1)]],.009)
  }else{
   const z=-half
   belt(sport?black:paint,.647,.18,.029,.029,W*.987)
   belt(trim,.839,.009,.045,.013,W)
   belt(nickel,.462,.009,.052,.022,W*.954)
   for(let s of [-1,1]){
    if(sport){
     const x=.646*s
     fillet(shell,nickel,x,.652,z-.078,.602,.192,.086,.031)
     fillet(shell,ruby,x,.652,z-.125,.573,.158,.024,.012)
     for(let j=0;j<3;j++){
      const u=x+(j-1)*.177
      fillet(shell,tail,u,.658,z-.141,.159,.092,.012,.005)
      for(let f=0;f<3;f++)box(shell,ruby,u,.631+f*.025,z-.149,.161,.006,.003)
     }
    }else if(regal){
     fillet(shell,trim,s*.873,.716,z-.069,.147,.557,.135,.043)
     fillet(shell,ruby,s*.873,.724,z-.139,.12,.485,.034,.016)
     for(let k=0;k<11;k++)box(shell,tail,s*.873,.529+k*.038,z-.158,.093,.027,.008)
     fillet(shell,nickel,s*.605,.575,z-.102,.309,.09,.024,.011)
     box(shell,reverse,s*.605,.575,z-.117,.287,.058,.006)
    }else{
     for(let j=0;j<3;j++){
      const x=s*(.863-j*.207),d=z-.079-j*.012
      disc(shell,trim,x,.65,d,.101,.104)
      disc(shell,black,x,.65,d-.056,.094,.009)
      disc(shell,ruby,x,.65,d-.064,.086,.012)
      ring(shell,tail,x,.65,d-.074,.073,.011)
      ring(shell,tail,x,.65,d-.074,.053,.007)
      disc(shell,j===2?reverse:tail,x,.65,d-.075,.03,.008)
      ring(shell,trim,x,.65,d-.083,.034,.003)
     }
    }
    const tx=regal?.87:sport?.649:.709
    glow(body,0xff1608,s*tx,.666,z-.204,1.36,.63,.54)
    disc(shell,nickel,s*.672,.142,z-.118,.067,.186)
    disc(shell,black,s*.672,.142,z-.214,.058,.012)
    ring(shell,trim,s*.672,.142,z-.222,.059,.004)
   }
   fillet(shell,black,0,.549,z-.11,.588,.174,.07,.019)
   fillet(shell,trim,0,.552,z-.149,.548,.132,.013,.005)
   sign(shell,['К 031 РС   31','Х 071 ЕЕ   31','О 063 ОО   31'][opt.type],'#141519','#c7c5bc',0,.553,z-.157,.512,.11,pi)
   sign(shell,['В О Р О Н','Г Р О М','Р Е Г Е Н Т'][opt.type],'#bcc0c3','#080a0d',0,.755,z-.111,.334,.058,pi)
   for(let d of [-1,1])disc(shell,steel,d*.236,.553,z-.16,.006,.007)
  }
  for(const s of [-1,1])box(signals[s===1?0:1],amber,s*.794,.399,dir*(half+.189),.174,.038,.016)
 }
 const lamp=new T.SpotLight(opt.lamps,102,49,.494,.74,1.88)
 lamp.position.set(0,.635,half+.231);body.add(lamp,lamp.target);lamp.target.position.set(0,-.96,17)
 return {beam,lamp,glints:body.children.filter(t=>t.isSprite&&t.position.z>0)}
}
