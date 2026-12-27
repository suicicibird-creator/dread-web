import {localTraffic} from './coach-pack.js'
import {block,stop} from './district.js'
import {elevation,clearance,landGrid} from './terrain.js'
import {sapling,plantBeds,crossSign} from './verge.js'
import {V,pi,lit,flat,mesh,group,disc,box,tube,geo,bake,sign,glow,rand,clamp,dispose} from './mesh.js'
import {station,post,tree,dark,metal,red,lamp,ice,line,concrete,grass,snow,water,soil,paving,parking,meadow} from './scene.js'
const T=THREE, dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const cities={'Старый Оскол':[51.2863,37.8057],'Москва':[55.7521,37.6104],'Санкт-Петербург':[59.932,30.346],'Казань':[55.789,49.122],'Белгород':[50.596,36.587],'Краснодар':[45.034,38.976],'Мурманск':[68.969,33.074],'Сочи':[43.588,39.721],'Екатеринбург':[56.838,60.597],'Красноярск':[56.009,92.861],'Владивосток':[43.116,131.886],'Новосибирск':[55.03,82.92],'Иркутск':[52.28,104.29],'Якутск':[62.028,129.733],'Калининград':[54.71,20.51]}
const width={motorway:19,trunk:17,primary:15,secondary:11,tertiary:9,residential:7,unclassified:6,minor:6,service:4.7,living_street:5,track:4,path:1.55,footway:1.8,pedestrian:3,steps:1.5,cycleway:2}
import {select,contains,near} from './math.js'
export class World{
 constructor(scene,road,notify){this.scene=scene;this.road=road;this.note=notify;this.tile=new Map();this.dem=new Map();this.snow=false;this.roads=[];this.stops=[];this.actors=[];this.last={x:1e6,z:0};this.terrain=true}
 async load(x,y){
 let id=x+'/'+y
 if(this.tile.has(id))return this.tile.get(id)
 let job=(async()=>{
 let X=Math.floor(x/4),Y=Math.floor(y/4),key=X+'/'+Y
 if(!this.dem.has(key))this.dem.set(key,(async()=>{
 let img=new Image();img.src='/dem/'+key;await img.decode()
 let c=document.createElement('canvas');c.width=c.height=256;let ctx=c.getContext('2d');ctx.drawImage(img,0,0)
 let data=ctx.getImageData(0,0,256,256).data,arr=new Float32Array(65536)
 for(let i=0;i<arr.length;i++)arr[i]=data[i*4]*256+data[i*4+1]-32768+data[i*4+2]/256
 return arr
 })().catch(()=>null))
 let [res,map]=await Promise.all([fetch('/map/'+id),this.dem.get(key)])
 if(!res.ok)throw Error('Карта недоступна')
 let json=await res.json()
 return {json,map,x,y}
 })();this.tile.set(id,job)
 try{return await job}catch(e){this.tile.delete(id);throw e}
 }
 height(x,z){
 const h=elevation(this.heights,this.u+x/this.scale,this.v+z/this.scale)
 return h===null?0:h-this.datum
 }
 async start(lat,lon){
 this.version=(this.version||0)+1;this.heights=new Map();this.active=new Map();this.last={x:Infinity,z:0};this.base=null
 this.u=(lon+180)/360*16384;this.v=(1-Math.asinh(Math.tan(lat*pi/180))/pi)*8192;this.scale=40075016.69*Math.cos(lat*pi/180)/16384
 let t=await this.load(Math.floor(this.u),Math.floor(this.v))
 this.datum=0;this.add(t);this.datum=this.height(0,0);this.terrain=!!t.map
 let road=select(0,0,this.rows('roads'),true)
 if(!road.r)throw Error('В этой точке нет дороги. Укажи координаты ближе к улице.')
 if(road.r.dx<0)road.angle+=pi
 road.x-=Math.cos(road.angle)*road.r.w*(road.r.w>12?.132:.22);road.z+=Math.sin(road.angle)*road.r.w*(road.r.w>12?.132:.22)
 this.base={x:road.x,z:road.z,angle:road.angle}
 this.refresh(road,true);return this.base
 }
 rows(n){return [...this.active.values()].flatMap(t=>t[n])}
 add(t){
 let {x,y,json:b,map}=t;this.heights.set(Math.floor(x/4)+'/'+Math.floor(y/4),map)
 let data={roads:[],houses:[],areas:[],fuel:[],labels:[],sites:[],shops:[],stops:[],addresses:[]},pt=(u,v)=>[(x+u/4096-this.u)*this.scale,(y+v/4096-this.v)*this.scale]
 for(let [key,items] of Object.entries(b))for(let [p,q] of items){
 let points=[];for(let i=0;i<q.length;i+=2)points.push(pt(q[i],q[i+1]))
 if(!points.length)continue
 const at={x:points[0][0],z:points[0][1],name:p.name_ru||p.name}
 if(key==='public_transport'&&p.kind==='bus_stop')data.stops.push(at)
 if(key==='addresses'&&p.housenumber)data.addresses.push({...at,name:p.housenumber})
 if(key==='pois'&&at.name&&(p.shop||['public_building','pharmacy','library','cafe','bar','fast_food','cinema'].includes(p.amenity)))data.shops.push({...at,kind:p.amenity||p.shop})
 if(key==='streets'||key==='street_labels'){
 let w=width[p.kind];if(!w||p.tunnel)continue
 for(let i=1;i<points.length;i++){
 let [a,c]=points[i-1],[e,f]=points[i],L=Math.hypot(e-a,f-c)
 if(L<.1)continue
 data[key==='streets'?'roads':'labels'].push({x:a,z:c,dx:(e-a)/L,dz:(f-c)/L,len:L,w,kind:p.kind,name:p.name_ru||p.name})
 }
 }else if(key==='pois'&&p.amenity==='fuel')data.fuel.push({x:points[0][0],z:points[0][1],type:'fuel',name:p.name||'АЗС'})
 else if(points.length>=3&&['buildings','water_polygons','land','street_polygons','sites'].includes(key)){
 let [a,c]=points[0],minX=a,maxX=a,minZ=c,maxZ=c
 for(let [u,v] of points){minX=Math.min(minX,u);minZ=Math.min(minZ,v);maxX=Math.max(maxX,u);maxZ=Math.max(maxZ,v)}
 let h={pts:points,x:(minX+maxX)/2,z:(minZ+maxZ)/2,minX,maxX,minZ,maxZ,r:Math.hypot(maxX-minX,maxZ-minZ)/2,kind:key==='water_polygons'?'water':p.kind}
 if(key==='buildings'){h.height=clamp(parseFloat(p.height)||3*parseFloat(p.levels)||0,0,350);data.houses.push(h)}
 else if(key==='street_polygons'||['parking','garages','commercial','retail','playground'].includes(h.kind))data.sites.push(h)
 else if(['water','forest','park','grassland','sand','wetland','grass','garages','wood','scrub'].includes(h.kind))data.areas.push(h)
 }
 }
 this.active.set(x+'/'+y,data)
 }
 refresh(p,force=false){
 if(!this.base)return
 let U=this.u+p.x/this.scale,V=this.v+p.z/this.scale,r=405/this.scale
 this.pending??=new Set()
 for(let x=Math.floor(U-r);x<=Math.floor(U+r);x++)for(let y=Math.floor(V-r);y<=Math.floor(V+r);y++){
 let key=x+'/'+y,ver=this.version
 if(this.pending.has(key)||this.active.has(key))continue
 this.pending.add(key)
 this.load(x,y).then(t=>{if(ver===this.version){this.add(t);this.dirty=true}this.pending.delete(key)}).catch(()=>{this.note('Участок карты не загрузился. Повтор через 20 секунд');setTimeout(()=>this.pending.delete(key),20000)})
 }
 if(!force&&!this.dirty&&dist(p,this.last)<92)return
 this.dirty=false;this.last={x:p.x,z:p.z}
 for(let id of this.active.keys()){let [x,y]=id.split('/').map(Number);if(Math.abs(x+.5-U)>1.65||Math.abs(y+.5-V)>1.65)this.active.delete(id)}
 while(this.tile.size>24)this.tile.delete(this.tile.keys().next().value)
 this.rebuild(p)
 }
 rebuild(p){
 if(this.g)dispose(this.g)
 let g=this.g=group(this.scene),ground=group(g),Y=(x,z)=>this.height(x,z)
 this.ground=ground;this.roads=this.rows('roads').filter(r=>near(p.x,p.z,r).d<390);this.labels=this.rows('labels')
 this.houses=this.rows('houses').filter(b=>dist(p,b)<370+b.r);this.areas=this.rows('areas').filter(b=>dist(p,b)<350+b.r)
 const gap=clearance(this.roads)
 const land=landGrid(p,Y,gap,this.snow)
 mesh(ground,geo(land.p,null,land.ix),this.snow?snow:grass)
 for(let a of this.areas){
 if(a.kind==='water'||a.kind==='wetland'){let poly=a.pts.map(([x,z])=>new T.Vector2(x,z)),ix=T.ShapeUtils.triangulateShape(poly,[]).flat();water.side=2;mesh(ground,geo(poly.flatMap(q=>[q.x,Y(q.x,q.y)+.018,q.y]),null,ix),water)}
 else if(['forest','park','wood','scrub'].includes(a.kind)){
 for(let i=0;i<Math.min(130,a.r*1.6);i++){
 let x=a.minX+(a.maxX-a.minX)*rand(i+a.z),z=a.minZ+(a.maxZ-a.minZ)*rand(i+a.x)
 if(Math.hypot(x-p.x,z-p.z)<245&&contains(a,x,z)&&select(x,z,this.roads).score>1)tree(g,x,Y(x,z)-.15,z,5+rand(x)*10,this.snow?2:i)
 }}
 }
 const shops=this.rows('shops'),addresses=this.rows('addresses'),sites=this.rows('sites').filter(b=>dist(p,b)<350+b.r)
 const plazas=sites.filter(b=>['parking','pedestrian','service','playground'].includes(b.kind))
 for(const site of plazas){
  const poly=site.pts.map(([x,z])=>new T.Vector2(x,z)),points=[],faces=[]
  function surface(a,b,c,level){
   const ab=a.distanceToSquared(b),bc=b.distanceToSquared(c),ca=c.distanceToSquared(a)
   if(level<9&&Math.max(ab,bc,ca)>54){
    if(bc>ab&&bc>=ca)[a,b,c]=[b,c,a]
    else if(ca>=ab&&ca>=bc)[a,b,c]=[c,a,b]
    const mid=new T.Vector2((a.x+b.x)*.5,(a.y+b.y)*.5)
    surface(a,mid,c,level+1);surface(mid,b,c,level+1);return
   }
   for(const v of [a,b,c]){
    faces.push(points.length/3);points.push(v.x,Y(v.x,v.y)+.024,v.y)
   }
  }
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(poly,[]))surface(poly[a],poly[b],poly[c],0)
  mesh(ground,geo(points,null,faces),this.snow?snow:site.kind==='parking'||site.kind==='service'?parking:paving)
 }
 const forbidden=[...this.houses,...plazas,...this.areas.filter(b=>b.kind==='water')].filter(b=>dist(p,b)<182+b.r)
 const blocked=(x,z)=>forbidden.some(b=>contains(b,x,z))
 const vergeGap=(x,z)=>{
  const d=gap(x,z)
  if(d>=3.44&&d<=6.05&&lanesNear.some(r=>{const t=near(x,z,r).d-r.w*.5;return t>3.44&&t<6.05}))return 0
  return d
 }
 const lanesNear=this.roads.filter(r=>r.w>=7&&near(p.x,p.z,r).d<160)
 plantBeds(g,p,Y,vergeGap,blocked,this.snow)
 for(let b of this.houses)if(b.r>1.3)block(g,b,Y,p,this.roads,shops,addresses,sites)
 this.actors=[];this.lamps=[]
 // A few parked cars inside mapped parking boundaries, clear of driveways.
 let count=0
 for(const b of plazas){
  if(b.kind!=='parking'||dist(p,b)>103+b.r||count>=5)continue
  let longest=0,dx=0,dz=1
  b.pts.forEach(([x,z],i)=>{
   const [u,v]=b.pts[(i+1)%b.pts.length],len=Math.hypot(u-x,v-z)
   if(len>longest){longest=len;dx=(u-x)/len;dz=(v-z)/len}
  })
  for(let row=-2;row<=2&&count<5;row++){
   const x=b.x+dx*row*3.07,z=b.z+dz*row*3.07
   if(rand(x)<.31||gap(x,z)<2.7||this.houses.some(h=>contains(h,x,z)))continue
   if(![-1,1].every(a=>[-1,1].every(c=>contains(b,x+dx*a*1.12-dz*c*2.88,z+dz*a*1.12+dx*c*2.88))))continue
   const parked=localTraffic(g,[0x141418,0x443336,0x5e635c,0x2d3d4c,0x504032][count],count%2,this.env,true)
   if(!parked)break
   parked.t.position.set(x,Y(x,z)+.024,z);parked.t.rotation.y=Math.atan2(-dz,dx)+(rand(z)>.5?pi:0)
   count++
  }
 }
 const lanes=this.roads.filter(r=>r.w>=4.5)
 for(const a of this.rows('stops')){
  if(dist(a,p)>226)continue
  const side=select(a.x,a.z,lanes.filter(l=>l.w>6))
  if(!side.r||side.d>38)continue
  const sign=(side.r.dx*(a.z-side.z)-side.r.dz*(a.x-side.x))>=0?1:-1
  const gap=Math.max(side.d,side.r.w*.5+2.18)
  const x=side.x-side.r.dz*sign*gap,z=side.z+side.r.dx*sign*gap
  if(!this.houses.some(h=>contains(h,x,z)))stop(g,x,Y(x,z)-.13,z,Math.atan2(side.x-x,side.z-z),a.name)
 }
 const plant=(x,z,h)=>{if(gap(x,z)<.62||blocked(x,z))return;let y=Y(x,z)-.19;if(Math.hypot(x-p.x,z-p.z)<140)sapling(g,x,y,z,h,this.snow);else tree(g,x,y,z,h,this.snow?2:Math.floor(rand(z)*2))}
 for(let r of this.roads){
 let {x,z,dx,dz,w,len:L}=r
 let pos=(t,d)=>[x+dx*t-dz*d,z+dz*t+dx*d]
 function strip(mat,d,width,start,end,up){
 const vertices=[],tri=[],n=Math.max(1,Math.ceil((end-start)/3.2))
 // Wide carriageways need height samples across the lanes as well as along them.
 const columns=Math.max(1,Math.ceil(width/2.5)),stride=columns+1
 for(let j=0;j<=n;j++){
  const t=start+(end-start)*j/n
  for(let i=0;i<=columns;i++){
   const s=2*i/columns-1,[a,b]=pos(t,d+width*s/2)
   vertices.push(a,Y(a,b)+(typeof up==='function'?up(t,s):up),b)
   const k=j*stride+i
   if(i*j)tri.push(k-stride-1,k-stride,k-1,k-1,k-stride,k)
  }
 }
 mat.side=2;mesh(ground,geo(vertices,null,tri),mat)
 }
 let track=r.kind==='track'||r.kind==='path'
 strip(track?(this.snow?snow:soil):w<4?(this.snow?snow:paving):this.road,0,w,-w*.28,L+w*.28,w<4?-.036:0)
 if(w>=7){
 for(let side of [-1,1]){
 const edge=w*.5,walk=edge+4.74
 for(let from=0;from<L;from+=5){
  const to=Math.min(L,from+5),mid=(from+to)/2
  const [u,v]=pos(mid,side*(edge+1.32))
  if(gap(u,v)<.7||blocked(u,v))continue
  const bank=(t,k)=>.068+.029*Math.sin((x+t)*.87+z)+.022*k*side+(this.snow?.12+.083*Math.cos(t*.65):0)
  strip(this.snow?snow:meadow,side*(edge+1.866),3.49,from,to,bank)
  const [a,b]=pos(mid,side*walk)
  if(gap(a,b)>1.3&&!blocked(a,b))strip(this.snow?snow:paving,side*walk,2.28,from,to,.078)
  const [c,d]=pos(mid,side*(edge+.066))
  if(Math.hypot(p.x-c,p.z-d)<127){
   const curb=box(g,concrete,c,Y(c,d)-.025,d,.161,.306,to-from-.012)
   curb.rotation.y=Math.atan2(dx,dz);curb.rotation.order='YXZ'
   curb.rotation.x=-Math.atan((Y(c+dx,d+dz)-Y(c-dx,d-dz))*.5)
  }else strip(concrete,side*(edge+.068),.159,from,to,.095)
 }
 if(L>12&&!this.snow)strip(line,side*(w*.5-.19),.1,3,L-3,.048)
 }
 if(L>28&&w>=9&&lanes.some(q=>q!==r&&q.w>=6&&Math.abs(q.dx*dx+q.dz*dz)<.5&&near(x,z,q).d<3)){
   for(let side of [-1,1]){
    let [u,v]=pos(side>0?12:9,side*(w*.5+.76))
    crossSign(g,u,Y(u,v),v,dx,dz)
   }
   if(!this.snow)for(let k=-w/2+.63;k<w/2-.2;k+=1.02)strip(line,k,.47,9,12,.06)
 }
 if(!this.snow&&w>12&&L>10)for(let s of [-1,1])strip(line,s*.105,.106,2,L-2,.052)
 if(!this.snow)for(let i=2;i<L-3;i+=8)for(let d of w>12?[-w/4,w/4]:[0])strip(line,d,.13,i,i+3,.055)
 for(let j=8;j<L;j+=29){
 let [a,b]=pos(j,w/2+1.72),h=Y(a,b);this.lamps.push(V(a+dz*1.62,h+7.5,b-dx*1.62));post(g,a,h,b,dz,Math.hypot(p.x-a,p.z-b)<115,-dx)
 let [u,v]=pos(j+4,-w*.5-3.35);plant(u,v,8+rand(u)*6)
 let [a1,b1]=pos(j+10,w*.5+2.32)
 plant(a1,b1,10+rand(b1)*6)
 if(j+29<L&&Math.hypot(p.x-a,p.z-b)<160){
  let [e,f]=pos(j+29,w/2+1.72),k=Y(e,f)
  for(let offset of [0,.28])tube(g,dark,[[a,h+7.43-offset,b],[(a+e)/2,(h+k)/2+6.78-offset,(b+f)/2],[e,k+7.43-offset,f]],.018)
 }
 }
 }
 if(L>55&&w>=7&&this.actors.length<17&&near(p.x,p.z,r).d<210){
 let s=rand(x)>.5?1:-1,t=group(g),color=lit([0x40252b,0x4c5558,0x252731,0x4e413c][rand(z)*4|0])
 color.userData.private=true
 let hatch=rand(z+2)>.65,end=hatch?-1.98:-2.25
 const row=[[end,.68,.77],[end+.16,.91,.9],[-1.56,.95,.93],[-.98,1.4,.777],[-.69,1.46,.75],[.45,1.44,.75],[1.16,.908,.904],[1.93,.84,.856],[2.17,.71,.793]]
 let P=[],I=[]
 row.forEach(([zz,y,w],j)=>{
 const edge=Math.min(.83,y-.02)
 let ring=[[-.805,.215],[-.916,.36],[-.93,edge],[-w,y],[0,y+.024],[w,y],[.93,edge],[.916,.36],[.805,.215]]
 ring.forEach(([x,yy],i)=>{P.push(x,yy,zz);let k=P.length/3-1;if(i&&j)I.push(k-10,k-9,k,k-10,k,k-1)})
 })
 color.side=2;mesh(t,geo(P,null,I),color)
 box(t,color,0,.47,(end+2.17)/2,1.77,.5,2.17-end)
 box(t,dark,0,.304,end-.012,1.79,.139,.11)
 box(t,dark,0,.434,2.178,1.18,.22,.036)
 box(t,concrete,0,.555,end-.023,.48,.126,.023)
 box(t,dark,0,1.211,.833,1.52,.038,.9).rotation.x=.645
 box(t,dark,0,1.212,-1.29,1.55,.038,.72).rotation.x=-.663
 for(let a of [-1,1]){
 for(let b of [-1,1]){
  disc(t,dark,a*.867,.322,b*1.39,.33,.204,'x')
  disc(t,metal,a*.973,.322,b*1.39,.196,.015,'x')
  disc(t,dark,a*.989,.322,b*1.39,.069,.015,'x')
 }
 box(t,dark,a*.854,1.13,-.199,.035,.43,1.62).rotation.z=a*.295
 box(t,color,a*.88,1.12,-.22,.051,.47,.084).rotation.z=a*.295
 box(t,dark,a*.969,.952,.714,.198,.124,.23)
 box(t,red,a*.664,.661,end-.031,.428,.14,.05)
 box(t,lamp,a*.668,.654,2.19,.416,.117,.052)
 glow(t,0xff1a09,a*.664,.666,end-.075,1.65,.85,.58)
 glow(t,0xffdb9c,a*.668,.655,2.27,3,2,.75)
 }
 bake(t)
 const high=localTraffic(g,color.color,rand(z)>.5?0:1,this.env)
 if(high)high.t.visible=false
 this.actors.push({t,r,s,offset:rand(x)*L,car:true,high})
 }
 if(L>30&&w<4&&near(p.x,p.z,r).d<108&&this.actors.length<28){
 let t=group(g)
 const jacket=rand(z)>.37?dark:metal
 mesh(t,new T.CapsuleGeometry(.193,.419,4,8),jacket,0,1.13,0).scale.z=.83
 mesh(t,new T.SphereGeometry(.142,9,7),dark,0,1.605,.021).scale.y=1.16
 for(let s of [-1,1])mesh(t,new T.CapsuleGeometry(.085,.669,3,6),dark,s*.095,.415,0)
 for(let s of [-1,1])mesh(t,new T.CapsuleGeometry(.067,.496,3,6),jacket,s*.227,1.106,0)
 this.actors.push({t,r,s:1,offset:rand(x)*L})
 }
 }
 let spawn=this.base,all=this.rows('roads'),pt=(d,s,type,name)=>{
 let x=spawn.x+Math.sin(spawn.angle)*d+Math.cos(spawn.angle)*s,z=spawn.z+Math.cos(spawn.angle)*d-Math.sin(spawn.angle)*s
 let a=select(x,z,all,true)
 return {x:a.r?a.x:x,z:a.r?a.z:z,type,name}}
 this.stops=[{...spawn,type:'garage',name:'Гараж'},pt(172,18,'market','Автомаркет'),pt(-214,14,'garage','Гараж № 2'),...this.rows('fuel')]
 if(!this.stops.some(s=>s.type==='fuel'&&dist(spawn,s)<480))this.stops.push(pt(-107,-11,'fuel','АЗС · игровая'))
 for(let s of this.stops){
 if(dist(s,p)>350)continue
 let z=s.z,x=s.x,y=Y(x,z)
 if(s.type==='fuel'){station(g,x,y,z);continue}
 let r=select(x,z,all).r;if(!r)continue
 let pole=group(g,x-r.dz*(r.w/2+3.1),y,z+r.dx*(r.w/2+3.1));pole.rotation.y=Math.atan2(r.dx,r.dz)
 box(pole,dark,0,2,0,.148,4,.162)
 for(let a of [0,pi])sign(pole,s.name,'white',s.type==='garage'?'#9e2035':'#205b76',0,3.8,.12*Math.cos(a),4.45,1.08,a)
 }
 bake(ground);bake(g)
 }
 animate(time,p){
 for(let a of this.actors){
 let {t,r,s,offset,car}=a,L=r.len,k=(time*(car?10:1.24)+offset)%(2*L),d=k<L?s:-s,u=s>0?(k<L?k:2*L-k):(k<L?L-k:k-L)
 let x=r.x+r.dx*u-r.dz*d*r.w*.23,z=r.z+r.dz*u+r.dx*d*r.w*.23
 t.position.set(x,this.height(x,z),z);t.rotation.y=Math.atan2(r.dx*d,r.dz*d)
 if(a.high){
  const hi=a.high.t,d=Math.hypot(p.x-x,p.z-z)
  hi.visible=d>4.6&&d<(hi.visible?54:47)
  t.visible=d>4.6&&!hi.visible
  if(hi.visible){
   hi.position.copy(t.position);hi.rotation.copy(t.rotation)
   for(const rim of a.high.rims)rim.rotation.x=time*10/.351
  }
  continue
 }
 if(!car){t.position.y+=Math.sin(time*8)*.04;t.children[2].rotation.x=Math.sin(time*5)*.44;t.children[3].rotation.x=-t.children[2].rotation.x}
 t.visible=Math.hypot(p.x-x,p.z-z)>4.6&&(car||!this.roads.some(l=>l.w>4&&near(x,z,l).d<l.w*.5+.32))
 }
 }
}
export {select,dist}
