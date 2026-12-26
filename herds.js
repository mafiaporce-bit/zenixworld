import {hippoMesh} from './hippo.js'
// Hippo Lagoon wildlife. Animal homes are independent of the current camera.
import * as T from './three.js'
import {ground,sea,edge,islands,islandHeight,islandCoast,mainCoast,waterDepth,shelfDepth,eastShore,riverZ} from './geography.js'
import {freePath,obstacle} from './field.js'
import {animalMesh} from './wildlife.js'
const {abs,sin,cos,hypot,atan2,PI,min,max,sqrt,exp}=Math,TAU=2*PI
const clamp=(x,lo=0,hi=1)=>min(hi,max(lo,x))
const species=[
 // Name, eye offset, eye height, target height, stride, walk speed, sprint.
 ['Hippo',7.1,3.4,1.25,2.75,6.5,11.5],
 ['Elephant',10.4,5.1,2.12,4.56,7.2,12],
 ['Tiger',4.91,2.2,.78,2.54,10,21],
 ['Zebra',6.35,3,1.22,3.4,9,18],
 ['Gazelle',5.4,2.5,.93,3.02,8.4,20],
 ['Giraffe',11.65,5.03,2.78,5.03,7.9,15],
 ['Jaguar',5.21,2.49,.89,2.72,10.7,22],
 ['Ostrich',6.57,3.1,1.48,3.25,10.5,21],
 ['Flamingo',4.96,2.4,1.03,1.79,5.2,10],
 ['Antelope',6.73,3.24,1.52,3.74,10.6,23],
 ['Rhino',8.12,3.37,1.34,3.74,7.8,14],
 ['Monkey',4.51,2.37,.91,1.83,7.5,15.2]
]
export const animalNames=species.map(s=>s[0])
const beach=(b,x,z)=>b?islandCoast(b,x,z):mainCoast(x,z)
// The top of each back in bind space. Mounts and the GPU share the same
// breathing, weight transfer and slope, even on a moving, swimming calf.
const seats=[[2.09,-.33],[3.507,-.53],[1.145,-.33],[1.595,-.24],[1.316,-.18],
 [2.965,-.03],[1.155,-.184],[1.55,.017],[1.051,.035],[1.628,-.19],[1.816,-.046],[.947,.09]]
