import {V,pi,lit,flat,mesh,group,disc,box,tube,panel,texture,geo,bake,sign,glow,rand,clamp} from './mesh.js'
import {contains,select,near} from './math.js'
const T=THREE
const mat=(name,color,repeat,normal=false)=>{
 const load=(key,srgb)=>{
  const t=new T.TextureLoader().load('./'+name+'_'+key+'.jpg')
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=6;t.repeat.set(repeat,repeat)
  if(srgb)t.colorSpace=T.SRGBColorSpace
  return t
 }
 return lit(color,.025,.86,{side:2,map:load('Diffuse',true),...(normal?{normalMap:load('nor_gl'),normalScale:new T.Vector2(.47,.47)}:{})})
}
const masonry=[mat('brick_wall_02',0xb7afac,.3,true),mat('concrete_wall_001',0xc6cad3,.21,true),mat('worn_plaster_wall',0xd3ddd8,.168,true),mat('worn_plaster_wall',0xcaac8e,.225,true),mat('dark_planks',0x90725e,.23)]
const slate=lit(0x282e36,.23,.66,{side:2}),steel=lit(0x66696b,.63,.36,{side:2}),paint=lit(0xadb3ae,.15,.57),trim=lit(0x304353,.51,.38)
const sodium=flat(0xffc583),white=flat(0xe4eff7),dark=lit(0x12171e),blue=lit(0x296580),ruby=lit(0x7d2827)
const tiles=mat('grey_roof_tiles',0x909cab,.51,true),gable=lit(0xa28674,0,.79,{side:2})
const band=[0x67988b,0x8292ae,0xad8069,0xc0ad8e].map(c=>lit(c,.04,.68))
const windowMaps=[]
for(let mode=0;mode<3;mode++){
 const on=mode>0
 const map=texture(1024,1024,(ctx,w,h)=>{
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){
   ctx.save();ctx.translate(i*256,j*256)
   const R=n=>rand(i+j*4+mode*35+n)
   ctx.fillStyle='#131b23';ctx.fillRect(0,0,256,256)
   let q=ctx.createLinearGradient(0,4,0,249)
   const colors=[['#152234','#283645','#0b0f18'],['#714329','#ffd08b','#945634'],['#2b424f','#adbbc7','#455461']][mode]
   colors.forEach((v,n)=>q.addColorStop([0,.33,.98][n],v))
   ctx.fillStyle=q;ctx.fillRect(10,12,236,227)
   ctx.fillStyle='#17141658';ctx.fillRect(20,25,48,210);ctx.fillRect(82,60,101,64)
   ctx.fillStyle='#0c1520b0';ctx.fillRect(125,155,113,67)
   if(on){
    ctx.fillStyle='#fff7bd';ctx.beginPath();ctx.ellipse(70+R(2)*135,65,21,6,0,0,7);ctx.fill()
   }
   for(let s=0;s<2;s++){
    let width=R(s+4)*107+10
    for(let k=0;k<width;k+=3){ctx.fillStyle='rgba(25,21,23,'+(.34+.22*Math.sin(k*.39))+')';ctx.fillRect(s?245-k:10+k,12,3,226)}
   }
   if(R(8)>.62)for(let k=18;k<130;k+=8){ctx.fillStyle='#15181c45';ctx.fillRect(10,k,236,4)}
   ctx.fillStyle='#151816';ctx.fillRect(5,6,241,16)
   ctx.fillStyle=on?'#382d26':'#5f6363'
   ctx.fillRect(4,4,248,5);ctx.fillRect(4,4,6,243);ctx.fillRect(244,4,7,242)
   ctx.fillRect(6,238,240,8);ctx.fillRect(151,6,8,232);ctx.fillRect(155,76,90,7)
   if(i%2)ctx.fillRect(74,5,7,234)
   ctx.fillStyle='#1d1b1a';ctx.fillRect(0,246,256,10)
   ctx.restore()
  }
 })
 windowMaps.push(flat([0x92a6c1,0xc0ad98,0x899cb2][mode],{side:2,map}))
}
const face=(g,m,points,w,h,x=0,y=0)=>mesh(g,geo(points.flat(),[x,y,x+w,y,x+w,y+h,x,y+h],[0,1,2,0,2,3]),m)
const ads=new Map()
function lettering(g,label,col,bg,x,y,z,w,h,ang){
 let key=label+'|'+col+bg
 let m=ads.get(key)
 if(!m){
  const t=texture(640,128,c=>{
   c.fillStyle=bg;c.fillRect(0,0,640,128);c.fillStyle=col;c.font='bold 80px Arial';c.textAlign='center'
   c.shadowColor=col;c.shadowBlur=6;c.fillText(label,320,92,591)
  })
  m=flat(0xffffff,{map:t,side:2})
  if(ads.size<140)ads.set(key,m);else m.userData.private=true
 }
 mesh(g,new T.PlaneGeometry(w,h),m,x,y,z).rotation.y=ang
}
// Infer a facade only when height and usage are absent from the source.
export function block(g,b,Y,player,roads,shops,addresses,areas){
 const pts=b.pts.slice()
 if(pts.length<3)return
 const d=Math.hypot(player.x-b.x,player.z-b.z)-b.r,close=d<137,detail=d<88
 const seed=b.x*.21+b.z*.811,v=rand(seed)
 const nearShops=close?shops.filter(t=>contains(b,t.x,t.z)):[]
 const num=close?addresses.find(t=>contains(b,t.x,t.z)):null
 const roof=pts.map(([x,z])=>new T.Vector2(x,z)),area=Math.abs(T.ShapeUtils.area(roof))
 const indices=T.ShapeUtils.triangulateShape(roof,[]).flat()
 if(area<5||!indices.length)return
 const retail=areas.some(q=>['commercial','retail'].includes(q.kind)&&contains(q,b.x,b.z))
 const garage=areas.some(q=>q.kind==='garages'&&contains(q,b.x,b.z))
 const small=area<156,shop=retail||area>4100
 const floors=garage?1:shop?(area>2700?3:area>630?2:1):small?1:area<370?(v>.49?2:1):area>830&&v>.44?9:5
 const h=b.height||floors*3.06+.82,base=Y(b.x,b.z)-.24,top=base+h
 const levels=b.height?Math.max(1,Math.min(50,Math.round((h-.82)/3.06))):floors
 const stripe=band[Math.floor(rand(seed+6)*4)]
 const style=garage?0:shop?1:small&&v<.37?4:Math.floor(v*4)
 const wall=masonry[style]
 mesh(g,geo(roof.flatMap(t=>[t.x,top,t.y]),null,indices),slate)
 const route=close?select(b.x,b.z,roads,true):null
 let best=-Infinity,entrance=-1
 const sides=pts.map(([x,z],i)=>{
  let [u,w]=pts[(i+1)%pts.length],dx=u-x,dz=w-z,L=Math.hypot(dx,dz)
  if(L<.2)return null
  let nx=-dz/L,nz=dx/L
  const mx=(x+u)/2,mz=(z+w)/2
  if(contains(b,mx+nx*.08,mz+nz*.08)){nx*=-1;nz*=-1}
  if(route?.r&&L>3.1){
   const score=.26*Math.min(L,26)+((route.x-mx)*nx+(route.z-mz)*nz)*.27
   if(score>best){best=score;entrance=i}
  }
  return {x,z,dx,dz,L,nx,nz,i}
 })
 // Align the ridge with a long wall, including houses on diagonal streets.
 const longest=sides.filter(Boolean).sort((a,b)=>b.L-a.L)[0]
 const pitched=!garage&&!shop&&levels<=2&&area>26&&area<300&&longest&&d<205
 if(pitched){
  const u=longest.dx/longest.L,w=longest.dz/longest.L
  const proj=pts.map(([x,z])=>[(x-b.x)*u+(z-b.z)*w,(z-b.z)*u-(x-b.x)*w])
  const limits=i=>[Math.min(...proj.map(v=>v[i]))-.22,Math.max(...proj.map(v=>v[i]))+.22]
  const [a,c]=limits(0),[l,r]=limits(1),mid=(l+r)/2,rise=Math.min(3.9,(r-l)*.31)
  const roofPt=(x,z,y)=>[b.x+u*x-w*z,top+y,b.z+w*x+u*z]
  for(const z of [l,r])face(g,tiles,[roofPt(a,z,0),roofPt(c,z,0),roofPt(c,mid,rise),roofPt(a,mid,rise)],c-a,Math.hypot(mid-z,rise))
  for(const x of [a,c])mesh(g,geo([...roofPt(x,l,-.04),...roofPt(x,r,-.04),...roofPt(x,mid,rise)],null,[0,1,2]),gable)
  box(g,slate,b.x+u*.25*(c-a),top+rise,b.z+w*.25*(c-a),.54,1.9,.45)
 }else if(!garage&&close&&levels>2){
  box(g,slate,b.x,top+.87,b.z,4.42,1.74,3.54)
  box(g,steel,b.x,top+1.79,b.z,4.69,.13,3.81)
  box(g,steel,b.x+.91,top+3,b.z,.049,4.9,.049)
 }
 for(const side of sides){
  if(!side)continue
  const {x,z,dx,dz,L,nx,nz,i}=side,ang=-Math.atan2(dz,dx),facing=Math.atan2(nx,nz)
  const point=(t,y,r=0)=>[x+dx*t/L+nx*r,base+y,z+dz*t/L+nz*r]
  const part=(m,t,y,r,w,b,l)=>box(g,m,...point(t,y,r),w,b,l).rotation.y=ang
  const plane=(m,t,y,r,w,b,U,V,u=0,v=0)=>face(g,m,[point(t-w/2,y-b/2,r),point(t+w/2,y-b/2,r),point(t+w/2,y+b/2,r),point(t-w/2,y+b/2,r)],U,V,u,v)
  plane(wall,L*.5,(h-7)*.5,0,L,h+7,L,h+7)
  const door=i===entrance
  const distance=Math.hypot(player.x-x-dx*.5,player.z-z-dz*.5)
  if(L<1.6||distance>232)continue
  const n=Math.max(1,Math.round(L/(shop?3.09:3.64))),span=L/n
  if(close){
   if(levels>=4&&L>5){
    part(stripe,L*.5,1.05,.021,L,1.72,.05)
    for(let k=1;k<levels;k+=3)part(stripe,L*.5,k*3.06+.47,.033,L,.294,.083)
    if(L>14)for(let k=1;k<n;k+=5)part(stripe,k*span,h*.5,.025,.59,h,.072)
   }
   part(slate,L*.5,.31,.06,L,1.02,.224);part(steel,L*.5,h+.015,.035,L+.136,.246,.382)
   if(L>9)part(steel,.23,h/2,.132,.148,h,.157)
   if(floors>2&&L>13)part(masonry[1],L*.42,h+.55,-2,4.2,1.1,2.4)
   if(style===1||style===2){
    for(let f=1;f<=levels;f++)part(slate,L/2,.56+3.06*f,.006,L,.038,.025)
    if(detail)for(let r=1;r<n;r++)part(slate,r*span,h*.5,.007,.035,h,.024)
   }
  }
  if(garage||(small&&L<3.7)){
   if(close&&L>3.8)for(let t=2;t<L-1.6;t+=3.82){
    part(v<.5?trim:ruby,t,1.55,.079,3.54,2.8,.15)
    part(slate,t,1.55,.164,.03,2.8,.032)
    part(steel,t,1.14,.18,.38,.064,.043)
   }
   continue
  }
  const main=Math.floor(n/2)
  let panes=new Map()
  for(let k=0;k<n;k++){
   const col=(k+.5)*span
   if(close&&door&&k===main&&L>3){
    part(trim,col,1.55,.072,1.89,2.75,.161);part(dark,col,1.55,.161,.047,2.76,.036)
    part(steel,col+.115,1.38,.22,.041,.46,.094)
    part(slate,col,2.93,.77,2.83,.183,1.79);part(white,col,2.81,.58,.629,.045,.089)
    for(let s=0;s<3;s++)part(masonry[1],col,.04+.104*s,.94-.15*s,2.46,.17,1.93-s*.26)
    if(num)lettering(g,String(num.name), '#f8f6dd','#18426c',...point(col+1.23,2.15,.095),.61,.39,facing)
   }
   for(let f=0;f<levels;f++){
    if(door&&k===main&&!f)continue
    const id=seed+k*3.4+f*72.01+i*31,litRoom=rand(id+.19)
    const display=shop&&!f
    const balcony=distance<165&&!shop&&f&&n>3&&((k+1)%5===0||(k+2)%5===0)
    const ww=span*(display?.944:balcony?.917:style===0?.512:.574)
    const hh=display?1.98:1.55,y=2.01+f*3.06-(display?.158:0),r=balcony?1.108:.089
    const styleId=litRoom<(display?.88:.245)?(rand(id+4)>.29?1:2):0
    const coords=panes.get(styleId)||{P:[],I:[],uv:[]};panes.set(styleId,coords)
    const idx=coords.P.length/3,ix=Math.floor(rand(id+1)*4)*.25,iy=Math.floor(rand(id+2)*4)*.25
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
     coords.P.push(...point(col+(a-.5)*ww,y+(b-.5)*hh,r))
     coords.uv.push(ix+.002+a*.246,iy+.002+b*.246)
    }
    coords.I.push(idx,idx+1,idx+2,idx,idx+2,idx+3)
    if(balcony){
     part(slate,col,y-1.245,.49,ww+.24,.152,1.38)
     if(distance<99){
      for(const u of [-.25,0,.25])part(paint,col+ww*u,y+.031,1.135,.045,1.71,.074)
      part(paint,col,y+.845,1.127,ww+.1,.071,.104)
      part(steel,col,y+.39,1.122,ww,.026,.057)
     }
     part(v>.52?stripe:paint,col,y-.914,1,ww+.143,.764,.179)
     for(const side of [-1,1])part(steel,col+side*(ww+.099)/2,y+.042,.524,.105,2.44,1.132)
     part(slate,col,y+1.13,.53,ww+.25,.091,1.34)
    }else if(detail&&distance<85){
     part(steel,col,y-hh/2,.125,ww+.16,.087,.234)
     if(distance<60)for(const r of [-1,1])part(paint,col+r*ww*.5,y,.1,.049,hh,.079)
     if(f&&rand(id+18)<.12)part(paint,col+.36,y-1.17,.237,.78,.466,.437)
    }
   }
  }
  for(const [id,q] of panes)mesh(g,geo(q.P,q.uv,q.I),windowMaps[id])
  if(door&&nearShops.length&&L>6){
   const shops=nearShops.slice(0,Math.min(3,Math.max(1,Math.floor(L/6))))
   shops.forEach(({name,kind},j)=>{
    const x=(j+.5)*L/shops.length,pos=point(x,3.36,.281),w=Math.min(L/shops.length-.3,Math.max(3.2,name.length*.47))
    const color=kind==='pharmacy'?'#65ffab':j===1?'#ffc989':'#fff2e1'
    part(slate,x,3.36,.133,w+.12,.827,.241)
    lettering(g,name.toUpperCase(),color,j===1?'#631721':'#18232b',...pos,w,.736,facing)
   })
  }
 }
}
export function stop(g,x,y,z,angle,name){
 const b=group(g,x,y,z);b.rotation.y=angle
 box(b,slate,0,2.693,0,5.58,.133,2.11);box(b,trim,0,2.794,0,5.72,.124,2.24)
 box(b,white,0,2.596,.586,4.74,.043,.081)
 box(b,blue,0,1.372,-.804,5.213,2.536,.075)
 for(let s of [-1,1]){
  box(b,trim,2.605*s,1.33,0,.089,2.66,1.78)
  box(b,steel,s*1.54,.255,-.39,.082,.51,.281)
 }
 for(let j=0;j<4;j++)box(b,masonry[4],0,.536,-.643+j*.142,4,.075,.131)
 for(let j=0;j<3;j++)box(b,masonry[4],0,.758+j*.126,-.72,4,.104,.067)
 for(let u of [-2.57,-1.47,1.47,2.57])box(b,steel,u,1.36,-.736,.07,2.6,.105)
 lettering(b,name||'Остановка','#f2f7ff','#124670',0,2.22,-.727,3.48,.57,0)
 box(b,steel,3.41,1.77,.5,.067,3.54,.077)
 box(b,blue,3.41,3.04,.5,.824,1.065,.09)
 lettering(b,'А','#fff','#174d9b',3.41,3.04,.554,.662,.691,0)
 glow(b,0xb7eaff,0,2.562,.55,5,1.1,.39)
 bake(b)
}
