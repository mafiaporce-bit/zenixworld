// Seamless shore transfers. Each coastline in the world is a polar curve,
// so we can find dry sand without guessing a direction from open ocean.
import {sea,coast,waterDepth,mainCoast,islandCoast,islands,eastShore,ground} from './geography.js'
import {reefFloor} from './pod.js'
import {animalGround} from './herds.js'
import {platform} from './field.js'
import {terminalAt} from './freightRoad.js'

const {max,min,sin,cos,hypot,abs,atan2,PI}=Math
const clamp=(x,a,b)=>max(a,min(x,b))
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
const waterline={whale:sea-.65,dolphin:sea-.22,sub:sea-.56}
const clearance={whale:3.3,dolphin:1.02,sub:1.85}

function rim(b,a){
 const u=cos(a),v=sin(a)
 if(!b){
  const norm=(u**6+v**6)**(1/6),r=1+(mainCoast(u,v)-8.5)/norm
  return {x:r*u,z:r*v}
 }
 const dx=u*b.rx,dz=v*b.rz
 const r=1+(islandCoast(b,b.x+dx,b.z+dz)-(b.name==='Starfall Cay'?14:9))/b.r
 return {x:b.x+r*dx,z:b.z+r*dz}
}

// Sample coarsely once, then refine a handful of nearby sections per visit.
// Use the visible triangle surface and require room for several steps both
// ways along the sand. A player-built house can block an otherwise good spot.
let shores
export function beachPoint(s,conflict){
 const step=2*PI/96
 if(!shores)shores=[null,...islands].flatMap(b=>Array.from({length:96},(_,i)=>({b,a:i*step,...rim(b,i*step)})))
 const distance=p=>(p.x-s.x)**2+(p.z-s.z)**2
 const nearby=[]
 for(const p of shores){
  const d=distance(p)
  if(nearby.length>=12&&d>=nearby[11].d)continue
  const at=nearby.findIndex(q=>d<q.d)
  nearby.splice(at<0?nearby.length:at,0,{...p,d})
  if(nearby.length>12)nearby.length=12
 }
 const choices=[]
 for(const {a,b} of nearby){
  const n=Math.ceil((b?max(b.rx,b.rz):1400)*step/6)
  for(let j=-n;j<n;j++){
   const t=a+j*step/(2*n),p=rim(b,t)
   choices.push({...p,b,t,d:distance(p)})
  }
 }
 choices.sort((a,b)=>a.d-b.d)
 function clear(x,z){
  // Keep the landing and both walking directions clear of the approaches,
  // even where the asphalt meets sand at the exact same elevation.
  if(x>=1068&&x<=1242&&abs(z-terminalAt(z).lane)<10)return false
  const y=animalGround(x,z)
  return ground(x,z)>sea&&y>sea+.34&&y<sea+2.75&&platform(x,z)<=y+.1&&!conflict(x,z,y+.09,y+1.5,.92,true)
 }
 for(const {x,z,b,t} of choices){
  if(!clear(x,z))continue
  const l=rim(b,t-.001),r=rim(b,t+.001)
  const yaw=atan2(l.x-r.x,l.z-r.z),dx=3*sin(yaw),dz=3*cos(yaw)
  if(clear(x+dx,z+dz)&&clear(x-dx,z-dz))return {x,z,y:animalGround(x,z),yaw}
 }
 // Extremely dense player builds may leave no local opening. clearLanding
 // searches around this mainland fallback for a free standing position.
 const x=eastShore(255)-9,z=255
 return {x,z,y:ground(x,z),yaw:0}
}

