import {makePhoenix} from './phoenix.js'
import {sea,ground,waterDepth} from './geography.js'
import {animalGround} from './herds.js'
import {platform,obstacle,machinery} from './field.js'

const {sin,cos,hypot,abs,max,min,atan2,exp}=Math
const angle=(a,b)=>atan2(sin(a-b),cos(a-b))

// The two brothers use the same controls, collisions and saved position.
// When both play, Phoenix follows freely. Changes of seat reset his trail.
export function makeCompanion(scene,day,root){
 const {group,pose}=makePhoenix(day)
 scene.add(group)
 let last=-1,walking=false,heading=0,followSpeed=0
 const pos=group.position
 const options=[[.57,.08],[.48,.34],[.25,.5],[0,.57],[-.4,.45],[-.58,.08],[.43,-.36],[-.35,-.41]]
 const parent=p=>{if(group.parent!==p)p.add(group)}
 function floor(s,x,z){
  const terrain=ground(x,z)
  const base=terrain<=sea?sea-min(.92,waterDepth(x,z)):max(abs(x),abs(z))>1320?animalGround(x,z):terrain
  return max(base,platform(x,z,s.y+.55))
 }
 function clear(s,x,y,z){
  return !(obstacle(x,z,y+.15,y+.98,.17,true)||machinery(s,x,z,y+.15,y+.98,.17))
 }
 function onFoot(t,s){
  parent(scene)
  group.visible=true;group.scale.setScalar(1)
  const yaw=s.facing??s.yaw,q=sin(yaw),c=cos(yaw)
  const tree=s.tree&&s.tree.mode!=='approach',wet=s.swimming||s.dip!=null
  const jump=abs(s.vy)>.015&&!wet
  if(s.players==='phoenix'){
   // Take the exact player position. No trailing, terrain snap, or collision
   // avoidance here. The normal controller already resolved the landing.
   walking=false
   const kind=tree?s.tree.mode:wet?'swim':jump?'jump':'walk'
   const speed=s.tree?.mode==='approach'?7*sin(Math.PI*s.tree.u):abs(s.speed||0)
   const y=s.dip!=null?s.y+.23:wet?max(sea-.66,s.y+.14):s.y
   pos.set(s.x,y,s.z);group.rotation.set(0,yaw,0)
   pose(t,kind,speed,0,0,0,s.tree,s.actionFood)
   return
  }
  const dt=min(.18,max(0,t-last)),reset=!walking||t<last||t-last>.36||hypot(s.x-pos.x,s.z-pos.z)>3
  last=t;walking=true
  const speed=s.speed||0,trail=min(.25,speed*.056)
  let x=s.x,z=s.z,y=s.y
  if(tree){
   // Offset to the next handhold on the same trunk.
   x-=.411*c;z+=.411*q;y+=s.tree.mode==='perch'?0:-.33
  }else{
   for(const [side,back] of options){
    const X=s.x-c*side+q*(back+trail),Z=s.z+q*side+c*(back+trail)
    const Y=wet||jump?s.y:floor(s,X,Z)
    if(abs(Y-s.y)>.43||!clear(s,X,Y,Z))continue
    x=X;z=Z;y=Y;break
   }
  }
  const f=reset||tree?1:1-exp(-dt*14)
  const oldX=pos.x,oldZ=pos.z
  let X=oldX+(x-oldX)*f,Z=oldZ+(z-oldZ)*f
  if(!tree){
   // Turn around Zenji instead of cutting through him at sharp reversals.
   const d=hypot(X-s.x,Z-s.z)
   if(d<.39&&d>.0001){X=s.x+(X-s.x)*.39/d;Z=s.z+(Z-s.z)*.39/d}
   if(!clear(s,X,y,Z)){X=x;Z=z}
   if(!jump&&!wet){
    const floorY=floor(s,X,Z)
    if(abs(floorY-s.y)<.47)y=floorY
   }
  }
  const swim=wet||!tree&&!jump&&y<sea-.6
  if(swim)y=s.dip!=null?s.y+.23:max(sea-.66,y+.14)
  pos.set(X,y,Z)
  const moved=dt>0&&!reset?hypot(oldX-X,oldZ-Z)/dt:speed
  followSpeed=reset?speed:followSpeed+(min(9,moved)-followSpeed)*f
  const aim=tree||speed<.2||moved<.13||reset?yaw:atan2(oldX-X,oldZ-Z)
  heading=reset||tree?yaw:heading+angle(aim,heading)*f
  group.rotation.set(0,heading,0)
  const kind=tree?(s.tree.mode==='climb'||s.tree.mode==='swing'?'climb':'jump'):swim?'swim':jump?'jump':'walk'
  const look=tree?0:(speed<.18?-.15+.19*sin(t*1.41):.04)
  pose(t,kind,followSpeed,0,0,look)
 }
 function ride(t,s){
  walking=false
  // The main rig is in centimetres. Both riders inherit the exact same
  // heave, turn, gait and scale, including on a swimming animal or calf.
  parent(root)
  const m=s.mode,v=s.vehicle,front=s.portrait||s.orbit
  let x=0,y=9,z=-44,k=1,kind='saddle',turn=0,look=front?-.52:-.12
  if(m==='carpet'){
   x=-43;y=.35;z=-52;k=1.01;kind='carpet';turn=-.12;look=front?.10:-.16
  }else if(m==='drone'){
   x=-32;y=-.35;z=-17;k=.97;kind='seat';look=front?-.28:-.07
  }else if(m==='boat'){
   x=-(v.kind===4?1.74:1.35)/1.7*100;z=-3;y=0;kind='seat'
   look=front?(v.kind<=1?.58:-.56):-.15
  }else if(m==='whale'||m==='dolphin'){
   kind='surf';y=m==='whale'?1.4:-.5;z=m==='whale'?-54:-39
  }else if(m==='animal'){
   const sway=(v.motion||0)*sin(v.cycle*2-.5)
   y+=sway*.76
   if(v.kind===1||v.kind===0||v.kind===10){z=-49;y+=1.3}
   if(v.kind===8||v.kind===11){z=-38;k=.9}
   if(v.kind===5)z=-40
  }
  if(s.players==='phoenix'){
   // Sit directly on the driver/saddle point or at the centre of the carpet.
   x=turn=0
   z=m==='boat'?(v.kind===4?-8.1:-2.3):0
   look=m==='boat'?look:0
   if(m==='drone'||m==='carpet')k=1
  }
  group.visible=true;group.scale.setScalar(k*100)
  pos.set(x,y,z);group.rotation.set(0,turn,0)
  pose(t,kind,s.speed||0,s.bank||0,s.pitch||0,look)
 }
 return {group,onFoot,ride,hide(){walking=false;group.visible=false}}
}
