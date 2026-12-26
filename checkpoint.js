import {loop,stations,placeTrain} from './rail.js'
// A checkpoint stores gameplay data only. Meshes, input state and scene caches
// belong to the current device. Never replace the vehicle, crane or bay objects
// created by makeShift, since the harbor and the controls retain those objects.
import {terminals} from './freightRoad.js'
import {carryTruck} from './freight.js'

const key='infinite.zenji.checkpoint',version=1
const groups={ride:'rides',animal:'herds',boat:'boats',crane:'cranes'}
const modes=['carpet','drone','zenji','dragon','eagle','jet','sub','whale','dolphin','orbit','rocket','pad',...Object.keys(groups)]
const pose='x y z yaw'
const player=pose+' t elapsed travel orbit facing look launch dip airLeft riseDepth diveOffset baseHeight vyJump'
const rig=pose+' pitch bank spin distance home bins deliveries departure vy cycle'
const arm='yaw radius hook moves aimY'
const fruit='grass leaves banana mango coconut'
const leg='x z yaw dx dz dyaw duration'
const ok=test=>{if(!test)throw Error('Invalid checkpoint')}
const finite=n=>Number.isFinite(n)&&Math.abs(n)<1e10
const label=s=>{ok(typeof s==='string'&&s.length<180);return s}
function numbers(v,fields,optional=false){
 const out={}
 for(const k of fields.split(' ')){
  const n=v[k]
  if(optional&&n==null)continue
  ok(finite(n));out[k]=n
 }
 return out
}
function flags(v,fields){
 const out={}
 for(const k of fields.split(' '))out[k]=!!v[k]
 return out
}
const point=v=>v&&({...numbers(v,'x z'),...numbers(v,'y yaw',true),name:label(v.name||'')})
const slotRef=(c,p)=>p==null?null:p.truck?'truck':(c.all||c.slots).indexOf(p)
const stock=v=>v.stock.slice()
function crane(c,s){
 const a=c.auto
 return {...numbers(c,arm),manual:c.manual,held:c.held,source:slotRef(c,c.source),
  slots:c.slots.map(stock),truck:s.rides.indexOf(c.workingTruck),
  auto:a?{p:slotRef(c,a.p),next:slotRef(c,a.next),phase:a.phase,drop:!!a.drop,park:!!a.park}:null}
}
function passage(d){
 if(!d)return null
 ok(Array.isArray(d.legs)&&d.legs.length>0&&d.legs.length<=12&&terminals[d.from]&&terminals[d.port])
 const legs=d.legs.map(p=>{
  const q={...numbers(p,leg),...flags(p,'alongside cruise arrival')}
  ok(q.duration>(q.cruise?1.5:0))
  return q
 })
 ok(finite(d.time)&&d.time>=0&&d.time<=legs[0].duration)
 return {legs,time:d.time,port:d.port,from:d.from,out:!!d.out,sailing:!!d.sailing,blocked:''}
}
function ramp(a){
 if(!a)return null
 ok(Array.isArray(a.line)&&a.line.length===9&&Number.isInteger(a.i)&&a.i>=0&&a.i<8&&finite(a.d))
 const line=a.line.map(row=>{
  ok(Array.isArray(row)&&row.length>=3&&row.length<=4&&row.every(finite))
  return row
 })
 return {off:!!a.off,i:a.i,d:a.d,line}
}
function snapshot(s){
 const ship=s.boats.find(v=>v.atlas),group=groups[s.mode]
 const tree=s.tree
 const data={
  version,mode:s.mode,area:s.area,vehicle:group?s[group].indexOf(s.vehicle):null,
  whale:s.mode==='whale'?s.vehicle?.id||'garden':null,
  player:{...numbers(s,player,true),...flags(s,'cruise portrait swimming surfaced canDive underwater diveReady manualDepth')},
  landing:tree?numbers(tree.floor,'x y z'):null,
  perch:tree?.mode==='perch'?{id:tree.to.id,angle:tree.angle,camera:tree.camera}:null,
  pin:point(s.pin),dockPin:!!s.pin&&s.pin===s.dockPin,
  earth:s.mode==='orbit'?{...numbers(s.earth,pose),pin:point(s.earth.pin),fromRocket:!!s.earth.fromRocket}:null,
  places:[...s.places],friends:[...s.friends],basket:numbers(s.basket,fruit),
  builds:s.builds.map(b=>({...numbers(b,pose),kind:b.kind})),
  rides:s.rides.map(v=>({kind:v.kind,...numbers(v,rig,true),
   ...flags(v,'wading floating airborne gravel recycling'),stock:v.stock?.slice(),
   train:v.kind==='train'?{direction:v.direction,remaining:v.remaining,destination:v.destination,cab:!!v.cab}:undefined,
   job:v.job,auto:ramp(v.auto)})),
  boats:s.boats.map(v=>[v.kind,v.x,v.z,v.yaw,v.route?.a??null]),
  ship:{port:ship.port,docked:ship.docked,truck:s.rides.indexOf(ship.truck),deck:ship.deck.map(stock),docking:passage(ship.docking)},
  cranes:s.cranes.map(c=>crane(c,s)),
  herds:s.herds.map(a=>[a.kind,a.x,a.y,a.z,a.yaw,a.homeX,a.homeZ,a.floor,a.wet,a.cycle])
 }
 ok(!group||data.vehicle>=0)
 return data
}
function read(){
 const raw=localStorage.getItem(key)
 if(!raw||raw.length>500000)return null
 const data=JSON.parse(raw)
 if(data?.version!==version||!modes.includes(data.mode)||!data.player)return null
 numbers(data.player,pose+' t elapsed travel')
 if(!['rides','boats','herds','cranes','places','friends','builds'].every(k=>Array.isArray(data[k])))return null
 return data
}
export function hasProgress(){try{return !!read()}catch{return false}}
export function clearProgress(){try{localStorage.removeItem(key);return true}catch{return false}}
export function saveProgress(game){
 try{
  const s=game.s
  if(s.phase!=='flight'||!s.area||!modes.includes(s.mode))return false
  const json=JSON.stringify(snapshot(s))
  if(json.length>500000)return false
  localStorage.setItem(key,json)
  return true
 }catch{return false}
}
const color=n=>Number.isInteger(n)&&n>0&&n<=0xffffff
function stack(arr,max){
 ok(Array.isArray(arr)&&arr.length<=max&&arr.every(color))
 return arr
}
function indexed(list,i){
 ok(Number.isInteger(i)&&list[i])
 return list[i]
}
// Validate and stage the complete update before touching live objects. A bad
// save or a changed world layout can then fall back to the ordinary map pin.
function prepare(s,data){
 for(const k of Object.values(groups))ok(data[k].length===s[k].length)
 const m=data.mode,p=data.player,group=groups[m]
 const vehicle=group?indexed(s[group],data.vehicle):m==='whale'?{
  id:label(data.whale),name:'Whale',...numbers(p,pose)
 }:null
 const pin=point(data.pin)
 const world={
  ...numbers(p,player,true),...flags(p,'cruise portrait swimming surfaced canDive underwater diveReady manualDepth'),
  mode:m,area:label(data.area),vehicle,pin,dockPin:data.dockPin?pin:null,
  places:new Set(data.places.map(label)),friends:new Set(data.friends.map(label)),basket:numbers(data.basket,fruit),
  earth:m==='orbit'?{...numbers(data.earth,pose),pin:point(data.earth.pin),fromRocket:!!data.earth.fromRocket}:null,
  builds:data.builds.map(b=>{ok(['tree','home','block','bridge'].includes(b.kind));return {...numbers(b,pose),kind:b.kind}}),
  near:[],forest:[],tufts:[],forage:[],tree:null,until:0,note:''
 }
 ok(world.builds.length<=200&&Math.abs(world.x)<=32001&&Math.abs(world.z)<=32001&&Math.abs(world.y)<5000)
 const ship=s.boats.find(v=>v.atlas),b=data.ship,port=indexed(terminals,b.port)
 const carried=b.truck<0?null:indexed(s.rides,b.truck)
 ok(!carried||carried.truck===true)
 const load=passage(b.docking)
 ok(b.deck.length===ship.deck.length&&(!load||!b.docked&&load.port===b.port))
 const updates=[]
 const put=(obj,patch)=>updates.push([obj,patch])
 for(const [i,t] of ship.deck.entries())put(t,{stock:stack(b.deck[i],3),z:port.z+t.dz})
 for(const [i,v] of s.boats.entries()){
  const [kind,x,z,yaw,a]=data.boats[i]
  ok(kind===v.kind&&[x,z,yaw].every(finite))
  if(a!==null)ok(finite(a)&&v.route)
  put(v,{x,z,yaw,route:a===null?null:{...v.route,a},speed:0,turn:0,swipe:0,slip:0,helmRate:0})
 }
 let boarding=null
 const stacks=[]
 for(const [i,v] of s.rides.entries()){
  const r=data.rides[i]
  ok(r.kind===v.kind)
  const patch={...numbers(r,pose),...numbers(r,rig,true),speed:0,turn:0,swipe:0}
  if(v.truck===true){
   indexed(terminals,r.home)
   stacks[i]=stack(r.stock,1)
   const auto=ramp(r.auto)
   if(auto){
    ok(!boarding&&!carried&&b.docked)
    boarding=v;auto.p=port
   }
   Object.assign(patch,{...flags(r,'wading floating airborne gravel recycling'),stock:stacks[i],
    auto,aboard:v===carried,loading:false,job:['lights','garbage','dump','refill'].includes(r.job)?r.job:null,bounce:0})
  }else if(v.kind==='train'){
   const route=r.train
   patch.direction=route?.direction===-1?-1:1;patch.cab=!!route?.cab
   patch.arrived=false;patch.destination=null;patch.remaining=0
   if(route){
    ok(finite(r.distance))
    if(route.destination!=null){
     ok(Number.isInteger(route.destination)&&route.destination>=0&&route.destination<=stations.length)
     ok(finite(route.remaining)&&route.remaining>=0&&route.remaining<=loop)
     patch.destination=route.destination;patch.remaining=route.remaining
    }
   }
   // Old city-only checkpoints resume at Central. Never trust stored wheels.
   placeTrain(patch,route?r.distance:undefined)
  }
  put(v,patch)
 }
 put(ship,{port:b.port,docked:!!b.docked,docking:load,truck:carried,rampTruck:boarding})
 // Relink source, target and spreader to the one authoritative cargo array.
 // Phase 2 means a transfer already happened, so it must not be replayed.
 for(const [i,c] of s.cranes.entries()){
  const q=data.cranes[i],a=q.auto
  ok(q.slots.length===c.slots.length&&(q.held===null||color(q.held)))
  for(const [j,t] of c.slots.entries())put(t,{stock:stack(q.slots[j],6)})
  const truck=q.truck<0?null:indexed(s.rides,q.truck)
  if(truck){
   ok(truck.truck===true&&truck!==carried&&truck!==boarding&&c.ship)
   put(truck,{loading:true})
  }
  const bay=ref=>{
   if(ref===null)return null
   if(ref==='truck'){
    ok(truck)
    return {x:1306,z:c.z+22.5,yaw:Math.atan2(2,-22.5),r:Math.hypot(2,22.5),truck:true,stock:stacks[q.truck]}
   }
   return indexed(c.all||c.slots,ref)
  }
  const auto=a?{p:bay(a.p),phase:a.phase,next:bay(a.next),drop:!!a.drop,park:!!a.park}:null
  if(auto)ok(auto.p&&[0,1,2].includes(auto.phase))
  put(c,{...numbers(q,arm),held:q.held,manual:!!q.manual,source:bay(q.source),workingTruck:truck,auto,
   settling:!!auto,turn:0,slide:0,winch:0,swingX:0,swingZ:0,velX:0,velZ:0,spin:0,twist:0,latch:0})
 }
 for(const [i,v] of s.herds.entries()){
  const row=data.herds[i]
  ok(row.length===10&&row[0]===v.kind&&row.every(finite))
  const [,x,y,z,yaw,homeX,homeZ,floor,wet,cycle]=row
  put(v,{x,y,z,yaw,homeX,homeZ,floor,wet,cycle,lastYaw:yaw,parked:v===vehicle,
   treeMode:null,speed:0,turn:0,detour:0,jumpVelocity:0,jumpHeight:0,jumpWeight:0})
 }
 if(data.landing){
  ok(m==='zenji'||m==='animal'&&vehicle.kind===11)
  const floor=numbers(data.landing,'x y z')
  Object.assign(world,floor)
  if(vehicle)put(vehicle,{...floor,floor:floor.y})
  if(data.perch){label(data.perch.id);numbers(data.perch,'angle camera')}
 }
 return {updates,world,ship}
}
export function restoreProgress(game){
 try{
  const data=read(),s=game.s
  if(!data||s.phase!=='flight')return false
  const {updates,world,ship}=prepare(s,data)
  game.resetInput()
  for(const [object,patch] of updates)Object.assign(object,patch)
  Object.assign(s,world)
  // A pre-upgrade save could now be in a newly sculpted ledge.
  if(s.x>280&&s.x<2500&&s.z< -1250&&s.z> -3600&&['carpet','drone','jet','dragon','eagle'].includes(s.mode))game.clearLanding()
  carryTruck(ship)
  // A swing interrupted by navigation resumes at the safe landing. A seated
  // rider returns to the real branch if it still exists in this world.
  if(data.landing&&data.perch){
   game.canopy.scan()
   const to=s.forest.find(t=>t.id===data.perch.id)
   if(to){
    const {angle,camera}=data.perch
    s.tree={to,angle,camera,mode:'perch',u:0,duration:1,floor:data.landing,end:data.landing}
    if(s.vehicle)s.vehicle.treeMode='perch'
   }
  }
  if(!['rocket','pad','orbit'].includes(s.mode))game.update(0)
  return true
 }catch{return false}
}
