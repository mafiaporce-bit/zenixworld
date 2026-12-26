// The Blender mesh, walking, boat, carpet and drone collision all use the
// same polar triangle heights. Radial samples run from the sea to the lake.
import {spokes,rings,strata} from './basalt.js'
export const volcano={name:'Volcano Island',icon:'🌋',x:-7550,z:-2400,rx:640,rz:580}
export const volcanoView={name:volcano.name,icon:volcano.icon,x:-7370,y:339,z:-1465,yaw:.19}
const {cos,sin,atan2,floor,min,max,PI}=Math,tau=PI*2
let samples
export function basalt(){
 return samples??=Uint8Array.from(atob(strata),v=>v.charCodeAt(0))
}
export const levelAt=(i,j)=>{
 const k=((i%spokes)*(rings+1)+j)*4,t=basalt()
 return (t[k]+256*t[k+1])/128-4
}
const den=1/sin(tau/spokes)
const rim=Array.from({length:spokes},(_,i)=>{
 const a=tau*i/spokes,k=103.31
 return {x:cos(a),z:sin(a),r:1+.11*sin(3*a+k)+.056*sin(6*a-k)+.044*cos(9*a+k*3)+.014*cos(17*a+k)}
})
export function volcanoSample(x,z,heat=false){
 const u=(x-volcano.x)/640,v=(z-volcano.z)/580
 const i=floor((atan2(v,u)/tau+1)*spokes)%spokes,a=rim[i],b=rim[(i+1)%spokes]
 const left=(u*b.z-v*b.x)*den/a.r,right=(v*a.x-u*a.z)*den/b.r
 const t=min(rings,(1-left-right)*rings)
 if(t<0)return heat?0:-4
 const j=min(rings-1,floor(t)),f=t-j
 const layer=heat?(n,m)=>basalt()[4*((n%spokes)*(rings+1)+m)+2]/255:levelAt
 const L=layer(i,j+1),R=layer(i+1,j)
 if(right*rings<=(1-f)*(rings-j)||j===rings-1){
  const base=layer(i,j)
  return base+(L-base)*f+(R-base)*right*rings/(rings-j)
 }
 return R+(layer(i+1,j+1)-R)*f+(L-layer(i+1,j+1))*left*rings/(rings-j-1)
}
