// Tree positions are the actual orchard, planted palms and urban trees used
// by rendering and collision. A picked fruit regrows on its own tree.
import {grow,stride,palmBend} from './orchard.js'
import {cityTrees,obstacle,platform} from './field.js'
import {animalGround} from './herds.js'
import {ground,sea,coast} from './geography.js'
import {bridgeAt} from './bridges.js'
const {sin,cos,PI,min,max,abs,hypot,atan2,floor}=Math
const clamp=x=>min(1,max(0,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const mix=(x,y,k)=>x+(y-x)*k,turn=(x,y,k)=>x+atan2(sin(y-x),cos(y-x))*k
const bends=[1,2,3].map(palmBend)
const tiles=new Map()
const graze=new Set([0,1,3,4,5,7,9,10]),browse=new Set([1,5,9,10])
const hash=(i,j)=>{const n=sin(i*12.9898+j*78.233)*43758.545;return n-floor(n)}
const kinds={coconut:'🥥',banana:'🍌',mango:'🥭',leaves:'🍃',grass:'🌱'}
const at=(a,b)=>hypot(a.x-b.x,a.z-b.z)
export function stemAt(t,q){
 const {x,z,a,s,h,bend,planted}=t
 const u=clamp(q/h),w=sin(PI*u)
 const p=planted?1.38*u*u:bend?s*(bend.lean*u+bend.bow*w):0
 const v=planted?-.33*w:bend?s*bend.curve*w:0
 return {x:x+p*cos(a)-v*sin(a),y:t.y+q,z:z+v*cos(a)+p*sin(a)}
}
function profile(o){
 const {x,y,z,kind,tall=1,s=1,tint=.3,planted}=o
 const palm=kind===0,bend=palm&&!planted?bends[min(2,floor(tint*3))]:null
 const h=planted?8:(palm?10.65:6.45)*s*tall
 const k=hash(x,z)
 const t={id:'t'+x.toFixed(2)+'/'+z.toFixed(2),x,y,z,h,s,a:o.a||0,planted,bend,palm,
    fruit:palm?'coconut':k<.6||abs(x-1023.52)<.12?'banana':'mango'}
 const r=palm?.46*s:1.34*s
 t.level=palm?h*.92:h*.68
 t.crown=stemAt(t,t.level)
 t.ledge=max(1.6,(palm?.8:1.62)*s)
 t.cluster={x:t.crown.x+r*cos(t.a+.85),y:t.crown.y+(palm?-.03:.51),z:t.crown.z+r*sin(t.a+.85)}
 return t
}
function patch(i,j){
 const id=i+'/'+j
 if(!tiles.has(id)){
  if(tiles.size>54)tiles.delete(tiles.keys().next().value)
  tiles.set(id,grow(i,j).filter(o=>o.kind<2&&o.s*o.tall>.435).map(profile))
 }
 return tiles.get(id)
}
export const grove={name:'Monkey Grove',x:1018,z:438,y:8,yaw:0}
export function createCanopy(s,tell,cue){
 const picked=new Map(),feed=new Map()
 let meals=[],trip=null
 let sx=Infinity,sz=Infinity,lastBuild=-1,lastCount=-1
 s.basket={grass:0,leaves:0,coconut:0,banana:0,mango:0}
 s.tree=null;s.forage=[];s.actionFood=null;s.forest=[];s.tufts=[]
 const actor=()=>s.mode==='animal'?s.vehicle:s
 const monkey=()=>s.mode==='animal'&&s.vehicle.kind===11
 const able=()=>s.mode==='zenji'||monkey()
 const foot=(x,z)=>max(animalGround(x,z),sea-.92)
 function refresh(){
  const {x,z}=s
  if(hypot(x-sx,z-sz)<4&&lastBuild===s.builds.length&&lastCount===s.forest.length)return
  sx=x;sz=z;lastBuild=s.builds.length
  const trees=[]
  for(let i=floor((x-64)/stride);i<=floor((x+64)/stride);i++)
  for(let j=floor((z-64)/stride);j<=floor((z+64)/stride);j++){
   for(const t of patch(i,j))if(at(t,s)<49)trees.push(t)
  }
  for(const t of cityTrees(x,z,49))if(at(t,s)<49)trees.push(profile(t))
  for(const b of s.builds)if(b.kind==='tree'&&at(b,s)<49)trees.push(profile({...b,a:-b.yaw,kind:0,planted:true}))
  trees.sort((a,b)=>at(a,s)-at(b,s))
  s.forest=trees.slice(0,92);lastCount=s.forest.length
  const tufts=[]
  for(let i=floor(x/3)-5;i<=floor(x/3)+5;i++)for(let j=floor(z/3)-5;j<=floor(z/3)+5;j++){
   if(hash(i+7,j)>.78)continue
   const u=(i+.15+.7*hash(i,j))*3,v=(j+.18+.66*hash(j,i))*3
   if(max(abs(u),abs(v))<850||coast(u,v)<2.5||bridgeAt(u,v,.5))continue
   const y=animalGround(u,v)
   if(y<sea+.23||abs(u+7550)<840&&abs(v+2400)<750&&y>51||platform(u,v,y+2)>y+.15||obstacle(u,v,y+.18,y+.6,.28,true))continue
   tufts.push({x:u,y,z:v,id:'g'+i+'/'+j,scale:.76+hash(i,j)*.43})
  }
  s.tufts=tufts
  for(const m of [picked,feed])if(m.size>80)for(const [key,expires] of m)if(expires<=s.t)m.delete(key)
 }
 function reset(){
  trip=null;meals=[]
  if(s.tree&&s.mode==='animal'){
   const a=s.vehicle
   a.treeMode=null
   if(s.tree.floor)Object.assign(a,s.tree.floor)
   a.y=a.floor=foot(a.x,a.z);a.homeX=a.x;a.homeZ=a.z;a.lastYaw=a.yaw
  }
  s.tree=null;s.actionFood=null;s.forage=[];s.trySwing=null
 }
 const score=(o,yaw=s.yaw)=>{const d=at(o,s);return d+.67*(d+(o.x-s.x)*sin(yaw)+(o.z-s.z)*cos(yaw))}
 const choose=(name,icon,obj,action,h=0)=>({kind:'nature',obj,name,icon,action,dist:at(s,obj),y:obj.y+h})
 function scan(){
  s.forage=[];s.trySwing=null;meals=[]
  const footPlay=s.mode==='animal'||s.mode==='zenji'
  s.orchardVisible=!s.underwater&&s.dip==null&&!s.swimming&&(footPlay||
   (s.mode==='drone'||s.mode==='ride')&&s.y-ground(s.x,s.z)<26&&coast(s.x,s.z)>-38)
  if(!s.orchardVisible)return
  refresh()
  const tree=s.tree,k=s.vehicle?.kind
  for(const t of s.forest)t.ripe=(picked.get(t.id)||0)<=s.t
  if(tree)tree.to.ripe=(picked.get(tree.to.id)||0)<=s.t
  if(!footPlay||s.vehicle?.wet>.15)return
  for(const p of s.tufts)p.fresh=(feed.get(p.id)||0)<=s.t
  if(tree){
   if(tree.mode!=='perch')return
   const origin=tree.to
   const list=s.forest.filter(t=>t.id!==origin.id&&at(t.crown,origin.crown)>2.1&&at(t.crown,origin.crown)<27&&abs(t.crown.y-origin.crown.y)<10)
   const can=t=>at(t.crown,origin.crown)<=(monkey()?16.5:13)&&abs(t.crown.y-origin.crown.y)<6
   list.sort((a,b)=>Number(can(b))-Number(can(a))||score(a,tree.camera)-score(b,tree.camera))
   for(const t of list.slice(0,6)){
    const q=choose(can(t)?'Swing':'Too far',can(t)?'🌿':'↘',t,'swing',t.level)
    q.reachable=can(t);q.focus=t.crown
    s.forage.push(q)
   }
   s.trySwing=s.forage[0]
   return
  }
  const nearby=s.forest.filter(t=>at(t,s)<(able()?13:8.3)&&abs(t.y-s.y)<4.2).sort((a,b)=>score(a)-score(b))
  // Tree travel keeps its physical tap targets. Food is offered once per
  // action in the fixed controls, never projected into the world.
  if(able())for(const t of nearby.slice(0,5)){
   s.forage.push(choose('Climb','🌴',t,'climb',min(2.7,t.level*.64)))
  }
  if(browse.has(k)&&nearby.length)meals.push(choose('Eat leaves','🍃',nearby[0],'leaves'))
  if(s.mode==='zenji'||graze.has(k)){
   const nearest=s.tufts.filter(p=>p.fresh&&at(p,s)<13&&abs(p.y-s.y)<2.8).sort((a,b)=>at(a,s)-at(b,s))[0]
   if(trip||nearest)meals.push(choose(trip?'Stop walking':s.mode==='zenji'?'Pull grass':'Eat grass',trip?'✕':'🌱',trip?.obj||nearest,trip?'cancel':'grass',.29))
  }
  if(able()||graze.has(k)){
   const fruit=s.forest.filter(t=>t.ripe&&at(t,s)<9&&abs(t.y-s.y)<4.2)
    .sort((a,b)=>at(a,s)-at(b,s))[0]
   if(fruit)meals.push(choose(fruit.fruit==='coconut'?'Get coconut':'Eat '+fruit.fruit,kinds[fruit.fruit],fruit,'fruit'))
  }
 }
 // Approach the closest fresh tuft using ordinary movement and collision.
 // Keep one plant until arrival. A new steering gesture always takes over.
 function guide(input){
  if(!trip)return
  const v=actor()
  if(s.tree||!s.orchardVisible||s.swimming||s.dip!=null||v.wet>.15||v.jumpHeight>0||
    input.f||input.r||input.turn||input.boost||s.mode==='zenji'&&s.vy>0||s.t>trip.until){
   trip=null;return
  }
  const animal=v!==s,p=trip.obj,dist=at(v,p)
  const yaw=atan2(v.x-p.x,v.z-p.z),a=atan2(sin(yaw-v.yaw),cos(yaw-v.yaw))
  const reach=animal?max(.65,(-v.profile[0][0]+v.profile[0][1]*.42)):.56
  const gap=dist-reach
  if((!animal&&gap<.18||animal&&abs(gap)<.22&&abs(a)<.16)){
   v.speed=0
   if(!animal)s.vx=s.vz=0
   trip=null;consume(p,'grass');return
  }
  if(abs(gap)<trip.best-.03||animal&&abs(a)<trip.turn-.03){
   trip.best=min(abs(gap),trip.best);trip.turn=min(abs(a),trip.turn);trip.progress=s.t
  }else if(s.t-trip.progress>1.15){
   // A herd or trunk can close a route after a tap. Try another patch
   // without passing through the obstacle, then give the controls back.
   const detour=g=>abs(at(g,v)-reach)+1.65*abs(turn(0,atan2(v.x-g.x,v.z-g.z)-v.yaw,1))
   const q=s.tufts.filter(g=>g.fresh&&!trip.skip.has(g.id)&&at(g,v)<12&&abs(g.y-v.y)<2.7)
    .sort((b,c)=>detour(b)-detour(c))[0]
   if(q&&trip.skip.size<4){
    trip.skip.add(q.id);trip.obj=q;trip.turn=trip.best=Infinity;trip.progress=s.t
   }else trip=null
   return
  }
  if(animal){
   input.r=max(-1,min(1,-a*2.1))
   // Reverse a short distance for a tuft directly under the belly.
   const rate=gap<0?-clamp(-gap*5.3/v.pace):clamp(gap*2.65/v.pace)
   input.f=clamp((.87-abs(a))*2)*rate
  }else{
   const f=min(.91,.17+gap*.79)
   input.f=f*cos(a);input.r=-f*sin(a)
  }
 }
 function consume(o,type){
  if(s.t<(s.actionFood?.start??-2)+.38)return
  const v=actor(),fruit=type!=='grass'&&type!=='leaves'
  if(fruit){if(!o.ripe)return;picked.set(o.id,s.t+25);o.ripe=false}
  if(type==='grass'){if(!o.fresh)return;feed.set(o.id,s.t+15);o.fresh=false}
  s.basket[type]++
  const animal=v!==s
  if(!s.tree&&!fruit){
   const yaw=atan2(s.x-o.x,s.z-o.z)
   if(animal){v.yaw=yaw;v.lastYaw=yaw;v.turn=v.speed=0;s.yaw=yaw}
   else s.facing=yaw
  }
  if(animal){v.eatTime=s.t;v.eatType=fruit?'fruit':type}
  s.actionFood={type,start:s.t,until:s.t+1.24,icon:kinds[type],origin:fruit?o.cluster:type==='leaves'?o.crown:o}
  cue('pick');tell(kinds[type]+'  '+(type==='coconut'?'Got ':animal||fruit?'Ate ':'Picked ')+type+'  ·  '+s.basket[type])
 }
 const face=(x,z,t)=>atan2(x-t.x,z-t.z)
 function setPose(p,yaw){
  const a=actor()
  Object.assign(a,p,{yaw,speed:0})
  if(a!==s){a.treeMode=s.tree.mode;a.jumpHeight=a.jumpVelocity=a.turn=0}
  else s.facing=yaw
  s.vy=s.vx=s.vz=0
 }
 function base(t,a){return {x:t.x+sin(a)*max(t.s*.55+(monkey()?1.13:.52),.85),z:t.z+cos(a)*max(t.s*.55+(monkey()?1.13:.52),.85)}}
 function landing(t,angle){
  for(const radius of [1.7,2.8,4.2,5.8])for(let i=0;i<12;i++){
   const a=angle+i*2.39996,x=t.x+sin(a)*(t.s*.5+radius),z=t.z+cos(a)*(t.s*.5+radius)
   const y=foot(x,z)
   if(y>sea+.02&&!obstacle(x,z,y+.17,y+1.45,monkey()?.64:.34,true)&&!s.herds.some(v=>v!==s.vehicle&&hypot(x-v.x,z-v.z)<(v.reach||1.1)+.62))return {x,y,z}
  }
  const p=base(t,angle);p.y=foot(p.x,p.z);return p
 }
 function climb(t){
  if(!able()||s.tree||s.dip!=null||at(s,t)>14)return
  const angle=face(s.x,s.z,t),p=base(t,angle),floor=landing(t,angle)
  s.tree={mode:'approach',to:t,angle,floor,u:0,camera:angle+.81,start:{x:s.x,y:s.y,z:s.z},end:{...p,y:foot(p.x,p.z)},duration:max(.27,at(s,p)/7)}
  s.orbit=0;s.portrait=false;s.look=s.swivel=0
  setPose(s.tree.start,angle);cue('leap')
 }
 function launch(q){
  const r=s.tree
  if(!r||r.mode!=='perch')return
  if(!q||!q.reachable)return release(true,q?.obj)
  const t=q.obj,d=at(r.to.crown,t.crown),angle=face(s.x,s.z,t.crown)
  const dest=stemAt(t,t.level)
  const next={x:dest.x+sin(angle)*t.ledge,y:dest.y-.25,z:dest.z+cos(angle)*t.ledge}
  const start={x:s.x,y:s.y,z:s.z}
  const grip=monkey()?max(1.54,s.vehicle.scale*1.61):1.39
  const anchor={x:(start.x+next.x)*.5,z:(start.z+next.z)*.5,y:max(start.y,next.y)+grip+max(2.1,.4*d)}
  Object.assign(r,{mode:'swing',from:r.to,to:t,angle,floor:landing(t,angle),u:0,start,end:next,anchor,grip,duration:.83+d*.054,
   startCam:r.camera,endCam:angle+1.07,dip:min(3.8,d*.27,max(0,min(start.y,next.y)-max(foot(start.x,start.z),foot(next.x,next.z))-.75))})
  setPose(start,angle);cue('leap')
 }
 function release(miss=false,target){
  const r=s.tree
  if(!r||r.mode!=='perch')return
  const ang=target?atan2(target.x-s.x,target.z-s.z):r.angle
  const floor=landing(r.to,ang)
  const up=miss?4.3:1.1,delta=max(0,s.y-floor.y)
  Object.assign(r,{mode:miss?'fall':'down',start:{x:s.x,y:s.y,z:s.z},end:floor,floor,up,u:0,duration:(up+Math.sqrt(up*up+2*14*delta))/14,landYaw:ang+PI})
  setPose(r.start,r.landYaw);cue('leap')
 }
 function action(q){
  if(!q||s.t<(s.actionFood?.start??-2)+.38)return
  trip=null
  if(q.action==='grass'&&q.obj.fresh){
   s.swivel=0
   trip={obj:q.obj,skip:new Set([q.obj.id]),until:s.t+9,best:Infinity,turn:Infinity,progress:s.t}
  }
  else if(q.action==='fruit')consume(q.obj,q.obj.fruit)
  else if(q.action==='climb')climb(q.obj)
  else if(q.action==='swing')launch(q)
  else if(q.action==='leaves')consume(q.obj,q.action)
  else if(q.action==='pick'&&s.tree?.mode==='perch')consume(s.tree.to,s.tree.to.fruit)
 }
 function options(){
  if(s.tree){
   if(s.tree.mode!=='perch')return []
   const t=s.tree.to
   return [t.ripe&&choose(t.fruit==='coconut'?'Get coconut':'Eat '+t.fruit,kinds[t.fruit],t,'pick'),choose('Pick leaves','🍃',t,'leaves'),s.trySwing||choose('Leap down','🌿',t,'swing')].filter(Boolean)
  }
  return (s.forage.length?[s.forage[0]]:[]).concat(meals)
 }
 function step(dt,input){
  if(s.actionFood&&s.t>=s.actionFood.until)s.actionFood=null
  const r=s.tree
  if(!r){
   if(s.t<(s.actionFood?.until??0)&&s.mode==='zenji'&&!input.f&&!input.r){
    const p=s.actionFood.origin;s.facing=atan2(s.x-p.x,s.z-p.z)
   }
   return
  }
  const a=r.angle,t=r.to,u=r.u=min(1,r.u+dt/r.duration),k=ease(u)
  let pos,yaw=a
  if(r.mode==='approach'){
   pos={x:mix(r.start.x,r.end.x,k),y:mix(r.start.y,r.end.y,k)+.21*sin(PI*k),z:mix(r.start.z,r.end.z,k)}
   if(u>=1){r.mode='climb';r.u=0;r.duration=.77+t.level/5.53;cue('leap')}
  }else if(r.mode==='climb'||r.mode==='perch'){
   const up=r.mode==='climb'
   const height=up?t.level*k:t.level,root=stemAt(t,height)
   const offset=mix(at(t,r.end),t.ledge,ease((k-.8)/.2))
   const radius=up?offset:t.ledge
   pos={x:root.x+radius*sin(a),y:root.y-.25*(up?k:1),z:root.z+radius*cos(a)}
   if(!up){r.camera-=input.r*dt*1.95;yaw=r.camera+PI}
   if(up&&u>=1){r.mode='perch';r.u=0;r.duration=1;cue('button')}
  }else if(r.mode==='swing'){
   const sweep=.5-.5*cos(u*PI),arc=sin(PI*u)
   pos={x:mix(r.start.x,r.end.x,sweep),y:mix(r.start.y,r.end.y,sweep)-r.dip*arc*arc,z:mix(r.start.z,r.end.z,sweep)}
   r.camera=turn(r.startCam,r.endCam,k)
   r.hand={x:pos.x,y:pos.y+r.grip,z:pos.z}
   if(u>=1){r.mode='perch';r.u=0;r.duration=1;cue('button')}
  }else{
   const secs=u*r.duration
   pos={x:mix(r.start.x,r.end.x,k),y:mix(r.start.y,r.end.y,u)+7*secs*(r.duration-secs),z:mix(r.start.z,r.end.z,k)}
   yaw=r.landYaw
   if(u>=1){
    setPose(r.end,yaw)
    if(monkey()){s.vehicle.treeMode=null;s.vehicle.floor=r.end.y;s.vehicle.homeX=r.end.x;s.vehicle.homeZ=r.end.z}
    s.tree=null;cue('soft',.34);tell('Back on the ground')
    return
   }
  }
  setPose(pos,yaw)
 }
 return {reset,scan,guide,step,options,action,release,launch}
}