// Island meshes are polar wedges. Sample the same two triangles drawn in
// each wedge instead of the continuous hill, which can sit above the mesh.
const surfaces=new WeakMap()
function floorMesh(b){
 const N=b===islands[1]?284:b.r>1400?264:b.r>600?156:b.r>300?108:76
 const R=(b===islands[1]?86:b.r>1400?57:b.r>600?66:b.r>300?44:32)-1
 const rays=[],den=1/sin(TAU/N)
 for(let j=0;j<N;j++){
  const u=cos(TAU*j/N),v=sin(TAU*j/N),x=b.rx*u,z=b.rz*v
  const rim=b.r+islandCoast(b,b.x+x,b.z+z)
  rays.push({u,v,x,z,rim,y:[]})
 }
 rays.push(rays[0])
 function height(r,j){
  if(r.y[j]===undefined){
   const d=r.rim*j/R,t=(r.rim-d)/b.r
   r.y[j]=islandHeight(b,b.x+t*r.x,b.z+t*r.z,d)
  }
  return r.y[j]
 }
 function sample(x,z){
  const u=(x-b.x)/b.rx,v=(z-b.z)/b.rz
  const j=Math.floor((1+atan2(v,u)/TAU)*N)%N,A=rays[j],B=rays[j+1]
  const l=(u*B.v-v*B.u)*den*b.r/A.rim,r=(v*A.u-u*A.v)*den*b.r/B.rim
  const t=(1-l-r)*R
  if(t<=0)return sea
  const i=min(R-1,Math.floor(t)),f=t-i
  const a=height(A,i+1),c=height(B,i)
  if(r*R<=(1-f)*(R-i)||i===R-1){
   const v=height(A,i)
   return v+(a-v)*f+(c-v)*r*R/(R-i)
  }
  const w=height(B,i+1)
  return c+(w-c)*f+(a-w)*l*R/(R-i-1)
 }
 surfaces.set(b,sample)
 return sample
}
export function animalGround(x,z,b){
 if(b===undefined){
  for(const island of islands)
   if(abs(x-island.x)<island.rx*1.25&&abs(z-island.z)<island.rz*1.25&&islandCoast(island,x,z)>0){
    b=island;break
   }
 }
 if(b?.name==='Volcano Island')return ground(x,z)
 return b?(surfaces.get(b)||floorMesh(b))(x,z):ground(x,z)
}
// Footprints follow the skull, ribs and hindquarters rather than a giant
// cylinder. A calf can stand safely alongside a parent.
const anatomy=[
 [[-2.15,.79],[-.96,.89],[0,1.02],[1.02,.90]],
 [[-3.42,.47],[-2.28,.91],[-1.25,1.31],[0,1.27],[1.08,1.11]],
 [[-1.17,.414],[-.60,.459],[0,.424],[.624,.44]],
 [[-1.28,.39],[-.65,.40],[0,.435],[.66,.43]],
 [[-1,.32],[-.54,.35],[0,.34],[.53,.354]],
 [[-2,.34],[-1.22,.41],[-.65,.534],[0,.52],[.73,.465]],
 [[-1.18,.428],[-.65,.47],[0,.427],[.62,.44]],
 [[-1.01,.185],[-.49,.32],[0,.392],[.52,.287]],
 [[-.486,.147],[-.247,.193],[0,.271],[.32,.194]],
 [[-1.48,.33],[-.85,.361],[0,.393],[.66,.36]],
 [[-2.24,.438],[-1.63,.53],[-.836,.764],[0,.819],[1.036,.693]],
 [[-.561,.275],[-.314,.313],[0,.275],[.307,.282]]
]
const headroom=[2.34,3.81,1.46,2.39,2.34,5.57,1.47,2.58,1.86,2.923,2.215,1.346]
export function animalClearance(a,x,z,X=a.x,Z=a.z,yaw=a.yaw){
 const u=x-X,v=z-Z,q=sin(yaw),c=cos(yaw)
 let d=Infinity
 for(const [off,r] of a.profile)d=min(d,hypot(u-q*off,v-c*off)-r)
 return d
}
function footprint(a,x,z,yaw,others,player){
 const q=sin(yaw),c=cos(yaw),y=animalGround(x,z,a.island)
 const head=y+a.scale*headroom[a.kind]+(player?.9:0)+(a.jumpHeight||0)
 for(const [off,r] of a.profile){
  const u=x+q*off,v=z+c*off
  if(!freePath(u,v,y-.28,head,r))return obstacle(u,v,y-.28,head,r,true)?.type||'tree'
 }
 for(const b of others){
  if(a===b||b.treeMode&&b.y>head)continue
  const d=a.reach+b.reach+.10,dx=x-b.x,dz=z-b.z
  if(dx*dx+dz*dz>d*d)continue
  const u=sin(b.yaw),v=cos(b.yaw)
  for(const [off,r] of a.profile){
   const i=dx+q*off,j=dz+c*off
   for(const [shift,r2] of b.profile){
    const k=i-u*shift,l=j-v*shift
    if(k*k+l*l<(r+r2+.083)**2)return 'animal'
   }
  }
 }
 return ''
}
function legal(a,x,z,yaw,others,player,child){
 if(child&&abs(child.x-x)<10&&abs(child.z-z)<10&&child.y<a.y+a.scale*headroom[a.kind]&&child.y+1.4>a.y){
  const gap=animalClearance(a,child.x,child.z,x,z,yaw)
  if(gap<.8&&gap<animalClearance(a,child.x,child.z))return 'walker'
 }
 const h=animalGround(x,z,a.island)
 if(max(abs(x),abs(z))>=edge-2)return 'shore'
 const shore=beach(a.island,x,z)
 const rim=a.kind===0?-26:a.kind===8?-10:2
 if(player?shore<-134:shore<rim&&shore<beach(a.island,a.x,a.z)-.001)return 'shore'
 // Keep hooves out of cliff faces. Test the surface over the step rather
 // than comparing raw heights so the limit is independent of frame rate.
 const dx=x-a.x,dz=z-a.z
 if(abs(h-a.floor)>.012+hypot(dx,dz)*(a.kind<2||a.kind===10?.456:.574))return 'slope'
 return footprint(a,x,z,yaw,others,player)
}
// Peak clearances are metres. Hoofed sprinters tuck into a short pronk,
// cats cover more ground, and waders give a low, wing-assisted hop.
const peaks=[0,0,1.65,1.16,1.93,0,1.81,1.01,.74,2.1,0,2.34]
export const canJumpAnimal=a=>!!a&&!!peaks[a.kind]&&!a.treeMode&&a.wet<.49
export function jumpAnimal(a){
 if(!canJumpAnimal(a)||a.jumpHeight>0||a.jumpVelocity>0)return false
 const height=peaks[a.kind]*(a.young?.81:1)*(1-.62*a.wet)
 a.jumpGravity=a.kind===8?9.3:a.kind===11?15.8:17.6
 a.jumpVelocity=sqrt(2*a.jumpGravity*height)
 a.jumpHeight=0
 a.jumpPeak=height
 a.jumpLevel=a.y
 a.jumpWeight=0
 return true
}
function leap(a,dt,t){
 if(!(a.jumpHeight>0||a.jumpVelocity>0))return
 const floor=a.y
 const g=a.jumpGravity,velocity=a.jumpVelocity,h=a.height+.87
 // Integrate elevation in world space, including a slope or water that
 // moves underneath the jumper. A low roof stops upward travel only.
 let next=a.jumpLevel+(velocity-.5*g*dt)*dt
 a.jumpVelocity=velocity-g*dt
 if(next>a.jumpLevel){
  const hit=obstacle(a.x,a.z,a.jumpLevel+h,next+h,a.radius,true)
  if(hit){next=max(a.jumpLevel,hit.lo-h-.015);a.jumpVelocity=0}
 }
 a.jumpHeight=max(0,next-floor)
 if(!a.jumpHeight){
  a.jumpVelocity=a.jumpWeight=0;a.landed=t
  return
 }
 a.jumpLevel=a.y=next
 a.jumpWeight=clamp(a.jumpHeight/a.jumpPeak)
 a.wet*=1-clamp(a.jumpHeight/.38)
}
function slope(a){
 if(a.treeMode)return {pitch:0,roll:0}
 if(a.jumpHeight>0)return {pitch:.23*sin((a.jumpVelocity||0)*.21)*min(1,a.jumpWeight*3.6),roll:0}

 const {x,z,yaw,kind,scale,island}=a
 const span=(kind===1?1.26:kind===0||kind===10?1.05:kind===5?.785:kind===8?.32:.65)*scale,u=sin(yaw)*span,v=cos(yaw)*span
 const pitch=clamp(atan2(animalGround(x-u,z-v,island)-animalGround(x+u,z+v,island),span*2),-.46,.46)
 const roll=clamp(atan2(animalGround(x+v,z-u,island)-animalGround(x-v,z+u,island),span*2),-.41,.41)
 return {pitch:pitch*(1-a.wet),roll:roll*(1-a.wet)}
}

