// Street vehicles and the continuous four-curve Skyrail. Units are metres.
import {registerSolids,obstacle,machinery} from './field.js'
import * as T from './three.js'
import {ground,coast,eastShore,edge} from './geography.js'
const {PI,cos,sin,abs,max,min,exp,hypot,atan2}=Math,tau=2*PI
const clamp=(v,l,h)=>max(l,min(h,v))
const R=27,A=R*PI*.5,H=1176-2*R,W=672-2*R,loop=2*(H+W+2*A)
const height=15
// Exact tangents on straights and arcs keep every carriage on both rails.
function rail(distance){
 let d=((distance%loop)+loop)%loop
 const arc=(x,z,a)=>({x:x+R*cos(a),z:z-R*sin(a),yaw:a})
 if(d<H)return {x:84,z:561-d,yaw:0}
 d-=H;if(d<A)return arc(57,-561,d/R)
 d-=A;if(d<W)return {x:57-d,z:-588,yaw:PI*.5}
 d-=W;if(d<A)return arc(-561,-561,PI*.5+d/R)
 d-=A;if(d<H)return {x:-588,z:-561+d,yaw:PI}
 d-=H;if(d<A)return arc(-561,561,PI+d/R)
 d-=A;if(d<W)return {x:-561+d,z:588,yaw:PI*1.5}
 d-=W;return arc(57,561,PI*1.5+d/R)
}
const supports=[]
for(let i=0;i<Math.round(loop/27.34);i++){
 const p=rail(i*loop/Math.round(loop/27.34))
 if(abs(p.x-Math.round(p.x/84)*84)<13&&abs(p.z-Math.round(p.z/84)*84)<13)continue
 supports.push(p)
}
const trainCars=v=>[0,1,2].map(i=>rail(v.distance+i*15.543))
export function createRides(buildings=[]){
 if(buildings.length)registerSolids(buildings,supports,rail,loop)
 function unit(kind,name,x,z,yaw,top,back,raise,aim){
  return {kind,name,x,z,y:ground(x,z),yaw,top,back,raise,aim,speed:0,turn:0,spin:0,pitch:0,bank:0,swipe:0}
 }
 const train=unit('train','Skyrail Express',84,265,0,82,20,10,3.4)
 train.y=height;train.distance=296;train.cars=trainCars(train)
 return [
  unit('car','Dawn GT',0,265,0,86,8.6,3.57,1.14),
  unit('jeep','Dune 4×4',eastShore(255)-7,255,-PI/2,63,9.5,4.21,1.46),
  train,
  unit('heli','Kestrel helicopter',-84,265,.04,102,17,6.8,2.6)
 ]
}
function drive(v,dt,input,world){
 v.impact=0;v.contact=null
 const throttle=clamp(input.f||0,-1,1),r=clamp(input.r||0,-1,1)
 const helicopter=v.kind==='heli',train=v.kind==='train'
 const swimming=!train&&!helicopter&&coast(v.x,v.z)<0
 const target=throttle*(swimming?17:v.top)*(throttle<0?(train?.7:.34):input.boost?1:.56)*(.44+.56*abs(throttle))
 const rate=train?1.1:helicopter?2.8:!throttle?2.34:target*v.speed<0?6.65:2.46
 v.speed+=(target-v.speed)*(1-exp(-dt*rate))
 if(abs(v.speed)<.03)v.speed=0
 const travel=dt*v.speed
 v.spin+=travel/(v.kind==='jeep'?.489:.39)
 if(train){
  v.distance=(v.distance+travel+loop)%loop
  v.cars=trainCars(v);const p=v.cars[0]
  v.x=p.x;v.z=p.z;v.yaw+=atan2(sin(p.yaw-v.yaw),cos(p.yaw-v.yaw))
  return
 }
 const lock=clamp(r+v.swipe*2.45,-1,1)
 v.turn+=(lock-v.turn)*(1-exp(-dt*11.3))
 // Cars turn on rolling wheels. Screen steering can be set before pulling
 // away and never instantly rotates the body through a parked vehicle.
 const rateTurn=helicopter?1.63:clamp(v.speed/6.82,-1,1)*(1.92-1.01*abs(v.speed)/v.top)
 v.yaw-=v.turn*dt*rateTurn
 v.swipe*=exp(-dt*(abs(rateTurn)*2.1+.74))
 const clear=(x,z,h)=>{
  if(abs(x)>edge-17||abs(z)>edge-17)return false
  if(!helicopter&&max(abs(x),abs(z))>edge-3){v.contact='shore';return false}
  const gap=helicopter?6.53:2.55,lo=h+.32,hi=h+(helicopter?4.7:2.11)
  const hit=obstacle(x,z,lo,hi,gap,!helicopter)||(world&&machinery(world,x,z,lo,hi,gap,v))
  if(hit){v.contact=hit.type;return false}
  return true
 }
 const s=sin(v.yaw),c=cos(v.yaw)
 if(helicopter){
  const autoLift=throttle?ground(v.x,v.z)+5:ground(v.x,v.z)
  let h=clamp(v.y+dt*(input.up||0)*(input.boost?57:31),ground(v.x,v.z),1100)
  if(!input.up&&h<autoLift)h=min(autoLift,h+dt*8)
  const from=v.y,n=max(1,Math.ceil(abs(h-from)/.91))
  for(let i=1;i<=n;i++){
   const at=from+(h-from)*i/n
   if(clear(v.x,v.z,at))v.y=at
   else{v.impact=abs(h-from)/max(dt,.001);break}
  }
 }
 const N=max(1,Math.ceil(abs(travel)/.81)),dx=-s*travel/N,dz=-c*travel/N
 const startX=v.x,startZ=v.z
 for(let i=0;i<N&&travel;i++){
  let advanced=false
  for(const axis of ['x','z']){
   const step=axis==='x'?dx:dz
   if(!step)continue
   const x=v.x+(axis==='x'?step:0),z=v.z+(axis==='z'?step:0)
   const h=ground(x,z)
   if((helicopter||abs(h-v.y)<.36+.56*abs(step))&&clear(x,z,helicopter?max(v.y,h):h)){
    v.x=x;v.z=z;v.y=helicopter?max(v.y,h):h;advanced=true
   }else v.impact=max(v.impact,abs(step)*N/dt)
  }
  if(!advanced)break
 }
 const moved=hypot(v.x-startX,v.z-startZ)
 if(moved<abs(travel)-.00001){
  v.spin+=(Math.sign(travel)*moved-travel)/(v.kind==='jeep'?.489:.39)
  v.speed=Math.sign(v.speed)*moved/dt
 }
 if(helicopter){
  v.y=max(v.y,ground(v.x,v.z))
  v.pitch+=(-.22*v.speed/v.top-v.pitch)*(1-exp(-dt*6))
  v.bank+=(-v.turn*.34-v.bank)*(1-exp(-dt*6))
 }else{
  v.y=ground(v.x,v.z)
  v.pitch=atan2(ground(v.x-s*1.53,v.z-c*1.53)-ground(v.x+s*1.53,v.z+c*1.53),3.06)
  v.bank=atan2(ground(v.x+c,v.z-s)-ground(v.x-c,v.z+s),2)+v.turn*.074*v.speed/v.top
 }
}
export function moveRides(rides,dt,t,active,input={},s){
 for(const v of rides||[]){
   if(v.truck)continue
  if(v===active)drive(v,dt,input,s)
  else{v.speed=0;v.turn=0;if(v.kind==='heli'){v.pitch*=.8;v.bank*=.8}}
 }
}