// Call a whale in the local water when Zenji is on a remote beach.
// The first search ring with clear water wins. Face along the beach so
// the first forward step won't immediately run into the shoreline.
export function coastRide(s,conflict){
 const nearby=s.near.find(o=>o.kind==='whale'&&o.dist<90)
 if(nearby)return nearby.obj
 const slope=(x,z)=>atan2(coast(x+2,z)-coast(x-2,z),coast(x,z+2)-coast(x,z-2))
 const normal=slope(s.x,s.z)
 for(const r of [16,29,42,55,72,90])for(let j=0;j<24;j++){
  const a=normal+Math.ceil(j*.5)*(j%2?1:-1)*PI/12
  const x=s.x-r*sin(a),z=s.z-r*cos(a)
  if(coast(x,z)>-17||conflict(x,z,sea-12,sea+2,9,false))continue
  let yaw=slope(x,z)+PI*.5
  if(cos(yaw-s.yaw)<0)yaw+=PI
  if(coast(x-15*sin(yaw),z-15*cos(yaw))<-12)return {name:'Whale',id:'shore',x,z,yaw}
 }
}
export function createShore(s,cue,tell){
 // Only the render height of a walking or driving rider is offset. Restore
 // its physical height before every collision step and before dismounting.
 function restoreHeight(){
  if(s.baseHeight==null)return
  s.y=s.baseHeight;s.baseHeight=null
  if(s.vehicle)s.vehicle.y=s.y
 }
 function submerged(){
  const depth=sea-s.y
  return s.mode==='whale'?depth>2.9:s.mode==='dolphin'?depth>.72:s.mode==='sub'?depth>1.35:
   s.dip!=null&&depth>(s.mode==='animal'?2.5*s.vehicle.scale:2)
 }
 function floor(){
  return max(s.mode==='whale'?-53:-57,reefFloor(s.x,s.z)+clearance[s.mode])
 }
 function startDip(){
  Object.assign(s,{dip:0,airLeft:s.mode==='sub'?null:30,canDive:true,surfaced:false,
   diveReady:false,riseDepth:null,diveOffset:0,manualDepth:false,vyJump:0})
  // Board near the coral, and never start beneath the reef.
  if(s.mode in waterline){
   s.y=max(floor(),min(s.y,sea-9));s.vy=0
   s.depth=sea-s.y;s.underwater=submerged()
  }
  cue('splash',.69)
 }
 function surface(){
  restoreHeight()
  if(s.mode in waterline)s.y=waterline[s.mode]
  Object.assign(s,{surfaced:true,diveReady:false,vy:0,vyJump:0,look:0,
   dip:null,airLeft:null,underwater:false,depth:0})
  tell('Back at the surface');cue('splash',.6)
 }
 function toggleDip(){
  if(s.dip!=null)surface()
  else if(s.canDive)startDip()
 }
 function swimStep(dt){
  if(s.mode==='dolphin'&&s.vyJump){
   s.y+=s.vyJump*dt;s.vyJump-=13*dt
   if(s.y<waterline.dolphin){s.vyJump=0;s.y=waterline.dolphin}
  }else if(s.surfaced){
   s.y=waterline[s.mode];s.vy=0
  }else s.y=clamp(s.y+s.vy*dt,floor(),waterline[s.mode])
 }
 function waterSafety(dt,up){
  const craft=s.mode in waterline,v=s.vehicle
  const walking=s.mode==='zenji',animal=s.mode==='animal'
  const car=s.mode==='ride'&&['jeep','car'].includes(v.kind)
  // Never count a dry pier, a bridge or the deck of a cargo ship as water.
  const eligible=(walking||animal||car)&&s.y<=sea+.03
  const depth=eligible?waterDepth(s.x,s.z):0
  s.waterDepth=depth
  s.waterZone=s.waterHint=''
  if(!craft&&depth>.018&&s.dip==null){
   // First signal the approach to deep water, then the change to swimming.
   const walkingLimit=walking?.76:animal?max(.52,depth/max(.001,v.wet||1)):.88
   const afloat=walking?s.swimming:animal?v.wet>=.995:depth>=walkingLimit
   const deeper=depth>min(.42,.64*walkingLimit)
   s.waterZone=afloat?'deep':deeper?'deeper':'shallow'
   s.waterHint=afloat?(car?'Deep · Floating':'Deep · Swimming'):deeper?'Getting deeper':car?'Shallow water':'Shallow · Walk here'
  }
  if(!craft&&(!eligible||depth<1.65)){
   if(s.dip!=null)surface()
   s.canDive=false;s.dip=s.airLeft=null;s.underwater=false
   if(!depth)s.surfaced=false
   if(car&&depth>0){
    s.baseHeight=s.y
    s.y-=min(.36,depth)
    v.y=s.y
   }
   return
  }
  // Land riders stay at the surface until an explicit Dive. Holding a
  // downward swipe while walking or turning an animal never starts one.
  s.canDive=craft||depth>=3||s.dip!=null
  if(craft){
   if(s.surfaced&&up>=-.05)s.diveReady=true
   if(s.dip==null&&(!s.surfaced||up<-.15&&s.diveReady))startDip()
  }
  if(s.dip==null){
   s.depth=0;s.underwater=false
   if(car){s.baseHeight=s.y;s.y-=.36;v.y=s.y}
   return
  }
  const timed=s.mode!=='sub'
  s.dip=s.dip+dt>=29.999999&&timed?30:s.dip+dt
  if(timed)s.airLeft=Math.ceil(30-s.dip)
  const ascent=timed?smooth((30-s.dip)/2.6):1
  if(craft){
   const top=waterline[s.mode]
   if(ascent===1)s.riseDepth=s.y
   s.y=max(s.y,floor(),top+((s.riseDepth??s.y)-top)*ascent)
   if(s.y>=top-.01&&s.vy>=0)return surface()
  }else{
   s.baseHeight=s.y
   // Approaching the shelf while diving lifts the rider toward the
   // surface. The depth cap collapses continuously before reaching land.
   const available=max(0,min(10,s.y-reefFloor(s.x,s.z)-3.5,(depth-1.65)*2))
   if(abs(up)>.08)s.manualDepth=true
   s.diveOffset=clamp(s.manualDepth?s.diveOffset-up*13*min(dt,.19):available*smooth(s.dip/1.8),0,available)
   if(up>.08&&s.diveOffset<=.01)return surface()
   s.y-=s.diveOffset*ascent
   if(v)v.y=s.y
  }
  if(timed&&s.dip>=30)return surface()
  s.depth=max(0,sea-s.y);s.underwater=submerged()
 }
 return {restoreHeight,submerged,startDip,toggleDip,swimStep,waterSafety}
}
