// Two independent cargo yards. The game state is ordinary data so that
// entering or leaving a cab never creates a second copy of its cargo.
import * as T from './three.js'
import {buildPort} from './dockArt.js'
const {PI,cos,sin,atan2,min,max,hypot,abs}=Math
const clamp=(x,a,b)=>max(a,min(b,x)),wrap=a=>atan2(sin(a),cos(a))
const H=2.72
export const docked=c=>c.ship?.docked&&c.ship.port===c.port
export const stackLimit=p=>p?.truck?1:p?.ship?3:6
const base=p=>p?.truck?2.52:p?.ship?1.16:1.04
export const aboard=b=>b.deck.reduce((n,p)=>n+p.stock.length,0)
export function connectBerth(c,b,berth){
 c.ship=b
 b.deck??=[-9,-4,1,6].map(dz=>{
  const dx=berth.x-c.x
  return {x:berth.x,z:berth.z+dz,dz,stock:[],r:hypot(dx,dz),yaw:atan2(-dx,-dz),ship:true}
 })
 c.all=c.slots.concat(b.deck)
}
const bays=c=>docked(c)?c.all:c.slots
// The spreader travels one container plus a safety margin above the
// tallest occupied bay. Short stacks keep a shorter lift cycle.
function clearance(c){
 let h=3
 for(const p of c.slots)h=max(h,p.stock.length)
 return max(docked(c)?19.25:0,1.04+(h+1)*H+.76)
}
const paints=[0xb23722,0x197687,0xcc7320,0x324b64,0x41664e,0xabc0b5,0x1e5369,0x973d30]
export function createCranes(){
 return [0,1,2,3].map(index=>{
  const i=index%2,port=index>>1
  const x=i?1308:1264,z=367+1103*port,slots=[]
  let n=0
  for(let a=-2;a<=2;a++)for(let b=-3;b<=3;b++){
   const u=a*8,v=b*5.25,r=hypot(u,v)
   if(r>19.5||r<7.75)continue
   const stock=[],k=(n*7+abs(b)*3+i*5)%13
   const count=abs(a)===2&&b===1?2:k<5?0:k<9?1:k<12?2:3
   for(let j=0;j<count;j++)stock.push(paints[(n+3*j+i*5)%paints.length])
   slots.push({x:x+u,z:z+v,r,yaw:atan2(-u,-v),stock})
   n++
  }
  const first=slots.find(q=>q.x===x+(i?16:-16)&&q.z===z+5.25)
  return {port,x,z,y:i?30:27,name:'Crane 0'+(index+1),yaw:first.yaw,radius:first.r,hook:12.68,
   slots,held:null,source:null,auto:null,moves:0,turn:0,slide:0,winch:0,manual:false,
   swingX:0,swingZ:0,velX:0,velZ:0,drive:0,hoist:0,settling:false,latch:0,
   twist:0,spin:0,lean:0,bank:0,aimY:9.41}
 })
}
function cargoFloor(c){
 let floor=1.04
 const x=c.x-sin(c.yaw)*c.radius,z=c.z-cos(c.yaw)*c.radius
 for(const p of bays(c))if(abs(p.x-x)<6.6&&abs(p.z-z)<2.8)floor=max(floor,base(p)+p.stock.length*H)
 if(docked(c)&&x>1330&&z>c.z+8.8&&z<c.z+21)floor=max(floor,15.7)
 return floor+(c.held?H:0)
}
export function target(c){
 if(c.auto)return c.auto.p
 let best=Infinity,slot
 const x=c.x-sin(c.yaw)*c.radius,z=c.z-cos(c.yaw)*c.radius
 for(const p of bays(c)){
  if(c.held?!c.manual&&(p===c.source||p.ship&&c.source?.ship):!p.stock.length)continue
  const d=(p.x-x)**2+(p.z-z)**2
  if(d<best){best=d;slot=p}
 }
 return slot
}
export function craneLabel(c){
 if(c.auto)return c.auto.park?'Returning to yard':c.auto.drop?'Placing cargo':'Lifting cargo'
 const p=target(c)
 if(c.held&&p&&p.stock.length>=stackLimit(p))return 'Stack full · '+stackLimit(p)+' high'
 if(p?.ship)return c.held?'Place on ship':'Lift from ship'
 return c.held?(p?.stock.length?'Stack cargo':'Place cargo'):'Lift cargo'
}
export function craneAction(c){
 if(c.auto)return craneLabel(c)
 const p=target(c)
 if(!p)return 'No bay available'
 const drop=!!c.held
 if(drop&&p.stock.length>=stackLimit(p))return 'Stack full · Move to another bay'
 // Keep all three motor velocities. The position servos decelerate the
 // existing motion, including the pendulum, before closing twistlocks.
 c.auto={p,drop,phase:0}
 return drop?'Aligning with bay':'Locking spreader'
}
// Reserve both ends of a transfer before taking anything. A single
// spreader owns each yard, so no second operator can mutate either bay.
function nearest(c,list,allowed){
 let best,d=Infinity
 const x=c.x-sin(c.yaw)*c.radius,z=c.z-cos(c.yaw)*c.radius
 for(const p of list)if(allowed(p)){
  const gap=(x-p.x)**2+(z-p.z)**2
  if(gap<d){d=gap;best=p}
 }
 return best
}
function send(c,from,to){
 if(c.held)c.auto={p:to,drop:true,phase:0}
 else c.auto={p:from,drop:false,phase:0,next:to}
}
export function transferTruck(c,v){
 if(c.auto||c.workingTruck)return 'Wait for the crane'
 const stop={x:1306,z:c.z+22.5,yaw:atan2(2,-22.5),r:hypot(2,22.5),truck:true,stock:v.stock}
 if(v.stock.length){
  if(c.held)return 'Place the held container first'
  const to=nearest(c,c.slots,p=>p.stock.length<stackLimit(p))
  if(!to)return 'Yard is full'
  send(c,stop,to)
 }else{
  const from=(docked(c)&&nearest(c,c.ship.deck,p=>p.stock.length))||nearest(c,c.slots,p=>p.stock.length)
  if(!from&&!c.held)return 'No cargo available'
  send(c,from,stop)
 }
 v.loading=true;c.workingTruck=v
 return v.stock.length?'Unloading truck':c.auto.p.ship?'Ship to truck':'Loading truck'
}
export function stackHere(c){
 if(c.auto)return craneLabel(c)
 const p=target(c)
 if(p?.ship||c.radius>24){
  const yard=nearest(c,c.slots,q=>c.held?q.stock.length<stackLimit(q):q.stock.length)
  if(!yard)return 'No yard cargo'
  c.auto={p:yard,park:true,phase:0}
  return 'Returning to yard'
 }
 if(c.held){
  const source=c.source
  if(source&&(!source.ship||docked(c))&&source.stock.length<stackLimit(source)){
   send(c,null,source)
   return 'Returning cargo'
  }
  return craneAction(c)
 }
 if(!p)return 'No cargo here'
 if(p.stock.length>=stackLimit(p))return 'Stack full · '+stackLimit(p)+' high'
 const other=nearest(c,c.slots,q=>q!==p&&q.stock.length)
 if(!other)return 'No other yard cargo'
 send(c,other,p)
 return 'Adding container '+(p.stock.length+1)
}
export function transferCargo(c,unload=false){
 if(c.auto)return craneLabel(c)
 if(!docked(c))return 'Dock Atlas here first'
 const deck=c.ship.deck
 if(unload){
  if(c.held&&!c.source?.ship)return 'Place the held cargo first'
  const from=nearest(c,deck,p=>p.stock.length)
  const to=nearest(c,c.slots,p=>p.stock.length<stackLimit(p))
  if(!c.held&&!from)return 'Ship is empty'
  if(!to)return 'Yard is full'
  send(c,from,to)
  return 'Unloading to the yard'
 }
 const from=nearest(c,c.slots,p=>p.stock.length)
 const height=min(...deck.map(p=>p.stock.length))
 if(height>=stackLimit(deck[0]))return 'Ship full · 12 aboard'
 if(!c.held&&!from)return 'No cargo in the yard'
 const to=nearest(c,deck,p=>p.stock.length===height)
 send(c,from,to)
 return 'Loading Atlas'
}
function step(a,b,s){return a+clamp(b-a,-s,s)}
function servo(dist,rate,speed,accel,dt){
 const v=Math.sign(dist)*min(speed,Math.sqrt(2*accel*abs(dist)),abs(dist)*12)
 return step(rate,v,accel*dt)
}
function approach(c,goal,dt){
 const dy=goal-c.hook
 const v=servo(dy,c.winch,c.held?10.3:12.6,c.held?28:33,dt)
 if(abs(dy)<.016&&abs(v)<.53){c.hook=goal;c.winch=0;return true}
 c.hook=clamp(c.hook+dt*v,cargoFloor(c),c.y-4.8)
 c.winch=(c.hook===c.y-4.8&&v>0)?0:v
 return false
}
function motion(c,dt,f,r,up,boost){
 const prevTurn=c.turn,prevSlide=c.slide,arc=c.yaw
 const rad=c.radius,dx=-sin(arc),dz=-cos(arc)
 const vx=dz*rad*prevTurn+dx*prevSlide,vz=-dx*rad*prevTurn+dz*prevSlide
 const a=c.auto,p=a?.p,load=!!c.held,clear=clearance(c)
 // Extend toward the berth only. The carriage retracts smoothly before
 // turning back toward the other crane or crossing the ship's bridge.
 const overWater=docked(c)&&dx>.84
 const limit=overWater?34.1:p?.truck?23.2:19.5
 const power=(boost?1.52:1)*(load?.83:1)
 const brake=load?1.5:2,roll=load?13:17
 c.latch=max(0,c.latch-dt)
 if(a){
  if(a.phase===0){
   const angle=wrap(p.yaw-c.yaw),reach=p.r-c.radius
   const aligned=abs(angle)<.0015&&abs(reach)<.016&&abs(c.turn)<.04&&abs(c.slide)<.3
   if(!aligned){
    if(c.hook<clear-.02||c.winch<0)approach(c,clear,dt)
    else if(abs(c.winch)>.01){
     c.winch=step(c.winch,0,22*dt)
     c.hook=min(c.y-4.8,c.hook+c.winch*dt)
    }
    const safe=c.hook>=clear-.02
    const retract=!p.ship&&!p.truck&&rad>19.52
    c.turn=servo(safe&&!retract?angle:0,c.turn,.85,brake,dt)
    c.slide=servo(safe?((p.ship||p.truck)&&abs(angle)>.24?19.5-rad:reach):0,c.slide,9.2,roll,dt)
   }else{
    c.turn=c.slide=0
    c.yaw=p.yaw;c.radius=p.r
    if(a.park){c.auto=null;c.manual=true}
    else a.phase=1
   }
  }else if(a.phase===1){
   // Snub the swing as the spreader reaches the selected bay.
   const land=base(p)+(p.stock.length+(a.drop?1:0))*H
   const ready=hypot(c.swingX,c.swingZ)<.16&&abs(c.twist)<.035
   if(approach(c,ready?land:max(land,clear-.44),dt)&&ready){
    c.latch=.2;a.phase=2
    c.swingX=c.swingZ=c.velX=c.velZ=c.spin=c.twist=0
    if(a.drop){p.stock.push(c.held);c.held=null;c.moves++;c.source=null}
    else{c.held=p.stock.pop();c.source=p;c.manual=false}
   }
  }else if(!c.latch&&approach(c,clear,dt)){
   c.auto=a.next?{p:a.next,drop:true,phase:0}:null
  }
 }else{
  // Anti-collision interlock. Raising before a low traverse avoids
  // teleporting through a stack when the stick changes direction.
  const crossing=!!(rad>limit+.01||r||f||c.turn||c.slide||hypot(c.swingX,c.swingZ)>.13)
  if(crossing&&up<=0){
   if(c.hook<clear||c.winch<0)approach(c,clear,dt)
   else{
    c.winch=step(c.winch,0,22*dt)
    c.hook=min(c.y-4.8,c.hook+c.winch*dt)
   }
  }else{
   const lo=cargoFloor(c),hi=c.y-4.8
   const speed=clamp(up*6.7*power,-Math.sqrt(max(0,c.hook-lo)*44),Math.sqrt(max(0,hi-c.hook)*44))
   c.winch=step(c.winch,speed,dt*22)
   c.hook=clamp(c.hook+dt*c.winch,lo,hi)
   if((c.hook===lo&&c.winch<0)||(c.hook===hi&&c.winch>0))c.winch=0
  }
  const safe=c.hook>=clear-.02
  const retract=rad>limit+.01
  const speed=clamp(f*6.4*power,-Math.sqrt(max(0,rad-7.6)*2*roll),Math.sqrt(max(0,limit-rad)*2*roll))
  c.turn=step(c.turn,safe?-r*.61*power*(rad>22?.53:1):0,brake*dt)
  c.slide=retract?servo(safe?limit-rad:0,c.slide,9.2,roll,dt):step(c.slide,safe?speed:0,roll*dt)
 }
 c.yaw=wrap(c.yaw+c.turn*dt)
 const stop=max(limit,rad)
 c.radius=clamp(c.radius+dt*c.slide,7.6,stop)
 if(c.radius===7.6&&c.slide<0||c.radius===stop&&c.slide>0)c.slide=0
 if(!a&&load&&c.source&&(abs(c.radius-c.source.r)>1.9||abs(wrap(c.yaw-c.source.yaw))>.2))c.manual=true

 // Trolley acceleration drives a damped spherical pendulum in world
 // space. Shorter reeving gives a faster natural response. A second,
 // torsional spring accounts for inertia in the rotator below the block.
 const sx=-sin(c.yaw),sz=-cos(c.yaw)
 const dvx=sz*c.radius*c.turn+sx*c.slide-vx,dvz=-sx*c.radius*c.turn+sz*c.slide-vz
 const length=c.y-c.hook-.3
 const landing=a?.phase===1||a?.phase===2
 const spring=landing?39:82/length,drag=landing?10:Math.sqrt(spring)*(load?1.15:1.3)
 c.velX-=.32*dvx+dt*(spring*c.swingX+drag*c.velX)
 c.velZ-=.32*dvz+dt*(spring*c.swingZ+drag*c.velZ)
 c.swingX+=c.velX*dt;c.swingZ+=c.velZ*dt
 const damp=min(1,min(1.42,length*.146)/max(.001,hypot(c.swingX,c.swingZ)))
 c.swingX*=damp;c.swingZ*=damp
 c.spin+=.44*(c.turn-prevTurn)-dt*((landing?34:11)*c.twist+(landing?10:4.4)*c.spin)
 c.twist=clamp(c.twist+dt*c.spin,-.13,.13)
 c.bank=c.swingX/length*.63;c.lean=-c.swingZ/length*.63
 c.drive=min(1,hypot(c.turn/.7,c.slide/6.7))
 c.hoist=min(1,abs(c.winch)/8.2)
 c.settling=!!(c.auto||c.drive||c.hoist||hypot(c.swingX,c.swingZ,c.velX,c.velZ,c.twist,c.spin)>.0005)
 if(!c.settling)c.swingX=c.swingZ=c.velX=c.velZ=c.bank=c.lean=c.twist=c.spin=0
 const dest=target(c)
 const y=.55*(c.hook-(c.held?1.14:0))+.45*(base(dest)+(dest?.stock.length||0)*H)
 c.aimY+=(y-c.aimY)*(1-Math.exp(-dt*3.9))
}
export function moveCrane(c,dt,input={}){
 const f=clamp(input.f||0,-1,1),r=clamp(input.r||0,-1,1),up=clamp(input.up||0,-1,1)
 // Substep on slow phones to preserve braking distance and damping.
 const automatic=!!c.auto
 const duration=automatic?dt*(input.boost?2.1:1.35):dt
 for(let t=duration;t>1e-7;t-=1/100){
  motion(c,min(.01,t),f,r,up,input.boost)
  if(automatic&&!c.auto)break
 }
}
export function craneView(c,eye,aim){
 const dx=-sin(c.yaw),dz=-cos(c.yaw)
 eye.set(c.x+dx*2.86,c.y,c.z+dz*2.86)
 const radius=c.radius+.32
 aim.set(c.x+dx*radius+c.swingX*.57,c.aimY,c.z+dz*radius+c.swingZ*.57)
}
export function makeDock(scene,day){
 return buildPort(scene,day,H,target,createCranes())
}