const dark=0x14202a,rubber=0x101216,metal=0x8995a0,chrome=0xc9d1d2,white=0xf6f2eb,
 glass=0x164657,coral=0xe1331c,amber=0xffbb36,blue=0x116e99,aqua=0x00bfd0
// Bake paint groups into one mesh per independently moving component.
function surfaces(day){
 const pos=[],shade=[],ids=[],C=new T.Color()
 function quad(a,b,c,d,col,k=1){
  const i=pos.length/3
  C.set(col);const glow=k<0?1:0
  for(const p of [a,b,c,d]){
   pos.push(...p);shade.push(C.r*abs(k),C.g*abs(k),C.b*abs(k),glow)
  }
  ids.push(i,i+1,i+2,i,i+2,i+3)
 }
 function box(x,y,z,w,h,d,col,k=1){
  const p=(u,v,t)=>[x+w*u*.5,y+v*h,z+t*d*.5]
  const a=p(-1,0,1),b=p(1,0,1),c=p(1,0,-1),D=p(-1,0,-1)
  const A=p(-1,1,1),B=p(1,1,1),U=p(1,1,-1),V=p(-1,1,-1)
  quad(a,b,B,A,col,k);quad(b,c,U,B,col,k);quad(c,D,V,U,col,k);quad(D,a,A,V,col,k)
  quad(A,B,U,V,col,k);quad(a,b,c,D,col,k)
 }
 function rod(a,b,r,col,k=1,N=6,R=r){
  const dir=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize()
  const u=new T.Vector3().crossVectors(dir,abs(dir.y)>.96?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize()
  const v=new T.Vector3().crossVectors(dir,u)
  const point=(p,i,r)=>p.map((x,j)=>x+r*(u.getComponent(j)*cos(i*tau/N)+v.getComponent(j)*sin(i*tau/N)))
  for(let i=0;i<N;i++){
   const A=point(a,i,r),B=point(a,i+1,r),E=point(b,i+1,R),F=point(b,i,R)
   quad(A,B,E,F,col,k);quad(A,B,a,a,col,k);quad(F,E,b,b,col,k)
  }
 }
 // Closed sequence of chamfered cross-sections from front to back.
 function hull(rows,c,upper=c){
  const profiles=rows.map(([z,w,y,h,top=.81])=>[
   [-w*.89,y,z],[-w,y+.11,z],[-w,h-.18,z],[-w*top,h,z],
   [w*top,h,z],[w,h-.18,z],[w,y+.11,z],[w*.89,y,z]
  ])
  for(let i=0;i<profiles.length;i++){
   const a=profiles[i]
   if(i===0||i===profiles.length-1)for(let j=0;j<3;j++)quad(a[j],a[j+1],a[6-j],a[7-j],c)
   if(i===0)continue
   const b=profiles[i-1]
   for(let j=0;j<8;j++)quad(a[j],b[j],b[(j+1)%8],a[(j+1)%8],j===3?upper:j===7?dark:c)
  }
 }
 function finish(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('tint',new T.Float32BufferAttribute(shade,4));g.setIndex(ids)
  const mat=new T.ShaderMaterial({
   side:T.DoubleSide,fog:true,uniforms:T.UniformsUtils.clone(T.UniformsLib.fog),
   vertexShader:`
    #include <fog_pars_vertex>
    attribute vec4 tint;
    varying vec4 paint;
    varying vec3 ray;
    void main(){
     paint=tint;
     vec4 world=modelMatrix*vec4(position,1.);
     ray=cameraPosition-world.xyz;
     vec4 mvPosition=viewMatrix*world;
     gl_Position=projectionMatrix*mvPosition;
     #include <fog_vertex>
    }`,
   fragmentShader:`
    #include <fog_pars_fragment>
    varying vec4 paint;
    varying vec3 ray;
    void main(){
     vec3 n=normalize(cross(dFdx(ray),dFdy(ray))),v=normalize(ray);
     vec3 r=reflect(-v,n),light=normalize(vec3(.166,.242,-1.));
     float glint=pow(max(0.,dot(r,light)),32.);
     float rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
     vec3 rgb=paint.rgb*(vec3(.43,.51,.59)*(.96+.27*n.y)+vec3(.98,.79,.6)*max(0.,dot(n,light)));
     rgb+=(.025+.19*rim)*mix(vec3(.15,.19,.20),vec3(.57,.79,.99),smoothstep(-.2,.16,r.y));
     rgb+=vec3(.99,.89,.68)*glint*.77;
     rgb*=${day?'vec3(1.)':'vec3(.34,.49,.91)'};
     gl_FragColor=vec4(mix(rgb,paint.rgb,paint.a),1.);
     #include <colorspace_fragment>
     #include <fog_fragment>
    }`
  })
  return new T.Mesh(g,mat)
 }
 return {quad,rod,box,hull,finish}
}
function label(text,w,h,x,y,z,day,color='#101923'){
 const el=document.createElement('canvas');el.width=512;el.height=128
 const g=el.getContext('2d');g.fillStyle=color;g.fillRect(0,0,512,128)
 g.textAlign='center';g.textBaseline='middle';g.fillStyle='#e2f4ff'
 g.font='900 90px Race,Arial,sans-serif';g.fillText(text,256,68,476)
 const m=new T.CanvasTexture(el);m.colorSpace=T.SRGBColorSpace
 const board=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:m}))
 board.position.set(x,y,z)
 return board
}
function contact(w,d){
 const m=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-PI*.5),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p;void main(){gl_FragColor=vec4(.003,.01,.015,.77*(1.-smoothstep(.28,1.,dot(p,p))));}'
 }))
 m.userData.noReflection=true
 return m
}
function wheel(day,jeep){
 const m=surfaces(day),{rod,quad}=m
 const R=jeep?.49:.39,r=R*.68
 const p=(x,a,d)=>[x,d*cos(a),d*sin(a)]
 rod([-.16,0,0],[.16,0,0],R,rubber,1,28)
 for(let s of [-1,1]){
  const hub=(x,u)=>rod([s*x,0,0],[s*(x+.017),0,0],u,chrome,.8,20)
  hub(.16,r)
  rod([s*.179,0,0],[s*.188,0,0],r*.91,0x252a2b,1,22)
  for(let i=0;i<7;i++){
   const a=tau*i/7,x=s*.196
   quad(p(x,a-.26,r*.17),p(x,a-.13,r*.953),p(x,a+.09,r*.953),p(x,a+.26,r*.17),jeep?metal:chrome)
  }
  hub(.201,r*.25)
 }
 return m.finish()
}
function automobile(day,jeep){
 const m=surfaces(day),{box,rod,hull,quad}=m
 const col=jeep?0xe8aa32:0x137cb8,H=jeep?1.46:1.01,D=jeep?2.38:2.56
 const T=jeep?2.38:1.54
 hull([[-D,.932,.25,H-.12],[-D+.43,1.102,.23,H-.03],[-1.22,1.126,.21,H],[0,1.096,.2,H],[1.53,1.163,.2,H+.072],[D,1.092,.24,H]],col)
 const front=jeep?-1.21:-1.3,rear=jeep?2.29:1.92,a=jeep?-.87:-.419,b=jeep?2.16:.84
 const win=jeep?.918:.778
 for(let s of [-1,1]){
  quad([s*1.03,H,front],[s*win,T,a],[s*win,T,b],[s*1.058,H+.02,rear],glass)
  rod([s*1.03,H,front],[s*win,T,a],.051,col)
  rod([s*1.058,H+.02,rear],[s*win,T,b],.069,col)
  rod([s*1.06,H,.39],[s*win,T,.39],.042,dark)
  rod([s*1.07,H+.02,rear],[s*1.06,H,front],.027,chrome)
  box(s*1.113,.23,.01,.099,.136,3.86,dark)
  box(s*1.165,H-.022,-.65,.242,.123,.251,col)
  box(s*.68,H-.344,-D-.028,.43,.082,.09,0xcff9ff,-2.5)
  box(s*.715,H-.294,D+.034,.518,.083,.083,0xff210d,-2.4)
  box(s*.75,H-.399,D+.031,.392,.052,.072,0xff4816,-1.9)
  box(s*.901,H-.41,-D-.022,.12,.038,.06,amber,-1.46)
  rod([s*.69,.315,D-.1],[s*.69,.315,D+.135],.096,chrome,1,14)
  rod([s*.69,.315,D+.136],[s*.69,.315,D+.148],.079,rubber,1,14)
 }
 quad([-1.03,H,front],[-win,T,a],[win,T,a],[1.03,H,front],glass)
 quad([-1.06,H+.02,rear],[-win,T,b],[win,T,b],[1.06,H+.02,rear],glass)
 box(0,T,(a+b)*.5,2*win+.077,.077,b-a+.11,jeep?dark:col)
 box(0,.47,-D-.018,1.129,H-.674,.046,dark)
 box(0,.241,D+.011,2.11,.17,.104,dark)
 if(jeep){
  box(0,.344,D+.04,2.28,.21,.19,dark)
  for(let i=-3;i<=3;i++)box(i*.143,.51,-D-.086,.054,.609,.04,chrome)
  for(let s of [-1,1])rod([s*.77,T+.159,-.72],[s*.77,T+.159,2.15],.062,metal)
  for(let i=0;i<5;i++)box(0,T+.069,i*.633-.612,1.61,.092,.101,dark)
  rod([0,1.46,D],[0,1.46,D+.32],.493,rubber,1,24)
  rod([0,1.46,D+.32],[0,1.46,D+.35],.319,metal,1,16)
  rod([0,1.46,D+.35],[0,1.46,D+.39],.259,dark,1,16)
  for(let s of [-1,1])for(let j of [-1,1])box(1.11*s,1.016,j*1.55,.289,.116,1.31,dark)
 }else{
  // Racing stripes continue over the roof and the boot lid.
  for(const side of [-1,1]){
   box(.158*side,T+.078,.5*(a+b),.206,.006,b-a+.094,0xd3edf1)
   box(.333*side,T+.078,.5*(a+b),.044,.006,b-a+.094,dark)
   box(.158*side,H+.065,2.193,.206,.006,.51,0xd3edf1)
   box(.158*side,H+.016,-1.755,.206,.022,.987,0xd3edf1)
   rod([side*.89,.405,D+.023],[side*.97,.632,D+.035],.038,dark)
  }
  box(0,.68,D+.037,1.93,.041,.063,0xff241a,-1.78)
  box(0,.528,D+.002,1.552,.247,.04,dark)
  for(let i=-3;i<=3;i++)box(i*.14,.161,D-.017,.055,.11,.26,dark)
  for(let s of [-1,1])box(s*.668,1.019,2.21,.072,.193,.183,dark)
  box(0,1.208,2.21,2.22,.057,.277,dark)
  box(0,1.224,2.346,1.314,.031,.026,0xff2721,-1.84)
 }
 const body=m.finish(),tire=wheel(day,jeep),wheels=[]
 for(const s of [-1,1])for(const q of [-1,1]){
  const u=tire.clone()
  u.position.set(s*(jeep?1.165:1.088),jeep?.49:.39,q*1.55)
  body.add(u);wheels.push(u)
 }
 body.add(label('ZENIX',.677,.176,0,jeep?.78:.55,D+.092,day))
 const shadow=contact(4.31,7.86);shadow.position.y=.086;body.add(shadow)
 return {body,tick(v){for(const w of wheels)w.rotation.set(-v.spin,w.position.z<0?-v.turn*.42:0,0,'YXZ')}}
}