export function animalSeat(a,t){
 const [h,z]=seats[a.kind],p=a.cycle,f=(a.motion||0)*(1-(a.jumpWeight||0)),r=a.run??0
 if(a.kind===0){
  const swim=clamp((a.wet-.48)/.48),w=swim*swim*(3-2*swim)
  const sway=f*cos(p)*(.048-.021*r)*(1-.68*w)
  const up=.015*sin((t+a.seed*2.86)*1.48)+f*((1-w)*(.036+.057*r)*cos(2*p-1.43)+w*.032*sin(p-.26))
  return {x:sway,y:h+up,z,...slope(a)}
 }
 const broad=a.kind<2||a.kind===10
 const two=a.kind===7||a.kind===8
 const up=.011*sin((t+a.seed*2.86)*1.96)+f*((two?.034+r*.047:broad?.038:.032)*sin(p*2)+r*(two?0:broad?.028:.096)*sin(p+.7))
 const sway=f*(broad?.065:.026)*cos(p)*(1-.45*r)
 return {x:sway,y:h+up,z,...slope(a)}
}
function altitude(a,t){
 const g=animalGround(a.x,a.z,a.island)
 a.floor=g
 const depth=a.island?shelfDepth(-islandCoast(a.island,a.x,a.z)):waterDepth(a.x,a.z)
 const draft=(a.kind===0?1.69:seats[a.kind][0]*.58)*a.scale
 a.wet=clamp(depth/draft)
 a.aim=(species[a.kind][3]+a.wet*.87)*a.scale
 a.raise=(species[a.kind][2]+a.wet*.94)*a.scale
 a.y=(depth>0?sea:g)-a.wet*(draft-.068*sin(t*1.7+a.seed))
 if(a.kind===0){
  const stroke=clamp((a.wet-.48)/.48)
  a.y+=a.scale*stroke*stroke*(3-2*stroke)*(.071*(a.motion||0)*sin(a.cycle-.54)+.017*sin(2.4*t+a.seed))
 }
}
export function createHerds(){
 const animals=[]
 let seed=1763821
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 function herd(kind,x,z,count,rx,rz,baseSize=1,island=islands[1]){
  const [name,back,raise,aim,stride,pace,top]=species[kind]
  const heading=random()*TAU,first=animals.length
  for(let i=0;i<count;i++){
   const young=i%5===3||i%8===6,scale=baseSize*(young?.63:.98)*(.91+.23*random())
   const profile=anatomy[kind].map(([p,r])=>[p*scale,r*scale])
   const radius=max(...profile.map(d=>d[1])),reach=max(...profile.map(d=>abs(d[0])+d[1]))
   for(let j=0;j<230;j++){
    const a=random()*TAU,d=j===0&&i===0?0:sqrt(random())*(1+max(0,j-42)*.021)
    const X=x+cos(a)*rx*d,Z=z+sin(a)*rz*d
    const h=beach(island,X,Z)
    if(h<(kind===0||kind===8?-10:6)||kind===0&&island&&h>19)continue
    if(!island&&waterDepth(X,Z)>.18&&kind!==8&&kind!==0)continue
    if(animals.some(b=>hypot(b.x-X,b.z-Z)<(b.scale+scale)*(kind===1?2.5:kind===0?1.94:1.5)))continue
    const v={kind,name,scale,x:X,y:0,z:Z,homeX:X,homeZ:Z,yaw:heading+(random()-.5)*2.9,seed:random()*TAU,young,
     speed:0,turn:0,wet:0,back:back*scale,raise:raise*scale,aim:aim*scale,stride:stride*scale,cycle:random()*TAU,pace,top,
     radius,reach,profile,height:headroom[kind]*scale,seatY:seats[kind][0]*scale,island,group:first,guardian:young?first:-1}
    if(kind===0&&i%3===1)v.yaw+=PI
    if(footprint(v,X,Z,v.yaw,animals,true))continue
    if(j<140){
     const {pitch,roll}=slope(v)
     if(hypot(pitch,roll)>(kind<2?.365:.46))continue
    }
    if(young)for(let k=first;k<animals.length;k++){
     const b=animals[k],m=animals[v.guardian]
     if(!b.young&&hypot(X-b.x,Z-b.z)<hypot(X-m.x,Z-m.z))v.guardian=k
    }
    altitude(v,0);v.lastYaw=v.yaw;animals.push(v);break
   }
  }
 }
 herd(0,1910,747,15,28,12,1.31)
 herd(0,1958,735,9,18,14,1.36)
 herd(1,1890,688,12,32,21,1.21)
 herd(2,1962,645,7,20,18,1.47)
 herd(3,1927,664,16,25,27,1.26)
 herd(4,1861,645,12,19,18,1.38)
 for(const i of [0,5,8,9,11,15,17,21,23,24,30]){
  const b=islands[i]
  const x=b.x+b.rx*.42*cos(b.seed),z=b.z+b.rz*.48*sin(b.seed)
  herd(i%4+1,x,z,i%4===1?4:11,29,20,1.27,b)
  if(i%2===0)herd(1,b.x-b.rx*.55,b.z+14,7,26,21,1.13,b)
 }
 // A new trail winds across the island interior and rejoins the lagoon.
 herd(5,1915,608,8,29,15,1.04)
 herd(6,2026,636,4,18,26,1.39)
 herd(7,1999,693,8,21,11,1.23)
 herd(8,1982,739,12,25,6,1.32)
 herd(9,1827,646,10,29,16,1.33)
 herd(10,1864,590,6,26,29,1.34)
 // River-fed shallows on the mainland. The birds forage in the water,
 // while a second group crosses the open strand near Palm Beach.
 herd(8,1108,riverZ(1108),11,15,8,1.29,null)
 herd(8,eastShore(303)+3,303,7,6,16,1.27,null)
 herd(9,1110,riverZ(1110)+32,8,24,9,1.31,null)
 herd(7,1082,riverZ(1082)+46,6,14,9,1.25,null)
 herd(5,1064,riverZ(1064)-44,5,17,13,1.03,null)
 herd(6,1082,riverZ(1082)-83,3,32,23,1.33,null)
 herd(10,1107,538,4,13,7,1.27,null)
 for(const [i,k] of [[5,8],[8,5],[9,10],[12,9],[16,6],[19,7],[23,8],[31,9],[40,6],[45,5],[48,8],[49,7]]){
  const b=islands[i]
  herd(k,b.x+b.rx*.74,b.z+7,k===6?3:6,20,18,k===5?1:1.26,b)
 }
 // Troops move along the tree line just above the river, and on the
 // sheltered side of the smaller islands. Adults and youngsters stay close.
 herd(11,1018,438,7,18,9,1.36,null)
 herd(11,1091,514,5,16,9,1.32,null)
 herd(11,2019,666,6,13,13,1.42)
 for(const id of [0,5,12,19,21,27,31,40]){
  const b=islands[id]
  herd(11,b.x+b.rx*.49,b.z+b.rz*.13,4,15,12,1.33,b)
 }
 return animals
}
const browse=[.38,.235,.292,.269,.325,.204,.312,.328,.274,.31,.21,.572]
const range=[4.9,8,11,8,8,8,12,10,5,11,6,5.1]
const cruise=[1.04,1.14,1.58,1.32,1.29,1.12,1.52,1.77,.83,1.42,1.06,1.63]
function walk(a,dt,t,active,input,herds,child){
 if(a.treeMode){
  a.lastYaw=a.yaw;a.motion=a.run=a.speed=a.turn=a.step=a.spin=a.wet=0
  a.jumpVelocity=a.jumpHeight=a.jumpWeight=0
  if(a.treeMode==='approach'){
   a.motion=.92;a.step=1.43;a.run=.33
   a.cycle=(a.cycle+dt*TAU*2.72)%TAU
  }
  a.floor=animalGround(a.x,a.z,a.island);a.blocked=false
  return
 }
 const player=a===active,hippo=a.kind===0,k=a.kind
 let goal=0
 const oldX=a.x,oldZ=a.z,oldYaw=a.lastYaw??a.yaw
 if(player){
  a.parked=true
  const steer=clamp(input.r||0,-1,1),f=clamp(input.f||0,-1,1)
  a.turn+=(steer-a.turn)*(1-exp(-dt*15))
  a.yaw-=a.turn*dt*(k===1?1.6:2.19)
  goal=f*(input.boost?a.top:a.pace)*(f<0?.47:1)*(1-.59*a.wet)
 }else if(!a.parked){
  // A wandering target for each family. Calves stay by an adult, herds
  // yield to approaching mounts, and a blocked animal looks for a new path.
  const tick=t*(browse[k]+.044*sin(a.seed))+a.seed*7
  const group=t*.137+.827*a.group
  let u=a.homeX+sin(tick*.47+a.seed)*range[k]-a.x
  let v=a.homeZ+cos(tick*.52)*range[k]*(hippo?.64:.89)-a.z
  if(k!==2&&k!==6){u+=cos(group)*2.51;v+=sin(group*.87)*1.84}
  const parent=herds[a.guardian]
  let urgent=false
  if(parent&&parent!==a&&parent!==active){
   const d=hypot(a.x-parent.x,a.z-parent.z),w=clamp((d-(a.radius+parent.radius)*2.7)/5)*.81
   u+=(parent.x-a.x-u)*w;v+=(parent.z-a.z-v)*w
   urgent=w>.59
  }
  let rush=1
  for(const b of herds){
   if(a===b||abs(a.x-b.x)>14||abs(a.z-b.z)>14)continue
   let X=a.x-b.x,Z=a.z-b.z
   if(b===active){
    const look=clamp(b.speed*.42,-2.2,5)
    X+=sin(b.yaw)*look;Z+=cos(b.yaw)*look
   }
   const space=(a.reach+b.reach)*(b===active?1.10:.84)+.61
   if(X*X+Z*Z>=space*space)continue
   const d=hypot(X,Z),f=(space-d)*(b===active?7.2:3.36)/max(.01,d)
   u+=X*f;v+=Z*f
   if(b===active&&d<space-.25){
    urgent=true;rush=k===4||k===9?3.1:k===3||k===7?2.6:k===2||k===6?2.2:1.38
   }
  }
  if(child){
   const X=a.x-child.x,Z=a.z-child.z,d=hypot(X,Z)
   if(d<a.reach+2.1){
    const repulse=5*(a.reach+2.1-d)/max(.01,d)
    u+=X*repulse;v+=Z*repulse;urgent=true
   }
  }
  if(a.wet>.01&&beach(a.island,a.x,a.z)<(hippo?-12:k===8?-9:0)){
   u=(a.island?.x??0)-a.x;v=(a.island?.z??0)-a.z;urgent=true
  }
  if(a.detour>t&&!urgent){
   u=-sin(a.seek)*5;v=-cos(a.seek)*5
  }
  const r=hypot(u,v)
  if(r>.56&&(urgent||sin(tick)>-.38)){
   const delta=atan2(-u,-v)-a.yaw,rate=(k===1?.64:hippo?.82:1.14)*(urgent?1.85:1)
   const turn=clamp(atan2(sin(delta),cos(delta)),-rate,rate)
   a.yaw+=turn*dt
   goal=min(r,cruise[k]*(.62+.48*sin(tick)**2)*rush)*max(0,cos(delta))
  }
 }
 a.speed+=(goal-a.speed)*(1-exp(-dt*(player?8:3)))
 if(abs(a.speed)<.01)a.speed=0
 const rate=a.speed*dt,da=atan2(sin(a.yaw-oldYaw),cos(a.yaw-oldYaw))
 // Turn in short arcs, checking the nose and flanks during the turn. If
 // backed against a tree, the rider can still reverse or walk away.
 const n=max(1,Math.ceil((abs(rate)+abs(da)*a.reach)/.29))
 a.yaw=oldYaw;a.blocked=false;a.contact=''
 for(let j=0;j<n&&(da||rate);j++){
  const yaw=a.yaw+da/n
  const x=a.x-sin(yaw)*rate/n,z=a.z-cos(yaw)*rate/n
  const hit=legal(a,x,z,yaw,herds,player,child)
  if(!hit){a.x=x;a.z=z;a.yaw=yaw}
  else{
   a.blocked=true;a.contact=hit
   if(!player){
    if(!(a.detour>t)){a.detour=t+2.6;a.seek=a.yaw+(sin(t*.855+a.seed)>0?1.63:-1.63)}
    else a.seek+=.12
   }
   if(da&&!legal(a,a.x,a.z,yaw,herds,player,child))a.yaw=yaw
   else if(rate&&da&&!legal(a,x,z,a.yaw,herds,player,child)){a.x=x;a.z=z}
   else if(rate&&abs(x-a.x)>.001&&!legal(a,x,a.z,a.yaw,herds,player,child))a.x=x
   else if(rate&&abs(z-a.z)>.001&&!legal(a,a.x,z,a.yaw,herds,player,child))a.z=z
   else break
  }
  a.floor=animalGround(a.x,a.z,a.island)
 }
 // Advance by actual ground distance, including on blocked steps and turns.
 // The straight section of each foot trajectory cancels this displacement.
 const distance=hypot(a.x-oldX,a.z-oldZ),rotation=atan2(sin(a.yaw-oldYaw),cos(a.yaw-oldYaw))
 a.lastYaw=a.yaw
 const speed=distance/max(dt,.0001),spin=clamp(rotation/max(dt,.0001),-2,2)
 if(a.blocked)a.speed=Math.sign(a.speed)*min(abs(a.speed),speed)
 const pivot=abs(spin)*(a.kind===1?1.18:hippo?1:.61)*a.scale
 const run=clamp((speed-1.25)/(a.top*.77-1.25))
 const reach=hippo?a.scale*(1.65+1.76*run):a.stride*(.67+run*(a.kind<2||a.kind===10?.79:a.kind===7||a.kind===8?1.18:1.39))
 const drive=max(speed,pivot)
 const tone=clamp(drive/(.86*a.scale))
 const fade=1-exp(-dt*13)
 a.motion=(a.motion||0)+(tone-(a.motion||0))*fade
 a.run=run
 a.step=reach/a.scale*tone*speed/max(.001,drive)
 a.spin=spin*reach/max(.001,drive)*tone*(a.speed<0?-1:1)
 const stepRate=drive/max(.001,reach*max(.37,tone))
 const paddle=hippo?clamp((a.wet-.48)/.48):0
 const cadence=stepRate+(.235+min(.67,drive*.105)-stepRate)*paddle*paddle*(3-2*paddle)
 a.cycle=(a.cycle+TAU*(a.speed<0?-1:1)*cadence*dt)%TAU
 if(hippo)a.sheen=max(a.wet,(a.sheen||0)*exp(-dt*.082))
 altitude(a,t)
 leap(a,dt,t)
}
export function moveHerds(herds,dt,t,active,input={},s){
 if(!herds)return
 for(const a of herds){
  if(a!==active&&s&&(abs(a.x-s.x)>460||abs(a.z-s.z)>460))continue
  walk(a,dt,t,active,input,herds,s?.mode==='zenji'?s:null)
 }
}

