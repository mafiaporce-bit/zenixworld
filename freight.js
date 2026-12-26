import * as T from './three.js'
import {terminals,terminalAt,rampZ} from './freightRoad.js'
import {createTruck,driveTruck,truckLabel,truckAction,settleTruck} from './trucks.js'
import {connectBerth,transferCargo,transferTruck,stackHere,aboard,target,stackLimit,docked} from './dock.js'
import {dockShip,undockShip,canDock,sailTo,cancelSail} from './boats.js'
const {PI,hypot,abs,min,max,sin,cos,atan2}=Math,west=PI/2,stop=1304.63
const pose=new T.Matrix4(),rotation=new T.Euler(),onDeck=new T.Matrix4().makeRotationY(west).setPosition(0,5.65,rampZ)
export function carryTruck(b,render=false){
 const v=b.truck
 if(!v)return
 const floating=render&&b.floatY!=null
 pose.makeRotationFromEuler(rotation.set(floating?b.floatPitch:0,b.yaw,floating?b.floatRoll:0,'YXZ')).setPosition(b.x,floating?b.floatY:b.y,b.z).multiply(onDeck)
 rotation.setFromRotationMatrix(pose,'YXZ')
 v.x=pose.elements[12];v.y=pose.elements[13];v.z=pose.elements[14]
 v.pitch=rotation.x;v.yaw=rotation.y;v.bank=rotation.z;v.speed=0
}
const station=(v,p)=>hypot(v.x-stop,v.z-p.lane)
const bayNames=['Harbor','Sunbird']
export function createFreight(s,take,tell,cue){
 const ship=s.boats.find(b=>b.atlas),fleet=[]
 const crane=p=>s.cranes[p.loader]
 for(const p of terminals){
  connectBerth(crane(p),ship,terminals[0].berth)
  fleet.push(createTruck('flatbed',stop,1,p.lane,west,p.id),
   createTruck('dump',1273,1,p.lane+7.2,west,p.id),createTruck('garbage',1298,1,p.lane+7.2,west,p.id))
 }
 s.rides.push(...fleet)
 const nearPort=()=>s.mode==='crane'?terminals[s.vehicle.port]:terminalAt(s.z)
 const landed=p=>ship.docked&&ship.port===p.id
 const locked=c=>!!(c.auto||c.workingTruck||ship.rampTruck&&ship.port===c.port)
 const busy=v=>v.loading||v.auto
 const available=(p,kind)=>fleet.filter(v=>!v.aboard&&!busy(v)&&(!kind||v.kind===kind)&&terminalAt(v.z)===p)
 function chooseTruck(kind){
  const p=nearPort()
  const order=v=>v.aboard&&ship===s.vehicle?-5000:busy(v)?2000:
   hypot(v.x-s.x,v.z-s.z)+(terminalAt(v.z)===p?0:220)-(v.stock.length?64:0)
  const v=fleet.filter(v=>v.kind===kind&&v!==s.vehicle).sort((a,b)=>order(a)-order(b))[0]
  take('ride',v)
 }
 function parkOthers(v,p){
  for(const u of available(p))if(u!==v&&!u.wading&&!u.airborne&&u.x<1336&&(abs(u.z-p.lane)<5.1&&u.x>1291||abs(u.z-p.z)<24&&u.x>1322)){
   const x=[1256,1273,1298,1312,1324,1285.5,1245].find(x=>fleet.every(w=>w===u||abs(x-w.x)>10.5||abs(w.z-p.lane-7.2)>3.7))
   if(x==null)return false
   settleTruck(u)
   Object.assign(u,{x,z:p.lane+7.2,y:1,yaw:west,bank:0,pitch:0,speed:0,turn:0,job:null})
  }
  return true
 }
 function lineUp(v,p){
  if(!parkOthers(v,p))return false
  settleTruck(v)
  Object.assign(v,{x:stop,z:p.lane,y:1,yaw:west,speed:0,swipe:0,turn:0,bank:0,pitch:0,impact:0,job:null,home:p.id})
  return true
 }
 function exchange(){
  const p=nearPort(),c=crane(p)
  if(locked(c))return tell('Wait for the crane')
  const current=s.vehicle?.truck===true?s.vehicle:null
  const v=current||available(p).sort((a,b)=>(a.stock.length-b.stock.length)*250+station(a,p)-station(b,p))[0]
  if(!v||v.aboard||busy(v))return tell('Choose a truck on land')
  if(!current&&v.stock.length)return take('ride',v)
  if(!lineUp(v,p))return tell('Clear the truck bay')
  const status=transferTruck(c,v)
  if(v.loading&&s.vehicle!==c)take('crane',c)
  tell(status);cue('button')
 }
 // The same lane on each quay also runs in reverse for disembarking.
 function ramp(v,off=false){
  const p=off?terminals[ship.port]:nearPort(),c=crane(p)
  if(!v||busy(v)||ship.rampTruck||locked(c))return tell('Wait for the ramp')
  if(!landed(p))return tell('Dock Atlas here first')
  if(!off&&ship.truck)return tell('Drive the other truck off first')
  if(!(off?parkOthers(v,p):lineUp(v,p)))return tell('Clear the truck bay')
  const end=p.z+rampZ
  const line=[[stop,p.lane,west],[1325.5,p.lane,west],[1328.7,p.lane-1.7,2.36],[1329.65,p.lane-4.8,PI],
   [1329.65,end+4.1,PI],[1329.75,end+1.4,2.53],[1331.6,end,west],[1335,end,west,1.65],[1340.5,end,west,1.65]]
  if(off){line.reverse();ship.truck=null;v.aboard=false}
  settleTruck(v)
  v.auto={off,p,line,i:0,d:0};ship.rampTruck=v;v.home=p.id
  if(s.vehicle!==v)take('ride',v)
  tell(off?'Driving ashore':'Boarding Atlas')
 }
 function animate(v,dt){
  const a=v.auto
  const [x,z,angle,y=1]=a.line[a.i],[xx,zz,theta,yy=1]=a.line[a.i+1]
  const length=hypot(xx-x,zz-z)
  const u=min(1,(a.d+=dt*(length>10?12:5))/length)
  v.x=x+(xx-x)*u;v.z=z+(zz-z)*u;v.y=y+(yy-y)*u
  v.yaw=angle+(theta-angle)*u;v.pitch=atan2(yy-y,length)*(a.off?1:-1)*sin(PI*u)
  // Sample both axles so each end of the chassis follows the hinged ramp.
  if(v.x>1328.2&&v.z<a.p.z+rampZ+4.3){
   const deck=x=>1+.65*min(1,max(0,(x-1331.6)/3.4))
   const front=deck(v.x-3.37*sin(v.yaw)),rear=deck(v.x+3.37*sin(v.yaw))
   v.y=(front+rear)/2;v.pitch=atan2(front-rear,6.74)
  }
  v.spin+=dt*(a.off?12:-12);v.speed=(a.off?1:-1)*(length>10?12:5)
  if(u<1)return
  a.d=0;if(++a.i<a.line.length-1)return
  v.auto=null;ship.rampTruck=null;v.speed=0;v.pitch=0
  if(!a.off){
   ship.truck=v;v.aboard=true;carryTruck(ship)
   if(s.vehicle===v){take('boat',ship);tell(v.name+' aboard')}
  }else if(s.vehicle===v)tell('Drive ahead to the island')
 }
 function tickTrucks(dt,clock,input){
  const v=s.vehicle
  for(const u of fleet){
   if(u.aboard||busy(u))continue
   if(u===v)driveTruck(u,dt,input,s)
   else if(u.airborne||u.wading)driveTruck(u,dt,{},s)
   else{u.speed=u.turn=u.swipe=u.impact=0;u.braking=true}
  }
  carryTruck(ship)
  if(ship.rampTruck)animate(ship.rampTruck,min(clock,.25)*(input.boost?1.8:1))
  for(const c of s.cranes)if(c.workingTruck&&!c.auto){
   const u=c.workingTruck
   c.workingTruck=null;u.loading=false
   if(s.vehicle===c||s.vehicle===u){
    if(s.vehicle===c)take('ride',u)
    tell(u.stock.length?'Cargo secured · Ready to drive':'Truck unloaded')
   }
  }
 }
 function shipLabel(){
  if(ship.rampTruck)return 'Ramp in use'
  if(ship.docking)return ship.docking.blocked?'Channel blocked':ship.docking.sailing?'Take wheel':ship.docking.out?'Undocking…':'Docking…'
  if(ship.docked)return ship.truck?'Drive off':'Use crane'
  return canDock(ship)?'Dock ship':'Find dock'
 }
 function ready(p){
  const c=crane(p)
  if(ship.rampTruck||c.auto||c.workingTruck){tell('Wait for loading to finish');return false}
  if(c.radius>23&&c.hook-(c.held?2.72:0)<16){tell('Raise the hook before sailing');return false}
  return true
 }
 function depart(to){
  if(ship.docking)return tell(shipLabel())
  const p=terminals[ship.port]
  if(ship.docked&&!ready(p)||to!=null&&!ready(terminals[to]))return
  const message=to==null?undockShip(s.boats,ship,s.builds):sailTo(s.boats,ship,s.builds,to)
  if(ship.docking){
   crane(p).settling=true
   if(s.vehicle!==ship)take('boat',ship)
  }
  tell(message)
 }
 function dock(forCrane=false){
  if(ship.docking)return tell(ship.docking.sailing?cancelSail(ship):shipLabel())
  if(ship.rampTruck)return tell('Wait for the truck')
  const p=forCrane?nearPort():ship.docked?terminals[ship.port]:terminalAt(ship.z)
  const c=crane(p)
  if(landed(p)){
   if(!forCrane&&ship.truck)return ramp(ship.truck,true)
   if(s.vehicle!==c)return take('crane',c)
   tell(transferCargo(c));cue('button');return
  }
  if(!ready(p))return
  if(canDock(ship,p.id)){
   if(s.mode==='crane'&&s.vehicle!==c)take('crane',c)
   tell(dockShip(s.boats,ship,s.builds,p.id));cue('button')
  }else if(forCrane)depart(p.id)
  else{
   s.pin={...p.channel,name:p.name};s.dockPin=s.pin
   tell('Follow the pin to '+p.name)
  }
 }
 function truckMain(){
  const v=s.vehicle
  if(busy(v))return
  if(v.aboard)return ship.docked?ramp(v,true):take('boat',ship)
  tell(truckAction(v,s.t,s));cue('button')
 }
 function truckText(v){
  return v.auto?v.auto.off?'Driving off…':'Boarding…':v.loading?'Crane busy':v.aboard?ship.docked?'Drive off':'Pilot ship':truckLabel(v,s.t)
 }
 function harbor(){
  const v=s.vehicle,isCrane=s.mode==='crane',truck=v?.truck===true
  if(!isCrane&&!truck&&v!==ship)return
  const p=nearPort(),c=crane(p),here=landed(p)
  const n=aboard(ship),bay=isCrane?target(v):null
  const wait=!!(ship.rampTruck||ship.docking&&!ship.docking.sailing)
  const place=here||ship===v
  const status=n+' aboard'+(ship.truck?' + truck':'')
  const dest=1-ship.port
  const action=ship.docking?'Arriving…':here?v===c?'Load ship':'Crane 0'+(p.loader+1):canDock(ship,p.id)?'Dock ship':'Call ship'
  return {action,loading:truck?!!busy(v):isCrane?!!(v.auto||ship.rampTruck||ship.docking):wait,
   stack:isCrane&&(bay?.ship||v.radius>24?'To yard':v.held?'Put back':'Stack here'),
   unload:v===c&&here,canUnload:!!(v.held?v.source?.ship:n),
   truck:isCrane&&v===c?'To truck':truck&&!v.aboard?v.stock.length?'Unload truck':'Load truck':'',
   board:truck&&!v.aboard&&here&&!ship.truck,call:truck&&!v.aboard&&!here&&!ship.docking,
   crane:ship===v&&ship.docked&&!!ship.truck,
   sail:place&&ship.docked&&!truck,cross:!truck&&place&&!ship.docking?'To '+bayNames[dest]:'',
   sailing:ship.docking?.sailing,lock:locked(c)||!!(ship.docking&&ship.port===p.id&&!ship.docking.sailing),
   info:truck?v.aboard?'On Atlas':v.airborne?'In the air':v.floating?'Floating':v.wading?'Shallows':v.stock.length?'1 container':Math.round(abs(v.speed)*3.6)+' km/h':isCrane&&!docked(v)?(bay?bay.stock.length+' / '+stackLimit(bay)+' high':v.moves+' moved'):ship.docking?ship.docking.blocked||(ship.docking.sailing?bayNames[ship.port]+' · '+Math.round(abs(ship.z-terminals[ship.port].z))+' m':shipLabel()):status}
 }
 function freightKey(k){
  const c=s.mode==='crane',v=s.vehicle,truck=v?.truck===true
  if(!c&&!truck&&v!==ship)return false
  const h=harbor()
  if(k==='KeyT'&&(c||h.call||h.crane)&&!h.lock&&!h.loading)dock(true)
  else if(k==='KeyU'&&h.sail)depart()
  else if(k==='KeyI'&&h.cross)depart(1-ship.port)
  else if(k==='KeyY'&&h.unload&&!h.lock){tell(transferCargo(v,true));cue('button')}
  else if(k==='KeyK'&&c&&!v.auto){tell(stackHere(v));cue('button')}
  else if(k==='KeyH'&&h.truck)exchange()
  else if(k==='KeyB'&&h.board)ramp(v)
  else return false
  return true
 }
 return {ship,dock,shipLabel,truckMain,truckText,tickTrucks,freightKey,harbor,chooseTruck}
}
