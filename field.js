import {spans,stairSide,stations,tunnelAt} from './rail.js'
import {skyHit,skyFloor} from './skylands.js'
import {bridgeHit,bridgeY} from './bridges.js'
import {terminals,roadSurface,roadY} from './freightRoad.js'
// Spatial index for static collision shapes. Positive Y is up. Rock, trunk and
// crown are distinct so a walker can cross underneath the same tree a pilot hits.
import {stride,grow,palmBend} from './orchard.js'
import {ground,eastShore,shoreStructures} from './geography.js'
const {sin,cos,abs,floor,max,min,PI}=Math
const parcels=new Map(),built=new Map(),urban=new Map(),kits=new Map()
const bends=[1,2,3].map(palmBend)
const cell=v=>floor(v/32),id=(x,z)=>x*8192+z
const box=(type,x,z,w,d,lo,hi,r=0)=>({type,x,z,w:w*.5,d:d*.5,lo,hi,r})
const circle=(type,x,z,r,lo,hi)=>box(type,x,z,0,0,lo,hi,r)
function insert(grid,o){
 // Index with a margin for the largest *query*, including helicopter blades.
 const a=o.w+o.r+8,b=o.d+o.r+8
 for(let i=cell(o.x-a);i<=cell(o.x+a);i++)for(let j=cell(o.z-b);j<=cell(o.z+b);j++){
  let k=id(i,j),bucket=grid.get(k)
  if(!bucket)grid.set(k,bucket=[])
  bucket.push(o)
 }
}
// A tapered, leaning section is tested only over the height occupied by
// the player. Adjacent sections share an endpoint, so a fast skim at the
// junction cannot slip through a gap between approximating cylinders.
function stem(grid,x,z,y,X,Z,Y,r){
 const u=(X-x)*.5,v=(Z-z)*.5
 insert(grid,{type:'tree',x:x+u,z:z+v,w:abs(u),d:abs(v),lo:y,hi:Y,r,u,v})
}
// Project the authored tree stems and canopy centres into the flight index.
// Soft shrubs, lianas and outer leaf tips can brush past the player.
const jungle=new Map()
export function registerSkyTrees(forest){
 if(jungle.size)return
 for(const {list} of forest)for(const t of list){
  const {x,y,z,sx,sy,sz,u,v,key}=t
  if(key==='palm'){
   let X=x,Z=z,Y=y-1.47*sy
   for(let j=1;j<=3;j++){
    const f=j/3,d=3.72*f+.94*sin(PI*f)
    const U=x+u*d*sx+v*.76*f*sz,V=z+v*d*sx-u*.76*f*sz,H=y+(-1.47+12.37*f)*sy
    stem(jungle,X,Z,Y,U,V,H,.28*sx)
    X=U;Z=V;Y=H
   }
   insert(jungle,circle('leaves',X,Z,2.39*sx,Y-1.6*sy,Y+1.2*sy))
  }else if(key==='kapok'||key==='raintree'){
   insert(jungle,circle('tree',x,z,.37*sx,y-.8*sy,y+6.2*sy))
   insert(jungle,circle('leaves',x,z,3.25*sx,y+5.5*sy,y+10.74*sy))
  }
 }
}
function plant(grid,t){
 const {x,y,z,s,a=0,tint=0,tall=1,kind,bush}=t,h=s*tall
 if(kind===2){
  insert(grid,circle('rock',x,z,s*.89,y-h*.56,y+h*.78))
 }else if(kind===0){
  const {lean,bow,curve}=bends[min(2,floor(tint*3))]
  const c=cos(a)*s,d=sin(a)*s
  let X=x,Z=z,Y=y-.86*h
  for(let i=1;i<=6;i++){
   const u=i/6,w=sin(PI*u),p=lean*u+bow*w,q=curve*w
   const nextX=x+c*p-d*q,nextZ=z+d*p+c*q,nextY=y+(11.97*u-.86)*h
   stem(grid,X,Z,Y,nextX,nextZ,nextY,s*(i===1?.52:i===6?.39:.34-.07*u))
   X=nextX;Z=nextZ;Y=nextY
  }
  // A shorter skirt, full sweep of the outer fronds and an upright tuft.
  insert(grid,circle('leaves',X,Z,3.24*s,y+7.1*h,y+10.31*h))
  insert(grid,circle('leaves',X,Z,5.31*s,y+10.28*h,y+13.69*h))
  insert(grid,circle('leaves',X,Z,3.39*s,y+13.65*h,y+15.86*h))
 }else{
  // Even small saplings and the trees labelled "bush" on the terraces
  // have full branch geometry. Keep room beneath high hardwood crowns.
  const low=bush?.86:2.99,wide=(!bush&&a*7%1>.54)
  insert(grid,circle('tree',x,z,max(.13,s*.58),y-.66*h,y+9*h))
  insert(grid,circle('leaves',x,z,s*(wide?5.29:4.74),y+low*h,y+7.41*h))
  insert(grid,circle('leaves',x,z,s*3.77,y+7.38*h,y+10.46*h))
  insert(grid,circle('leaves',x,z,s*2.32,y+10.42*h,y+11.48*h))
 }
}
function parcel(i,j){
 const key=id(i,j)
 let grid=parcels.get(key)
 if(!grid){
  grid=new Map()
  for(const item of grow(i,j))plant(grid,item)
  if(parcels.size>=96)parcels.delete(parcels.keys().next().value)
  parcels.set(key,grid)
 }
 return grid
}
const urbanStands=new Map()
export function cityTrees(x,z,r){
 const result=[]
 for(let i=cell(x-r);i<=cell(x+r);i++)for(let j=cell(z-r);j<=cell(z+r);j++){
  const list=urbanStands.get(id(i,j))
  if(list)result.push(...list)
 }
 return result
}
export function registerTrees(items){
 urbanStands.clear()
 for(const t of items)if(!t.bush&&t.y<5&&t.s>.42){
  const k=id(cell(t.x),cell(t.z))
  if(!urbanStands.has(k))urbanStands.set(k,[])
  urbanStands.get(k).push({...t,kind:1,tint:t.tint??.32,a:t.a??0})
 }
 urban.clear()
 for(const t of items)plant(urban,t)
}
export function registerSolids(buildings,posts,rail,length){
 built.clear()
 for(const b of [...buildings,...shoreStructures])insert(built,box('wall',b.x,b.z,b.w,b.d,-5,b.h))
 // Follow the grade in short spans. The deck remains walkable via
 // roadSurface, while the beams and posts below leave room for swimmers.
 for(const {lane} of terminals){
  for(let x=1160;x<1240;x+=2){
   const y=roadY(x,lane),Y=roadY(x+2,lane)
   insert(built,box('bridge',x+1,lane,2,14.98,min(y,Y)-.69,max(y,Y)-.13))
   for(const s of [-1,1])insert(built,box('guardrail',x+1,lane+7.49*s,2,.28,min(y,Y)-.08,max(y,Y)+.19))
  }
  for(let x=1158;x<1240;x+=12){
   const y=roadY(x,lane)
   insert(built,box('bridge',x,lane,1.96,14.34,y-1.21,y-.52))
   for(const s of [-1,1])insert(built,box('wall',x,lane+5.38*s,1.46,1.53,-5,y-1.05))
  }
 }
 const pier=eastShore(85)
 for(const [dx,z,w,d,h] of [[54,76.6,15,9.9,1.48],[99,85,24,22,1.55],[103,105,4,22,-3.31],[96,115,19,3.9,-3.3]])insert(built,box('wall',pier+dx,z,w,d,-5,h))
 for(let i=0;i<15;i++)insert(built,box('wall',pier+103,96+i*.44,3.3,.51,-5,1.5-(i+1)*.32))
 for(const p of posts)insert(built,box('wall',p.x,p.z,1.78,1.78,p.base,p.y-1.2))
 for(const [a,b] of spans)for(const p of [a,b])for(const side of [-1,1]){
  const h=(b.distance-a.distance)*.187
  const c=cos(p.yaw),s=sin(p.yaw)
  for(let j=0;j<4;j++){
   const offset=side*(3.63+1.76*(j+.5)/4)
   insert(built,box('wall',p.x+offset*c,p.z-offset*s,abs(c)>.5?2.33:3.7,abs(c)>.5?3.7:2.33,j?p.y+h*j/4:p.base,p.y+h*(j+1)/4))
  }
 }
 for(let i=0;i<length;i+=2){
  if(tunnelAt(i,-20))continue
  const p=rail(i)
  insert(built,circle('rail',p.x,p.z,2.42,p.y-1.35,p.y+.02))
 }
 for(const p of stations)for(const side of [-1,1]){
  const c=cos(p.yaw),s=sin(p.yaw),dir=stairSide(p)
  const X=p.x+side*c*4.43,Z=p.z-side*s*4.43
  const deck=(w,d,low,high,offset=0)=>insert(built,box('rail',X-s*offset,Z-c*offset,abs(c)>.5?w:d,abs(c)>.5?d:w,low,high))
  deck(4.31,56,p.y-.61,p.y+.85)
  deck(4.79,48,p.y+4.82,p.y+5.17)
  const low=ground(X-s*dir*43.1,Z-c*dir*43.1),rise=(p.y+.85-low)/25
  if(rise>0)for(let i=0;i<25;i++)deck(3.11,i===24?.84:.631,low+(i-1)*rise,low+(i+1)*rise,dir*(43.1-i*.612))
 }
 // Starfall Cay. The pad deck, gantry and service buildings share the
 // same datum as the launch model and the flat centre of the island.
 insert(built,box('wall',2120,80,26,22,3.94,9))
 insert(built,box('wall',2107,75,6.4,6.4,3.94,76))
 insert(built,circle('wall',2120,80,5.9,9,74))
 insert(built,box('wall',2155,52,23,10,3.94,22))
 insert(built,box('wall',2081,52,25,14,3.94,13))
 // Preserve the open entrance and the space beneath the vault.
 insert(built,box('rock',3408,2314,66,27,-5,34))
 insert(built,box('rock',3408,2334,34,17,15.7,31))
 for(let s of [-1,1])insert(built,box('rock',3408+s*24,2337,23,32,-5,20))
 insert(built,box('rock',3408,2337,42,31,-5,2.3))
}
let lastKits,n,last
export function updateKits(list){
 if(list===lastKits&&n===list.length&&last===list.at(-1))return
 lastKits=list;n=list.length;last=list.at(-1);kits.clear()
 for(const {kind,x,y,z,yaw:a} of list){
  const side=abs(sin(a))>.5
  if(kind==='tree'){
   let px=x,pz=z
   for(let j=1;j<=8;j++){
    const u=j/8,X=1.38*u*u,Z=.33*sin(PI*u)
    const nx=x+X*cos(a)+Z*sin(a),nz=z-X*sin(a)+Z*cos(a)
    stem(kits,px,pz,y+j-1,nx,nz,y+j,.39-.14*u)
    px=nx;pz=nz
   }
   insert(kits,circle('leaves',px,pz,3.89,y+6.16,y+9.81))
  }else if(kind==='block')insert(kits,box('wall',x,z,3,3,y-.01,y+2.8))
  else if(kind==='bridge'){
   insert(kits,box('bridge',x,z,side?9:3,side?3:9,y-.16,y+.4))
   for(let j of [-1,1])insert(kits,box('wall',x+(side?0:1.43*j),z+(side?1.43*j:0),side?9:.12,side?.12:9,y+.4,y+1.27))
  }else if(kind==='home'){
   insert(kits,box('wall',x,z,side?6.32:5.79,side?5.79:6.32,y-.1,y+1.45))
   insert(kits,box('wall',x-.86*sin(a),z-.86*cos(a),side?4:5.24,side?5.24:4,y+1.45,y+5))
   for(let j=0;j<5;j++){
    const off=3.24+j*.276
    insert(kits,box('wall',x+sin(a)*off,z+cos(a)*off,side?.37:2.08,side?2.08:.37,y,y+1.41-j*.283))
   }
   insert(kits,box('wall',x,z,6.46,6.46,y+4.26,y+6.72))
  }
 }
}
function check(list,x,z,lo,hi,r,soft){
 if(!list)return
 for(const o of list){
  if(o.hi<=lo||o.lo>=hi||soft&&o.type==='leaves')continue
  const d=r+o.r,u=abs(o.x-x)-o.w
  if(u>=d)continue
  const v=abs(o.z-z)-o.d
  if(v>=d)continue
  if(o.u!==undefined){
   const a=max(-1,2*(lo-o.lo)/(o.hi-o.lo)-1),b=min(1,2*(hi-o.lo)/(o.hi-o.lo)-1)
   const dx=x-o.x,dz=z-o.z
   const t=max(a,min(b,(dx*o.u+dz*o.v)/(o.u*o.u+o.v*o.v||1)))
   if((dx-t*o.u)**2+(dz-t*o.v)**2<d*d)return o
  }else if(u<=0||v<=0||u*u+v*v<d*d)return o
 }
}
// One bucket for each cell, including neighbouring tiles at seams. This path
// runs per substep for the player and each active member of the herd.
export function obstacle(x,z,lo,hi,r,soft=false){
 const k=id(cell(x),cell(z))
 let o=skyHit(x,z,lo,hi,r)||check(jungle.get(k),x,z,lo,hi,r,soft)||bridgeHit(x,z,lo,hi,r)||check(built.get(k),x,z,lo,hi,r,soft)||check(urban.get(k),x,z,lo,hi,r,soft)||check(kits.get(k),x,z,lo,hi,r,soft)
 if(o||max(abs(x),abs(z))<832)return o
 // A secondary tree can sprout 11 m beyond its parent parcel.
 const m=r+28
 for(let i=floor((x-m)/stride);i<=floor((x+m)/stride);i++)for(let j=floor((z-m)/stride);j<=floor((z+m)/stride);j++){
  o=check(parcel(i,j).get(k),x,z,lo,hi,r,soft)
  if(o)return o
 }
}
export const freePath=(x,z,lo,hi,r)=>!obstacle(x,z,lo,hi,r,true)

