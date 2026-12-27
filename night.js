import {cavityGLSL} from './optical-tools.js'
const T=THREE
export function night(scene,renderer){
 const sky=new T.Mesh(new T.BoxGeometry(2,2,2),new T.ShaderMaterial({
  depthWrite:false,side:T.BackSide,vertexShader:`
  varying vec3 ray;
  void main(){ray=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}`,
  fragmentShader:`varying vec3 ray;
  float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.-2.*f);
   vec4 h=fract(sin(dot(i,vec2(23.62,65.34))+vec4(0.,23.62,65.34,88.96))*13635.78);
   return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
  void main(){
   vec3 d=normalize(ray);float y=max(.0,d.y);
   vec2 p=2.*d.xz/(y+.085);
   float mass=.0;
   for(int i=0;i<5;i++){mass+=noise(p)*exp2(-float(i));p=mat2(1.7,-1.2,1.2,1.7)*p;}
   vec3 c=mix(vec3(.051,.067,.078),vec3(.006,.011,.022),smoothstep(.0,.48,y));
   c+=vec3(.036,.024,.014)*pow(max(0.,dot(d,normalize(vec3(.74,.03,.69)))),6.);
   c*=1.+(mass-.9)*.39*smoothstep(.03,.18,y);
   gl_FragColor=vec4(c,1.);
  }`}))
 sky.frustumCulled=false;sky.renderOrder=99;scene.add(sky)
 const target=new T.WebGLRenderTarget(1,1,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
 target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
 const blur=new T.WebGLRenderTarget(1,1,{depthBuffer:false}),temp=blur.clone()
 const screen=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const lamps=Array.from({length:6},()=>new T.Vector3())
 const uniforms={lamps:{value:lamps},haze:{value:0},zBuffer:{value:target.depthTexture},viewExtent:{value:new T.Vector2()},viewShift:{value:new T.Vector2()},px:{value:new T.Vector2()},aspect:{value:1},airQuality:{value:.78},src:{value:target.texture},soft:{value:blur.texture},stepSize:{value:new T.Vector2()},time:{value:0},exposure:{value:1}}
 const shader=code=>new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,vertexShader:`varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`uniform sampler2D src,soft;uniform vec2 stepSize;uniform float time,exposure;varying vec2 p;`+code})
 const diffuse=shader(`
 void main(){vec3 c=vec3(0.);
 for(int i=-4;i<=4;i++){float k=float(i);
 vec3 tap=texture2D(src,p+k*stepSize).rgb;
 if(stepSize.x>0.)tap*=smoothstep(.21,.88,max(tap.r,max(tap.g,tap.b)));
 c+=tap*exp(-k*k*.128)*.21;}
 gl_FragColor=vec4(c,1.);}`)
 const develop=shader(`
 uniform sampler2D zBuffer;
 uniform vec2 viewExtent,viewShift,px;
 uniform float aspect,airQuality,haze;
 uniform vec3 lamps[6];
 const float clipNear=.024,clipFar=760.;
 float sat(float x){return clamp(x,0.,1.);}
 #define uv0 pScreen
 vec2 pScreen;
 ${cavityGLSL}
 void main(){
 vec2 d=p-.5;
 vec3 c=texture2D(src,p).rgb, air=texture2D(soft,p).rgb;
 pScreen=p;
 float z=texture2D(zBuffer,p).r;
 if(z<.99968&&airQuality>.5){
   vec3 pos=at(p);
   float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
   c*=1.-.72*cavity(pos,seed);
 }
 // Edge-adaptive smoothing in linear light
 vec3 n=texture2D(src,p+vec2(0.,px.y)).rgb,s=texture2D(src,p-vec2(0.,px.y)).rgb;
 vec3 e=texture2D(src,p+vec2(px.x,0.)).rgb,w=texture2D(src,p-vec2(px.x,0.)).rgb;
 float k=smoothstep(.03,.24,length(n-s)+length(e-w));
 c=mix(c,(n+s+e+w)*.25,.25*k);
 // Estimate the visible part of each pool of mist along this view ray.
 if(haze>.001){
   vec3 surf=at(p),ray=normalize(surf);
   float path=length(surf);
   vec3 mist=vec3(0.);
   for(int i=0;i<6;i++){
     vec3 q=lamps[i];
     if(q.z>-.2||q.z< -140.)continue;
     float along=dot(q,ray);
     vec3 perp=q-ray*along;
     float radial=dot(perp,perp);
     float reach=smoothstep(along-5.,along+5.,path);
     float distanceFade=1./(1.+along*along*.00029);
     float hot=exp(-radial*1.1)*reach;
     vec3 lower=q-vec3(0.,3.2,0.);
     vec3 cone=lower-ray*dot(lower,ray);
     float scatter=exp(-dot(cone,cone)*.074)*reach;
     float streak=exp(-abs(perp.y)*15.-abs(perp.x)*.46)*smoothstep(along-.7,along+.6,path);
     mist+=distanceFade*vec3(1.,.51,.205)*(.074*scatter+.39*hot+.23*streak);
   }
   c+=haze*mist;
 }
 c+=air*.39;
 c*=exposure*(1.12-.72*dot(d,d));
 c=max(vec3(.0),c-.0005);
 c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
 c=mix(vec3(dot(c,vec3(.24,.66,.1))),c,.925);
 c+=vec3(.002,.003,.004);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=.021*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))+fract(time)))-.5);
 }`)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),diffuse);quad.frustumCulled=false;screen.add(quad)
 return (cam,clock,exposure,poles,haze)=>{
 const w=renderer.domElement.width,h=renderer.domElement.height
 if(w!==target.width||h!==target.height){
  target.setSize(w,h);temp.setSize(Math.ceil(w/4),Math.ceil(h/4));blur.setSize(temp.width,temp.height)
 }
 uniforms.viewExtent.value.set(1/cam.projectionMatrix.elements[0],1/cam.projectionMatrix.elements[5]);uniforms.viewShift.value.set(cam.projectionMatrix.elements[8],cam.projectionMatrix.elements[9]);uniforms.aspect.value=w/h;uniforms.px.value.set(1/w,1/h);uniforms.airQuality.value=w/innerWidth
 renderer.setRenderTarget(target);renderer.render(scene,cam)
 uniforms.haze.value=haze
 if(haze)lamps.forEach((v,i)=>v.copy(poles[i]).applyMatrix4(cam.matrixWorldInverse))
 uniforms.time.value=clock;uniforms.exposure.value=exposure
 quad.material=diffuse;uniforms.src.value=target.texture;uniforms.stepSize.value.set(3/w,0)
 renderer.setRenderTarget(temp);renderer.render(screen,eye)
 uniforms.src.value=temp.texture;uniforms.stepSize.value.set(0,4/h)
 renderer.setRenderTarget(blur);renderer.render(screen,eye)
 uniforms.src.value=target.texture;quad.material=develop
 renderer.setRenderTarget(null);renderer.render(screen,eye)
 }
}