function track(scene,day){
 const deck=surfaces(day),{box,quad,rod}=deck
 // Extrude the viaduct, running rails and guide strips along one spline.
 const sections=Math.ceil(loop/1.55)
 let previous
 for(let i=0;i<=sections;i++){
  const t=loop*i/sections,{x,z,yaw}=rail(t)
  const c=cos(yaw),s=sin(yaw)
  const p=(l,h,d=0)=>[x+c*l-s*d,height+h,z-s*l-c*d]
  if(previous){
   const strip=(a,b,c,d,col,k=1)=>quad(previous(a,b),previous(c,d),p(c,d),p(a,b),col,k)
   strip(-2.32,-.317,2.32,-.317,0x65665e)
   strip(-1.44,-1.34,1.44,-1.34,0x5e605f)
   quad(p(-1.44,-.289,-.15),p(1.44,-.289,-.15),p(1.44,-.289,.15),p(-1.44,-.289,.15),0x40392d)
   for(const side of [-1,1]){
    const X=.928*side
    strip(X-.069,-.29,X-.069,-.05,metal);strip(X+.069,-.29,X+.069,-.05,metal)
    strip(X-.078,-.049,X+.078,-.049,chrome)
    strip(2.31*side,-.317,2.31*side,-.914,0x939998)
    strip(2.31*side,-.914,1.44*side,-1.34,0x647173)
    strip(2.32*side,-.511,2.32*side,-.411,aqua,-1.25)
    strip(2.14*side,-.29,2.29*side,-.29,0xe2ad42)
   }
  }
  previous=p
 }
 for(const {x,z} of supports){
  box(x,0,z,1.46,13.82,1.46,0x8d938d)
  box(x,0,z,2.12,1.46,2.12,0x585d5b)
  box(x,12.91,z,2.74,.893,2.74,0x7a8789)
  box(x,1.46,z,1.55,.377,1.55,0xde9c22)
 }
 const station=(x,z,sign)=>{
  for(const s of [-1,1]){
   const X=x+s*4.43
   box(X,height-.51,z,4.31,1.36,56,metal)
   box(x+s*2.58,height+.851,z,.286,.035,56,amber)
   box(X,height+4.99,z,4.79,.32,48,0x15415a)
   box(X,height+4.88,z,3.79,.091,47,0xc5fff4,-1.22)
   for(let j=-3;j<=3;j++){
    const Z=z+j*7.81
    box(X+s*.93,height+.86,Z,.31,4.119,.36,white)
    box(X,height+4.716,Z,4.22,.17,.31,dark)
    box(X+s*1.963,height+.86,Z,.166,1.13,.144,chrome)
    if(j!==3)box(X+s*1.963,height+1.931,Z+3.903,.13,.09,7.88,chrome)
    if(j%2)box(X+s*.65,height+.91,Z-1.87,.73,.49,2.42,blue)
   }
   for(let j=0;j<25;j++)box(X,(j+.5)*.622,z+43.1-j*.612,3.11,.619,.631,0x8f958e)
   rod([X+s*1.44,1.523,z+43.1],[X+s*1.44,16.92,z+28],.069,chrome)
   const board=label(sign,5.18,1.18,X,height+4.86,z+24.25,day)
   scene.add(board)
  }
 }
 station(84,251,'ZENIX CENTRAL')
 station(-588,8,'WEST GATE')
 const mesh=deck.finish()
 scene.add(mesh)
 return mesh
}