// A short trail of settling shoreline droplets or hoof dust. Each event
// stores the world-space contact so the trail stays put when turning.
function groundTrail(scene,clock){
 const n=112,landings=new Float32Array(4),geometry=new T.BufferGeometry()
 const positions=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage)
 const life=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage)
 geometry.setAttribute('position',positions);geometry.setAttribute('life',life)
 const points=new T.Points(geometry,new T.ShaderMaterial({
  uniforms:{clock},transparent:true,depthWrite:false,
  vertexShader:`
   uniform float clock;
   attribute vec3 life;
   varying vec2 mist;
   void main(){
    float u=clamp((clock-life.x)*1.63,0.,1.),wet=life.z;
    float seed=life.y;
    vec3 p=position;
    p.xz+=u*vec2(cos(seed),sin(seed))*(.16+.62*fract(seed*1.7));
    p.y+=mix(u*(.25+.47*fract(seed)),u*(1.-u)*(2.1+2.3*fract(seed)),wet);
    vec4 eye=viewMatrix*vec4(p,1.);
    float sz=mix(7.+29.*u,2.+2.*fract(seed*4.),wet);
    gl_PointSize=clamp(sz*7./max(.05,-eye.z),1.,58.);
    gl_Position=projectionMatrix*eye;
    mist=vec2(wet,(1.-u)*step(.01,seed));
   }`,
  fragmentShader:`
   varying vec2 mist;
   void main(){
    float r=length(gl_PointCoord-.5)*2.;
    float a=1.-smoothstep(.02,.99,r);
    gl_FragColor=vec4(mix(vec3(.82,.68,.49),vec3(.93,.99,1.),mist.x),a*a*mist.y*mix(.27,.88,mist.x));
   }`
 }))
 points.frustumCulled=false;points.userData.noReflection=true;scene.add(points)
 let last=null,index=0,stamp=0
 function emit(x,y,z,wet,count){
  for(let i=0;i<count;i++){
   const a=(index+1)*2.39996
   positions.setXYZ(index,x+.126*sin(a),y,z+.12*cos(a))
   life.setXYZ(index,clock.value,a,wet)
   index=(index+1)%n
  }
  positions.needsUpdate=life.needsUpdate=true
 }
 return {
  begin(a){
   if(last!==a){
    life.array.fill(0);life.needsUpdate=true;last=a;landings.fill(-1)
   }
   points.visible=!!a
   if(a&&a.kind!==0&&a.wet>.02&&abs(a.speed)>.4&&clock.value-stamp>.076){
    stamp=clock.value
    const q=sin(a.yaw),c=cos(a.yaw)
    for(const side of [-1,1]){
     const u=side*a.radius*.82,v=-a.scale*1.92
     emit(a.x+c*u+q*v,sea+.13,a.z-q*u+c*v,1,5)
    }
   }
  },
  foot(j,q,x,y,z){
   if(landings[j]>q+.54&&abs(last.speed)>1.12)emit(x,y+.03,z,y<sea+.35?1:0,7)
   landings[j]=q
  }
 }
}

