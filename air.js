// A single dynamic pool for spray, dry grit and spinning leaves. Each
// particle retains its point of origin in world space when the pilot turns.
import * as T from './three.js'
import {ground,sea,coast} from './geography.js'
const {min,max,cos,sin,PI}=Math
export function makeAir(scene,day){
 const n=284,g=new T.BufferGeometry()
 const attr=(key,k)=>{
  const a=new T.BufferAttribute(new Float32Array(n*k),k)
  a.setUsage(T.DynamicDrawUsage)
  g.setAttribute(key,a);return a
 }
 const at=attr('position',3),push=attr('force',3),birth=attr('birth',4)
 const clock={value:0},pixels={value:600}
 const cloud=new T.Points(g,new T.ShaderMaterial({
  uniforms:{clock,pixels},transparent:true,depthWrite:false,
  vertexShader:`
   uniform float clock,pixels;
   attribute vec3 force;
   attribute vec4 birth;
   varying vec4 ink;
   varying float kind;
   varying vec2 axis;
   void main(){
    kind=birth.w;
    float t=max(clock-birth.x,0.);
    float k=clamp(t/max(.001,birth.y),0.,1.);
    float seed=dot(position.xz,vec2(.41,.66))+force.z;
    bool leaf=kind>1.5;
    bool water=kind>.5&&kind<1.5;
    float drag=leaf?2.05:water?1.16:1.47;
    vec3 pt=position+force*((1.-exp(-t*drag))/drag);
    float angle=seed+(leaf?7.:2.)*t;
    axis=vec2(cos(angle),sin(angle));
    float size=birth.z;
    if(leaf){
      pt.xz+=vec2(.31*t,.06*t)+.34*t*axis;
      pt.y-=t*t*1.32;
      ink=vec4(mix(vec3(.098,.211,.028),vec3(.67,.55,.125),.52+.48*sin(seed)),1.);
    }else if(water){
      pt.y-=3.95*t*t;size*=1.-.59*k;
      ink=vec4(.78,.94,1.,.87);
    }else{
      size*=.56+1.92*k;
      pt.y+=t*.21;
      ink=vec4(mix(vec3(.38,.33,.27),vec3(.89,.68,.41),.5+.5*sin(seed)),.29);
    }
    vec4 eye=viewMatrix*vec4(pt,1.);
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp(pixels*size/max(.2,-eye.z),1.,115.);
    ink.a*=smoothstep(.16,1.1,-eye.z)*(1.-smoothstep(.14,1.,k))*step(.001,birth.y);
   }`,
  fragmentShader:`
   varying vec4 ink;
   varying float kind;
   varying vec2 axis;
   void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float d=dot(p,p);
    float alpha=pow(max(0.,1.-d),2.);
    if(kind>.5&&kind<1.5)alpha=1.-smoothstep(.02,1.,d);
    if(kind>1.5){
     vec2 q=mat2(axis.x,-axis.y,axis.y,axis.x)*p;
     alpha=1.-smoothstep(.69,.98,abs(q.y)*2.35+q.x*q.x);
    }
    gl_FragColor=vec4(ink.rgb*${day?'1.':'.42'},ink.a*alpha);
   }`
 }))
 cloud.frustumCulled=false;cloud.userData.noReflection=true;scene.add(cloud)
 let i=0,last=null,owner,cool=0,alive=0,seed=1793
 function rnd(){return (seed=seed*16807%2147483647)/2147483647}
 function emit(t,kind,x,y,z,dx,dy,dz,size,life){
  at.setXYZ(i,x,y,z);push.setXYZ(i,dx,dy,dz);birth.setXYZW(i,t,life,size,kind)
  alive=max(alive,t+life);i=(i+1)%n
 }
 return (s,h)=>{
  const {t,bump:b,mode,x,y,z}=s
  if(owner!==mode){alive=0;birth.array.fill(0);birth.needsUpdate=true;owner=mode}
  const prior=i
  clock.value=t;pixels.value=h
  if(b&&last!==b&&t-b.time<.6&&b.type!=='bird'&&b.type!=='animal'){
   last=b
   const green=['tree','leaves'].includes(b.type),wet=['splash','shore'].includes(b.type)
   const count=(green?34:wet?62:31)*(.57+.43*b.force)
   for(let j=0;j<count;j++){
    const a=rnd()*PI*2,f=(1.4+4.9*rnd())*(.49+.58*b.force)
    const leaf=green&&rnd()<.8
    const side=rnd()-.5
    emit(t,leaf?2:wet?1:0,b.x+.41*cos(a)+b.nx*.32,wet?sea+.18:b.y+side*.69,b.z+.41*sin(a)+b.nz*.32,
      (cos(a)+b.nx*.82)*f,(.13+rnd())*f*(wet?1.23:.85)+b.ny*1.84,(sin(a)+b.nz*.82)*f,
      (leaf?.17:wet?.09:.79)*(.42+rnd()),(leaf?1.6:wet?.76:.85)*(.62+.58*rnd()))
   }
  }
  // The downdraft picks up beach sand, loose foliage or surface droplets.
  if(t>cool&&y<70&&(mode==='drone'||mode==='ride'&&s.vehicle.kind!=='train')){
   cool=t+.042
   const hover=mode==='drone'||s.vehicle.kind==='heli',floor=ground(x,z),gap=y-floor
   if(gap<9&&(hover||s.speed>5)){
    const d=coast(x,z),wet=d<=0
    if(hover||!wet&&max(Math.abs(x),Math.abs(z))>856){
     const pressure=hover?max(0,(9-gap)/6):min(1,s.speed/32)
     const q=sin(s.yaw),c=cos(s.yaw)
     for(let j=0;j<pressure*(wet?17:7);j++){
      const a=rnd()*PI*2,r=hover?1.7+2*rnd():.88
      const u=hover?cos(a):q*1.89+c*(j%2?1:-1),v=hover?sin(a):c*1.89-q*(j%2?1:-1)
      const X=x+r*u,Z=z+r*v,H=wet?sea+.21:ground(X,Z)+.135
      const leaf=!wet&&d>49&&rnd()<.34
      emit(t,leaf?2:wet?1:0,X,H,Z,u*3.1,wet?1.1+1.68*rnd():.31+1.16*rnd(),v*3.1,(leaf?.15:wet?.063:.96)*(.68+rnd()),wet?.52:.91)
     }
    }
   }
  }
  cloud.visible=t<alive
  if(i!==prior)at.needsUpdate=push.needsUpdate=birth.needsUpdate=true
 }
}