function express(day){
 const m=surfaces(day),{hull,box,rod,quad}=m
 hull([[-7.41,1.41,.34,2.84],[-6.52,1.753,.28,3.65],[-5.8,1.76,.26,3.88],[5.8,1.76,.26,3.88],[6.52,1.75,.28,3.65],[7.41,1.41,.34,2.84]],white,blue)
 for(let s of [-1,1]){
  box(s*1.776,1.76,0,.063,1.427,11.584,glass)
  for(let i=-3;i<=3;i++){
   const z=i*1.632
   box(s*1.817,1.747,z,.032,1.464,.146,white)
   if(abs(i)===2){
    box(s*1.844,.73,z,.033,2.69,1.27,0x12547a)
    box(s*1.867,1.875,z,.033,1.363,1.051,glass)
    box(s*1.898,.77,z,.029,2.611,.044,dark)
   }
  }
  box(s*1.788,.957,0,.038,.48,11.6,blue)
  box(s*1.792,.931,0,.04,.064,11.6,aqua,-1.12)
  for(let i of [-1,1])for(let j of [-1,1]){
   const z=i*4.76+.526*j
   rod([s*.85,.32,z],[s*1.149,.32,z],.362,rubber,1,16)
   rod([s*1.149,.32,z],[s*1.212,.32,z],.182,metal,1,14)
  }
  box(0,1.44,s*7.441,2.782,1.35,.081,glass)
  quad([-1.39,2.79,s*7.49],[1.39,2.79,s*7.49],[1.45,3.52,s*6.734],[-1.45,3.52,s*6.734],0x172f43)
  box(0,.448,s*7.449,2.69,.968,.098,blue)
  box(0,.543,s*7.619,1.443,.383,.261,dark)
  for(let i of [-1,1]){
   box(i*.992,1.102,s*7.536,.511,.116,.051,s>0?0xff2020:0xfff8d4,-3.2)
   box(i*.992,.876,s*7.528,.316,.069,.032,amber,-2)
  }
  box(0,3.88,s*2.96,2.26,.131,4.84,metal)
  for(let n=0;n<13;n++)box(0,4.015,s*(1+n*.307),1.937,.051,.112,dark)
 }
 const body=m.finish()
 body.add(label('ZENIX',1.71,.436,0,2.376,7.505,day))
 for(const s of [-1,1]){
  const tag=label('SKYRAIL',2.73,.61,1.811*s,1.138,0,day,'#12365b')
  tag.rotation.y=s*PI*.5;body.add(tag)
 }
 return body
}