export function makeHerds(scene,day){
 const clock={value:0}

 // Close and distant rigs share a material program and a pose. Implied
 // details like eye glints and toe pads cost nothing in the distant batch.
 const group=[...species,...species].map((_,i)=>i%species.length===0?hippoMesh(day,clock,i>=species.length):animalMesh(i%species.length,day,clock,i>=species.length))
 for(const batch of group){
  batch.visible=false;batch.frustumCulled=false
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(batch)
 }
 const marks=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{clock},
  vertexShader:`
   varying vec2 p;
   varying vec3 wet;
   void main(){
    wet=instanceColor;
    p=uv*2.-1.;
    gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 p;
   varying vec3 wet;
   uniform float clock;
   void main(){
    float d=length(p);
    float a=1.-smoothstep(.16,.98,d);
    float ripple=sin(15.4*p.x+5.*p.y+.83*clock)+sin(27.*p.x-36.*p.y+clock);
    float ring=pow(.5+.5*cos(37.*d-4.*clock+ripple*.62),6.)*smoothstep(.22,.65,d);
    ring+=pow(.5+.5*cos(16.*d-clock*5.+ripple*.56),12.)*smoothstep(.28,.6,d);
    a=mix(a,1.-smoothstep(.59,.997,d),wet.x);
    vec3 rgb=mix(vec3(.018,.014,.011),vec3(.59,.82,.88)*ring,wet.x);
    gl_FragColor=vec4(rgb,a*(.61+ring*wet.x)*wet.y);
   }`
 }),1536)
 marks.frustumCulled=false;marks.visible=false;marks.userData.noReflection=true;scene.add(marks)
 // Contact patches borrow the same stance and stride as the animated
 // feet. Each patch dims on the upswing and follows the terrain slope.
 const footRig=[[-.925,1.10,.475,.844],[-1.19,1.17,.63,1.364],[-.597,.641,.218,.56],[-.597,.705,.191,.382],[-.466,.55,.149,.307],
  [-.78,.71,.246,.389],[-.629,.645,.22,.55],[.015,.015,.165,.36],[.014,.014,.099,.198],[-.656,.724,.189,.344],[-.82,.967,.414,.81],[-.339,.333,.188,.198]]
 const trail=groundTrail(marks,clock)
 const point=new T.Vector3(),offset=new T.Vector3()
 const frame=new T.Object3D(),color=new T.Color(),frustum=new T.Frustum()
 const proj=new T.Matrix4(),volume=new T.Sphere(),boom=new T.Vector3(),toAnimal=new T.Vector3()
 return (t,cam,s)=>{
  clock.value=t
  trail.begin(!s.underwater&&s.mode==="animal"?s.vehicle:null)
  frustum.setFromProjectionMatrix(proj.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  const hero=s.mode==='animal'?s.vehicle:s.mode==='zenji'?{x:s.x,y:s.y,z:s.z,back:5,aim:.75}:null
  if(hero)boom.set(hero.x,hero.y+hero.aim,hero.z).sub(cam.position)
  for(const m of group)m.count=0
  marks.count=0
  for(const a of s.herds||[]){
   if(s.underwater&&s.vehicle!==a)continue
   const {x,y,z,yaw,kind,scale,wet}=a
   const d=hypot(cam.position.x-x,cam.position.y-y,cam.position.z-z)
   if(d>335)continue
   if(s.mode==='zenji'&&d<a.reach+1&&animalClearance(a,cam.position.x,cam.position.z)<.24&&cam.position.y<y+headroom[kind]*scale)continue
   volume.center.set(x,y+a.aim,z);volume.radius=scale*(kind===1||kind===5?4.4:3.2)
   if(!frustum.intersectsSphere(volume))continue
   if(hero&&a!==hero&&d<hero.back*2.3){
    toAnimal.copy(volume.center).sub(cam.position)
    const q=toAnimal.dot(boom)/max(.01,boom.lengthSq())
    if(q>-.25&&q<.99){
     if(s.mode==='zenji'){
      // Keep a companion visible when standing beside it. Cull only the
      // animal that is directly between the camera and the child.
      const u=cam.position.x+boom.x*q,v=cam.position.z+boom.z*q
      if(cam.position.y+boom.y*q<y+headroom[kind]*scale&&animalClearance(a,u,v)<.16)continue
     }else if(toAnimal.addScaledVector(boom,-q).length()<volume.radius*.76+(hero.kind===1?1.46:.34))continue
    }
   }
   const mesh=group[kind+(d/scale>(kind===0?24:49)?species.length:0)],i=mesh.count++
   const {pitch,roll}=slope(a)
   frame.position.set(x,y,z);frame.rotation.set(pitch,yaw,roll,'YXZ')
   frame.scale.setScalar(scale);frame.updateMatrix()
   mesh.setMatrixAt(i,frame.matrix)
   mesh.geometry.getAttribute('gait').setXYZW(i,a.cycle,a.motion||0,a.seed,wet)
   mesh.geometry.getAttribute('pace').setXYZW(i,a.step||0,a.run||0,a.spin||0,a.young?1:0)
   // The voice envelope follows the same clock as the moving jaw and trunk.
   const u=t-(a.callTime??-50)
   let call=0
   if(u>=0&&u<5.8){
    const pulse=(c,w)=>exp(-((u-c)**2)/(w*w))
    if(kind===0){
     call=pulse(.25,.21)+.72*exp(-((u-1.76)**2)/.68)*(.59+.41*cos((u-1.0)*18.5))
     for(const n of [2.99,3.68,4.39,5.06])call+=.57*pulse(n,.13)
    }else if(kind===1)call=pulse(.76,.72)
    else call=.67*pulse(.63,.55)
   }
   mesh.geometry.getAttribute('voice').setX(i,call)
   const bite=t-(a.eatTime??-40)
   const eat=bite>=0&&bite<2.16?min(1,bite*3.36,(2.16-bite)*2.4):0
   const pose=a.treeMode==='climb'||a.treeMode==='down'?1:a.treeMode==='swing'?2:
     a.treeMode==='fall'?3:a.treeMode==='perch'?4:0
   mesh.geometry.getAttribute('action').setXYZW(i,pose===3?1:a.jumpWeight||0,a.eatType==='leaves'?-eat:eat,pose,kind===0?max(wet,a.sheen||0):clamp((a.jumpVelocity||0)*.15,-1,1))
   const plant=mesh.geometry.getAttribute('plant')
   plant.setXYZW(i,0,0,0,0)
   if(s.underwater||a.treeMode)continue
   const floating=wet>.025
   frame.position.y=floating?sea+.177+.09*sin(x*.056+z*.031-t*1.24):y+.048-(a.jumpHeight||0)
   if(floating||a.jumpHeight>0)frame.rotation.set(0,yaw,0)
   const w=(kind===1?4.61:kind===0?floating?4.17:3.32:kind===8?1.04:kind===10?3.39:kind===5?2.27:1.938)*scale
   frame.scale.set(w,1,w*(kind===0?1.82:2.11));frame.updateMatrix()
   marks.setMatrixAt(marks.count,frame.matrix)
   marks.setColorAt(marks.count++,color.setRGB(floating?1:0,floating?(a===hero&&kind===0?.03:.33):.91/(1+1.46*(a.jumpHeight||0)),0))
   if(floating||d>56||a.jumpHeight>0)continue
   const heavy=kind<2||kind===10,two=kind===7||kind===8,r=a.run||0,spin=a.spin||0
   const [front,rear,side,width]=footRig[kind]
   const stance=kind===0?.648-.235*r:two?.642-.315*r:heavy?.618-.236*r:.612-.374*r
   point.copy(frame.position)
   for(let leg=0;leg<(two?2:4);leg++){
    if(kind===11&&leg===1&&eat>.06)continue
    const left=leg%2,fore=leg<2
    const delay=kind===0?left*.5+(fore?.43+.061*r:0):two?left*.5:kind===5?left*.5+.149*(fore?1:0):heavy?left*.5+(fore?.274+.171*r:0):
      (left*.5+(fore?.248:0))*(1-r)+(left*.125+(fore?.538:0))*r
    const p=a.cycle/TAU-delay,q=p-Math.floor(p),fly=clamp((q-stance)/(1-stance))
    const arc=q-.5*stance-fly*fly*(3-2*fly)
    const sole=1-sin(fly*PI)**2*(a.motion||0)
    const xx=left?-side:side,zz=fore?front:rear
    const u=xx-arc*spin*zz,v=zz+arc*((a.step||0)+spin*xx)
    offset.set(u,-.018,v-(heavy?.057:.04)).multiplyScalar(scale).applyQuaternion(frame.quaternion)
    frame.position.copy(point).add(offset)
    // Match each support point to its actual triangle. The rig blends
    // this local correction out by the shoulder to keep the spine steady.
    const floor=animalGround(frame.position.x,frame.position.z,a.island)
    plant.array[i*4+leg]=clamp((floor-frame.position.y+.018)/scale,-.24,.24)
    frame.position.y=floor+.033
    if(a===hero&&s.mode==='animal')trail.foot(leg,q,frame.position.x,floor,frame.position.z)
    frame.scale.set(width*scale,1,width*scale*1.27)
    frame.updateMatrix()
    marks.setMatrixAt(marks.count,frame.matrix)
    marks.setColorAt(marks.count++,color.setRGB(0,.816*sole,0))
   }
  }
  for(const m of [...group,marks]){
   m.visible=m.count>0
   if(!m.visible)continue
   m.instanceMatrix.needsUpdate=true
   if(m===marks)m.instanceColor.needsUpdate=true
   else{m.geometry.getAttribute('action').needsUpdate=true;m.geometry.getAttribute('plant').needsUpdate=true;m.geometry.getAttribute('voice').needsUpdate=true;m.geometry.getAttribute('gait').needsUpdate=true;m.geometry.getAttribute('pace').needsUpdate=true}
  }
 }
}
