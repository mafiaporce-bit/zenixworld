// ZENIX's three interchangeable roll-on bodies. All heights are relative to
// the tyres' contact plane. Local -Z is the driver's forward direction.
import * as T from './three.js'
import {waveTexture,swellGLSL} from './spectrum.js'
import {edge,ground,sea,waterDepth} from './geography.js'
import {bridgeRoutes} from './bridges.js'
import {terminals,roadY,roadSurface} from './freightRoad.js'
import {obstacle,machinery,platform} from './field.js'
const {PI,sin,cos,min,max,hypot,abs,exp,atan2}=Math,tau=2*PI
const clamp=(n,a=0,b=1)=>min(b,max(a,n))
const ease=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
const specs={
 flatbed:['Cargo truck',0x1576bf,0x39cce1,32],
 dump:['Dump truck',0xf38a19,0xffbc2d,29],
 garbage:['Garbage truck',0x158663,0x90d033,28]
}
export function createTruck(kind,x,y,z,yaw=0,home){
 const [name,paint,accent,top]=specs[kind]
 return {kind,name,paint,accent,top,x,y,z,yaw,home,truck:true,stock:[],aboard:false,auto:null,loading:false,
  vy:0,airborne:false,wading:false,floating:false,splashTime:-10,
  speed:0,turn:0,spin:0,pitch:0,bank:0,swipe:0,impact:0,aim:2.27,raise:7.45,back:14.7,
  job:null,cycle:-10,gravel:true,bins:0,deliveries:0,braking:false,radius:5.15}
}
const rot=new T.Euler()
export function truckPose(v,m=new T.Matrix4()){
 return m.makeRotationFromEuler(rot.set(v.pitch||0,v.yaw,v.bank||0,'YXZ')).setPosition(v.x,v.y,v.z)
}
const lengths={dump:4.9,garbage:4.15,lights:2.1,refill:1.8}
export const truckStops=terminals.flatMap(({lane:laneZ})=>[
 {kind:'dump',x:1140,z:laneZ-5.6,laneZ},
 {kind:'garbage',x:1140,z:laneZ+5.6,laneZ}
])
const atStop=v=>truckStops.find(p=>p.kind===v.kind&&hypot(p.x-v.x,p.z-v.z)<16)
const busy=(v,t)=>v.job&&t-v.cycle<lengths[v.job]&&t>=v.cycle
export function truckLabel(v,t){
 if(v.airborne||v.wading)return 'Back to road'
 if(busy(v,t))return v.job==='lights'?'Lights on':v.job==='dump'?'Tipping…':v.job==='refill'?'Loading…':v.recycling?'Recycling…':'Collecting…'
 if(!v.stock.length&&v.kind==='dump'&&!v.gravel)return 'Load gravel'
 if(!v.stock.length&&v.kind==='garbage'&&v.bins&&!atStop(v))return 'Recycle'
 return v.stock.length||v.kind==='flatbed'?'Flash lights':v.kind==='dump'?'Tip dump bed':'Collect bins'
}
export function truckAction(v,t,s){
 if(v.airborne||v.wading)return resetTruck(v,s)?'Back on the road':'Wait for a clear lane'
 if(v.aboard||v.loading||v.auto)return 'Wait for the truck to stop'
 if(busy(v,t))return truckLabel(v,t)
 v.job=v.stock.length||v.kind==='flatbed'?'lights':v.kind
 if(v.job==='dump'){
  if(!v.gravel){v.gravel=true;v.job='refill'}
  else{v.gravel=false;v.deliveries++}
 }
 if(v.job==='garbage'){
  v.recycling=!!(v.bins&&!atStop(v))
  if(v.recycling){v.deliveries+=v.bins;v.bins=0}
  else v.bins+=atStop(v)?3:1
 }
 v.cycle=t
 if(v.job!=='lights')v.speed=0
 if(v.job==='refill')return atStop(v)?'Gravel depot · Full load':'Gravel loaded'
 if(v.job==='dump')return 'Gravel delivered · '+v.deliveries
 if(v.job==='garbage')return v.recycling?'Bins recycled · '+v.deliveries:'Bins collected · '+v.bins
 return 'Work lights on'
}

