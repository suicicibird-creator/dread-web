const T=THREE
export const V=(...a)=>new T.Vector3(...a),pi=Math.PI,clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v)),rand=n=>{let v=Math.sin(n*123.246+2)*43172;return v-Math.floor(v)}
export const lit=(color,metalness=.1,roughness=.52,extra={})=>new T.MeshStandardMaterial({color,metalness,roughness,...extra}),flat=(color,extra={})=>new T.MeshBasicMaterial({color,...extra})
export const group=(p,x=0,y=0,z=0)=>{let o=new T.Group();p?.add(o);o.position.set(x,y,z);return o}
let cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,40)
export function mesh(g,geo,m,x=0,y=0,z=0){let a=new T.Mesh(geo,m);a.position.set(x,y,z);g.add(a);return a}
export function box(g,m,x,y,z,w,h,d){let a=mesh(g,cube,m,x,y,z);a.scale.set(w,h,d);return a}
export function disc(g,m,x,y,z,r,d,axis='z'){let a=mesh(g,cyl,m,x,y,z);a.scale.set(r,d,r);if(axis==='z')a.rotation.x=pi/2;if(axis==='x')a.rotation.z=pi/2;return a}
export function ring(g,m,x,y,z,r,d,axis='z',parts=64){let a=mesh(g,new T.TorusGeometry(r,d,10,parts),m,x,y,z);if(axis==='x')a.rotation.y=pi/2;return a}
export function tube(g,m,pts,r){return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),Math.max(4,pts.length*3),r,6,false),m)}
export function geo(pos,uv,index){let b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(pos,3));if(uv)b.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(index)b.setIndex(index);b.computeVertexNormals();return b}
export function panel(g,m,p){return mesh(g,geo(p.flat(),[0,0,1,0,1,1,0,1],[0,1,2,0,2,3]),m)}
export function texture(w,h,draw){let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
export function sign(g,txt,color,bg,x,y,z,w,h,ang=0){let t=texture(768,160,(c,W,H)=>{c.fillStyle=bg;c.fillRect(0,0,W,H);c.font='bold 114px Arial';c.fillStyle=color;c.textAlign='center';c.fillText(txt,384,120,730)});let o=mesh(g,new T.PlaneGeometry(w,h),flat(0xffffff,{map:t,transparent:true}),x,y,z);o.material.userData.private=true;o.rotation.y=ang;return o}
const fade=texture(128,128,c=>{let q=c.createRadialGradient(64,64,0,64,64,64);[1,.37,.09,.024,0].forEach((a,i)=>q.addColorStop([0,.09,.28,.65,1][i],'rgba(255,255,255,'+a+')'));c.fillStyle=q;c.fillRect(0,0,128,128)})
export function glow(g,color,x,y,z,w,h=w,opacity=.56){let m=new T.SpriteMaterial({map:fade,color,blending:T.AdditiveBlending,transparent:true,opacity,depthWrite:false});let o=new T.Sprite(m);o.position.set(x,y,z);o.scale.set(w,h,1);g.add(o);return o}
// Bake fixed components by material into one draw call per finish.
export function bake(g){
 let bins=new Map()
 for(let o of [...g.children])if(o.isMesh&&!o.isSprite&&!o.userData.dynamic){let m=o.material;if(!bins.has(m))bins.set(m,[]);bins.get(m).push(o)}
 for(let [m,list] of bins){if(list.length<2)continue
 let p=[],u=[],n=[],ix=[],v=V(),norm=new T.Matrix3()
 for(let o of list){let b=o.geometry,a=b.attributes,j=p.length/3;o.updateMatrix();norm.getNormalMatrix(o.matrix)
 for(let i=0;i<a.position.count;i++){v.fromBufferAttribute(a.position,i).applyMatrix4(o.matrix);p.push(v.x,v.y,v.z);v.fromBufferAttribute(a.normal,i).applyNormalMatrix(norm);n.push(v.x,v.y,v.z);u.push(a.uv?.getX(i)||0,a.uv?.getY(i)||0)}
 for(let i=0;i<(b.index?.count||a.position.count);i++)ix.push(j+(b.index?b.index.getX(i):i));g.remove(o)}
 let b=new T.BufferGeometry();for(let [k,d,r] of [['position',p,3],['normal',n,3],['uv',u,2]])b.setAttribute(k,new T.Float32BufferAttribute(d,r));b.setIndex(ix);mesh(g,b,m)}
}
export function dispose(g){g.removeFromParent();g.traverse(o=>{if(o.isMesh&&o.geometry!==cube&&o.geometry!==cyl&&!o.geometry.userData.shared)o.geometry.dispose();if(o.isSprite)o.material.dispose();if(o.material?.userData?.private){o.material.map?.dispose();o.material.dispose()}})}

