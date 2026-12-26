export const clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v))
export function near(x,z,r){
 let f=clamp(((x-r.x)*r.dx+(z-r.z)*r.dz)/r.len),u=r.x+f*r.dx*r.len,v=r.z+f*r.dz*r.len
 return {x:u,z:v,d:Math.hypot(x-u,z-v),angle:Math.atan2(r.dx,r.dz),r}
}
export function select(x,z,rows,spawn=false){
 let best={score:Infinity,d:Infinity}
 for(let r of rows){
 if(spawn&&r.w<4)continue
 let t=near(x,z,r),score=t.d-(spawn?Math.min(r.w,15)*5:r.w*.5)
 if(score<best.score)best={...t,score}
 }
 return best
}
export function contains(b,x,z){if(x<b.minX||x>b.maxX||z<b.minZ||z>b.maxZ)return false
 let yes=false,P=b.pts
 for(let i=0,j=P.length-1;i<P.length;j=i++){let [a,c]=P[i],[u,v]=P[j];if((c>z)!=(v>z)&&x<(u-a)*(z-c)/(v-c)+a)yes=!yes}
 return yes
}