// The centre of mass determines support. The axles set the attitude of the
// chassis, so losing a front wheel over an edge no longer stops the vehicle.
const road=(x,z,y)=>max(ground(x,z),platform(x,z,y+.66))
function clear(v,s,x,z,a){
 if(abs(x)>edge-6||abs(z)>edge-6)return 'edge'
 const q=sin(a),w=cos(a),floor=road(x,z,v.y)
 if(floor>max(v.y,sea)+.66)return 'rock'
 const y=max(v.y,floor),h=v.stock.length?4.27:4.08
 for(const j of [-3.7,3.7,0,-1.85,1.85]){
  const X=x+q*j,Z=z+w*j
  if(X>1135&&X<1145)for(const stop of truckStops)if(abs(X-stop.x)<3.78&&abs(Z-stop.z)<2.71)return 'station'
  const base=max(y,road(X,Z,y+abs(j)*.12))
  const lo=base+.31,hi=base+(v.kind==='flatbed'&&!v.stock.length&&j>=0?1.55:h)
  const wall=obstacle(X,Z,lo,hi,1.49,true)
  // An exiting bumper can overlap the lip of the last support for the
  // first few frames of a fall. Its contact must not halt outward motion.
  if(wall&&wall.type!=='guardrail'){
   const receding=v.departure!=null&&wall.hi<=v.departure+.45&&j*v.speed>=0&&
     (v.airborne||hypot(v.x-v.dropX,v.z-v.dropZ)<7)&&
     (wall.type==='bridge'&&!wall.route||wall.type==='wall'&&wall.w>40&&wall.d>30)
   if(!receding)return wall.type
  }
  const hit=s&&machinery(s,X,Z,lo,hi,1.49,v)
  if(hit)return hit.type
 }
 return ''
}
export function settleTruck(v){
 Object.assign(v,{airborne:false,wading:false,floating:false,vy:0,speed:0,turn:0,swipe:0,
  pitch:0,bank:0,impact:0,contact:null,job:null,bounce:0,splashTime:-10,departure:null})
}
// Rejoin the nearest road, parallel to its lane, or start at a named span.
// Try neighbouring spots too, since the last truck may still be parked there.
export function resetTruck(v,s,point=null){
 if(v?.truck!==true||v.aboard||v.loading||v.auto)return false
 const options=[]
 function candidate(x,z,y,yaw,penalty=0){
  const distance=hypot(x-(point?.x??v.x),z-(point?.z??v.z))+penalty
  options.push({x,z,y,yaw,distance})
 }
 if(point)candidate(point.x,point.z,point.y,point.yaw)
 for(const span of bridgeRoutes){
  const alongX=span.axis==='x'
  const X=point?.x??v.x,Z=point?.z??v.z
  const u=clamp(alongX?X:Z,span.start+8,span.end-8)
  if(point&&(abs((alongX?Z:X)-span.fixed)>.1||abs((alongX?X:Z)-u)>9))continue
  const angle=point?.yaw??v.yaw
  const yaw=alongX?(sin(angle)>0?PI/2:-PI/2):(cos(angle)>0?0:PI)
  for(const offset of [0,-12,12,-24,24,-36,36]){
   const p=u+offset
   if(p>span.start+6&&p<span.end-6)candidate(span.x(p),span.z(p),span.y(p),yaw)
  }
 }
 if(!point)for(const p of terminals){
  const x=clamp(v.x,p.id?1077:1097,1235)
  for(const offset of [0,-12,12,-24,24]){
   const X=x+offset
   if(X<1240&&roadSurface(X,p.lane)>sea)candidate(X,p.lane,max(roadY(X,p.lane),ground(X,p.lane)),PI/2)
  }
  for(const X of [1248,1260,1272,1284,1296,1308,1320])candidate(X,p.lane,1,PI/2)
 }
 for(const dest of options.sort((a,b)=>a.distance-b.distance)){
  const {x,y,z,yaw}=dest
  const probe={...v,x,z,y,yaw,speed:0,airborne:false,departure:null}
  // Use the real vehicle as the collision exception, even when a crossing
  // is selected a second time from the same seat.
  if(clear(probe,s&&{...s,rides:s.rides.filter(other=>other!==v)},x,z,yaw))continue
  settleTruck(v);Object.assign(v,{x,y,z,yaw})
  const q=sin(yaw)*3.26,w=cos(yaw)*3.26
  v.pitch=atan2(road(x-q,z-w,y)-road(x+q,z+w,y),6.52)
  return true
 }
 return false
}
function contact(v,s,dt){
 const surface=road(v.x,v.z,v.y)
 const t=s?.t||0
 if(v.departure!=null&&!v.airborne&&hypot(v.x-v.dropX,v.z-v.dropZ)>7)v.departure=null
 if(!v.airborne&&!v.wading&&surface<v.y-.38){
  v.airborne=true;v.vy=0;v.departure=v.y;v.dropX=v.x;v.dropZ=v.z
  v.speed=Math.sign(v.speed||1)*max(abs(v.speed),4.7)
 }
 if(v.airborne){
  v.vy-=dt*16.2
  v.y+=v.vy*dt
  if(v.y>surface)return
  const speed=-v.vy
  v.impact=max(v.impact,speed);v.contact=surface<=sea+.012?'splash':'wall'
  v.bounce=min(1,speed/16);v.landed=t
  v.vy=0;v.airborne=false
  v.speed*=v.contact==='splash'?.49:.82
 }
 const depth=surface<=sea+.012?waterDepth(v.x,v.z):0
 if(depth>.024&&!v.wading||v.contact==='splash'&&!v.wading){
  v.splashTime=t;v.splashX=v.x;v.splashZ=v.z;v.splashYaw=v.yaw
  v.contact='splash';v.impact=max(v.impact,abs(v.speed)*.6,2.2)
  v.splashStrength=clamp(v.impact/16,.29,1)
 }
 v.wading=depth>.024
 v.floating=depth>.76
 const heave=v.floating?.096*sin(t*2.75+v.x*.05)*ease(depth,.76,1.3):0
 const bounce=v.bounce?v.bounce*sin((t-v.landed)*11)*exp((v.landed-t)*5):0
 const bottom=surface-min(.76,depth)+heave
 v.y=v.wading?max(bottom-.22*bounce,v.y-dt*5.5):bottom
 if(t-v.landed>.9)v.bounce=0
}
export function driveTruck(v,dt,input={},s){
 v.impact=0;v.contact=null
 if(v.auto||v.aboard||v.loading||!dt)return
 const f=clamp(input.f||0,-1,1),r=clamp((input.r||0)+v.swipe*2.36,-1,1)
 if(v.job!=='lights'&&busy(v,s?.t||0)){v.speed=0;v.braking=true;return}
 const loaded=v.stock.length>0
 const target=v.wading?f*(input.boost?10:6):v.top*f*(f<0?.29:input.boost?1:.49)*(.42+.58*abs(f))*(loaded?.87:1)
 const speed=v.speed
 if(!v.airborne)v.speed+=(target-speed)*(1-exp(-dt*(v.wading?2.7:speed*target<0?5.1:!f?3.2:loaded?1.3:1.65)))
 else v.speed*=exp(-dt*.045)
 if(abs(v.speed)<.027)v.speed=0
 v.braking=abs(v.speed)<abs(speed)-.015
 v.turn+=(r-v.turn)*(1-exp(-dt*9.4))
 const rate=v.airborne?0:v.wading?(f<0?-1:1)*1.31:clamp(v.speed/7.2,-1,1)*(1.29-.53*abs(v.speed)/v.top)
 v.swipe*=exp(-dt*(abs(rate)*2.3+.74))
 const n=max(1,Math.ceil(abs(dt*v.speed)/.47),Math.ceil(dt/.035)),step=dt/n
 for(let j=0;j<n;j++){
  const d=step*v.speed,da=v.airborne?0:-v.turn*rate*step
  if(d||da){
   const a=v.yaw+da,x=v.x-sin(a)*d,z=v.z-cos(a)*d
   const hit=clear(v,s,x,z,a)
   if(hit){
    // Allow parallel movement when turning against a wall.
    const X=v.x-sin(v.yaw)*d,Z=v.z-cos(v.yaw)*d
    if(abs(da)>.0001&&!clear(v,s,X,Z,v.yaw)){v.x=X;v.z=Z}
    else{v.impact=max(v.impact,abs(v.speed));v.contact=hit;v.speed=0;v.braking=true}
   }else{v.yaw=a;v.x=x;v.z=z}
   v.spin=(v.spin+d/.57)%tau
  }
  contact(v,s,step)
 }
 const q=sin(v.yaw),w=cos(v.yaw)
 const sample=(u,l)=>{
  const h=road(v.x+u*w+q*l,v.z-u*q+w*l,v.y)
  return h>sea+.06&&abs(h-v.y)<1.4?h:v.y
 }
 const t=s?.t||0
 const slope=v.airborne?-Math.sign(v.speed)*clamp(-v.vy*.027,.05,.49):v.floating?.045*sin(2.67*t):atan2(sample(0,-3.26)-sample(0,3.26),6.52)
 const bank=v.airborne?v.turn*.18:v.floating?.053*sin(t*2.05+3.3):atan2(sample(1.13,0)-sample(-1.13,0),2.26)
 const rebound=v.bounce?.14*v.bounce*exp((v.landed-t)*4)*cos((t-v.landed)*11):0
 v.pitch+=(slope+rebound+clamp((v.speed-speed)*.004,-.03,.017)-v.pitch)*(1-exp(-dt*(v.airborne?4:12)))
 v.bank+=(bank+v.turn*.084*v.speed/v.top-v.bank)*(1-exp(-dt*10))
}

