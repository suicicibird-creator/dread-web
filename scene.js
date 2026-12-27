import {V,pi,lit,flat,mesh,group,disc,box,ring,tube,panel,texture,geo,bake,sign,glow,rand,clamp} from './mesh.js'
const T=THREE
export const dark=lit(0x151920),metal=lit(0x4d565d,.45,.39),red=flat(0xff293a),lamp=flat(0xffdeb1),ice=flat(0xcbeaff),rubber=lit(0x111314),line=lit(0xaea99c),wood=lit(0x37291b),concrete=lit(0x525965),grass=lit(0x28382d),snow=lit(0xabb7c4),water=lit(0x162c3a,.36,.19),soil=lit(0x4d3e31)
const loader=new T.TextureLoader()
function photo(file,k=1){
 const t=loader.load('./'+file+'.jpg');t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=6;t.repeat.set(k,k);return t
}
const asphalt=photo('asphalt_02_Diffuse'),normalMap=photo('asphalt_02_nor_gl'),powder=photo('snow_02_Diffuse')
for(let [m,file,color,scale] of [[grass,'forrest_ground_01_Diffuse',0x708764,.22],[soil,'brown_mud_02_Diffuse',0xb89982,.31],[concrete,'concrete_floor_02_Diffuse',0x858883,.26],[snow,'snow_02_Diffuse',0xa8acb3,.25]]){
 m.map=photo(file,scale);m.map.colorSpace=T.SRGBColorSpace;m.color.set(color)
 m.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
 vec3 pw=(modelMatrix*vec4(position,1.)).xyz;
 vMapUv=(mapTransform*vec3(pw.xz+pw.y*vec2(.71,.2),1.)).xy;`)}
}
export const paving=lit(0x958d88,.06,.65,{side:2})
export const parking=lit(0x777679,.08,.51,{side:2})
export const meadow=lit(0x8e967c,.01,.89,{side:2})
for(const [m,id,k] of [[grass,'grass_ground',.195],[meadow,'leafy_grass',.26],[paving,'hexagonal_concrete_paving',.38],[parking,'asphalt_02',.24]]){
 m.map=photo(id+'_Diffuse',k);m.map.colorSpace=T.SRGBColorSpace
 m.normalMap=photo(id+'_nor_gl',k)
 m.normalScale=new T.Vector2(.7,.7)
 const lawn=m===grass||m===meadow
 if(m===grass)m.color.set(0xb7c894)
 m.customProgramCacheKey=()=>lawn?'lawn':'paving'
 m.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   vec3 pw=(modelMatrix*vec4(position,1.)).xyz;
   vMapUv=(mapTransform*vec3(pw.xz,1.)).xy;
   vNormalMapUv=vMapUv;`)
  if(lawn)shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   vec2 pl=vMapUv;
   float t=.5+.24*sin(pl.x*1.72+pl.y*.41)+.23*sin(pl.y*2.7-pl.x*.88);
   vec3 mixed=texture2D(map,mat2(.31,.41,-.41,.31)*pl).rgb;
   diffuseColor.rgb=mix(diffuseColor.rgb,mixed*vec3(.62,.85,.39),.37+t*.22)*mix(vec3(.71,.61,.45),vec3(.86,1.14,.72),t);`)
 }
}
const micro=photo('asphalt_02_Rough')
export function roadMaterial(ref){
 return new T.ShaderMaterial({side:2,uniforms:{clock:{value:0},micro:{value:micro},grit:{value:asphalt},bodyHalf:{value:2.93},beams:{value:1},bump:{value:normalMap},powder:{value:powder},poles:{value:Array.from({length:8},()=>new T.Vector3(1e6,0,1e6))},reflection:{value:ref},size:{value:new T.Vector2()},wet:{value:1},frost:{value:0},fog:{value:130},car:{value:V()},dir:{value:V()},stage:{value:1}},vertexShader:`
 varying vec3 P;
 void main(){P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}
 `,fragmentShader:`
 varying vec3 P;
 uniform sampler2D grit,reflection,bump,powder,micro;
 uniform vec3 poles[8];
 uniform vec2 size;
 uniform vec3 car,dir;
 uniform float wet,frost,fog,stage,clock,beams,bodyHalf;
 float hash(vec2 p){return fract(sin(dot(mod(p,512.),vec2(87.21,17.41)))*4315.1);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec2 p=P.xz; float dist=length(cameraPosition-P);
 vec2 st=p/4.6;
 vec2 delta=p-car.xz;
 float fw=dot(delta,dir.xz),sd=dot(delta,vec2(dir.z,-dir.x));
 float v=texture2D(grit,st).r;
 float grit2=texture2D(grit,p.yx*.081).r;
 vec2 bumps=texture2D(bump,st).rg*2.-1.;
 float patchy=sin(p.x*.29+p.y*.13)*sin(p.y*.41-p.x*.07)*.71+.245*sin(.93*p.x-.79*p.y)*cos(.33*p.x+.41*p.y);
 float pool=smoothstep(.26,.64,patchy+.33*(n(p*1.83)-.5)+.53*(v-.46));
 float wetness=max(wet,frost*pool);
 float textureRoughness=texture2D(micro,st).r;
 float rough=mix(.41,1.,textureRoughness)*(1.-.94*pool);

 vec2 uv=gl_FragCoord.xy/size;uv.y=1.-uv.y;
 uv+=rough*(bumps*vec2(.076,.34)+vec2(.006,.096)*(v-.44));
 uv.y+=.007*(n(p*19.)-.5);
 vec2 impulse=vec2(0.);
 if(wet>.3&&pool>.02&&dist<29.){
  vec2 grid=p*2.7;
  vec2 q=fract(grid)-.5;
  float age=fract(clock*1.63+hash(floor(grid)));
  float r=length(q)-age*.46;
  impulse=q*exp(-abs(r)*36.)*sin(r*86.)*(1.-age)*pool;
  uv+=impulse*vec2(.054,.178);
 }
 float fres=pow(1.-clamp(abs(cameraPosition.y-P.y)/max(.01,dist),0.,1.),3.);
 vec3 refl=textureLod(reflection,clamp(uv,.001,.999),.23+rough*2.46).rgb*(.62+fres*.73);
 refl+=vec3(.33,.41,.5)*length(impulse);
 float tooth=clamp(.19+v*1.28+bumps.y*.88+(grit2-.36)*.92,.1,1.9);
 vec3 ground=vec3(.023,.026,.029)*tooth*(.7+.65*textureRoughness)*(1.-pool*wetness*.71);
 ground=mix(ground,vec3(.105,.131,.163)*texture2D(powder,st).r*(.8+v),frost*(1.-pool*.85));
 float shade=1.-.97*(1.-smoothstep(.76,1.52,abs(sd)))*(1.-smoothstep(bodyHalf-.51,bodyHalf+.58,abs(fw)));
 float beam=smoothstep(2.8,6.,fw)*(1.-smoothstep(6.,38.,fw))*(1.-smoothstep(.24,1.17+.24*abs(fw),abs(abs(sd)-.85)));
 ground+=vec3(.126,.112,.087)*beams*beam*tooth;
 ground+=vec3(.251,.007,.002)*exp(-abs(fw+bodyHalf+.17)*1.5-abs(abs(sd)-.78)*2.3)*tooth;
 vec2 gaze=(p-cameraPosition.xz)/max(.01,dist);
 for(int i=0;i<8;i++){
   vec2 offset=poles[i].xz-p;
   float d=dot(offset,offset);
   float across=dot(offset,vec2(gaze.y,-gaze.x));
   float along=dot(offset,gaze);
   float spec=exp(-abs(across+bumps.x*rough*2.7)*1.24-abs(along)*.155)*smoothstep(-2.,4.,along);
   vec3 L=normalize(poles[i]-P);
   vec3 halfRay=normalize(L+normalize(cameraPosition-P));
   vec3 norm=normalize(vec3(bumps.x*rough*.6+impulse.x,1.,bumps.y*rough*.6+impulse.y));
   float spark=pow(max(0.,dot(norm,halfRay)),mix(224.,32.,rough));
   ground+=vec3(1.,.68,.37)*spark*wetness*(1.05+pool*1.7)/(1.+d*.0038);
   ground+=vec3(1.,.51,.207)*(.119*exp(-d*.021)*tooth+spec*wetness*(.38+.66*pool)*(.2+tooth));
 }
 float att=1.-exp(-dist*dist/(fog*fog));
 vec3 col=mix(ground*shade+refl*(.021+wetness*(.105+pool*.51))*(1.-frost*(1.-pool)*.87)*shade,vec3(.046,.065,.078),att);
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`})
}
const faces=[]
for(let k=0;k<6;k++){
 let map=texture(512,512,c=>{
  c.fillStyle=['#7b7771','#685750','#82776b','#626a76','#4d4f50','#94826e'][k];c.fillRect(0,0,512,512)
  for(let i=0;i<10500;i++){c.fillStyle=Math.random()>.5?'#13131516':'#cccccc0d';c.fillRect(Math.random()*512,Math.random()*512,Math.random()*12,Math.random()*4)}
  for(let j=0;j<4;j++)for(let i=0;i<5;i++){
   let x=i*102.4,y=j*128;c.fillStyle='#25262a94';c.fillRect(x,y,102,2);c.fillRect(x,y,1,128)
   c.fillStyle='#292521';c.fillRect(x+17,y+27,69,76);c.fillStyle='#888888';c.fillRect(x+19,y+28,65,68)
   c.fillStyle=Math.random()<.19?['#ffce87','#ffb674','#a7c7ed'][Math.floor(Math.random()*3)]:'#141921'
   c.fillRect(x+22,y+31,60,62);c.fillStyle='#100b103f';c.fillRect(x+25,y+31,Math.random()*44,62)
   c.fillStyle='#615f60';c.fillRect(x+56,y+31,3,62);c.fillRect(x+22,y+48,60,3)
   c.fillStyle='#959389';c.fillRect(x+13,y+96,77,5)
   const shade=c.createLinearGradient(0,y,0,y+128);shade.addColorStop(0,'#00000051');shade.addColorStop(.21,'#10100c05');shade.addColorStop(.78,'#10100c14');shade.addColorStop(.8,'#0808109c');shade.addColorStop(1,'#0808100a');c.fillStyle=shade;c.fillRect(x,y,102,128)
   for(let f=0;f<7;f++){c.fillStyle='#17120e18';c.fillRect(x+22+Math.random()*56,y+33,2,58)}
  }
 });map.wrapS=map.wrapT=T.RepeatWrapping
 faces.push(lit(0x78838a,.025,.79,{map,side:2,emissive:0x977559,emissiveMap:map}))
}
export function building(g,pts,h,base,seed,details=true){
 let roof=pts.map(([x,z])=>new T.Vector2(x,z)),indices=T.ShapeUtils.triangulateShape(roof,[]).flat(),r=geo(roof.flatMap(v=>[v.x,base+h,v.y]),null,indices);dark.side=2;mesh(g,r,dark)
 let mat=faces[Math.floor(rand(seed)*6)]
 pts.forEach(([x,z],i)=>{
  let [u,v]=pts[(i+1)%pts.length],dx=u-x,dz=v-z,L=Math.hypot(dx,dz),ang=-Math.atan2(dz,dx),Y=base+h
  if(L<.05)return
  let W=Math.max(1,Math.round(L/3.6))/5,H=Math.round(h/3)/4
  mesh(g,geo([x,base-8,z,u,base-8,v,u,Y,v,x,Y,z],[0,-.65,W,-.65,W,H,0,H],[0,1,2,0,2,3]),mat)
  if(!details||L<5)return
  function part(m,t,d,y,w,b,l){box(g,m,x+dx*t-d*dz/L,base+y,z+dz*t+d*dx/L,w,b,l).rotation.y=ang}
  part(metal,.5,0,h,L+.25,.27,.39);part(dark,.5,0,.4,L,.88,.38)
  part(dark,.5,0,1.34,1.8,2.7,.45);part(metal,.5,0,2.78,2.94,.18,2.4)
  if(L>12){
   part(lamp,.5,0,2.54,.48,.097,.57)
   for(let t of [.042,.958])part(metal,t,0,h*.5,.13,h,.31)
   if(h>6){
    part(metal,.34,0,h+.64,.06,1.45,.06)
    part(metal,.34,0,h+1.04,1.5,.039,.08)
    part(concrete,.58,0,h+.52,3.8,1.1,2.1)
   }
  }
  if(h>7&&L>14)for(let f=4;f<h-1;f+=3)for(let t=5;t<L;t+=14){
   part(concrete,t/L,0,f,3.3,.19,2.28);part(metal,t/L,0,f+.49,3.21,.88,2.04);part(dark,t/L,0,f+1.04,3.23,.053,2.13);for(let dx of [-1.52,1.52])part(metal,(t+dx)/L,0,f+1.55,.063,2.92,2.14)
  }
 })
}
const leaves=[0,1,2].map(n=>flat(0x8e9ba8,{side:2,alphaTest:.49,map:texture(384,640,c=>{
 function branch(x,y,a,l,d){
  let X=x+Math.sin(a)*l,Y=y-Math.cos(a)*l
  c.lineWidth=Math.max(.9,d*d*.38);c.strokeStyle='#28272a';c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
  if(d>0){for(let j=-1;j<2;j++)branch(X,Y,a*.7+j*(.31+Math.random()*.47)+.25*(Math.random()-.5),l*(.52+Math.random()*.21),d-1)}
  if(d<3&&n!==2)for(let i=0;i<47;i++){c.fillStyle=['#19262a','#1a2924','#263331','#344039'][Math.random()*4|0];c.beginPath();c.arc(X+Math.random()*44-22,Y+Math.random()*46-25,Math.random()*6+1,0,7);c.fill()}
 }branch(192,638,0,118,6)
 c.globalCompositeOperation='destination-in'
 let mask=c.createRadialGradient(192,340,104,192,340,200);mask.addColorStop(0,'#fff');mask.addColorStop(1,'#fff0');c.fillStyle=mask;c.fillRect(0,0,384,640)
 c.globalCompositeOperation='destination-over';c.strokeStyle='#211e1a';c.lineWidth=13;c.beginPath();c.moveTo(192,640);c.lineTo(192,441);c.stroke()
})}))
export function tree(g,x,y,z,h,k){let m=leaves[k%3];for(let a of [0,pi/2]){let w=h*.46,u=Math.cos(a)*w,v=Math.sin(a)*w;panel(g,m,[[x-u,y,z-v],[x+u,y,z+v],[x+u,y+h,z+v],[x-u,y+h,z-v]])}}
export function post(g,x,y,z,nx=1,shine=true,nz=0){
 const yaw=Math.atan2(-nz,nx)
 box(g,metal,x,y+3.85,z,.109,7.7,.109)
 box(g,metal,x+nx*.82,y+7.61,z+nz*.82,1.79,.084,.093).rotation.y=yaw
 box(g,lamp,x+nx*1.62,y+7.52,z+nz*1.62,.76,.092,.29).rotation.y=yaw
 if(shine){
  glow(g,0xffaa52,x+nx*1.62,y+7.44,z+nz*1.62,9,7,.64)
  glow(g,0xffe6c2,x+nx*1.62,y+7.435,z+nz*1.62,3.8,.22,.71)
 }
}
export function station(g,x,y,z){
 box(g,dark,x,y+4.65,z,13,.4,8);box(g,red,x,y+4.76,z,13.12,.119,8.12);box(g,ice,x,y+4.41,z,12.92,.075,7.89)
 for(let d of [-4,4]){
 box(g,metal,x+d,y+2.2,z,.36,4.4,.51)
 box(g,red,x+d,y+.58,z+1,.97,1.14,.66);box(g,dark,x+d,y+1.49,z+1,1.05,.8,.69);box(g,ice,x+d,y+1.54,z+1.362,.73,.32,.01)
 glow(g,0xaccfff,x+d,y+4.24,z+2,5,3)
 }
 sign(g,'АЗС   24','#fff','#ac1019',x+3.2,y+5.23,z+4.1,4.9,1)
}
export function setStage(scene,road){
 let g=group(scene),floor=mesh(g,new T.PlaneGeometry(340,340),road);floor.rotation.x=-pi/2
 for(let i=0;i<48;i++){
  let a=i*2.4,r=43+rand(i)*74,x=Math.cos(a)*r,z=Math.sin(a)*r,w=6+rand(i+9)*12
  building(g,[[x-w,z-8],[x+w,z-8],[x+w,z+8],[x-w,z+8]],10+rand(i*3)*38,-2,i,false)
 }
 for(let i=0;i<18;i++)tree(g,rand(i+7)*62-31,0,-18-rand(i+22)*19,9+rand(i)*12,i)
 for(let i=0;i<9;i++){
   let x=-29+6*i,z=-12
   box(g,concrete,x,1.81,z,6,3.62,4)
   box(g,dark,x,1.56,z+2.03,5.55,3.13,.14)
   for(let j=0;j<20;j++)box(g,metal,x,.15+j*.149,z+2.11,5.48,.016,.045)
   box(g,dark,x,3.7,z,6.03,.22,4.55)
   let m=i%3?ice:red;box(g,m,x,3.34,z+2.24,2.35,.073,.092);glow(g,i%3?0x8bbfff:0xff1622,x,3.3,z+2.36,5,2,.75)
 }
 sign(g,'Ш И Н О М О Н Т А Ж','#ff5e50','#211a1b',-5,4.49,-9.93,9.9,1.42)
 glow(g,0xff283a,-5,4.47,-9.67,15,4,.5)
 for(let i=0;i<9;i++){
  let z=i*11-42;post(g,-11,0,z)
  for(let j=0;j<3;j++)tube(g,dark,[[-11,7-j*.23,z],[-11.12,6.51-j*.24,z+5.6],[-11,7-j*.23,z+11]],.019)
 }
 for(let j=0;j<6;j++)box(g,concrete,-3+j*3,.004,-5.7,.068,.008,5)
 bake(g);return {g,floor}
}
