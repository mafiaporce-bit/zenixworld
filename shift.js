import {stairAt,railArea,stopTrain,trainCenter,stationAt} from './rail.js'
import {skyStart,coastStart,inGardens} from './skylands.js'
import {stepCarpet} from './carpetFlight.js'
import {createCanopy,grove} from './canopy.js'
import {canJumpAnimal,jumpAnimal} from './herds.js'
import {bridgeName,bridgeStarts} from './bridges.js'
import {resetTruck} from './trucks.js'
import {obstacle,platform,machinery,updateKits} from './field.js'
import {createRides,moveRides} from './groundrides.js'
import {rocketHeight} from './launch.js'
import {whales} from './pod.js'
import {createShore,beachPoint,coastRide} from './shore.js'
import {moveSpace} from './space.js'
import {edge,ports,ground,shoreStructures,sea,coast,region,waterDepth} from './geography.js'
import {createCranes,moveCrane,craneAction,craneLabel} from './dock.js'
import {createBoats,moveBoats} from './boats.js'
import {createFreight} from './freight.js'
import {terminalAt,terminals} from './freightRoad.js'
import {createHerds,moveHerds,animalGround,animalClearance} from './herds.js'
export function randomizer(seed){return ()=>((seed=seed*16807%2147483647)/2147483647)}
const rand=randomizer(783),{sin,cos,abs,hypot,atan2,exp,min,max,PI}=Math
export const clamp=(n,a=0,b=1)=>min(b,max(n,a))
export const gap=(a,b)=>atan2(sin(a-b),cos(a-b))
export const buildings=[]
for(let i=-10;i<10;i++)for(let j=-10;j<10;j++){
 const x=42+i*84,z=42+j*84,dist=hypot(x,z)
 let h=Math.floor(23+rand()**1.5*(dist>635?188:125))
 const obj={x,z,w:38+rand()*21,d:37+rand()*23,h,style:Math.floor(rand()*12)}
 // A canyon of staggered setbacks frames the initial northbound run.
 if(abs(x)===42&&z>=-126&&z<=378){
   obj.h=(x<0?[178,87,63,105,134,54,122]:[110,166,88,49,129,53,118])[(z+126)/84]
   obj.w=45
   obj.d=46
 }
 if(x===-42&&z===126)Object.assign(obj,{h:91,style:1,sign:'ZENIX',w:54})
 if(x===42&&z===126)Object.assign(obj,{h:114,style:2,sign:'NOVA'})
 if(x===42&&z===-42)Object.assign(obj,{h:143,style:4,sign:'ZENIX'})
 if(x===-42&&z===210)Object.assign(obj,{style:5,h:84,sign:'ZENIX'})
 if(x===42&&z===210)Object.assign(obj,{style:0,h:51})
 buildings.push(obj)
}
export const solids=[...buildings,...shoreStructures]
const inside=(b,x,z,pad)=>abs(x-b.x)<b.w*.5+pad&&abs(z-b.z)<b.d*.5+pad
export const ceiling=1200
export const boostSpeed=s=>s.mode==='carpet'?134:s.mode==='dragon'?148:s.mode==='eagle'?82:s.mode==='jet'?310:s.mode==='boat'?s.vehicle.top:110
const pad={name:'Board rocket',x:2120,y:26,z:80}
const lair={name:'Sky dragon',x:3408,y:2.3,z:2340,yaw:PI}
export const playerName=s=>s.players==='phoenix'?'Phoenix':s.players==='zenji'?'Zenji':'Zenji & Phoenix'
export const nameOf=s=>s.vehicle?.name||({carpet:'Flying carpet',pad:'ZENIX rocket',rocket:'ZENIX rocket',whale:'Whale',zenji:playerName(s),drone:'Scout drone',sub:'Submarine',dolphin:'Dolphin',dragon:'Sky dragon',eagle:'Eagle',jet:'Spaceplane',orbit:'Starship'})[s.mode]||s.mode
export function makeShift(cue=()=>{}){
 const s={phase:'menu',mode:'drone',t:0,free:true,builds:[],rides:createRides(buildings),boats:createBoats(),cranes:createCranes(),herds:createHerds(),near:[],places:new Set(),friends:new Set(),travel:0}
 const {ship,shipLabel,dock,truckMain,truckText,freightKey,tickTrucks,harbor,chooseTruck}=createFreight(s,take,tell,cue)
 const canopy=createCanopy(s,tell,cue)
 const keys=new Set(),stick={x:0,y:0},look={x:0,y:0}
 const held=(...codes)=>codes.some(k=>keys.has(k))?1:0
 function resetInput(){
  keys.clear();stick.x=stick.y=look.x=look.y=s.swivel=0
 }
 function stop(){
  if(s.vehicle?.kind==='train')stopTrain(s.vehicle)
  canopy.reset()
  restoreHeight()
  resetInput()
  lockedUntil=0;priorHit=null;hitTime=-10
  Object.assign(s,{cruise:false,glide:0,waterZone:'',waterHint:'',waterDepth:0,birds:[],launch:0,dip:null,canDive:false,airLeft:null,surfaced:false,recoil:0,bump:null,facing:null,bank:0,pitch:0,speed:0,boost:false,vx:0,vy:0,vz:0,vyJump:0,look:0,orbit:0,limitHint:'',portrait:false,swimming:false,depth:0,underwater:false})
 }
 function tell(text){s.note=text;s.until=s.t+2.8}
 function find(){
  const targets=[]
  if(s.vehicle?.kind==='train'){s.near=[];s.forage=[];s.beachside=false;return}
  if(!s.tree&&['carpet','drone','zenji','eagle','dragon','animal','ride','boat','sub','dolphin'].includes(s.mode)){
   const check=(kind,obj,range,dY=0)=>{
    if(obj===s.vehicle||s.mode==='dragon'&&kind==='dragon')return
    if(abs(s.x-obj.x)>range||abs(s.z-obj.z)>range)return
    const dist=hypot(s.x-obj.x,s.z-obj.z,s.y-obj.y)
    if(dist<range)targets.push({kind,obj,dist,y:obj.y+dY})
   }
   if(!s.underwater&&!['sub','dolphin'].includes(s.mode))check('pad',pad,210,16)
   for(const w of whales(s))check('whale',w,232,s.underwater?1.2:3.7)
   if(!s.underwater&&!['sub','dolphin'].includes(s.mode)){
    for(const a of s.rides)check('ride',a,73,a.aim+1.5)
    for(const b of s.boats)check('boat',b,105,b.aim+2)
    for(const c of s.cranes)check('crane',c,125,5)
    check('dragon',lair,90,10)
    for(const a of s.herds)check('animal',a,85,a.height+.58)
   }
   // A different species takes priority over other members of this herd.
   const priority=o=>o.kind==='pad'?-220:o.kind==='whale'&&s.mode==='boat'?-104:s.mode==='animal'&&o.kind==='animal'&&o.obj.kind===s.vehicle.kind?120:0
   targets.sort((a,b)=>a.dist+priority(a)-b.dist-priority(b))
  }
  canopy.scan()
  s.near=targets.concat(s.forage)
  s.beachside=!s.tree&&s.mode==='zenji'&&coast(s.x,s.z)<30
 }
 function walkway(x,z,limit=Infinity){
  const terrain=ground(x,z)
  const h=terrain<=sea?sea-min(.92,waterDepth(x,z)):s.mode==='zenji'&&max(abs(x),abs(z))>1320?animalGround(x,z):terrain
  let y=max(h,platform(x,z,limit),sea-.92)
  if(x>=1240&&x<=1332&&(z>=328&&z<=405||z>=1431&&z<=1508)){
   for(const c of s.cranes)for(const p of c.slots)
    if(abs(x-p.x)<3.31&&abs(z-p.z)<1.39)y=max(y,1.02+p.stock.length*2.72)
  }
  return y
 }
 // A short, non-damaging contact with feedback only on the leading edge.
 let lockedUntil=0,priorHit,hitTime=-10
 function bump(type,speed,nx,nz,ny=0,r=3){
  const persistent=type===priorHit&&s.t-hitTime<.25
  priorHit=type;hitTime=s.t
  if(persistent||speed<1.15||s.t<lockedUntil||s.underwater)return
  const force=clamp(.15+speed*.018,.17,type==='bird'?.48:1)
  lockedUntil=s.t+.41
  s.bump={type,time:s.t,force,nx,nz,ny,x:s.x-r*nx,y:s.y+(s.mode==='zenji'?.68:s.mode==='boat'?.26:0)-ny*1.2,z:s.z-r*nz}
  if(s.mode==='drone')s.recoil=.23+.26*force
  cue(type==='bird'||type==='animal'||type==='walker'?'soft':type==='tree'||type==='leaves'?'branch':type==='splash'||type==='shore'?'splash':'touch',force)
 }
 const profiles={carpet:[1.46,.83,1.49],drone:[3.05,1.33,2.52],eagle:[1.64,.61,1.74],dragon:[4.2,1.56,4.19],jet:[6.9,2.71,3.29]}
 function conflict(x,z,bottom,top,r,walking){
  const hit=obstacle(x,z,bottom,top,r,walking)||machinery(s,x,z,bottom,top,r)
  if(hit)return hit.type
  if(bottom>33&&(abs(x)<1500||inGardens(x,z)))return
  for(const a of s.herds){
   if(abs(x-a.x)>14||abs(z-a.z)>14||bottom>a.y+a.height||top<a.y)continue
   const dist=animalClearance(a,x,z)
   if(dist<r)return 'animal'
  }
 }
 function clearLanding(){
  updateKits(s.builds)
  const profile=profiles[s.mode]
  if(profile){
   const [r,h,H]=profile
   for(let i=0;i<100;i++){
    const lo=s.y-h,hi=s.y+H
    if(!conflict(s.x,s.z,lo,hi,r,false))break
    const o=obstacle(s.x,s.z,lo,hi,r)
    s.y=min(ceiling,o?o.hi+h+.14:s.y+.93)
   }
  }else if(s.mode==='zenji'){
   // Put Zenji beside the mount or in a clear spot near the selected pin.
   for(let k=0;k<144;k++){
    const d=k?1.28*Math.sqrt(k):0,a=k*2.39996
    const x=s.x+d*cos(a),z=s.z+d*sin(a),y=walkway(x,z,s.y+1.65)
    if(conflict(x,z,y+.17,y+1.38,.29,true))continue
    s.x=x;s.z=z;s.y=y;s.swimming=y<sea-.76;break
   }
  }
 }
 function sync(){
  const v=s.vehicle
  if(s.mode==='crane'){
   s.x=v.x+5;s.z=v.z+3;s.y=v.y+1;s.yaw=v.yaw;s.speed=0
  }else if(s.mode==='boat'||s.mode==='animal'||s.mode==='ride'){
   s.x=v.x;s.y=v.y;s.z=v.z;s.yaw=v.yaw;s.speed=abs(v.speed||0)
  }
  s.depth=max(0,sea-s.y)
  s.underwater=submerged()
  s.area=hypot(s.x-1232,s.z-255)<44?'Coral Garden':region(s.x,s.z)
  if(inGardens(s.x,s.z))s.area=s.y<86?'Karst Coast':'Sky Gardens'
  if(s.vehicle?.truck===true&&!s.vehicle.aboard&&!s.vehicle.airborne&&!s.vehicle.wading)s.area=bridgeName(s.x,s.z)||s.area
  if(hypot(s.x-grove.x,s.z-grove.z)<23)s.area=grove.name
  if(v?.kind==='train')s.area=railArea(v)
  if(s.area!=='Open Ocean')s.places.add(s.area)
 }
 const {restoreHeight,submerged,startDip,toggleDip,swimStep,waterSafety}=createShore(s,cue,tell)
 function driveBridge(p){
  if(typeof p==='number')p=bridgeStarts[p]
  if(!p)return
  const mobile=v=>v?.truck===true&&!v.auto&&!v.loading&&!v.aboard
  let v=s.vehicle
  if(!mobile(v)){
   if(v?.truck===true)return tell('Drive off the ship or finish loading first')
   v=s.rides.filter(mobile).sort((a,b)=>Number(a.stock.length>0)-Number(b.stock.length>0)||Number(b.kind==='flatbed')-Number(a.kind==='flatbed'))[0]
  }
  if(!v||!resetTruck(v,s,p))return tell('Choose a clear road')
  take('ride',v);tell(p.name+' · '+p.destination)
 }
 function jumpReady(){return !s.tree&&!s.swimming&&!s.canDive&&(s.mode==='zenji'||s.mode==='animal'&&canJumpAnimal(s.vehicle))}
 function chooseAnimal(kind){
  // An animal is always available through Switch, even in another part of the world.
  const group=s.herds.filter(a=>a.kind===kind&&a!==s.vehicle)
  const distance=a=>hypot(s.x-a.x,s.z-a.z)+(a.young?12:0)+(a.wet>.04?16:0)
  const next=group.sort((a,b)=>distance(a)-distance(b))[0]
  if(next)take('animal',next)
 }
 function flyCarpet(place='sky'){
  if(s.phase!=='flight')return
  const p=place==='coast'?coastStart:skyStart
  jump(p);take('carpet');s.cruise=true
  s.until=0
 }
 function take(mode,obj=null,toShore=false){
  if(s.phase!=='flight')return
  if(mode==='dragon'&&hypot(s.x-lair.x,s.z-lair.z)>92){tell('Find the cave on Dragon Island');return}
  if(['crane','boat','animal','ride'].includes(mode)&&!obj)return
  if(s.mode==='boat')s.vehicle.speed=0
  if(s.vehicle?.truck===true&&!s.vehicle.airborne&&!s.vehicle.auto)s.vehicle.speed=s.vehicle.swipe=0
  restoreHeight()
  const prev=s.mode,old=s.vehicle
  const landing=mode==='zenji'&&(toShore||s.swimming||s.canDive||s.underwater||['whale','sub','dolphin'].includes(prev))
  const beach=landing?beachPoint(s,conflict):null
  if(mode==='whale'&&!obj){
   obj=prev==='zenji'&&s.beachside?coastRide(s,conflict):s.near.find(o=>o.kind==='whale')?.obj
   if(!obj)obj={id:'garden',name:'Whale',x:1232,z:280,yaw:0}
  }
  if((prev==='pad'||prev==='rocket')&&!['orbit','rocket','pad'].includes(mode))Object.assign(s,{x:ports[13].x,z:ports[13].z,y:ports[13].y,yaw:ports[13].yaw})
  if(prev==='animal'&&old!==obj){old.homeX=old.x;old.homeZ=old.z;old.parked=false;old.speed=0}
  if(mode==='orbit'){
   if(prev!=='orbit')s.earth=prev==='rocket'||prev==='pad'?{...ports[13],fromRocket:true,pin:null}:{x:s.x,y:max(s.y,19),z:s.z,yaw:s.yaw,pin:s.pin}
   stop();Object.assign(s,{mode:'orbit',vehicle:null,x:0,y:0,z:0,yaw:0,area:'Orbit',pin:null,near:[]})
   tell('Welcome to orbit');cue('start');return
  }
  if(prev==='orbit'&&s.earth){const {x,y,z,yaw,pin}=s.earth;Object.assign(s,{x,y,z,yaw,pin})}
  stop();s.mode=mode;s.vehicle=obj
  if(mode==='pad'){
   Object.assign(s,{x:pad.x,y:4,z:pad.z,yaw:0,pin:null,vehicle:null,near:[],area:'Starfall Cay'})
   s.places.add(s.area);s.until=0;cue('button');return
  }
  if(mode==='whale'){
   Object.assign(s,{x:obj.x,z:obj.z,yaw:obj.yaw,y:Math.min(-13,obj.y??-13),canDive:true,portrait:true,pin:null})
   s.friends.add('Whale');startDip()
  }
  if(mode==='ride')obj.speed=obj.swipe=0
  if(obj?.kind==='train'){s.pin=null;stopTrain(obj)}
  if(mode==='boat'){obj.route=null;obj.speed=obj.turn=obj.swipe=obj.slip=0}
  if(mode==='animal'){
   s.friends.add(obj.name);obj.speed=0;obj.turn=0;obj.parked=true
   s.portrait=true
  }
  if(mode==='drone'||mode==='dolphin'||mode==='eagle'||mode==='dragon')s.portrait=true
  if(mode==='zenji'){
   if(prev==='crane'){s.x=1286;s.z=old.z+29}
   if(old?.kind==='train'){
    const p=stationAt(trainCenter(old))||old
    s.x=p.x+cos(p.yaw)*4.43;s.z=p.z-sin(p.yaw)*4.43
   }else if(prev==='ride'||prev==='animal'){s.x+=cos(s.yaw)*3;s.z-=sin(s.yaw)*3}
   if(prev==='boat'){
    if(abs(s.x-1286)<95&&abs(s.z-terminalAt(s.z).z)<84){s.x=1328;s.z=terminalAt(s.z).z+31;s.y=1}
    else{
     const d=old.kind===5?6.82:old.kind===4?2.91:3.42
     s.x+=cos(old.yaw)*d*old.scale;s.z-=sin(old.yaw)*d*old.scale
    }
   }
   if(beach)Object.assign(s,beach,{pin:null,surfaced:true})
   s.y=walkway(s.x,s.z,s.y+1.65);s.swimming=s.y<sea-.76
  }else if(mode==='sub'||mode==='dolphin'){
   if(coast(s.x,s.z)>-24||walkway(s.x,s.z)>sea){
    s.x=1306;s.z=226;s.yaw=0
   }
   s.y=mode==='sub'?-22:-13;startDip()
  }else if(mode==='dragon'){
   s.vehicle=null;s.friends.add('Sky dragon');s.x=3408;s.z=2345;s.y=14;s.yaw=PI
  }else if(mode==='carpet'){
   s.y=min(ceiling,max(s.y,ground(s.x,s.z)+3.5,sea+3.5))
  }else if(mode==='drone'||mode==='eagle'||mode==='jet'){
   if(prev==='ride')s.y+=7
   if(prev==='boat'){
    s.x+=cos(old.yaw)*old.radius*.77;s.z-=sin(old.yaw)*old.radius*.77
    s.y=old.aim+5
   }
   if(prev==='crane')s.yaw=atan2(s.x-old.x,s.z-old.z)
   const rise=mode==='jet'?47:mode==='eagle'?14:6
   s.y=min(ceiling,max(s.y,walkway(s.x,s.z,s.y+.5)+rise,6))
   for(const b of solids)if(inside(b,s.x,s.z,3))s.y=max(s.y,b.h+rise)
  }
  clearLanding()
  if(mode==='zenji'&&s.swimming)s.surfaced=true
  sync();find();cue('button')
  tell(mode==='carpet'?'Tap Cruise to fly forward':beach?'Walking on the beach':mode==='dragon'?'Dragon befriended!':nameOf(s))
 }
 function jump(p){
  if(!p)return
  if(s.mode==='animal'){const a=s.vehicle;a.parked=false;a.homeX=a.x;a.homeZ=a.z;a.speed=0}
  if(s.mode==='boat')s.vehicle.speed=0
  stop()
  let x=clamp(p.x,-edge,edge),z=clamp(p.z,-edge,edge),y=max(p.y??60,ground(x,z)+(p===ports[3]?5:p.y==null?62:6))
  for(const b of solids)if(inside(b,x,z,7))y=max(y,b.h+12)
  Object.assign(s,{mode:'drone',vehicle:null,x,y:min(ceiling,y),z,yaw:p.yaw??atan2(x,z),pin:null})
  clearLanding();sync();find();tell(p.name||s.area)
 }
 function start(point=ports[0]){
  s.phase='flight';s.free=true;s.hurt=0;s.elapsed=0;s.p=0
  jump(typeof point==='object'?point:ports[0]);cue('start')
 }
 function interact(target=s.near[0]){
  if(s.mode==='carpet'&&!arguments.length){s.cruise=!s.cruise;cue('button');return}
  if(s.tree||target?.kind==='nature'){
   if(!arguments.length&&s.tree)canopy.release(true)
   else canopy.action(target)
   return
  }
  if(s.vehicle?.truck===true&&!arguments.length){truckMain();return}
  if(s.vehicle===ship&&!arguments.length){dock();return}
  if(s.mode==='pad'){s.mode='rocket';s.launch=0;resetInput();cue('button');return}
  if(s.mode==='rocket'){key('KeyC');return}
  if(s.mode==='whale'){toggleDip();return}
  if(s.mode==='jet'){take('orbit');return}
  if(s.mode==='orbit'){take(s.earth?.fromRocket?'drone':'jet');return}
  if(s.mode==='crane'){tell(craneAction(s.vehicle));cue('button');return}
  if(target){take(target.kind,target.obj);return}
  if(s.mode==='zenji'){
   if(!s.swimming&&s.vy===0){s.vy=5.65;cue('button')}
  }else if(s.mode==='dolphin'){s.y=-3.87;s.vyJump=10}
  else if(s.mode==='sub')take('dolphin')
  else if(s.mode!=='drone')take('drone')
 }
 function actionLabel(){
  if(s.mode==='carpet')return s.cruise?'Hover':'Cruise'
  if(s.tree)return s.tree.mode==='perch'?'Jump down':({climb:'Climbing…',approach:'To the tree…',swing:'Swinging…',down:'Climbing down…',fall:'Jumping…'})[s.tree.mode]
  if(s.vehicle?.truck===true)return truckText(s.vehicle)
  if(s.vehicle===ship)return shipLabel()
  if(s.mode==='pad'||s.mode==='jet')return 'Launch'
  if(s.mode==='rocket')return s.orbit?'Chase view':'Rocket view'
  if(s.dip!=null)return s.airLeft==null?'Surface':'Surface · '+s.airLeft+' s'
  if(s.mode==='whale'||s.canDive&&!s.near.length&&!['dolphin','sub'].includes(s.mode))return 'Dive'
  if(s.mode==='orbit')return 'Return to Earth'
  if(s.mode==='crane')return craneLabel(s.vehicle)
  if(s.near[0]?.kind==='whale')return 'Ride whale'
  if(s.near[0]?.kind==='nature')return s.near[0].name
  if(s.near[0])return s.near[0].kind==='dragon'?'Befriend dragon':s.near[0].obj.name
  return s.mode==='zenji'?s.swimming?'Walk ashore':'Jump':s.mode==='sub'?'Dolphin':s.mode==='dolphin'?'Leap':s.mode==='drone'?'Explore':'Drone'
 }
 function key(k){
  if(k==='Digit6'){flyCarpet('sky');return}
  if(k==='KeyI'&&s.mode==='carpet'){flyCarpet(inGardens(s.x,s.z)&&s.y>=86?'coast':'sky');return}
  if(k==='KeyN'&&(s.beachside&&s.mode==='zenji'||['sub','dolphin'].includes(s.mode)&&s.near.some(q=>q.kind==='whale'))){take('whale');return}
  if(k==='KeyJ'&&s.tree){canopy.release(true);return}
  if(k==='KeyJ'&&s.mode==='animal'&&!s.canDive){if(jumpAnimal(s.vehicle))cue('leap');return}
  if(k==='KeyG'&&s.tree){canopy.release();return}
  if(k==='KeyR'&&s.vehicle?.truck===true&&!s.vehicle.aboard&&!s.vehicle.loading&&!s.vehicle.auto){if(resetTruck(s.vehicle,s))tell('Back on the road');return}
  if(['KeyI','KeyO','KeyU'].includes(k)&&['zenji','animal'].includes(s.mode)){
   const option=canopy.options()[['KeyI','KeyO','KeyU'].indexOf(k)]
   if(option)canopy.action(option)
   return
  }
  if(freightKey(k))return
  if(k==='KeyL'){take('zenji',null,true);return}
  if(s.canDive&&(k==='KeyJ'||k==='Space'&&(s.dip!=null||!s.near.length&&!['dolphin','sub'].includes(s.mode)))){toggleDip();return}
  if(k==='KeyJ'&&s.mode==='zenji'){
   if(s.swimming)tell('Swim a little farther to dive')
   else interact(null)
   return
  }
  if(k==='Space'&&s.mode==='zenji'&&s.swimming&&!s.near.length){take('zenji',null,true);return}
  if(k==='Space')interact()
  if(k==='KeyV')take('drone')
  if(k==='KeyZ')take('zenji')
  if(k==='KeyC'){
   if(s.portrait){s.portrait=false;s.orbit=0}
   else if(s.pin&&s.mode==='drone')s.yaw=atan2(s.x-s.pin.x,s.z-s.pin.z)
   else if(s.mode==='zenji'){
    const relative=(s.facing??s.yaw)-s.yaw
    s.orbit=gap(relative+(cos(s.orbit-relative)<-.82?0:PI),0)
   }else s.orbit=abs(s.orbit)>.1?0:PI
  }
 }
 function pan(rad){
  if(s.phase!=='flight'||!Number.isFinite(rad))return
  s.portrait=false
  if(s.tree){s.tree.camera-=rad;return}
  if(s.mode==='zenji'){s.orbit=gap(s.orbit-rad,0);return}
  if(s.mode==='boat'||s.mode==='ride')s.vehicle.swipe=clamp((s.vehicle.swipe||0)+rad,-1.32,1.32)
  else if(s.mode==='animal')s.swivel=clamp(s.swivel+rad,-1.4,1.4)
  else if(s.mode==='crane')s.swivel=clamp(s.swivel+rad*4,-1,1)
  else{s.yaw-=rad;s.swivel=clamp(s.swivel-rad*4,-1,1)}
 }
 function moveBody(dt,I){
  if(s.mode==='carpet')return stepCarpet(s,dt,I,conflict,bump,ceiling,tell)
  const {mode}=s,walking=mode==='zenji',water=mode==='sub'||mode==='dolphin'||mode==='whale'
  const {f,r,up,boost}=I,mag=hypot(f,r),norm=max(1,mag)
  const maxV=walking?(boost?8.8:3.75)*(s.waterZone==='shallow'?.89:s.waterZone==='deeper'?.68:s.waterZone?.80:1):water?(boost?32:14):boost?boostSpeed(s):mode==='jet'?125:mode==='eagle'?34:mode==='dragon'?62:50
  const rate=maxV*(.55+.45*min(1,mag*mag))/norm
  const q=sin(s.yaw),c=cos(s.yaw)
  const response=(v,goal,held)=>{
   const next=v+(goal-v)*(1-exp(-dt*(!held?28:abs(goal)<abs(v)||v*goal<0?16:9)))
   return !goal&&abs(next)<.022?0:next
  }
  s.vx=response(s.vx,(r*c-f*q)*rate,mag);s.vz=response(s.vz,(-f*c-r*q)*rate,mag)
  // Close flock positions are the same ones drawn on the last frame.
  // Check each short flight step so boost cannot skip a crossing bird.
  if(mode==='drone'&&!s.recoil&&s.t>=lockedUntil)for(const bird of s.birds){
   const dx=s.x-bird.x,dy=s.y+.42-bird.y,dz=s.z-bird.z
   const d=hypot(dx,dy*1.55,dz)
   if(d>3.31||d<.001)continue
   const toward=-(s.vx*dx+s.vy*dy+s.vz*dz)/d
   if(toward>1.3){bump('bird',toward,dx/d,dz/d,dy/d,2.6);break}
  }
  const [radius,below,above]=profiles[mode]||[.31,0,1.38]
  if(!walking){
   s.vy=response(s.vy,up*(water?13:mode==='jet'?110:boost?51:28),up)
   if(s.recoil>0&&mode==='drone'){
    const b=s.bump,duration=.23+.26*b.force,u=s.recoil/duration
    const kick=(4+9*b.force)*u*u
    const delta=max(0,kick-s.vx*b.nx-s.vy*b.ny-s.vz*b.nz)
    s.vx+=delta*b.nx;s.vy+=delta*b.ny;s.vz+=delta*b.nz
    s.bank+=dt*1.65*b.force*(c*b.nx-q*b.nz)*u
    s.pitch+=dt*b.force*(q*b.nx+c*b.nz+b.ny)*u
    s.recoil=max(0,s.recoil-dt)
   }
   if(water)swimStep(dt)
   else{
    const floor=max(1,ground(s.x,s.z)+3.2)
    const proposed=clamp(s.y+s.vy*dt,floor,ceiling)
    const hit=proposed!==s.y&&conflict(s.x,s.z,proposed-below,proposed+above,radius,false)
    if(hit||proposed===floor&&s.vy<0||proposed===ceiling&&s.vy>0){
     const sign=Math.sign(s.vy)
     if(hit){
      // Last clear point on a vertical sweep. The axis stays responsive even
      // during continuous contact, so releasing or reversing takes effect now.
      let left=s.y,right=proposed
      for(let j=0;j<5;j++){
       const mid=(left+right)*.5
       if(conflict(s.x,s.z,mid-below,mid+above,radius,false))right=mid;else left=mid
      }
      s.y=left
     }else s.y=proposed
     if(hit)bump(hit,abs(s.vy),0,0,-sign)
     s.vy=0
    }else s.y=proposed
   }
  }
  // Short sweeps with independent tangent travel let the pilot slide along
  // a wall and leave in the same tick. Boost cannot skip a narrow tree.
  const pieces=max(1,Math.ceil(hypot(s.vx,s.vz)*dt/(walking?.21:water?.7:1.31)))
  for(let j=0;j<pieces;j++)for(const dim of ['x','z']){
   const vel='v'+dim,old=s[dim],step=s[vel]*dt/pieces
   if(abs(step)<1e-9)continue
   const x=s.x+(dim==='x'?step:0),z=s.z+(dim==='z'?step:0)
   let hit
   if(abs(x)>edge||abs(z)>edge)hit='edge'
   else if(water){
    if(coast(x,z)>-12||obstacle(x,z,s.y-.6,s.y+1,mode==='whale'?2.6:.94,true))hit='shore'
    else if(s.y>sea-2&&machinery(s,x,z,s.y-.6,s.y+1,.94))hit='hull'
   }else if(walking){
    const stepHeight=stairAt(x,z)?1.17:.49
    const h=walkway(x,z,s.y+stepHeight+.04)
    if(h>s.y+(s.swimming?1.38:stepHeight))hit='slope'
    else hit=conflict(x,z,s.y+stepHeight,max(h,s.y)+above,radius,true)
    if((hit==='animal'||hit==='hull'||hit==='cargo')&&conflict(s.x,s.z,s.y+.39,s.y+above,radius,true)===hit){
     // A passing animal must never pin a stationary child.
     hit=null
    }
   }else{
    const nextY=max(s.y,ground(x,z)+3.2)
    hit=conflict(x,z,nextY-below,nextY+above,radius,false)
   }
   if(!walking&&!water&&['hull','animal','cargo','metal'].includes(hit)&&conflict(s.x,s.z,s.y-below,s.y+above,radius,false)===hit)hit=null
   if(hit==='animal'&&walking){
    // Slide a thumb-driven walk along a curved flank. Probe the clearance
    // gradient on both sides, keeping the direction of the player's input.
    let near=Infinity,animal
    for(const a of s.herds)if(abs(x-a.x)<9&&abs(z-a.z)<9){
     const d=animalClearance(a,x,z)
     if(d<near){near=d;animal=a}
    }
    if(animal){
     const cross=axis=>animalClearance(animal,x+(dim==='z'?axis:0),z+(dim==='x'?axis:0))
     const sign=cross(.12)>cross(-.12)?1:-1
     for(const gain of [.71,.38,.08]){
      const along=step*gain,side=sign*abs(step)*Math.sqrt(1-gain*gain)
      const u=s.x+(dim==='x'?along:side),w=s.z+(dim==='z'?along:side)
      if(!conflict(u,w,s.y+.39,s.y+above,radius,true)&&walkway(u,w,s.y+.69)<s.y+.49){
       s.x=u;s.z=w;hit='step';break
      }
     }
     if(hit==='step')continue
    }
   }
   if(hit){
    const sign=-Math.sign(step)
    if(!walking&&hit!=='edge')bump(hit,abs(s[vel]),dim==='x'?sign:0,dim==='z'?sign:0,0,radius)
    s[vel]=0
   }else s[dim]=old+step
  }
  if(walking){
   const h=walkway(s.x,s.z,s.y+(stairAt(s.x,s.z)?1.21:.66))
   const jump=s.vy>0
   s.vy-=dt*14
   const nextY=s.y+s.vy*dt
   if(jump&&obstacle(s.x,s.z,s.y+.43,nextY+above,radius,true))s.vy=0
   else s.y=nextY
   if(s.y<=h){s.y=h;s.vy=0}
   const swim=s.y<sea-.76
   if(swim!==s.swimming&&s.t>.3)bump('splash',7,0,0)
   s.swimming=swim
   const facing=mag>.06?s.yaw+atan2(-r,f):(s.facing??s.yaw)
   s.facing=(s.facing??s.yaw)+gap(facing,s.facing??s.yaw)*(1-exp(-dt*13))
  }else if(!water)s.y=max(s.y,ground(s.x,s.z)+3.2)
  s.speed=hypot(s.vx,s.vz,walking?0:s.vy)
  s.pitch+=(-f/norm*(boost?.22:.125)+up*.10-s.pitch)*(1-exp(-dt*6.5))
  s.bank+=((-r/norm*.22+clamp(I.turn+s.swivel,-1,1)*.19)-s.bank)*(1-exp(-dt*6.5))
  s.swivel*=exp(-dt*10)
 }
 function update(dt,activeTime=dt){
  if(s.phase!=='flight')return
  updateKits(s.builds)
  dt=min(dt,.19)
  // Input and collision sweeps are capped on a slow frame. Timed
  // experiences follow real play time, excluding pauses and hidden tabs.
  const elapsed=s.mode==='rocket'?activeTime:dt
  s.t+=elapsed;s.elapsed+=activeTime
  restoreHeight()
  if(s.mode==='pad'||s.mode==='rocket'){
   if(s.mode==='rocket'){
    s.launch+=activeTime
    const h=rocketHeight(s.launch)
    s.speed=(h-s.y)/max(activeTime,.0001);s.y=h
    if(s.launch>=18.999999)take('orbit')
   }
   return
  }
  const turn=clamp(held('KeyQ','ArrowLeft')-held('KeyE','ArrowRight')-look.x,-1,1)
  const up=clamp(held('KeyR','ArrowUp')-held('KeyF','ArrowDown')+look.y,-1,1)
  const f=clamp(held('KeyW')-held('KeyS')+stick.y,-1,1)
  let r=clamp(held('KeyD')-held('KeyA')+stick.x,-1,1)
  const boost=!!held('ShiftLeft','ShiftRight')
  const v=s.vehicle,m=s.mode,x=s.x,z=s.z
  if(m==='animal'&&s.swivel){
   const d=clamp(s.swivel,-dt*2.3,dt*2.3)
   r+=d/(dt*2.3||1);s.swivel-=d
  }
  if(m==='crane'){r=clamp(r-turn+s.swivel,-1,1);s.swivel*=exp(-dt*6)}
  else if(m==='animal'||m==='boat'||m==='ride')r=clamp(r-turn,-1,1)
  else if(m==='zenji'&&!s.tree)s.orbit=gap(s.orbit+turn*dt*2.1,0)
  else if(m!=='carpet')s.yaw+=turn*dt*1.65
  if(f||r||up||turn)s.portrait=false
  const input={r,f,up,boost,turn}
  if(v?.kind==='train')input.f=clamp(f+held('ArrowUp')-held('ArrowDown'),-1,1)
  canopy.guide(input)
  s.boost=boost&&!!(r||f||up||m==='carpet'||v?.kind==='train'&&v.destination!=null)
  if(!s.canDive&&m!=='carpet')s.look=clamp(s.look+dt*up*.89,-.62,.89)
  if(m==='orbit'){
   moveSpace(s,dt,input);s.places.add('Orbit');return
  }
  moveRides(s.rides,dt,s.t,m==='ride'?v:null,input,s)
  if(v?.kind==='train'&&v.arrived)cue('button')
  // A docking or hoisting animation can catch up on a slow device.
  // Player movement stays capped. Each motor still takes small steps.
  const clock=min(.7,max(dt,activeTime))
  for(const c of s.cranes)if(c!==v&&(c.auto||c.settling))moveCrane(c,c.auto?clock:dt,{})
  if(m==='crane')moveCrane(v,v.auto?clock:dt,input)
  const arriving=ship.docking&&!ship.docking.out
  moveBoats(s.boats,dt,s.t,m==='boat'?v:null,input,s.builds,clock)
  if(arriving&&ship.docked){
   if(s.dockPin&&s.pin===s.dockPin)s.pin=null
   if(m==='crane'||v===ship)tell('Docked · '+terminals[ship.port].name)
  }
  tickTrucks(dt,clock,input)
  moveHerds(s.herds,dt,s.t,m==='animal'?v:null,input,s)
  if(!s.tree&&m!=='boat'&&m!=='crane'&&m!=='animal'&&m!=='ride'){
   for(let rem=dt;rem>1e-6;rem-=1/60)moveBody(min(rem,1/60),input)
  }
  canopy.step(dt,input)
  const before=s.speed
  sync()
  waterSafety(activeTime,up)
  if(m==='ride'&&v.truck===true&&v.wading){s.waterZone=v.floating?'deep':'shallow';s.waterHint=v.floating?'Floating · Steer ashore':'In the shallows'}
  if(m==='ride'&&v.impact)bump(v.contact||'wall',v.impact,Math.sign(f)*sin(v.yaw),Math.sign(f)*cos(v.yaw),0,2.4)
  if(m==='boat'&&v.impact)bump(v.contact||'splash',v.impact,Math.sign(f)*sin(v.yaw),Math.sign(f)*cos(v.yaw),0,v.radius*.62)
  if(m==='animal'&&v.blocked)bump(v.contact||'tree',before,Math.sign(f)*sin(v.yaw),Math.sign(f)*cos(v.yaw),0,v.reach||1.9)
  find()
  s.travel+=hypot(x-s.x,z-s.z)
 }
 return {s,keys,stick,look,pan,resetInput,key,jump,update,clearLanding,start,take,flyCarpet,chooseAnimal,chooseTruck,driveBridge,jumpReady,canopy,tell,interact,actionLabel,harbor}
}
