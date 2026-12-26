import {nearRail} from './rail.js'
// Terrain placement has no renderer dependency. Trees and shoreline rocks
// are seeded once per parcel so physics and rendering agree on every return.
import {bridgeAt} from './bridges.js'
import {islands,sea,mainCoast,islandCoast,riverBank,riverZ,riverWidth,eastShore,ground,shoreStructures} from './geography.js'
const {abs,max,min,sin,cos,PI}=Math,tau=2*PI
function rng(seed){
 let h=seed|0
 return ()=>{h=(Math.imul(1664525,h)+1013904223)|0;return (h>>>0)/4294967296}
}
export const stride=176
export function grow(i,j){
 const x0=i*stride,z0=j*stride,X=x0+stride*.5,Z=z0+stride*.5
 const trees=[],r=rng((i+81)*73856093^(j+77)*19349663)
 const block=max(abs(X),abs(Z))
 if(block+stride*.5<850)return trees
 const main=block<1400
 const nearby=islands.filter(b=>abs(X-b.x)<b.rx*1.25+130&&abs(Z-b.z)<b.rz*1.25+130)
 if(!main&&!nearby.length)return trees
 function shore(x,z){
  let d=main?mainCoast(x,z):-1e5
  for(const b of nearby)d=max(d,islandCoast(b,x,z))
  return d
 }
 function add(kind,x,z,s,angle=r()*tau){
  if(max(abs(x),abs(z))<853)return
  // Both ports have a full-width approach road. Leave room to turn an
  // articulated truck, including the rear overhang and a leaning palm.
  if(x>1228&&x<1362&&(abs(z-367)<60||abs(z-1470)<60))return
  if(x<1255&&((x>1074&&abs(z-389.5)<13)||(x>1042&&abs(z-1492.5)<13)))return
  const bank=riverBank(x,z)
  if(bank<7.3||kind===2&&bank<13)return
  if((x-2120)**2+(z-80)**2<84**2)return
  if((x-3408)**2+(z-2340)**2<52**2)return
  if(x>1850&&x<1995&&z>626&&z<758&&r()<.95)return
  if(z< -9900&&kind!==2)return
  if(x>9000&&z<8700&&kind!==2&&r()<.975)return
  if(x>800&&abs(z)<500&&shoreStructures.some(b=>abs(x-b.x)<b.w*.5+7&&abs(z-b.z)<b.d*.5+7))return
  const d=shore(x,z)
  if(kind!==2&&d<(x>900&&x<1300&&abs(z)<500?16:8))return
  const y=ground(x,z),moisture=r()
  // The tropical forest gives way to bare basalt above the foothills.
  if(abs(x+7550)<840&&abs(z+2400)<750&&(y>116||y>52&&moisture<(y-52)/64))return
  if(kind===2&&y>sea+1.8)return
  const tall=kind===0?.84+r()*.43:kind===1?.67+r()*.66:.56+r()*.59
  const base=kind===2?(d<0?sea-.28:y-.12):y
  if(bridgeAt(x,z,kind===2?s+1.6:5.3*s+2.5))return
  trees.push({kind,x,y:base,z,s,a:angle,tall,tint:moisture})
 }
 // Broken palm clusters continue up the tidal river. The bed itself is
 // kept clear for wading. A separate stream preserves existing tree seeds.
 if(X>812&&X<1290&&abs(Z-475)<172){
  const bankRng=rng(82419)
  for(let n=0;n<38;n++){
   const x=922+n*6.41+bankRng()*2.3,side=n%2?-1:1
   const z=riverZ(x)+side*(riverWidth(x)+8+bankRng()*4.4)
   const size=.7+bankRng()*.65,turn=bankRng()*tau
   if(x<x0||x>=x0+stride||z<z0||z>=z0+stride||bankRng()<.22)continue
   add(0,x,z,size,turn)
   add(1,x+1.4,z+side,.27+.13*size,turn+1.8)
  }
 }
 // A few loose palm avenues follow the sandy eastern strand.
 if(X>950&&X<1380&&abs(Z)<690){
  const r2=rng(j*30981+313)
  for(let n=0;n<9;n++){
   const z=z0+(n+.43+r2()*.33)*stride/9
   const x=eastShore(z)-(19+11*r2())
   if(x<x0||x>=x0+stride||abs(z)>566)continue
   add(0,x,z,1.09+r2()*.64,(r2()-.5)*2.3)
   if(r2()>.44)add(0,x-6,z+5,.76+r2()*.43,r2()*tau)
   if(r2()>.36)add(1,x-1.6,z-.44,.26+r2()*.33)
  }
 }
 // The same patch seeds are reused when the pilot returns from the sea.
 for(let n=0;n<95;n++){
  const x=x0+stride*r(),z=z0+stride*r()
  const d=shore(x,z)
  if(d< -44)continue
  if(d<7){
   if(r()>.11||x>930&&x<1380&&abs(z)<500)continue
   const size=1.35+5.5*r()
   for(let k=0;k<6;k++)add(2,x+(r()-.5)*16,z+(r()-.5)*16,size*(.32+.66*r()))
   continue
  }
  const m=sin(.028*x+.005*z)+.67*cos(.011*x-.041*z)+.47*cos(.052*x+.031*z)
  if(d<56){
   if(d<18||m<-.43||r()>.61)continue
   if(d<38&&x>900&&x<1300&&abs(z)<550)continue
   add(0,x,z,.85+.73*r())
   if(r()>.36)add(0,x+9*r()-4,z+7+r()*4,.56+.7*r())
   if(r()>.25)add(1,x+3*r(),z-4*r(),.22+.48*r())
   if(r()>.58)add(0,x-3*r(),z+3*r(),.25+.18*r())
   continue
  }
  if(m<-.91&&r()<.86)continue
  const s=min(2.28,.66+r()*.88+.49*max(0,m))
  if(d<130&&r()<.23)add(0,x,z,1.12+r()*.56)
  add(1,x,z,s)
  if(r()>.44)add(1,x+11*r()-5,z+7+3*r(),s*(.45+.51*r()))
 }
 return trees.filter(p=>!nearRail(p.x,p.z,p.y))
}

export function palmBend(seed){
 const r=rng(seed*993+218)
 return {lean:1.32+r()*2.44,bow:.55+r()*.93,curve:r()-.5}
}