// Local moving shapes use pivot-relative tests rather than rebuilding the
// spatial index every time a crane swings or a boat comes into view.
const vehicle={type:'metal'},hull={type:'hull'},load={type:'cargo'}
function oriented(dx,dz,a,hw,hd,r){
 const c=cos(a),s=sin(a),u=max(0,abs(c*dx-s*dz)-hw),v=max(0,abs(s*dx+c*dz)-hd)
 return u*u+v*v<r*r
}
export function machinery(s,x,z,lo,hi,r,except){
 if(x>1210&&x<1365&&(z>295&&z<425||z>1398&&z<1528))for(const c of s.cranes){
  const a=c.yaw,q=sin(a),w=cos(a),dx=x-c.x,dz=z-c.z
  if(lo<2.57&&hi>1&&abs(dx)<3.72+r&&abs(dz)<3.72+r)return vehicle
  if(lo<c.y+4.32&&hi>c.y+1.38&&oriented(dx+q*(c.ship?12.9:5),dz+w*(c.ship?12.9:5),a,1.62,c.ship?24.1:16.2,r))return vehicle
  if(lo<c.y+2&&hi>c.y-.95&&oriented(dx-q,dz-w,a,2.21,4,r))return vehicle
  if(lo<17.5)for(const p of c.slots){
   if(p.stock.length&&lo<1.02+p.stock.length*2.72&&abs(x-p.x)<3.31+r&&abs(z-p.z)<1.39+r)return load
  }
  const u=dx+q*c.radius-c.swingX,v=dz+w*c.radius-c.swingZ
  if(lo<c.hook+1.28&&hi>c.hook-(c.held?2.72:0)&&abs(u)<3.38+r&&abs(v)<1.47+r)return load
  if(lo<c.y+1.5&&hi>c.hook&&oriented(u,v,a,.88,.5,r))return vehicle
 }
 if(hi>-6&&lo<23&&(abs(x)>980||abs(z)>980))for(const b of s.boats){
  if(b===except||abs(x-b.x)>42||abs(z-b.z)>42)continue
  const freight=b.kind===5,sail=b.kind<=1,ship=b.kind===2
  const scale=b.scale,Y=b.y,X=x-b.x,Z=z-b.z
  if(lo<Y+scale*(b.atlas?6.12:freight?11:ship?4.72:sail?3.32:2)&&oriented(X,Z,b.yaw,(freight?5.6:ship||sail?2.48:1.78)*scale,(freight?21:ship||sail?9.11:5.67)*scale,r))return hull
  if(b.deck&&hi>Y+5.1)for(const p of b.deck)if(p.stock.length&&lo<Y+5.16+p.stock.length*2.72&&oriented(X-p.dz*sin(b.yaw),Z-p.dz*cos(b.yaw),b.yaw,3.31,1.39,r))return load
  if(sail&&lo<Y+scale*19&&oriented(X,Z,b.yaw,.35,scale*5.31,r))return hull
  if(freight&&lo<Y+scale*19.6&&oriented(X-14*scale*sin(b.yaw),Z-14*scale*cos(b.yaw),b.yaw,5.1*scale,5.2*scale,r))return hull
 }
 for(const v of s.rides){
  if(v===except||v.kind!=='train'&&(hi<v.y||lo>v.y+5.1)||abs(x-v.x)>49||abs(z-v.z)>49)continue
  if(v.kind==='train'){
   for(const p of v.cars)if(hi>p.y&&lo<p.y+4.03&&oriented(x-p.x,z-p.z,p.yaw,1.79,7.71,r))return vehicle
  }else if(v.kind==='heli'){
   if(lo<v.y+4.64&&hi>v.y+3.95&&(x-v.x)**2+(z-v.z)**2<(6.43+r)**2)return vehicle
   if(oriented(x-v.x,z-v.z,v.yaw,1.67,4.23,r))return vehicle
  }else if(v.truck){
   if(lo<v.y+4.24&&oriented(x-v.x,z-v.z,v.yaw,1.48,5.14,r))return vehicle
  }else if(lo<v.y+(v.kind==='jeep'?2.28:1.55)&&oriented(x-v.x,z-v.z,v.yaw,1.18,2.55,r))return vehicle
 }
}

// Ground surfaces resolvable by the player's feet, including the cabin
// porch steps and train platforms. Upper decks also admit passage below.
export function platform(x,z,y){
 let surface=roadSurface(x,z);if(surface>y)surface=-Infinity
 const deck=bridgeY(x,z);if(deck<=y)surface=max(surface,deck)
 surface=max(surface,skyFloor(x,z,y))
 const k=id(cell(x),cell(z))
 for(const bucket of [built.get(k),kits.get(k)]){
  if(!bucket)continue
  for(const p of bucket){
   if(p.hi>y||p.hi<=surface||p.type==='leaves'||p.type==='tree'||p.type==='guardrail')continue
   if(p.r?(x-p.x)**2+(z-p.z)**2<p.r**2:abs(x-p.x)<p.w&&abs(z-p.z)<p.d)surface=p.hi
  }
 }
 return surface
}