function helicopter(day){
 const m=surfaces(day),{hull,box,rod,quad}=m
 hull([[-3.22,.641,1.01,1.86],[-2.82,1.124,.735,2.648],[-1.62,1.43,.49,3.26],
  [-.62,1.538,.48,3.47],[1.149,1.407,.591,3.481],[2.11,1.096,1.149,3.241],[2.864,.46,1.811,2.9]],coral,white)
 for(let s of [-1,1]){
  quad([0,1.77,-3.273],[s*1.048,1.837,-3.089],[s*1.18,3.177,-1.843],[0,3.3,-1.824],glass)
  quad([s*1.058,1.851,-3.092],[s*1.493,1.816,-1.591],[s*1.446,3.061,-1.551],[s*1.18,3.177,-1.843],glass)
  quad([s*1.493,1.816,-1.591],[s*1.591,1.816,-.471],[s*1.581,3.072,-.443],[s*1.446,3.061,-1.551],glass)
  rod([s*1.062,1.849,-3.095],[s*1.183,3.19,-1.846],.039,metal)
  rod([s*1.49,1.811,-1.596],[s*1.596,1.811,-.412],.041,chrome)
  rod([s*1.526,1.318,-.494],[s*1.439,1.32,1.072],.054,chrome)
  rod([s*1.523,.893,-.46],[s*1.459,.928,1.121],.043,white)
  quad([s*1.559,1.81,-.346],[s*1.429,1.83,1.069],[s*1.421,3.059,1.076],[s*1.543,3.067,-.35],glass)
  rod([s*1.537,1.762,-.412],[s*1.536,3.179,-.433],.068,white)
  rod([s*1.433,.79,-1.54],[s*1.5,1.79,-1.54],.04,chrome)
  rod([s*1.524,1.004,-.47],[s*1.446,1.073,1.12],.14,white)
  for(let j of [-1,1])rod([s*.82,.82,j*1.351],[s*1.771,.143,j*1.359],.116,dark)
  rod([s*1.774,.122,-2.482],[s*1.774,.122,2.55],.112,dark)
  rod([s*1.774,.122,-2.482],[s*1.761,.467,-2.994],.112,dark)
  rod([s*.647,3.148,-.341],[s*.588,3.176,2.818],.475,white,1,14,.269)
  rod([s*.589,3.176,2.818],[s*.588,3.172,2.972],.219,dark,1,14)
  box(s*1.39,1.439,-1.562,.14,.173,.274,s>0?0x2effac:0xff3211,-4)
 }
 rod([0,1.82,-3.27],[0,3.29,-1.823],.054,white)
 rod([0,2.393,2.32],[0,3.693,9.062],.51,white,1,16,.169)
 rod([0,2.664,3.79],[0,3.563,8.46],.441,coral,1,12,.207)
 for(let s of [-1,1])quad([s*.094,3.412,7.815],[s*.094,3.412,9.163],[s*.094,5.21,9.392],[s*.094,5.21,8.899],coral)
 box(0,3.416,7.409,3.72,.103,.86,white);box(0,5.19,9.164,.254,.14,.322,0xff2b11,-4)
 rod([0,3.33,0],[0,4.177,0],.173,metal)
 rod([0,4.153,0],[0,4.337,0],.372,dark)
 const body=m.finish(),main=surfaces(day),tail=surfaces(day)
 for(const s of [-1,1]){
  const emblem=label('ZENIX',1.64,.41,s*1.559,1.5,.324,day,'#c82b16')
  emblem.rotation.y=s*PI*.5;body.add(emblem)
 }
 for(let i=0;i<4;i++){
  const a=i*PI*.5,c=cos(a),s=sin(a)
  const point=(t,d)=>[c*t-s*d,0,s*t+c*d]
  main.quad(point(.221,-.186),point(.221,.157),point(7.08,.565),point(7.08,.311),dark)
  main.quad(point(7.08,.311),point(7.08,.565),point(7.409,.565),point(7.409,.351),amber)
  tail.rod([0,0,0],[0,1.47*c,1.47*s],.088,dark)
  tail.rod([0,1.24*c,1.24*s],[0,1.47*c,1.47*s],.094,amber)
 }
 const mainRotor=main.finish(),tailRotor=tail.finish()
 mainRotor.position.set(0,4.254,0);tailRotor.position.set(.265,3.859,8.823)
 body.add(mainRotor,tailRotor)
 return {body,tick(v,dt){mainRotor.rotation.y+=dt;tailRotor.rotation.x+=dt*1.64}}
}
export function makeRides(scene,day){
 const street=track(scene,day)
 const drive={car:automobile(day,false),jeep:automobile(day,true),heli:helicopter(day)}
 for(const obj of Object.values(drive))scene.add(obj.body)
 const back=express(day),cars=[back,back.clone(),back.clone()]
 scene.add(...cars)
 const pad=surfaces(day)
 for(let i=0;i<48;i++){
  const p=(j,r)=>[-84+r*cos(j*tau/48),.073,265+r*sin(j*tau/48)]
  pad.quad(p(i,6.34),p(i+1,6.34),p(i+1,6.67),p(i,6.67),amber)
 }
 for(let i of [-1,1])pad.box(-84+i*1.46,.057,265,.57,.02,4.914,white)
 pad.box(-84,.057,265,2.92,.021,.543,white)
 scene.add(pad.finish())
 const shadow=contact(8,12);scene.add(shadow)
 let last=0
 return (t,camera,s)=>{
  const dt=clamp(t-last,0,.12);last=t
  street.visible=!s.underwater&&hypot(camera.position.x,camera.position.z)<2250
  for(const v of s.rides||[]){
   if(v.truck)continue
   const close=(!s.underwater||v===s.vehicle)&&hypot(camera.position.x-v.x,camera.position.z-v.z)<1300
   if(v.kind==='train'){
    for(let i=0;i<cars.length;i++){
     const p=rail(v.distance+i*15.543),car=cars[i]
     car.visible=close;car.position.set(p.x,height,p.z);car.rotation.y=p.yaw
    }
   }else{
    const obj=drive[v.kind],m=obj.body
    m.visible=close;m.position.set(v.x,v.y,v.z);m.rotation.set(v.pitch,v.yaw,v.bank,'YXZ')
    obj.tick(v,dt*(s.vehicle===v||v.y>2?26:1.48))
    if(v.kind==='heli'){
     const g=ground(v.x,v.z);shadow.position.set(v.x,g+.086,v.z)
     shadow.visible=close&&!s.underwater&&v.y-g<28;shadow.rotation.y=v.yaw
    }
   }
  }
 }
}
