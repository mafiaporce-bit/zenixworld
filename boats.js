// Maritime traffic and helms. Every hull rendered in the bay is a real
// simulation object, shared by the traffic controller and the player.
import {sea,edge,islands,eastShore,coast} from './geography.js'
import {bridgePiers} from './bridges.js'
import {terminals,terminalAt} from './freightRoad.js'
import {grow,stride} from './orchard.js'
const {sin,cos,PI,min,max,hypot,atan2,abs,exp}=Math,tau=PI*2
const pier=eastShore(85)
export const markers=[]
for(let i=0;i<8;i++){
 const z=i*66-272
 if(abs(z-85)>14)markers.push({kind:3,x:eastShore(z)+27,z,yaw:i,speed:0,scale:.82,turn:0,radius:1.45})
}
const quays=[
 ...terminals.flatMap(p=>[[1240,1332,p.z-39,p.z+38],[1070,1240,p.lane-7.5,p.lane+7.5]]), [pier-36,pier+114,81,89],
 [pier+46,pier+62,71,85], [pier+87,pier+111,74,96],
 [pier+100,pier+106,94,117], [pier+86,pier+106,113,117]
]
// Name, bounding radius, top speed, chase camera offset, height and aim.
const specs=[
 ['Coral sailboat',10,45,32,13,7],
 ['Lagoon sailboat',10,45,32,13,7],
 ['Marlin yacht',10,62,24,9,3.4],
 null,
 ['Apex speedboat',8,94,18,6.2,2.0],
 ['Atlas freighter',25,36,57,22,7.5]
]
// Reuse the exact shoals drawn by groves. A group spreads 8 m beyond a
// parcel, plus the rock radius and the six-metre patrol sampling margin.
// Retain only rocks so preflighting a long route cannot evict the forest.
const shoals=new Map()
function rockyGap(x,z,r){
 let gap=Infinity
 const m=r+23
 for(let i=Math.floor((x-m)/stride);i<=Math.floor((x+m)/stride);i++)
 for(let j=Math.floor((z-m)/stride);j<=Math.floor((z+m)/stride);j++){
  const key=i*1024+j
  let rocks=shoals.get(key)
  if(!rocks){
   rocks=grow(i,j).filter(t=>t.kind===2)
   if(shoals.size>=192)shoals.delete(shoals.keys().next().value)
   shoals.set(key,rocks)
  }
  for(const t of rocks){
   if(abs(x-t.x)>r+14||abs(z-t.z)>r+14)continue
   gap=min(gap,hypot(x-t.x,z-t.z)-r-.89*t.s)
  }
 }
 return gap
}
function clearance(x,z,r){
 let h=min(edge-max(abs(x),abs(z))-r,-coast(x,z)-r-4)
 // Keep the fairway open under the elevated span and out of the pier footings.
 if(x>905&&x<3080&&z> -230&&z<2210){
  for(const p of bridgePiers)if(abs(p.x-x)<r+24&&abs(p.z-z)<r+24)
   h=min(h,hypot(p.x-x,p.z-z)-r-p.w-1.4)
 }
 // A radial coastline is not a distance field. Check the outer hull as
 // well as its centre close to the steep edges of narrow coves.
 if(h<r*1.25+5&&h> -r-6)for(let i=0;i<12;i++){
  const a=i*tau/12
  h=min(h,-coast(x+r*sin(a),z+r*cos(a))-4)
 }
 if(h<r+91&&h> -r-6)h=min(h,rockyGap(x,z,r))
 if(x>1000&&x<1460&&z>-360&&z<330)for(const m of markers)h=min(h,hypot(x-m.x,z-m.z)-r-m.radius-.45)
 if(x>1020&&x<1460&&z>-20&&z<1620)for(const [l,u,a,b] of quays){
  h=min(h,hypot(max(0,l-x,x-u),max(0,a-z,z-b))-r-.9)
 }
 return h
}
function course(b){
 const {cx,cz,rx,rz,a,rate}=b.route
 const u=cos(a),v=sin(a)
 b.x=cx+u*rx;b.z=cz+v*rz
 b.yaw=atan2(rx*v*rate,-rz*u*rate)
 b.speed=hypot(rx*v*rate,rz*u*rate)
}
export function createBoats(){
 const boats=[],lanes=[]
 function add(kind,x,z,yaw,scale=1,route=null){
  const [name,r,top,back,raise,aim]=specs[kind],radius=r*scale
  // Reject any route whose swept hull could foul a quay or another route.
  const points=[],N=route?96:1
  for(let i=0;i<N;i++){
   const X=route?x+route.rx*cos(tau*i/N):x,Z=route?z+route.rz*sin(tau*i/N):z
   // Keep scheduled traffic out of the inter-island shipping lane.
   if(route&&abs(X-1390)<48+radius&&Z>334-radius&&Z<1550+radius)return false
   if(clearance(X,Z,radius)<(route?6:0))return false
   points.push([X,Z])
  }
  const extent=max(route?.rx||0,route?.rz||0)+radius
  for(const lane of lanes){
   if(hypot(x-lane.x,z-lane.z)>extent+lane.extent+8)continue
   const gap=(radius+lane.radius+8)**2
   for(const [u,v] of points)for(const [U,V] of lane.points)if((u-U)**2+(v-V)**2<gap)return false
  }
  lanes.push({x,z,extent,radius,points})
  const b={kind,name,radius,scale,x,y:sea,z,yaw,speed:0,top,back:back*scale,raise:raise*scale,aim:aim*scale,turn:0,route}
  // Relative to the rendered waterline. Grounded and seated helm mounts
  // follow the exact pitch, roll and heave used for the deck this frame.
  const seat=kind===4?[.87,1.44,.23]:[.41,2.48,5.36]
  const foot=kind===4?[.87,.75,-.25]:[.41,1.8,4.98]
  const anchor=p=>kind===5?null:[p[0]*scale,p[1]*scale,p[2]*scale,0]
  Object.assign(b,{helm:anchor(foot),helmSeat:anchor(seat),floatY:sea,floatRoll:0,floatPitch:0,
   blocked:false,impact:0,swipe:0,slip:0,helmRate:0,trim:0,heel:0})
  if(route)course(b)
  boats.push(b);return true
 }
 const patrol=(kind,cx,cz,rx,rz,a,rate,scale)=>add(kind,cx,cz,a,scale,{cx,cz,rx,rz,a,rate})
 // Crane island, passenger pier and the deep water anchorage.
 add(4,1348,404,-.65,1.35)
 add(2,1295,275,.06,1.15)
 add(0,1281,425,-1.56,1.03)
 add(4,pier+123,118,-1.24,.96)
 // Leave the east berth open for Atlas. The north-end approach and
 // the seaward channel remain clear of the scheduled patrols.
 if(add(5,1367,316,0,1))Object.assign(boats.at(-1),{atlas:true,port:0,docking:null,docked:false})
 patrol(0,1317,187,100,38,3.69,.053,1.13)
 patrol(1,1340,-106,82,136,1.89,-.049,1.25)
 patrol(0,1390,-428,115,124,1.31,.061,.9)
 patrol(2,1286,-724,90,118,3.22,.081,1.21)
 patrol(1,1524,424,94,126,1.3,-.047,.88)
 patrol(4,1400,742,139,155,.04,.088,1.13)
 for(let i=0;i<islands.length;i++){
  const b=islands[i]
  // Preserve the boat indexes in saved games. This island has no patrol.
  if(b.name==='Volcano Island')continue
  for(let j=0;j<3;j++)for(let k=0;k<6;k++){
   const a=b.seed+j*2.18+k*.65
   const x=b.x+cos(a)*(b.rx*1.19+242),z=b.z+sin(a)*(b.rz*1.19+242)
   if(x>1090&&x<1660&&abs(z)<950)continue
   const kind=(i+j)%13===6?5:(i+j)%4===3?4:(i+j)%3
   if(patrol(kind,x,z,126+36*cos(a),114+34*sin(a),a,.054+.022*cos(a),1+.25*sin(a)))break
  }
 }
 return boats
}
const unit=v=>max(-1,min(1,v||0))
// Cruise, astern, response, drag, rudder, yaw rate, drift, bank and trim.
// A keel boat takes time to gather way while a planing hull pops onto its chine.
const tuning=[
 [15,6,.95,1.10,5.8,1.1,4.7,-.12,.023],
 [15,6,.95,1.10,5.8,1.1,4.7,-.12,.023],
 [26,10,1.45,1.34,7.4,1.32,5.4,.14,.065],
 null,
 [43,15,2.06,1.62,10.3,1.79,6.9,.27,.091],
 [14,5,.64,.89,4,.76,3.4,-.037,.015]
]
function madeClearance(x,z,r,builds){
 let h=Infinity
 if(builds)for(const p of builds){
  const X=abs(x-p.x),Z=abs(z-p.z)
  if(X>r+8||Z>r+8)continue
  let w=1.55,d=w
  if(p.kind==='bridge'){
   const axis=abs(sin(p.yaw))>.5;w=axis?4.55:1.6;d=axis?1.6:4.55
  }else if(p.kind==='home')w=d=4.65
  else if(p.kind==='tree')w=d=1.78
  h=min(h,hypot(max(0,X-w),max(0,Z-d))-r-.28)
 }
 return h
}
// The first port remains the default for existing local map markers.
export const {berth,channel}=terminals[0]
export function canDock(b,port=terminalAt(b?.z).id){
 const p=terminals[port]
 return !!p&&!!b?.atlas&&!b.docked&&!b.docking&&b.x>=1340&&hypot(b.x-p.berth.x,b.z-p.berth.z)<125
}
function obstruction(boats,b,x,z,alongside,builds){
 for(const other of boats){
  if(other===b||abs(x-other.x)>64||abs(z-other.z)>64)continue
  if(hypot(x-other.x,z-other.z)<b.radius+other.radius+.6)return other.name+' in the way'
 }
 if(alongside){
  // A vessel aligned parallel with the quay can slide in using thrusters.
  // Check its entire keel and beam instead of its open-sea turn circle.
  for(const dz of [-18,-12,-6,0,6,12,16]){
   if(clearance(x,z+dz,6.9)<0)return 'Dock approach blocked'
   if(madeClearance(x,z+dz,6.9,builds)<0)return 'Clear the berth first'
  }
 }else{
  if(clearance(x,z,b.radius)<-.001)return 'Approach from the east'
  if(madeClearance(x,z,b.radius,builds)<0)return 'Clear the channel first'
 }
 return ''
}
function stopEngine(b){
 b.speed=b.turn=b.swipe=b.slip=b.helmRate=b.heel=b.trim=b.impact=0
 b.blocked=false;b.contact=null
}
function setPort(b,p){
 b.port=p.id
 if(b.deck)for(const slot of b.deck)slot.z=p.z+slot.dz
}
const slide=p=>({...p,alongside:true})
const line=p=>({...p,arrival:true})
function plan(boats,b,points,mode,builds,p){
 const legs=[]
 let x=b.x,z=b.z,yaw=b.yaw
 for(const point of points){
  const dx=point.x-x,dz=point.z-z
  const course=point.yaw||0,dyaw=atan2(sin(course-yaw),cos(course-yaw))
  const distance=hypot(dx,dz),alongside=!!point.alongside
  const steps=max(1,Math.ceil(distance))
  for(let j=1;j<=steps;j++){
   const blocked=obstruction(boats,b,x+dx*j/steps,z+dz*j/steps,alongside,builds)
   if(blocked)return blocked
  }
  // A short run uses ease-in and ease-out. Longer passages hold cruising
  // speed between two smooth ramps, so neither end of a trip teleports.
  const cruise=point.cruise&&distance>96
  const duration=alongside?2.85:cruise?distance/62+1.5:max(.4,distance/16,abs(dyaw)*.76)
  if(distance>.0001||abs(dyaw)>.0001)
   legs.push({x,z,yaw,dx,dz,dyaw,duration,alongside,cruise,arrival:point.arrival})
  x=point.x;z=point.z;yaw=course
 }
 if(!legs.length)return 'Already there'
 stopEngine(b)
 b.docked=false;b.route=null
 b.docking={legs,port:p.id,from:b.port,out:mode==='out',sailing:mode==='sail',time:0,blocked:''}
 setPort(b,p)
 return ''
}
export function dockShip(boats,b,builds,port=terminalAt(b?.z).id){
 if(!b?.atlas)return 'Choose the Atlas freighter'
 if(b.docking)return b.docking.out?'Leaving the dock':b.docking.sailing?'Sailing':'Docking'
 if(b.docked)return 'Docked at '+terminals[b.port].name
 const p=terminals[port]
 if(!p)return 'Choose a port'
 if(!canDock(b,port))return 'Sail to the east side of '+p.name
 const approach=[line(p.channel),slide(p.berth)]
 let blocked=plan(boats,b,approach,'dock',builds,p)
 if(blocked){
  const turn=b.z>p.z?[{x:1393,z:max(p.z+81,b.z)},{x:1393,z:p.z+21}]:[{x:p.channel.x,z:b.z}]
  blocked=plan(boats,b,[...turn,...approach],'dock',builds,p)
 }
 return blocked||'Docking at '+p.name
}
export function undockShip(boats,b,builds){
 if(!b?.atlas||!b.docked)return 'Ship is not docked'
 const p=terminals[b.port]
 const blocked=obstruction(boats,b,p.channel.x,p.channel.z,false,builds)
 return blocked||plan(boats,b,[slide(p.channel)],'out',builds,p)||'Leaving the dock'
}
export function sailTo(boats,b,builds,port){
 if(!b?.atlas)return 'Choose the Atlas freighter'
 const p=terminals[port]
 if(!p)return 'Choose a port'
 if(b.docking)return b.docking.blocked||'Ship already moving'
 if(b.docked&&b.port===port)return 'Already at '+p.name
 if(canDock(b,port))return dockShip(boats,b,builds,port)
 const from=terminals[b.port]
 const departure=b.docked?[slide(from.channel)]:[]
 const heading=p.z>b.z?PI:0
 // The central fairway clears both quays and the pleasure craft moored
 // southeast of Crane Harbor. Wider approaches allow for player builds.
 let reason=''
 for(const lane of [1393,1423,1454,1488]){
  const approach=[{x:lane,z:p.z,yaw:heading,cruise:true},line(p.channel),slide(p.berth)]
  const joins=[b.z]
  if(!b.docked){
   const nearby=terminalAt(b.z)
   if(b.x<1360)joins.push(b.z<nearby.z?nearby.z-85:nearby.z+85)
   joins.push(b.z+56,b.z-56)
  }
  for(const z of joins){
   const blocked=plan(boats,b,[...departure,{x:lane,z,yaw:heading,cruise:true},...approach],'sail',builds,p)
   if(!blocked)return 'Sailing to '+p.name
   if(!reason)reason=blocked
  }
 }
 return reason||'Sail closer to the harbor'
}
export function cancelSail(b){
 const d=b?.docking
 if(!d?.sailing)return 'Finish docking first'
 if(d.legs[0].alongside||clearance(b.x,b.z,b.radius)<0)return 'Clearing the dock'
 stopEngine(b);b.docking=null
 setPort(b,terminals[d.from])
 return 'Manual steering'
}
function maneuver(boats,b,dt,builds,boost){
 const d=b.docking
 stopEngine(b)
 // Recheck every short advance, including when control has switched to
 // another boat or a new obstacle was placed after departure.
 while(dt>1e-7){
  const a=d.legs[0]
  if(a.arrival)d.sailing=false
  const rate=boost&&d.sailing?1.75:1
  const step=min(dt*rate,a.cruise?.023:.035,a.duration-d.time)
  const elapsed=d.time+step,u=elapsed/a.duration
  let f=u*u*(3-2*u),v=6*u*(1-u)/a.duration
  if(a.cruise){
   const ramp=1.5,pace=1/(a.duration-ramp)
   const t=min(elapsed,a.duration-elapsed)
   const s=t<ramp?t*t*.5/ramp:t-ramp*.5
   f=elapsed<a.duration*.5?s*pace:1-s*pace
   v=pace*min(1,t/ramp)
  }
  const x=a.x+a.dx*f,z=a.z+a.dz*f
  d.blocked=obstruction(boats,b,x,z,a.alongside,builds)
  if(d.blocked){b.speed=0;return}
  b.x=x;b.z=z;b.yaw=a.yaw+a.dyaw*f
  b.speed=-(sin(b.yaw)*a.dx+cos(b.yaw)*a.dz)*v*rate
  d.time+=step;dt-=step/rate
  if(d.time<a.duration-1e-7)continue
  d.time=0;d.legs.shift()
  if(!d.legs.length){
   const p=terminals[d.port]
   Object.assign(b,d.out?p.channel:p.berth,{docking:null,docked:!d.out,yaw:0,speed:0,floatY:sea,floatPitch:0,floatRoll:0})
   return
  }
 }
}
function drive(boats,b,dt,input,builds){
 const r=unit(input.r),f=unit(input.f),boost=input.boost&&f>0
 const [cruise,astern,power,drag,rudder,yaw,grip,bank,trim]=tuning[b.kind]
 const target=f*(f<0?astern:boost?b.top:cruise)*(.47+.53*abs(f))
 b.route=null;b.blocked=false;b.impact=0;b.contact=null
 const clear=(x,z)=>{
  let h=min(clearance(x,z,b.radius),madeClearance(x,z,b.radius,builds))
  for(const o of boats){
   if(o===b||abs(x-o.x)>72||abs(z-o.z)>72)continue
   h=min(h,hypot(x-o.x,z-o.z)-b.radius-o.radius-.6)
  }
  return h
 }
 // Substeps cap the sweep at about 1.5 m even under boost and after
 // a long render frame. A full turning circle remains clear at rest.
 const steps=max(1,Math.ceil(dt*64)),d=dt/steps
 for(let step=0;step<steps;step++){
  const prev=b.speed,ratio=min(1,abs(prev)/b.top)
  const throttle=f===0?drag:target*prev<0?4.8:abs(target)<abs(prev)?2.35:f<0?max(1.42,power):power
  b.speed+=(target-prev)*(1-exp(-d*throttle))
  if(!f&&abs(b.speed)<.08)b.speed=0
  const amount=min(1,ratio*3.6+abs(f)*.21)
  // When going astern, steer the stern. Paired thrusters allow low-speed
  // turns and escape from a stop without requiring a sequence of taps.
  const reverse=prev<-.55||prev<=.55&&f<0
  const lock=r*(reverse?-1:1)
  b.turn+=(lock-b.turn)*(1-exp(-d*rudder))
  const rate=yaw*(.63+.44*amount-.35*ratio)
  const swipe=unit(b.swipe*6.8/(yaw*1.62))*yaw*1.62
  b.swipe-=swipe*d
  if(abs(b.swipe)<.0002)b.swipe=0
  const turn=unit((rate*b.turn+swipe)/(1.62*yaw))*1.62*yaw
  b.yaw-=turn*d
  b.helmRate=turn
  // The keel resists lateral movement. Velocity trails the bow instead
  // of instantly aligning with each new heading.
  b.slip=unit((b.slip+turn*d)*exp(-d*grip)/.27)*.27*min(1,abs(b.speed)*.8)
  const drive=unit(b.speed/b.top),load=unit((b.speed-prev)/max(.001,d*power*b.top))
  const goal=trim*(drive+.63*load+.34*sin(PI*drive))
  b.trim+=(goal-b.trim)*(1-exp(-d*6))
  b.heel+=(-bank*unit(turn/yaw*1.29)*Math.sqrt(ratio)*Math.sign(b.speed)-b.heel)*(1-exp(-d*5.2))
  if(!b.speed)continue
  const dx=-sin(b.yaw+b.slip)*b.speed*d,dz=-cos(b.yaw+b.slip)*b.speed*d
  let x=b.x+dx,z=b.z+dz
  const gap=clear(x,z)
  if(gap<0){
   const start=clear(b.x,b.z)
   // A piece placed over the hull should never pin the player inside.
   if(start>=0||gap<=start){
    b.blocked=true
    const gx=clear(x+.18,z)-clear(x-.18,z),gz=clear(x,z+.18)-clear(x,z-.18)
    const len=max(.00001,hypot(gx,gz)),nx=gx/len,nz=gz/len
    const into=min(0,dx*nx+dz*nz)
    if(-into/d>b.impact){
     b.impact=-into/d
     b.contact=rockyGap(x,z,b.radius)<=gap+.01?'rock':'splash'
    }
    const tx=dx-into*nx,tz=dz-into*nz,glide=hypot(tx,tz)
    // Keep the tangential component on contact and lose the normal
    // component to the fender. Avoid crawling sideways on a head-on hit.
    if(glide<abs(into)*.035){b.speed=b.slip=0;continue}
    x=b.x+tx;z=b.z+tz
    if(clear(x,z)<0){
     const nudge=min(.064,glide*.25)
     x+=nx*nudge;z+=nz*nudge
     if(clear(x,z)<min(0,start)){b.speed=b.slip=0;continue}
    }
    b.speed=Math.sign(b.speed)*min(abs(b.speed),glide/d)
   }
  }
  b.x=x;b.z=z
 }
}
export function moveBoats(boats,dt,t,active,input={},builds,dockingTime=dt){
 if(!boats||dt<=0)return
 if(active&&!active.docked&&!active.docking)drive(boats,active,dt,input,builds)
 // Pre-cleared lanes cannot cross. Only player-relocated craft and new
 // bridges or structures can foul them. Give way early, then resume.
 const parked=boats.filter(o=>!o.route)
 for(const b of boats){
  if(b.docking){maneuver(boats,b,dockingTime,builds,b===active&&input.boost);continue}
  if(b.docked){stopEngine(b);continue}
  if(b===active)continue
  if(!b.route){
   b.speed=b.turn=b.swipe=b.slip=b.helmRate=b.impact=0
   b.blocked=false
   b.trim*=exp(-dt*5);b.heel*=exp(-dt*4);continue
  }
  const {x,z,yaw}=b,old=b.route.a
  const distance=(X,Z)=>{
   let h=madeClearance(X,Z,b.radius,builds)
   for(const o of parked)if(abs(X-o.x)<84&&abs(Z-o.z)<84)
    h=min(h,hypot(X-o.x,Z-o.z)-o.radius-b.radius-.6)
   return h
  }
  const scale=min(1,max(0,(distance(x,z)-.55)/11))
  const rate=min(scale,(b.way??1)+dt*.49)
  b.route.a+=dt*b.route.rate*rate
  course(b)
  b.way=rate;b.speed*=rate
  if(distance(b.x,b.z)<0){
   b.x=x;b.z=z;b.yaw=yaw;b.speed=0;b.way=0;b.route.a=old
  }
 }
}
