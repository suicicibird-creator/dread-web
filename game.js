import {readPack} from './coach-pack.js'
import {RGBELoader} from './RGBELoader.js'
import {reflectionSchedule,screenScale} from './optical-tools.js'
import {night} from './night.js'
import {V,pi,clamp,group,mesh,flat,box,texture,dispose,rand} from './mesh.js'
import {setStage,roadMaterial} from './scene.js'
import {buildCar} from './car.js'
import {World,select,dist,cities} from './world.js'
import {step,reset,Sound} from './drive.js'
const guest=location.search==='?guest'
const T=THREE,$=s=>document.querySelector(s),opt=JSON.parse(localStorage.getItem('dread1')||'null')||{money:720000,owned:[0],workshops:[],index:0,volume:44,mute:false,quality:90,weather:0,force:74,city:'Старый Оскол',coord:cities['Старый Оскол'],cars:[0,1,2].map(type=>({type,drive:0,paint:['#090b0f','#201115','#0f1519'][type],lamps:0xffe6bf,tint:92,chrome:false,scoop:type===1,wood:true,rims:type,winter:false,length:type===2?112:100,seat:'#251a19',height:-4,fin:type===2,damage:type===1?25:0,fuel:52}))}
const names=['Ворон 68','Гром 71','Регент 63'],info=['Хардтоп · 7.0 V8','Купе · 6.2 V8','Лимузин · 7.5 V8'],weathers=['Дождь','Снег','Туман'],prices=[0,295000,540000],save=()=>!guest&&localStorage.setItem('dread1',JSON.stringify(opt)),sound=new Sound(),radio=new Audio(),keys={},a={},panel=$('#panel'),map=$('#map'),fx=$('#weather'),ctx=fx.getContext('2d')
// Restore the starter vehicle after the pre-physics build's excessive collision damage.
if(!opt.motionVersion){opt.motionVersion=2;if(opt.cars[0].damage===100)opt.cars[0].damage=0}
if(guest){opt.mute=true;opt.fps=true}
opt.brightness??=103;let queue=[],current=-1
function trackTitle(){return queue[current]?.name.replace(/\.[^.]+$/,'')||''}
function toggleRadio(){
 if(!queue.length)return show('settings')
 if(!radio.paused){radio.pause();note('Радио выключено');return}
 radio.play().then(()=>note('♫  '+trackTitle())).catch(e=>{if(e.name!=='AbortError')note('Аудиофайл не воспроизводится')})
}
function tune(index){
 if(!queue.length)return show('settings')
 radio.pause()
 if(radio.src)URL.revokeObjectURL(radio.src)
 current=(index+queue.length)%queue.length
 radio.src=URL.createObjectURL(queue[current])
 toggleRadio()
}
radio.onended=()=>{tune(current+1);if(page==='settings')show('settings')}
let mode='menu',page='',car,kit,camera=0,orbit=0,pitch=0,drag=null,flash=-1,blink=false,nearby,clock=0,frame=0,last=0,mem=0,updateEnv=true,preview=false,busy=false
let timeout,avg=0,counter=0,from=0
const fps=document.createElement('span');fps.id='perf';$('#hud').append(fps)
function note(t,ms=3100){clearTimeout(timeout);$('#message').hidden=false;$('#message').textContent=t;timeout=setTimeout(()=>$('#message').hidden=true,ms)}
const renderer=new T.WebGLRenderer({canvas:$('#view'),antialias:true,powerPreference:'high-performance'})
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04
const scene=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.024,760),refCam=cam.clone(),back=new T.PerspectiveCamera(34,3.54,.12,420)
scene.background=new T.Color(0x273446);scene.fog=new T.FogExp2(0x3b474e,.013)
const rt=new T.WebGLRenderTarget(800,450,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),rear=new T.WebGLRenderTarget(384,108),env=new T.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),probe=new T.CubeCamera(.12,350,env),road=roadMaterial(rt.texture),uni=road.uniforms,stage=setStage(scene,road),world=new World(scene,road,note)
world.env=env.texture
let hydraulic=null,studio=null,zoom=1,ride=0,rideRate=0
new RGBELoader().load('./parking_garage.hdr',hdr=>{
 hdr.mapping=T.EquirectangularReflectionMapping
 studio=hdr;updateEnv=true
})
rear.texture.repeat.x=-1;rear.texture.offset.x=1
const sun=new T.DirectionalLight(0xc0d7fa,1.34);sun.position.set(-5,9,-4);scene.add(sun,new T.HemisphereLight(0xb8ceff,0x413c48,1.04))
const grade=night(scene,renderer)
const lights=[[0xff2516,75,-3,3,-4],[0xd4e7ff,155,4,4,2],[0xffb477,138,-4,4,4]].map(([color,power,x,y,z])=>{let l=new T.PointLight(color,power,19);l.position.set(x,y,z);stage.g.add(l);return l})
const strips=group(stage.g)
const roadLights=[0,1,2].map(()=>{let point=new T.PointLight(0xffc88e,112,25);scene.add(point);return point})
const rim=new T.PointLight(0xbcdcff,8,7);scene.add(rim)
function illumination(pos,dir,drive){
 if(!drive||frame%9===1||updateEnv){
  const lamps=drive?world.lamps:[]
  lamps.sort((a,b)=>a.distanceToSquared(pos)-b.distanceToSquared(pos))
  uni.poles.value.forEach((v,i)=>{if(lamps[i])v.copy(lamps[i]);else v.set(1e6,0,1e6)})
  roadLights.forEach((l,i)=>{l.visible=!!lamps[i];if(l.visible)l.position.copy(lamps[i])})
 }
 rim.visible=drive;rim.position.copy(pos).addScaledVector(dir,-2.8);rim.position.y+=3.8
}
for(let i=0;i<5;i++)box(strips,flat(i===1?0xff322c:0xd9eaff),-8+4*i,6,0,1,.19,11)
function resize(){
 let W=innerWidth,H=innerHeight;renderer.setPixelRatio(screenScale(W,H,devicePixelRatio,opt.quality/100,3200000));renderer.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();renderer.getDrawingBufferSize(uni.size.value)
 rt.setSize(Math.ceil(W*.58),Math.ceil(H*.58));fx.width=W;fx.height=H
}
window.onresize=resize;resize()
reset(a,{x:0,z:0,angle:0})
const packReady=await readPack()
function assemble(index=opt.index){
 if(car){car.car.traverse(o=>{if(o.isMesh&&!o.material.userData.private){if(o.material.map!==rear.texture&&!o.material.map?.userData.shared)o.material.map?.dispose();o.material.dispose()}});dispose(car.car)}
 kit=opt.cars[index];kit.skirt??=index===2;car=buildCar(kit,env.texture,rear.texture,packReady&&kit.classic!==false);hydraulic=null;ride=kit.height*.01;rideRate=0;scene.add(car.car);updateEnv=true
 $('#model').innerHTML=names[index]+'<small>'+(car.imported?'Impala ’67 · ':'')+info[index]+'</small>'
}
assemble()
function labels(){
 $('#place span').textContent=opt.city;$('#climate span').textContent=weathers[opt.weather]
 $('#sound').innerHTML='<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3Z '+(opt.mute?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14')+'"/></svg>'
 $('#sound').title=opt.mute?'Включить звук':'Выключить звук'
}
labels()
function emptyKeys(){for(let k in keys)keys[k]=false}
function layout(){
 let main=mode==='menu'&&!page,drive=mode==='drive'
 for(let s of ['header','#menu','#bar','#model','#shade'])$(s).hidden=!main
 $('#hud').hidden=!drive||!!page;$('#credit').hidden=!drive
 panel.hidden=!page;stage.g.visible=!drive
 if(world.g)world.g.visible=drive
 if(!page){preview=false;if(kit.type!==opt.index)assemble()}
 emptyKeys();labels();save();updateEnv=true
}
function close(){page='';zoom=1;pitch=orbit=0;layout()}
function menu(){hydraulic=null;mode='menu';camera=0;flash=-1;reset(a,{x:0,z:0,angle:0});close()}
function weather(){world.snow=opt.weather===1;if(world.g&&mode==='drive')world.refresh(a,true);labels();save()}
async function play(){
 if(busy)return
 sound.init();busy=true;$('#play').disabled=true;$('#play').textContent='Загрузка улиц…';note('Загружаю карту · '+opt.city,13000)
 try{
 world.snow=opt.weather===1
 let p=await world.start(...opt.coord);reset(a,p);mode='drive';camera=0;close();marks.count=0;trackN=0;lastPos=null
 note(world.terrain?'WASD · Езда     C · Камера     P · Телефон     Esc · Меню':'Высоты недоступны. Участок загружен без рельефа',4500)
 }catch(e){if(world.g)world.g.visible=false;note(e.message+' Попробуй другую точку или повтори загрузку.',6500);console.error(e)}
 busy=false;$('#play').disabled=false;$('#play').innerHTML='<span class="arr">▶</span>Выехать'
}
function button(title,fn,cls=''){
 let b=document.createElement('button');b.className=cls;b.textContent=title;b.onclick=fn;panel.append(b);return b
}
function text(s,el='p'){let t=document.createElement(el);t.textContent=s;panel.append(t);return t}
function field(name,target,key,choices,fn=()=>{}){
 let l=text(name,'label'),o=document.createElement(Array.isArray(choices)?'select':'input');l.append(o)
 if(Array.isArray(choices))choices.forEach((v,i)=>o.add(new Option(v,i)))
 else{Object.assign(o,choices)}
 o.value=target[key];o.oninput=()=>{target[key]=o.type==='color'?o.value:+o.value;fn();save()}
 return o
}
const rub=n=>Math.floor(n).toLocaleString('ru')+' ₽'
function show(what){
 if(busy)return
 page=what;zoom=1;preview=false;pitch=orbit=0;layout();panel.replaceChildren();panel.scrollTop=0
 button('‹   Назад',close)
 if(what==='pause'||what==='phone'){
 text(what==='pause'?'Пауза':'Телефон','h2');text(opt.city+' · '+rub(opt.money));button('Продолжить',close,'primary')
 button('Автомаркет',()=>show('market'));button('Погода',()=>show('climate'));button('Настройки и радио',()=>show('settings'))
 button('Вернуться в гараж',()=>{reset(a,world.base);close()})
 button('На ближайшую дорогу',()=>{reset(a,a.safe);close()})
 button('Главное меню',menu)
 text('АЗС — заправка, Г — гараж, А — автомаркет. Остановись у метки и нажми E.')
 }else if(what==='place'){
 text('Куда поедем?','h2')
 text('Выбери город или задай координаты рядом с дорогой.')
 let point=document.createElement('input');point.value=opt.coord.join(', ');point.style.maxWidth='100%';point.style.width='100%';point.setAttribute('aria-label','Широта и долгота');panel.append(point)
 button('Выбрать точку',()=>{let p=point.value.trim().split(/[,\s]+/).map(Number);if(p.length!==2||!p.every(Number.isFinite)||Math.abs(p[0])>84||Math.abs(p[1])>=180)return note('Нужны широта и долгота через запятую');opt.coord=p;opt.city=p.map(v=>v.toFixed(3)).join(', ');close()},'primary')
 for(let [name,c] of Object.entries(cities))button(name,()=>{opt.city=name;opt.coord=c;close()},name===opt.city?'chosen':'')
 }else if(what==='climate'){
 text('Погода','h2');weathers.forEach((name,i)=>button(name,()=>{opt.weather=i;weather();show(what)},i===opt.weather?'chosen':''))
 field('Интенсивность',opt,'force',{type:'range',min:5,max:100})
 text('На снегу плавнее работай газом. Зимняя резина и полный привод сокращают пробуксовку.')
 button('Готово',close,'primary')
 }else if(what==='settings'){
 text('Настройки','h2')
 button('Счётчик FPS'+(opt.fps?'   ✓':''),()=>{opt.fps=!opt.fps;show('settings')})
 field('Масштаб 3D, %',opt,'quality',{type:'range',min:45,max:140,step:5},resize)
 field('Экспозиция',opt,'brightness',{type:'range',min:55,max:190})
 field('Звук',opt,'volume',{type:'range',min:0,max:100},()=>{sound.init();opt.mute=false;labels()})
 button(opt.mute?'Включить звук':'Выключить звук',()=>{$('#sound').click();show(what)})
 text('Радио','h3')
 let f=document.createElement('input');f.type='file';f.accept='audio/*';f.multiple=true;f.hidden=true;panel.append(f)
 button(queue.length?'Заменить плейлист':'Выбрать аудиофайлы',()=>f.click())
 f.onchange=()=>{if(!f.files.length)return;queue=Array.from(f.files);tune(0);show('settings')}
 if(queue.length){
  text((current+1)+' / '+queue.length+'  ·  '+trackTitle())
  button(radio.paused?'Включить радио · T':'Пауза · T',()=>{toggleRadio();show('settings')})
  if(queue.length>1){
   button('‹  Предыдущий · B',()=>{tune(current-1);show('settings')})
   button('Следующий · N  ›',()=>{tune(current+1);show('settings')})
  }
 }else text('Можно выбрать несколько треков. Они играют локально до перезагрузки страницы.')
 const links=text('DJ BIZMARE  ·  ')
 for(let [label,url] of [['SoundCloud','https://soundcloud.com/bizmare'],['Spotify','https://open.spotify.com/track/4WRVcnfaTaR2qxMvwQpZHG']]){
  let link=document.createElement('a');link.textContent=label+' ↗';link.href=url;link.target='_blank';link.rel='noopener noreferrer';links.append(link,'  ')
 }
 opt.radio??=22;field('Громкость радио',opt,'radio',{type:'range',min:0,max:100})
 text('Управление','h3');text('W/S — газ, тормоз и задний ход. A/D — руль. Пробел — ручник. Q и E — поворотники, E у метки — действие. C — камера. L — фары. H — гидравлика. Веди мышью с зажатой кнопкой для обзора. M — карта. R — вернуть машину. P — телефон. T — радио, B и N — переключать треки. Esc — пауза.')
 }else if(what==='market'){
 text('Автомаркет','h2');text('Баланс · '+rub(opt.money))
 names.forEach((name,i)=>{
 text(name,'h3');text(info[i]+(i===1?' · с пробегом':' · новая'))
 if(mode==='menu')button('Осмотреть',()=>{pitch=orbit=0;zoom=1;assemble(i)})
 if(opt.owned.includes(i))button('В гараже',()=>{if(mode==='menu'){opt.index=i;assemble();show('garage')}else note('Забери машину в гараже')},'chosen')
 else button('Купить за '+rub(prices[i]),()=>{if(opt.money<prices[i])return note('Не хватает денег. Зарабатывай на поездках');opt.money-=prices[i];opt.owned.push(i);save();note('Машина добавлена в гараж');show(what)})
 })
 }else if(what==='garage'){
 text('Гараж','h2');for(let i of opt.owned)button(names[i],()=>{opt.index=i;assemble();show('garage')},i===opt.index?'chosen':'')
 button('Автомаркет',()=>show('market'))
 if(mode==='menu')button('Ракурс · спереди / сбоку / сзади',()=>{preview=false;pitch=0;orbit=orbit<.4?.57:orbit<1?1.41:orbit<1.6?2.135:0})
 button('Показать салон',e=>{preview=!preview;e.currentTarget.textContent=preview?'Показать кузов':'Показать салон'})
 let rebuild=()=>assemble(),cycle=(title,key,list)=>field(title,kit,key,list,rebuild)
 if(packReady)button('Кузов · '+(car.imported?'Impala 1967':'Оригинальный'),()=>{kit.classic=!car.imported;assemble();show(what)})
 field('Лак',kit,'paint',{type:'color'},()=>car.paint.color.set(kit.paint))
 field('Посадка, см',kit,'height',{type:'range',min:-8,max:20},()=>sound.tick(188,.14,.08))
 field('Длина, %',kit,'length',{type:'range',min:96,max:124})
 field('Тонировка',kit,'tint',{type:'range',min:15,max:99},()=>{for(let m of car.glass.children)m.material.opacity=kit.tint/100})
 if(car.imported)button('Колёса Impala ’67'+(kit.packWheels!==false?'   ✓':''),()=>{kit.packWheels=kit.packWheels===false;assemble();show(what)})
 if(!car.imported||kit.packWheels===false)cycle('Диски','rims',['Пять спиц','Вайтволл','Десять спиц'])
 cycle('Привод','drive',['Задний','Передний','Полный'])
 field('Обивка',kit,'seat',{type:'color'},rebuild)
 button('Фары включены'+(kit.lights!==false?'   ✓':''),()=>{kit.lights=kit.lights===false;show('garage')})
 for(let [nm,key] of [['Накладки на задние арки','skirt'],['Зимние шины','winter'],['Хром','chrome'],['Воздухозаборник','scoop'],['Плавники багажника','fin'],['Деревянный руль','wood']])button(nm+(kit[key]?'   ✓':''),()=>{let pos=panel.scrollTop;kit[key]=!kit[key];assemble();show(what);panel.scrollTop=pos})
 button('Фары · '+(kit.lamps===0xffe6bf?'тёплые':'холодные'),()=>{kit.lamps=kit.lamps===0xffe6bf?0xb2dfff:0xffe6bf;assemble();save();show(what)})
 if(kit.damage>0)button('Ремонт · '+rub(kit.damage*100),()=>{if(opt.money<kit.damage*100)return note('Недостаточно денег');opt.money-=kit.damage*100;kit.damage=0;show(what)})
 button('Сохранить',close,'primary')
 }
}
function action(){
 if(!nearby)return
 if(Math.abs(a.v)>1)return note('Остановись рядом с меткой')
 if(nearby.type==='market')show('market')
 else if(nearby.type==='fuel'){
 let n=Math.min(70-kit.fuel,opt.money/61);kit.fuel+=n;opt.money-=n*61;note('Заправлено '+n.toFixed(1)+' л · '+rub(n*61));save()
 }else if(nearby===world.stops[0]||opt.workshops.includes(opt.coord.join()))show('garage')
 else {show('purchase');text('Гараж № 2','h2');button('Купить за 80 000 ₽',()=>{if(opt.money<80000)return note('Не хватает денег');opt.money-=80000;opt.workshops.push(opt.coord.join());show('garage')},'primary')}
}
$('#sound').onclick=()=>{opt.mute=!opt.mute;sound.init();labels();save()}
$('#expand').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>note('Полноэкранный режим недоступен'))
for(let id of ['garage','market','settings','place','climate','pause','phone'])$('#'+id).onclick=()=>show(id)
$('#play').onclick=play;$('#act').onclick=action
$('#cam').onclick=()=>{camera=(camera+1)%3;pitch=orbit=0};map.onclick=$('#mapBtn').onclick=()=>map.classList.toggle('large')
onkeydown=e=>{
 if(e.code==='KeyL'&&(page==='garage'||(!page&&mode==='menu'))&&!e.repeat){kit.lights=kit.lights===false;save();if(page)show('garage');return}
 if(e.code==='Escape'){if(page)close();else if(mode==='drive')show('pause');return}
 if(page||mode!=='drive'||e.repeat)return
 keys[e.code]=true
 if(e.code==='KeyT')toggleRadio()
 if(e.code==='KeyN')tune(current+1)
 if(e.code==='KeyB')tune(current-1)
 if(e.code==='KeyL'){kit.lights=kit.lights===false;save()}
 if(e.code==='KeyH'){hydraulic=hydraulic===null?(kit.height>0?-6:11):null;sound.tick(120,.23,.09)}
 if(e.code==='KeyC')$('#cam').click()
 if(e.code==='KeyR')reset(a,a.safe)
 if(e.code==='KeyP')show('phone')
 if(e.code==='KeyM')map.onclick()
 if(e.code==='KeyE'&&nearby&&Math.abs(a.v)<1)action()
 else if(['KeyQ','KeyE'].includes(e.code)){let i=e.code==='KeyQ'?0:1;flash=flash===i?-1:i}
}
onkeyup=e=>keys[e.code]=false;onblur=emptyKeys
for(let b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.key]=true}
 b.onlostpointercapture=()=>keys[b.dataset.key]=false
}
fx.style.pointerEvents='none'
$('#view').onpointerdown=e=>{drag=[e.clientX,e.clientY];$('#view').setPointerCapture(e.pointerId)}
$('#view').onpointermove=e=>{if(!drag)return;orbit-=(e.clientX-drag[0])*.008;pitch=clamp(pitch+(e.clientY-drag[1])*.004,-.44,.58);drag=[e.clientX,e.clientY]}
$('#view').onwheel=e=>{if(mode==='menu'&&!preview){zoom=clamp(zoom*Math.exp(e.deltaY*.00071),.61,1.27);e.preventDefault()}}
$('#view').onlostpointercapture=()=>drag=null
setInterval(save,4500);onpagehide=save
const marks=new T.InstancedMesh(new T.PlaneGeometry(.196,1),flat(0x12161a,{transparent:true,opacity:.64,side:2}),440)
marks.count=0;marks.frustumCulled=false;scene.add(marks)
let trackN=0,lastPos=null
const smokeMap=texture(64,64,c=>{let q=c.createRadialGradient(32,32,1,32,32,32);q.addColorStop(0,'#ffffffaa');q.addColorStop(1,'#ffffff00');c.fillStyle=q;c.fillRect(0,0,64,64)})
let particles=Array.from({length:34},()=>{let p=new T.Sprite(new T.SpriteMaterial({map:smokeMap,depthWrite:false,transparent:true,color:0xb8c3d2}));p.visible=false;scene.add(p);return p})
function traces(dt,dir){
 marks.visible=mode==='drive'
 if(mode==='drive'&&!page&&(a.slip>.39||opt.weather===1||keys.Space)){
 let D=lastPos?dist(lastPos,a):0
 if(D>.27&&D<3){
 let up=V(0,1,0)
 for(let s of [-1,1]){
 let m=new T.Object3D();m.position.set((a.x+lastPos.x)/2+dir.z*.91*s-dir.x*1.78,0,(a.z+lastPos.z)/2-dir.x*.91*s-dir.z*1.78)
 m.position.y=world.height(m.position.x,m.position.z)+.058
 m.rotation.order='YXZ';m.rotation.y=Math.atan2(a.x-lastPos.x,a.z-lastPos.z);m.rotation.x=-pi/2;m.scale.y=D+.09;m.updateMatrix()
 marks.setMatrixAt(trackN++%440,m.matrix);marks.count=Math.min(trackN,440);marks.instanceMatrix.needsUpdate=true
 }}
 if(!lastPos||D>.27)lastPos={x:a.x,z:a.z}
 if(a.slip>.4&&frame%2===0){
 let q=particles[(frame/2)%particles.length],s=Math.random()>.5?1:-1
 q.position.copy(car.car.position).addScaledVector(dir,kit.drive===1?1.77:-1.77);q.position.x+=s*.94*dir.z;q.position.z-=s*.94*dir.x;q.position.y+=.24;q.visible=true;q.material.opacity=.39;q.scale.setScalar(.43)
 }
 }else lastPos=null
 for(let q of particles)if(q.visible){q.position.y+=dt*.42;q.scale.addScalar(dt*.83);q.material.opacity-=dt*.42;if(q.material.opacity<=0||mode!=='drive')q.visible=false}
}
function rain(inCar){
 let w=fx.width,h=fx.height;ctx.clearRect(0,0,w,h)
 if(opt.weather===2)return
 let snow=opt.weather===1,N=Math.min(1700,w*h/1000)*opt.force/100
 ctx.save()
 if(inCar){
 const upper=.18-pitch*.7,lower=.509-pitch*.7
 ctx.beginPath();ctx.rect(0,h*upper,w,h*(lower-upper));ctx.clip()
 }
 ctx.lineWidth=snow?2:.8
 for(let j=0;j<4;j++){
 ctx.strokeStyle='rgba(197,218,244,'+(.065+j*.045+(snow?.3:0))+')';ctx.beginPath()
 for(let i=j;i<N;i+=4){
 let y=(rand(i*3)+clock*(.64+.96*rand(i))*(snow?.13:1))%1.03*h
 let x=(rand(i+227)*w+y*.14+Math.sin(clock+i)*(snow?12:0))%w
 ctx.moveTo(x,y);if(snow)ctx.lineTo(x+.4,y+1+j*.56);else ctx.lineTo(x-2-j*.34,y-12-j*3)
 }ctx.stroke()
 }
 if(inCar&&!snow){
 ctx.strokeStyle='#c8e3ff59';ctx.lineWidth=1.1;ctx.beginPath()
 for(let j=1;j<N*.46;j++){let x=rand(j)*w,y=(rand(j+20)+clock*rand(j+1)*.025)%1*h*.53;if(y<h*.1)continue
 ctx.moveTo(x,y);ctx.arc(x,y,.4+rand(j+50)*2.1,0,2.1)}ctx.stroke()
 }
 ctx.restore()
}
function hud(){
 let big=map.classList.contains('large'),S=big?840:320
 if(map.width!==S){map.width=map.height=S}
 let c=map.getContext('2d'),scale=big?.77:1.04
 c.fillStyle='#07111bef';c.fillRect(0,0,S,S);c.save();c.translate(S/2,S/2);c.scale(scale,scale);c.translate(-a.x,-a.z)
 for(let b of [...world.areas,...world.houses]){
 c.fillStyle=b.kind==='water'?'#215872':b.kind?'#152829':'#293642';c.beginPath();for(let [x,z] of b.pts)c.lineTo(x,z);c.fill()
 }
 for(let r of world.roads){
 if(r.w<4)continue;c.lineWidth=r.w;c.strokeStyle=r.w>9?'#dac397':'#677683';c.beginPath();c.moveTo(r.x,r.z);c.lineTo(r.x+r.dx*r.len,r.z+r.dz*r.len);c.stroke()
 }
 for(let s of world.stops){
 c.fillStyle='#b62435';c.fillRect(s.x-14,s.z-14,28,28);c.fillStyle='white';c.font='bold 14px Arial';c.textAlign='center';c.fillText(s.type==='garage'?'Г':s.type==='market'?'А':'АЗС',s.x,s.z+5,27)
 }
 c.restore();c.save();c.translate(S/2,S/2);c.rotate(-a.angle);c.fillStyle='#ff394d';c.strokeStyle='white';c.lineWidth=2;c.beginPath();c.moveTo(0,17);c.lineTo(-11,-11);c.lineTo(0,-6);c.lineTo(11,-11);c.closePath();c.fill();c.stroke();c.restore()
 let street=select(a.x,a.z,world.labels)
 $('#street').textContent=street.d<35&&street.r.name?street.r.name:opt.city
 nearby=world.stops.find(s=>dist(s,a)<(s.type==='fuel'?23:13))
 $('#act').hidden=!nearby||Math.abs(a.v)>1
 if(nearby)$('#act').textContent=nearby.name+' · E'
 $('#speed').innerHTML='<small>'+a.surface+' · '+Math.ceil(kit.fuel)+' л · '+Math.round(100-kit.damage)+'%</small><strong>'+Math.round(Math.abs(a.v*3.6))+'</strong> км/ч<small>'+(blink&&flash===0?'◀ ':'')+(a.v<-.3?'R':'D'+a.gear)+'　 '+Math.round(a.rpm)+' об/мин '+(blink&&flash===1?' ▶':'')+'</small>'
}
let mirrorPos=V(),bodyPos=V(),viewAngle=0,roadFrame=0,paintFrame=0,previousCamera=-1
function render(ms){
 counter++
 if(ms-from>=1000){avg=1000*counter/(ms-from);counter=0;from=ms;fps.textContent=opt.fps?Math.round(avg)+' FPS':''}
 let dt=Math.min(.06,(ms-last)/1000);last=ms;frame++;clock+=dt
 let drive=mode==='drive',inCar=page==='garage'?preview:drive&&camera===1,portrait=innerHeight>innerWidth
 if(drive&&!page){
 world.refresh(a)
 let n=Math.ceil(dt*120)
 for(let i=0;i<n;i++)step(a,dt/n,kit.fuel>0?keys:{},world,opt,kit,sound)

 world.animate(clock,a)
 if(!drag){orbit*=1-dt*3;pitch*=1-dt*3}
 if(kit.fuel<=0&&frame%120===1){note('Бак пуст. Доставлено 5 л аварийного топлива');kit.fuel=5}
 }
 let dir=V(Math.sin(a.angle),0,Math.cos(a.angle)),right=V(dir.z,0,-dir.x),camDir=V(Math.sin(a.angle+orbit),0,Math.cos(a.angle+orbit)),pos=V(a.x,drive?world.height(a.x,a.z):0,a.z)
 let slope=drive?Math.atan((world.height(a.x+2*dir.x,a.z+2*dir.z)-world.height(a.x-2*dir.x,a.z-2*dir.z))/4):0
 let vib=Math.sin(clock*20)*Math.min(Math.abs(a.v)*.00031,.018)*(a.surface==='Грунт'?3:1)
 car.car.position.copy(pos);car.car.rotation.order='YXZ';car.car.rotation.set(-slope,a.angle,0,'YXZ')
 rideRate+=dt*((((page||!drive?null:hydraulic)??kit.height)*.01-ride)*62-10*rideRate)
 ride+=rideRate*dt
 car.body.position.y=ride+vib;car.body.scale.z=kit.length*.01
 car.body.rotation.z=a.roll;car.body.rotation.x=a.nod
 car.glass.visible=!inCar
 if(car.cockpit)car.cockpit.value=+inCar
 const lampsOn=kit.lights!==false
 car.head.beam.color.set(lampsOn?kit.lamps:0x626466)
 car.head.lamp.intensity=lampsOn?102:0
 for(const flare of car.head.glints)flare.visible=lampsOn
 uni.beams.value=Number(lampsOn);uni.bodyHalf.value=car.half*kit.length*.01
 const studioMode=!!studio&&!drive
 car.paint.envMap=studioMode?studio:env.texture
 car.paint.envMapIntensity=studioMode?1.04:2.6
 car.paint.needsUpdate=car.paint.userData.studio!==studioMode
 car.paint.userData.studio=studioMode
 car.steering.rotation.z=a.steer*2.7
 car.needles[0].rotation.z=(kit.fuel/70-.5)*4.6;car.needles[1].rotation.z=(Math.abs(a.v)*3.6/240-.5)*4.6;car.needles[2].rotation.z=(a.rpm/8000-.5)*4.6
 for(let {base,wheel,front,hub} of car.wheels){base.position.z=hub*kit.length*.01;base.rotation.y=front?a.steer*.46:0;wheel.rotation.x=a.spin}
 let on=clock%.74<.37
 if(blink!==on&&flash>=0)sound.tick(on?930:760,.042,.28)
 blink=on;car.signals.forEach((g,i)=>g.visible=on&&i===flash)
 car.tail.color.set(a.brake||keys.Space?0xff4924:0xd7180b)
 let fog=drive?(opt.weather===2?260-opt.force*2.2:300-opt.force*1.56):63
 scene.fog.density=1/fog;uni.clock.value=clock;car.wet.value=opt.weather===0?opt.force/100:0;uni.fog.value=fog;uni.dir.value.copy(dir);uni.car.value.copy(pos);uni.frost.value=+(opt.weather===1);uni.wet.value=opt.weather===0?.36+.006*opt.force:.23
 illumination(pos,dir,drive)
 let target=pos.clone(),offsetX=0,offsetY=0
 if(inCar){
 cam.fov=portrait?84:66;cam.position.copy(pos).addScaledVector(right,(car.imported?.388:.424)-a.yaw*.052).addScaledVector(dir,(car.imported?-.072:-.342)-a.ax*.004);cam.position.y+=car.roof-(car.imported?.246:.218)+ride+vib-slope*.34
 target.copy(cam.position).addScaledVector(camDir,6);target.y+=6*(slope-(car.imported?.12:.185)-pitch+a.ax*.003)
 }else if(drive){
 cam.fov=camera===2?61:52+Math.min(7,Math.abs(a.v)*.17)
 cam.position.copy(pos).addScaledVector(camDir,camera===2?-12:-8.94)
 cam.position.y+=(camera===2?5:2.05)+pitch*4-slope*6;cam.position.y=Math.max(cam.position.y,world.height(cam.position.x,cam.position.z)+1.2)
 target.addScaledVector(dir,3.8);target.y+=.92+slope*3.8
 }else{
 let ang=1.015+orbit+Math.sin(clock*.16)*.043,D=8.9*kit.length*.01
 cam.fov=2*Math.atan((portrait?3.61:page?Math.max(4.45,3.85*innerWidth/Math.max(340,innerWidth-420)):5.39)*(page&&kit.type===2?1.14:1)*zoom/cam.aspect/D)*180/pi
 cam.position.set(Math.sin(ang)*D,1.59+pitch*4,Math.cos(ang)*D);target.y=.83
 offsetX=portrait?0:page?-Math.min(.291,242/innerWidth):-.177;offsetY=portrait?(page?.285:-.166):-.056
 }
 cam.clearViewOffset();cam.setViewOffset(innerWidth,innerHeight,innerWidth*offsetX,innerHeight*offsetY,innerWidth,innerHeight)
 cam.lookAt(target);if(inCar)cam.rotateZ(a.yaw*.031+a.roll*.56)
 traces(dt,dir)
 let angle=orbit+a.angle
 let force=updateEnv||previousCamera!==camera||!drive
 previousCamera=camera
 const schedule=reflectionSchedule(frame,true,drive&&Math.abs(a.v)>1,false,
    pos.distanceTo(mirrorPos),Math.abs(angle-viewAngle),pos.distanceTo(bodyPos),frame-roadFrame,frame-paintFrame)
 if(updateEnv||drive&&!page&&((schedule&2)&&frame-paintFrame>=7||frame-paintFrame>72)){
 bodyPos.copy(pos);paintFrame=frame
 car.car.visible=false;strips.visible=true;probe.position.copy(pos);probe.position.y+=1.46
 probe.update(renderer,scene);updateEnv=false;car.car.visible=true
 }
 strips.visible=false
 if(inCar&&(force||(!page&&frame%3===0))){
 car.car.visible=false;back.position.copy(pos).addScaledVector(dir,-(car.half+.14)*kit.length*.01);back.position.y+=1.52
 back.lookAt(back.position.clone().addScaledVector(dir,-6));renderer.setRenderTarget(rear);renderer.render(scene,back);car.car.visible=true
 }
 if(force||((schedule&1)&&(!page&&(Math.abs(a.v)>.08||drag||Math.abs(orbit-viewAngle+a.angle)>.008||frame-roadFrame>=12)))){
 viewAngle=angle;mirrorPos.copy(pos);roadFrame=frame
 refCam.copy(cam);refCam.position.y=2*pos.y-cam.position.y;let q=target.clone();q.y=2*pos.y-q.y;refCam.lookAt(q)
 if(refCam.view){refCam.view.offsetY*=-1;refCam.updateProjectionMatrix()}
 stage.floor.visible=false;if(drive)world.ground.visible=false
 renderer.setRenderTarget(rt);renderer.render(scene,refCam);stage.floor.visible=true;if(drive)world.ground.visible=true
 }
 grade(cam,clock,(opt.brightness??103)*.01,uni.poles.value,drive?(.3+opt.force*(opt.weather===2?.013:.006)):0)
 rain(inCar)
 if(drive&&frame%4===0)hud()
 sound.run(a,opt,inCar,drive&&!page);radio.volume=drive&&!opt.mute?(opt.radio??22)*.01*(inCar?1:.49):0
 requestAnimationFrame(render)
}
layout();requestAnimationFrame(render)