// Batch painted panels, hardware and lights by moving part. Surface finish
// selects powdercoat, chrome, glass, rubber, or self-lit lamp per vertex.
const black=0x121b24,iron=0x364452,silver=0xc5ced1,alloy=0x87939b,ivory=0xfffcf2,red=0xe1381c,
      glass=0x17415b,gold=0xffb223,tyre=0x14171d,blue=0x3bdcef
function finish(day){
 return new T.ShaderMaterial({
  side:T.DoubleSide,fog:true,uniforms:T.UniformsUtils.clone(T.UniformsLib.fog),
  vertexShader:`
   #include <fog_pars_vertex>
   attribute vec4 tint;
   varying vec3 ray;
   varying vec4 coat;
   void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    ray=cameraPosition-p.xyz;
    coat=tint;
    vec4 mvPosition=viewMatrix*p;
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader:`
   #include <fog_pars_fragment>
   varying vec4 coat;
   varying vec3 ray;
   void main(){
    vec3 n=normalize(cross(dFdx(ray),dFdy(ray))),v=normalize(ray);
    vec3 l=normalize(vec3(.16,.32,-1.)),r=reflect(-v,n);
    float f=pow(1.-clamp(dot(v,n),0.,1.),3.);
    float shine=max(0.,coat.w);
    float h=dot(l,r);
    float spec=pow(max(0.,h),36.)*.92+pow(max(0.,h),7.)*.18;
    vec3 sky=mix(vec3(.062,.085,.081),vec3(.58,.79,.92),smoothstep(-.19,.04,r.y));
    sky=mix(sky,vec3(.19,.42,.69),smoothstep(.04,1.,r.y));
    vec3 diffuse=vec3(.49,.56,.65)*(.95+.28*n.y)+vec3(1.,.82,.64)*max(0.,dot(l,n));
    vec3 rgb=coat.rgb*diffuse+shine*(sky*(.061+.44*f)+vec3(1.,.91,.77)*spec);
    if(shine>1.1)rgb=mix(rgb,sky*(.64+.25*f),.57)+spec*.28;
    rgb*=${day?'vec3(1.)':'vec3(.32,.48,.84)'};
    gl_FragColor=vec4(coat.w<0.?coat.rgb*(-coat.w):rgb,1.);
    #include <colorspace_fragment>
    #include <fog_fragment>
   }`
 })
}
function parts(mat){
 const pos=[],tint=[],ids=[],color=new T.Color()
 function face(p,q,r,s,k,finish=.24,b=1){
  const i=pos.length/3;color.set(k)
  for(const a of [p,q,r,s]){
   pos.push(...a);tint.push(color.r*b,color.g*b,color.b*b,finish)
  }
  ids.push(i,i+1,i+2,i,i+2,i+3)
 }
 function box(x,y,z,w,h,d,k,t=.22,b=1){
  const a=x-w*.5,c=x+w*.5,f=z-d*.5,r=z+d*.5,H=y+h
  const p=[a,y,f],q=[c,y,f],u=[a,y,r],v=[c,y,r],P=[a,H,f],Q=[c,H,f],U=[a,H,r],V=[c,H,r]
  face(p,q,Q,P,k,t,b);face(q,v,V,Q,k,t,b);face(v,u,U,V,k,t,b)
  face(u,p,P,U,k,t,b);face(P,Q,V,U,k,t,b);face(p,q,v,u,k,t,b*.48)
 }
 function rod(p,q,r,k,t=.24,n=8,R=r){
  const a=new T.Vector3().fromArray(q).sub(new T.Vector3().fromArray(p)).normalize()
  const u=new T.Vector3().crossVectors(a,abs(a.y)>.98?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize()
  const v=new T.Vector3().crossVectors(a,u)
  const pt=(o,j,width)=>o.map((e,d)=>e+width*(u.getComponent(d)*cos(j*tau/n)+v.getComponent(d)*sin(j*tau/n)))
  for(let i=0;i<n;i++){
   const A=pt(p,i,r),B=pt(p,i+1,r),C=pt(q,i+1,R),D=pt(q,i,R)
   face(A,B,C,D,k,t);face(B,A,p,p,k,t);face(C,D,q,q,k,t)
  }
 }
 // A prism with an arbitrary profile viewed from the driver's side.
 function side(a,b,rim,k,t=.22){
  const ring=x=>rim.map(([z,y])=>[x,y,z]),p=ring(a),q=ring(b)
  for(let i=0;i<rim.length;i++){
   const j=(i+1)%rim.length
   face(p[i],q[i],q[j],p[j],k,t)
   if(i>0&&j)for(const e of [p,q])face(e[0],e[i],e[j],e[j],k,t)
  }
 }
 // Horizontal section rings allow a smoothly raked cab face, inset belt
 // mouldings and corner chamfers without separate overlapping boxes.
 function shell(rows,k,t=.26){
  let prev
  for(const [y,f,r,w,b=.14] of rows){
   const p=[[-w+b,y,f],[w-b,y,f],[w,y,f+b],[w,y,r-b],[w-b,y,r],[-w+b,y,r],[-w,y,r-b],[-w,y,f+b]]
   if(prev)for(let j=0;j<8;j++){const n=(j+1)%8;face(prev[j],p[j],p[n],prev[n],k,t)}
   prev=p
  }
  for(let i=1;i<7;i++)face(prev[0],prev[i],prev[i+1],prev[i+1],k,t)
 }
 function done(parent){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('tint',new T.Float32BufferAttribute(tint,4));g.setIndex(ids)
  const m=new T.Mesh(g,mat);parent?.add(m);return m
 }
 return {box,face,rod,shell,side,done}
}
function badge(label,w,h,x,y,z,a,base='#122632',ink='#ffffff'){
 const el=document.createElement('canvas');el.width=512;el.height=112
 const g=el.getContext('2d')
 g.fillStyle=base;g.fillRect(0,0,512,112);g.fillStyle=ink
 g.font='900 90px Race, Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(label,256,61,472)
 const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace
 const plate=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}))
 plate.position.set(x,y,z);plate.rotation.y=a;return plate
}
function tire(mat,dual){
 const {rod,face,done}=parts(mat)
 const cyl=(x,X,r,k,f,n=22,R=r)=>rod([x,0,0],[X,0,0],r,k,f,n,R)
 const p=(x,a,r)=>[x,r*sin(a),r*cos(a)]
 for(let base of dual?[-.395,0]:[0]){
  cyl(base-.142,base+.143,.57,tyre,.035,28)
  cyl(base+.142,base+.197,.57,0x1b2025,.04,28,.518)
  cyl(base-.142,base-.18,.57,tyre,.04,28,.518)
  for(let i=0;i<22;i++){
   const a=tau*i/22
   face(p(base-.127,a,.574),p(base-.127,a+.074,.574),p(base+.123,a+.035,.574),p(base+.123,a-.036,.574),0x262831,.023)
  }
 }
 cyl(.197,.207,.44,0x0e1115,.06,28)
 cyl(.205,.22,.363,alloy,.73)
 cyl(.219,.222,.322,black,.1)
 cyl(.222,.233,.29,silver,.89)
 for(let i=0;i<10;i++){
  const a=tau*i/10
  rod(p(.234,a,.234),p(.238,a,.234),.039,black,.025,7)
  rod(p(.235,a,.153),p(.269,a,.153),.023,iron,.43,6)
 }
 cyl(.231,.276,.112,iron,.44,14,.097)
 cyl(.277,.286,.082,silver,.83,14)
 return done()
}
function flatbed(body,m,v){
 const {box,rod,side,face}=m
 const {paint,accent}=v
 // Ladder chassis, tank, underride bars and three axles.
 box(0,.58,.3,1.36,.55,8.96,black,.06)
 for(const z of [-3.34,2.25,3.63]){
  rod([-1.12,.56,z],[1.12,.56,z],.18,iron,.15)
  rod([-.18,.56,z],[.18,.56,z],.32,iron,.21,12)
 }
 for(const s of [-1,1]){
  box(s*.69,.55,.17,.18,.68,9.06,iron)
  rod([s*.95,.79,-1.66],[s*.95,.79,.08],.371,alloy,.64,12)
  for(const z of [-1.42,-.17])rod([s*.95,.79,z],[s*.95,.79,z+.086],.396,iron,.48,12)
  box(s*.96,.51,.81,.68,.68,1.12,iron)
  box(s*1.305,.58,.82,.04,.5,.9,alloy)
  for(let z of [-.55,.94]){
   box(s*1.38,.43,z-.3,.07,.64,.086,iron)
   for(const y of [.42,.67])box(s*1.419,y,z,.057,.122,1.34,silver,.4)
  }
  for(const z of [1.5,4.33]){
   box(s*1.053,.169,z,.77,1.07,.072,tyre,.009)
   box(s*1.058,.34,z,.68,.039,.076,alloy)
  }
 }
 box(0,1.192,1.394,2.89,.248,7.246,iron)
 for(let i=-6;i<=6;i++){
  box(i*.208,1.44,1.365,.203,.072,7.113,i%2?0x99724e:0xb08663,.06)
 }
 for(const s of [-1,1]){
  box(s*1.414,1.274,1.39,.092,.243,7.292,paint,.47)
  for(let j=0;j<13;j++){
   const z=-1.92+j*.541
   box(s*1.467,1.31,z,.017,.064,.503,j%2?ivory:red,.43)
   box(s*1.47,1.422,z,.018,.047,.139,black)
  }
  for(let j=0;j<4;j++)box(s*1.474,1.23,-1.74+2.16*j,.017,.079,.18,gold,-1.25)
  for(const z of [-1.745,4.48])box(s*1.214,1.51,z,.24,.01,.24,gold)
 }
 // Underbody rear stop lamps and reflective conspicuity strip.
 box(0,.88,4.914,2.78,.438,.33,iron)
 box(0,.325,4.939,2.74,.195,.266,alloy,.58)
 for(const s of [-1,1]){
  box(s*.817,.424,4.95,.151,.55,.19,iron)
  box(s*1.001,.947,5.083,.78,.25,.06,black)
  for(let i=0;i<3;i++){
   const x=s*(.77+.239*i)
   box(x,.979,5.118,.198,.15,.021,[red,ivory,gold][i],i===0?-1.27:.34)
  }
  for(let j=0;j<4;j++)box(s*(.17+.337*j),.365,5.08,.32,.09,.018,j%2?ivory:red)
 }
 body.add(badge('ZX  0'+(1+Object.keys(specs).indexOf(v.kind)),.79,.216,0,1.105,5.085,0,'#ffdf66','#172332'))
}
function cabin(body,m,v){
 const {shell,rod,face,box,side}=m,{paint,accent}=v
 // Bumper, lower intake and raked panoramic glass.
 shell([[.38,-5.05,-4.11,1.21],[.51,-5.12,-4.05,1.36],[1.16,-5.09,-4.07,1.37]],paint,.43)
 shell([[1.14,-5.041,-2.31,1.31],[1.38,-5.037,-2.31,1.35],[2.19,-4.974,-2.315,1.35]],paint,.43)
 shell([[2.18,-4.981,-2.32,1.34],[3.34,-4.771,-2.349,1.29]],black,.37)
 shell([[3.331,-4.8,-2.323,1.305],[3.56,-4.747,-2.32,1.327],[3.81,-4.526,-2.39,1.27],[3.911,-4.262,-2.47,1.17]],paint,.42)
 face([-1.164,2.287,-4.979],[1.164,2.287,-4.979],[1.116,3.269,-4.8],[-1.116,3.269,-4.8],glass,1.5)
 for(const s of [-1,1]){
  rod([s*1.201,2.19,-4.941],[s*1.157,3.37,-4.734],.067,paint,.33)
  rod([s*.319,2.17,-5.008],[s*.784,2.4,-4.978],.021,black,.06)
  rod([s*.179,2.355,-4.994],[s*.99,2.41,-4.982],.025,black,.1)
  face([s*1.35,2.296,-4.722],[s*1.35,2.315,-3.144],[s*1.313,3.24,-3.19],[s*1.313,3.24,-4.57],glass,1.49)
  face([s*1.35,2.18,-3.074],[s*1.35,2.18,-2.46],[s*1.31,3.346,-2.483],[s*1.31,3.346,-3.11],paint,.42)
  box(s*1.359,1.897,-3.289,.035,.085,.292,iron,.63)
  box(s*1.351,1.286,-3.563,.03,.086,2.018,accent)
  box(s*1.36,1.39,-3.563,.026,.033,2.018,ivory)
  // Truck mirror arms and inset two-piece mirrors.
  for(const y of [2.28,3.225])rod([s*1.252,y,-4.671],[s*1.48,y,-4.58],.034,black)
  box(s*1.469,2.28,-4.589,.071,.967,.09,black)
  for(let j=0;j<2;j++){
   const y=j?2.69:2.443,h=j?.416:.22
   box(s*1.48,y,-4.628,.159,h,.249,iron)
   box(s*1.48,y+.023,-4.498,.145,h-.045,.02,glass,1.5)
  }
  side(s*1.18,s*1.337,[[-4.73,.305],[-4.01,.31],[-4,1.174],[-4.69,1.172]],black)
  for(let j=0;j<3;j++)box(s*1.344,.404+.292*j,-4.385,.109,.062,.661,silver,.59)
  for(let j=0;j<8;j++){
   const a=j*PI/8,u=a+PI/8
   const p=(t,r)=>[s*1.364,.57+sin(t)*r,-3.34+cos(t)*r]
   face(p(a,.635),p(u,.635),p(u,.73),p(a,.73),iron)
  }
  box(s*1.046,.655,-5.101,.491,.414,.052,black)
  box(s*1.044,.723,-5.132,.431,.206,.01,0xedfcff,-1.55)
  box(s*1.044,.962,-5.132,.431,.048,.012,gold,-1.13)
  box(s*1.163,3.45,-4.747,.192,.078,.053,gold,-1.46)
  box(s*.88,3.892,-3.35,.332,.069,.324,iron)
  rod([s*.88,3.96,-3.35],[s*.88,4.108,-3.35],.129,gold,-1.08,12,.093)
  box(s*.88,3.905,-2.873,.109,.056,.63,alloy)
  box(s*.97,1.29,-2.242,.289,2.03,.18,iron)
  rod([s*.97,3.3,-2.242],[s*.97,3.764,-2.242],.092,alloy,.66,10)
 }
 box(0,1.113,-5.064,1.97,.947,.057,black)
 for(let j=0;j<6;j++)box(0,1.168+j*.149,-5.107,1.81+.024*j,.038,.045,alloy,.67)
 box(0,.547,-5.129,1.413,.334,.04,black)
 box(0,.525,-5.143,1.43,.034,.013,silver,.6)
 box(0,3.32,-4.77,2.534,.14,.214,iron)
 for(let i=-2;i<=2;i++)box(i*.333,3.63,-4.685,.146,.048,.031,ivory,-1.19)
 body.add(badge('ZENIX',1.021,.221,0,1.793,-5.14,PI))
 box(0,1.498,-2.32,1.56,1.61,.103,paint,.38)
 for(let j=0;j<7;j++)box(0,1.621+j*.104,-2.248,1.46,.031,.054,black)
 box(0,2.492,-2.226,1.441,.618,.039,glass,1.46)
}
// Rear-hinged bed with a free-hanging gate. The ram is solved between
// chassis and bed pivots each frame so both ends stay pinned while tipping.
function tipper(body,mat,v){
 const casework=parts(mat),{box,side,rod,face}=casework
 const {paint,accent}=v
 const pivot=new T.Group();body.add(pivot);pivot.position.set(0,1.527,4.58)
 box(0,0,-3.248,2.65,.17,6.565,iron)
 box(0,.14,-6.409,2.697,1.91,.129,paint)
 box(0,2.005,-6.275,2.842,.125,.603,accent)
 for(const s of [-1,1]){
  side(s*1.26,s*1.349,[[-6.436,.108],[-.144,.108],[.278,1.91],[-6.415,1.91]],paint)
  box(s*1.339,1.887,-3.085,.185,.165,6.836,accent)
  for(let j=0;j<7;j++){
   const p=-6.309+j*1.003
   side(s*1.348,s*1.423,[[p,.083],[p+.153,.083],[p+.498,1.901],[p+.343,1.901]],accent)
   box(s*1.389,.202,p+.417,.062,.12,.38,j%2?red:ivory)
  }
  box(s*1.35,.051,-3.23,.186,.112,6.52,accent)
  rod([s*1.17,.095,0],[s*1.42,.095,0],.125,alloy,.58,12)
 }
 casework.done(pivot)
 const gate=parts(mat)
 gate.box(0,-1.828,-.198,2.62,1.809,.136,paint)
 for(const y of [-1.797,-.194])gate.box(0,y,-.097,2.72,.146,.148,accent)
 for(let i=-2;i<=2;i++)gate.box(i*.594,-1.729,-.092,.106,1.655,.108,accent)
 const tail=gate.done(pivot);tail.position.set(0,1.943,.273)
 const tray=parts(mat)
 let seed=714;const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<6;i++)for(let j=0;j<14;j++){
  const x=(i-2.5)*.376,z=-6.05+j*.414,y=1.33+rand()*.243+.43*(1-(x*x)+.063*sin(j))
  const p=k=>[x+.334*sin(k*tau/5),y+rand()*.139,z+.381*cos(k*tau/5)]
  const top=[x+.067,y+.23+rand()*.237,z+.034],col=[0x9c704e,0xb39971,0xd1aa78,0xb88f61][(i+j)%4]
  for(let k=0;k<5;k++)tray.face(p(k),p(k+1),top,top,col,.033)
 }
 tray.box(0,.17,-3.108,2.454,1.36,6.09,0x885e44,.048)
 const dirt=tray.done(pivot)
 // Small stones follow individual ballistic paths, then settle in a
 // low pile behind the rear gate until the hydraulic cylinder retracts.
 const stoneGeo=new T.DodecahedronGeometry(1,0)
 const pile=new T.InstancedMesh(stoneGeo,new T.MeshBasicMaterial({color:0xffffff}),136)
 pile.frustumCulled=false;body.add(pile)
 const stones=Array.from({length:136},(_,i)=>{
  pile.setColorAt(i,new T.Color([0x8c643d,0xc09b68,0xb58556,0x805839,0x6b4b31][i%5]))
  return {u:rand()*2-1,start:1.079+rand()*1.43,v:rand(),r:.093+rand()*.128,spin:rand()*8}
 })
 const pose=new T.Object3D()
 const ram=parts(mat)
 ram.rod([0,0,0],[0,.455,0],.144,iron,.58,12)
 ram.rod([0,.455,0],[0,.749,0],.111,alloy,.61,12)
 ram.rod([0,.749,0],[0,1,0],.083,silver,.65,12)
 const mast=ram.done(body);mast.position.set(0,1.39,.134)
 const direction=new T.Vector3(),up=new T.Vector3(0,1,0)
 return (live,t)=>{
  mast.visible=pivot.visible=live
  pile.visible=live&&t>1.07&&t<4.84&&v.job==='dump'
  if(pile.visible){
   let n=0
   for(const k of stones){
    const dt=t-k.start
    if(dt<0)continue
    const u=min(.75,dt)
    const x=(.88+.47*u)*k.u,z=4.97+u*(1.68+k.v*2.1)
    const bed=.09+(.52-.24*abs(x)-.185*abs(z-6.8))*k.v
    const y=max(bed,2.07+k.v*.35-.86*u-4.905*u*u)
    pose.position.set(x,y,z)
    pose.scale.setScalar(k.r*(1-ease(t,4.32,4.84)))
    pose.rotation.set(k.spin*u,5*x,k.v*u)
    pose.updateMatrix();pile.setMatrixAt(n++,pose.matrix)
   }
   pile.count=n;pile.instanceMatrix.needsUpdate=true
  }
  if(!live)return
  const tipping=v.job==='dump'&&t>0
  const angle=tipping?.833*ease(t,0,2.04)*(1-ease(t,2.86,4.83)):0
  pivot.rotation.x=angle
  tail.rotation.x=-.24-angle*1.08
  const a=tipping?ease(t,1.01,2.47):!v.gravel?1:v.job==='refill'&&t>0?1-ease(t,.01,1.8):0
  dirt.visible=a<.99
  dirt.scale.y=1-a*.997;dirt.scale.z=1-.94*a
  direction.set(0,.14+sin(angle)*5.45,4.446-cos(angle)*5.45)
  mast.scale.y=direction.length();mast.quaternion.setFromUnitVectors(up,direction.normalize())
 }
}
// A split recycling hopper and a rotating bin cradle on the rear loading lip.
function recycler(body,mat,v){
 const module=new T.Group();body.add(module)
 const {box,rod,side,done}=parts(mat),{paint,accent}=v
 side(-1.345,1.345,[[-1.85,1.54],[-1.85,3.654],[-1.459,4.053],[2.738,4.053],[3.334,3.68],[3.334,1.54]],ivory)
 for(const s of [-1,1]){
  box(s*1.359,1.54,.658,.074,.558,5.09,paint)
  box(s*1.359,2.101,.658,.074,.102,5.09,accent)
  for(let j=0;j<7;j++)box(s*1.356,2.209,-1.559+j*.735,.046,1.515,.042,0xcedad2)
  box(s*1.375,3.689,.712,.06,.066,4.554,paint)
  side(s*1.111,s*1.425,[[2.86,1.531],[2.86,3.764],[3.436,3.688],[4.67,2.842],[4.96,1.531]],paint)
  rod([s*1.408,3.622,3.212],[s*1.408,1.592,4.809],.064,silver,.51,9)
  rod([s*1.408,3.611,3.216],[s*1.408,2.529,4.067],.109,iron,.45,9)
  box(s*1.236,1.55,4.917,.322,.492,.124,gold,-1.22)
  for(let j=0;j<4;j++)box(s*1.144,2.925+j*.166,4.356-j*.206,.43,.147,.22,j%2?ivory:red)
  module.add(badge('RECYCLE',3.4,.625,s*1.389,3,.723,s*PI*.5,'#087251'))
 }
 box(0,1.549,3.979,2.35,.18,1.88,iron)
 box(0,1.695,3.345,2.352,1.635,.232,black)
 box(0,3.124,3.814,2.55,.316,.914,paint)
 box(0,3.706,3.182,2.549,.144,.446,accent)
 box(0,1.615,4.928,2.189,.101,.102,accent)
 done(module)
 const arm=parts(mat)
 for(const s of [-1,1]){
  arm.box(s*.802,-.621,.137,.098,.81,.143,alloy)
  arm.rod([s*.667,-.137,.09],[s*.891,-.137,.09],.117,iron)
  arm.rod([s*.511,-.718,.15],[s*.718,-.718,.15],.092,tyre)
 }
 arm.box(0,-.725,.081,1.285,.674,.438,0x2271ba)
 arm.box(0,-.09,.078,1.39,.069,.489,blue)
 for(let j=-2;j<=2;j++)arm.box(j*.236,-.676,.299,.06,.581,.046,0x165a9a)
 const bin=arm.done(module)
 const packer=parts(mat)
 packer.box(0,0,0,2.148,.292,.418,alloy)
 packer.box(0,0,.231,2.042,.149,.037,gold)
 const blade=packer.done(module)
 return (live,t)=>{
  module.visible=live
  const lift=ease(t,.08,1.11)*(1-ease(t,2.07,3.15))
  const roll=ease(t,.95,1.72)*(1-ease(t,1.76,2.159))
  const press=ease(t,2.27,3.21)*(1-ease(t,3.35,4.09))
  bin.position.set(0,1.632+.75*lift,4.787-.443*lift);bin.rotation.x=roll*2.39
  blade.position.set(0,2.867-press*.907,3.81-.063*press)
 }
}
function build(v,mat,wheel,twin){
 const body=new T.Group(),m=parts(mat)
 body.matrixAutoUpdate=false
 flatbed(body,m,v);cabin(body,m,v)
 m.done(body)
 const action=v.kind==='dump'?tipper(body,mat,v):v.kind==='garbage'?recycler(body,mat,v):null
 const wheels=[]
 for(const s of [-1,1])for(const z of [-3.34,2.25,3.63]){
  const hub=(z<0?wheel:twin).clone()
  hub.position.set(s*(z<0?1.111:1.183),.57,z);body.add(hub)
  wheels.push({hub,s,z})
 }
 const lamps=parts(mat)
 for(const s of [-1,1]){
  lamps.box(s*1.005,.964,5.138,.431,.177,.017,0xff3631,-3)
  lamps.box(s*1.052,.742,-5.137,.491,.238,.02,0xc8f8ff,-4)
  lamps.box(s*.863,3.949,-3.323,.32,.141,.277,gold,-3)
 }
 const blink=lamps.done(body)
 const shade=new T.Mesh(new T.PlaneGeometry(5.15,13).rotateX(-PI*.5),new T.ShaderMaterial({
  transparent:true,depthWrite:false,vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p;void main(){gl_FragColor=vec4(.009,.013,.019,.82*(1.-smoothstep(.46,1.,pow(abs(p.x),4.)+pow(abs(p.y),4.))));}'
 }))
 shade.position.set(-.14,.067,.36);body.add(shade)
 return {body,tick(v,t){
  truckPose(v,body.matrix);body.matrixWorldNeedsUpdate=true
  shade.visible=!v.airborne&&!v.wading
  const on=busy(v,t)&&!v.loading&&!v.auto&&!v.aboard
  blink.visible=on?sin(14*(t-v.cycle))>.02:v.braking
  for(const {hub,z,s} of wheels)hub.rotation.set(-s*v.spin,(s<0?PI:0)-(z<0?.413*v.turn:0),0,'YXZ')
  action?.(!v.stock.length&&!v.loading,on?t-v.cycle:0)
 }}
}
function depot(mat,stop){
 const {box,rod,side,done,face}=parts(mat)
 const post=stop.kind==='garbage'?1:-1
 box(0,.012,0,5.33,.084,2.46,iron)
 for(let i=0;i<9;i++)box(-2.43+i*.602,.09,-post*1.17,.42,.02,.121,gold)
 for(const x of [-2.349,2.349]){
  rod([x,.08,post*.56],[x,3.21,post*.56],.065,silver)
  box(x,.08,post*.56,.31,1.08,.31,gold)
  for(let j=0;j<3;j++)box(x,.22+.29*j,post*.56,.32,.119,.32,black)
 }
 box(0,2.4,post*.56,4.981,.934,.164,black)
 if(stop.kind==='dump'){
  let seed=122
  const rng=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let i=0;i<154;i++){
   const x=rng()*3.65-1.825,z=rng()*1.3-.65,y=.11+(.76-.244*abs(x)-.34*abs(z))*rng()
   const top=[x,y+.42,z],col=[0x987753,0xb58a57,0x90603d,0xd5b185][i%4]
   const p=k=>[x+.344*cos(k*tau/5),.135,z+.32*sin(k*tau/5)]
   for(let k=0;k<5;k++)face(p(k),p(k+1),top,top,col,.06)
  }
 }else for(let j=-1;j<=1;j++){
  const x=j*1.363,z=-.19
  const color=[0x199279,0x0080b0,0xf39e29][j+1]
  side(x-.546,x+.546,[[z-.44,.26],[z-.57,1.41],[z+.57,1.41],[z+.44,.26]],color)
  box(x,1.401,z,1.21,.124,1.21,iron)
  box(x,1.527,z,.91,.057,.83,color)
  box(x,.78,z-.548,.51,.43,.08,ivory)
  for(const s of [-1,1])rod([x+s*.52,.24,z+.24],[x+s*.61,.24,z+.24],.161,tyre,.05,12)
 }
 const body=done(),label=stop.kind==='dump'?'GRAVEL':'RECYCLE'
 for(const s of [-1,1])body.add(badge(label,4.58,.79,0,2.868,.56*post+s*.088,s<0?PI:0,post===1?'#116750':'#884e15'))
 return body
}
// Foamy ring expands from the landing point while the wake stays with the
// floating vehicle. The wave samples match those used by the ocean shader.
function makeWash(scene,day){
 const uniforms={clock:{value:0},age:{value:0},power:{value:0},speed:{value:0},ripples:{value:waveTexture()},
  center:{value:new T.Vector2()},axes:{value:new T.Vector2()},flow:{value:0}}
 const surface=new T.Mesh(new T.PlaneGeometry(48,48,38,38).rotateX(-PI/2),new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,
  vertexShader:`
   uniform float clock;
   uniform float flow;
   varying vec2 local;
   varying vec2 place;
   void wave(vec2 p,vec2 k,float h,float freq,inout vec3 delta,inout vec3 crest){
    delta.y+=h*sin(dot(p,k)+clock*freq);
   }
   void main(){
    local=position.xz;
    vec3 p=(modelMatrix*vec4(position,1.)).xyz;
    place=p.xz;
    vec2 xz=p.xz; vec3 delta=vec3(0.),swell=vec3(0.);
    ${swellGLSL}
    p.y+=.12+delta.y*(1.-.9*flow*(1.-smoothstep(1.5,7.5,length(local))));
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   uniform float clock,age,power,speed;
   uniform sampler2D ripples;
   uniform vec2 center,axes;
   varying vec2 local,place;
   void main(){
    vec4 n=texture2D(ripples,place*.083+clock*vec2(.03,-.023));
    vec4 m=texture2D(ripples,(place+n.gr)*.29+clock*vec2(-.05,.044));
    vec2 d=place-center;
    vec2 u=vec2(dot(d,axes),dot(d,vec2(-axes.y,axes.x)));
    float ripple=length(u*vec2(1.,.79))+(n.r-.5)*1.18+(m.g-.5)*.51;
    float travel=age*(2.8+2.3*power);
    float surge=1.-smoothstep(.1,1.93,abs(ripple-2.03-travel));
    float echo=1.-smoothstep(.084,.65,abs(ripple-.94-.72*travel));
    float crest=(surge+.48*echo)*(1.-smoothstep(.2,2.17,age))*power;
    float wake=abs(local.x)-1.69-.147*max(0.,local.y)+(n.g-.5)*.93;
    float bow=(1.-smoothstep(.08,1.29,abs(wake)))*smoothstep(-5.6,-3.,local.y)*(1.-smoothstep(3.,14.,local.y));
    float foam=clamp((crest+bow*speed)*(.84*n.b+.62*n.a+1.06*m.b+.18*m.g),0.,.96);
    gl_FragColor=vec4(${day?'vec3(.81,.96,.95)':'vec3(.09,.35,.42)'},foam);
   }`
 }))
 scene.add(surface);surface.userData.noReflection=true
 // Droplets launch in radial fans from the two sides and the front axle.
 const vertices=[]
 let seed=90511
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let j=0;j<360;j++)vertices.push(rand()*tau,rand(),rand())
 const dots=new T.BufferGeometry()
 dots.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 const jet=new T.Points(dots,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
  vertexShader:`
   uniform float age,power;
   varying float opacity;
   void main(){
    float t=max(0.,age-position.z*.126);
    vec2 direction=vec2(cos(position.x),sin(position.x));
    vec3 p=vec3(direction.x*1.46,.27,direction.y*4.16);
    p.xz+=direction*(1.3+position.z*5.)*t;
    p.y+=t*((3.9+5.62*position.y)*power-8.4*t);
    opacity=(1.-smoothstep(.48,1.36,age))*smoothstep(-.13,.55,p.y);
    vec4 eye=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp((38.+position.z*94.)/max(1.,-eye.z),1.,18.);
   }`,
  fragmentShader:`
   varying float opacity;
   void main(){
    vec2 uv=gl_PointCoord*2.-1.;
    gl_FragColor=vec4(${day?'vec3(.86,.99,1.)':'vec3(.17,.49,.61)'},opacity*(1.-smoothstep(.23,1.,dot(uv,uv))));
   }`
 }))
 scene.add(jet);jet.frustumCulled=false;jet.userData.noReflection=true
 return (t,s)=>{
  const v=s.vehicle
  jet.visible=surface.visible=false
  if(v?.truck!==true||v.aboard||v.loading||v.auto||s.underwater)return
  const age=t-v.splashTime,live=age>=0&&age<2.2
  if(!live&&!v.wading)return
  surface.visible=true
  surface.position.set(v.x,sea,v.z);surface.rotation.y=v.yaw+(v.speed<0?PI:0)
  uniforms.clock.value=t%12000;uniforms.age.value=live?age:3
  uniforms.flow.value=s.waterDepth>.02?1:0
  uniforms.power.value=v.splashStrength||0
  uniforms.speed.value=v.wading?clamp(abs(v.speed)/7):0
  if(live){
   uniforms.center.value.set(v.splashX,v.splashZ)
   uniforms.axes.value.set(cos(v.splashYaw),-sin(v.splashYaw))
   jet.position.set(v.splashX,sea,v.splashZ);jet.rotation.y=v.splashYaw
   jet.visible=age<1.36
  }
 }
}
export function makeTrucks(scene,day){
 const wash=makeWash(scene,day)
 const mat=finish(day),wheel=tire(mat,false),twin=tire(mat,true),trucks=new Map()
 const stops=truckStops.map(stop=>{
  const m=depot(mat,stop),{x,z,laneZ}=stop
  m.position.set(x,roadY(x,laneZ),z)
  m.rotation.z=atan2(roadY(x+2.5,laneZ)-roadY(x-2.5,laneZ),5)
  scene.add(m);return m
 })
 return (t,cam,s)=>{
  wash(t,s)
  for(const [i,stop] of truckStops.entries()){
   const {x,z}=stop,m=stops[i]
   m.visible=!s.underwater&&hypot(x-cam.position.x,z-cam.position.z)<525
  }
  for(const v of s.rides){
   if(!v.truck)continue
   const near=!s.underwater&&hypot(v.x-cam.position.x,v.z-cam.position.z)<860
   let truck=trucks.get(v)
   if(!truck){
    if(!near)continue
    truck=build(v,mat,wheel,twin);trucks.set(v,truck);scene.add(truck.body)
   }
   truck.body.visible=near
   if(near)truck.tick(v,t)
  }
 }
}
