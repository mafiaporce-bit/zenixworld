// Starfall Cay. Dimensions in metres. Time is the game clock, so a pause
// also suspends the staging sequence and the expanding launch cloud.
import * as T from './three.js'
const {sin,cos,PI,max,min,pow,abs,hypot}=Math,TAU=2*PI
const X=2120,Z=80,Y=4
const V=(...p)=>new T.Vector3(...p)
const ramp=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
const mix=(a,b,k)=>a+(b-a)*k
export function rocketHeight(t){
 const a=max(0,t-3)
 return Y+3.5*a*a+(.49*a*a*a)
}
const dark=0x14253b,navy=0x203e66,hot=0xf34b1a,white=0xf2f5f4,light=0xb7c5ca,iron=0x41525d,black=0x101720,gold=0xf6a934,steel=0x768997
function group(parent,x=0,y=0,z=0){
 const g=new T.Group()
 g.position.set(x,y,z);parent.add(g);return g
}
// Bake all the geometry of each rigid assembly into a single indexed mesh.
function tools(){
 const cube=new T.BoxGeometry(1,1,1),tubes=new Map(),unit=new T.SphereGeometry(1,20,12),up=V(0,1,0)
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.58,metalness:.19,side:T.DoubleSide})
 const lit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 let p=[],n=[],c=[],index=[]
 const point=V(),q=new T.Quaternion(),scale=V(),color=new T.Color(),a=V(),b=V(),mid=V()
 function batch(g,position,k){
  const h=g.attributes.position,normal=g.attributes.normal,offset=p.length/3
  color.setHex(k)
  for(let i=0;i<h.count;i++){
   point.fromBufferAttribute(h,i).multiply(scale).applyQuaternion(q).add(position);p.push(point.x,point.y,point.z)
   point.fromBufferAttribute(normal,i).divide(scale).normalize().applyQuaternion(q);n.push(point.x,point.y,point.z)
   c.push(color.r,color.g,color.b)
  }
  for(const i of g.index.array)index.push(offset+i)
 }
 function box(x,y,z,w,h,d,k,turn=0){
  scale.set(w,h,d);q.setFromAxisAngle(up,turn);batch(cube,mid.set(x,y,z),k)
 }
 function rod(x,y,z,X,Y,Z,r,k,R=r,d=8){
  a.set(x,y,z);b.set(X,Y,Z);mid.lerpVectors(a,b,.5)
  b.sub(a);scale.set(r,b.length(),r);q.setFromUnitVectors(up,b.normalize())
  const id=d+'-'+R/r
  if(!tubes.has(id))tubes.set(id,new T.CylinderGeometry(R/r,1,1,d))
  batch(tubes.get(id),mid,k)
 }
 function tube(x,y,z,r,h,k,R=r,d=28){rod(x,y,z,x,y+h,z,r,k,R,d)}
 function oval(x,y,z,w,h,d,k){scale.set(w,h,d);q.identity();batch(unit,mid.set(x,y,z),k)}
 function finish(parent,glow=false){
  const mesh=new T.BufferGeometry()
  for(const [name,data] of [['position',p],['normal',n],['color',c]])mesh.setAttribute(name,new T.Float32BufferAttribute(data,3))
  mesh.setIndex(index);mesh.computeBoundingSphere()
  const out=new T.Mesh(mesh,glow?lit:mat);parent.add(out)
  p=[];n=[];c=[];index=[]
  return out
 }
 return {box,rod,tube,oval,finish}
}
function lettering(parent,name,x,y,z,w,h,color,angle=0){
 const paper=document.createElement('canvas');paper.width=768;paper.height=152
 const g=paper.getContext('2d')
 g.fillStyle=color;g.font="900 italic 136px sans-serif";g.textAlign='center';g.textBaseline='middle'
 g.fillText(name,384,80,750)
 const map=new T.CanvasTexture(paper);map.colorSpace=T.SRGBColorSpace
 const label=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide}))
 label.rotation.z=angle;label.position.set(x,y,z);parent.add(label)
}
function architecture(site,o){
 const {box,rod,tube,oval,finish}=o
 // Surveyed concrete slab with service apron and a double access lane.
 box(0,.17,0,107,.47,95,0x525f65)
 for(let i=-5;i<=5;i++)for(let j=-4;j<=4;j++)box(i*9.6,.42,j*10.4,9.49,.07,10.34,[0x899192,0x8d969a,0x929996][(abs(i)+abs(2*j))%3])
 for(const s of [-1,1]){
  box(0,.52,37*s,103,.1,7,iron)
  box(s*48,.52,0,7,.1,85,iron)
  for(let i=-8;i<=8;i++){
   box(i*5,.584,37*s,2.67,.02,.16,white)
   box(s*48,.584,i*4.32,.16,.02,2.12,white)
  }
 }
 for(const r of [25,25.7,32]){
  for(let i=0;i<80;i++){
   const a=i*TAU/80
   box(r*sin(a),.49,r*cos(a),r*.079,.045,r===32?.34:.21,r===32?white:gold,a)
  }
 }
 for(let j=0;j<16;j++){
  const a=j*TAU/16
  box(29*sin(a),.51,29*cos(a),.25,.05,4.5,white,a)
 }
 // Deflector pit and heavy steel table. Run the flame trench east/west.
 box(0,.59,0,84,.16,10.5,black)
 for(const s of [-1,1]){
  box(0,1.18,s*5.43,85,1.38,.74,iron);box(0,1.93,s*5.43,85,.11,.81,gold)
  for(let i=0;i<8;i++){
   box(17+i*3.61,1.65,s*5.87,.44,1.24,1.13,steel)
   box(-17-i*3.61,1.65,s*5.87,.44,1.24,1.13,steel)
  }
  box(0,4.28,s*8.3,24,1.45,5.4,dark)
  box(0,4.89,s*8.3,24,.26,5.4,steel)
  for(let j=-2;j<=2;j++){
   box(j*5.1,2.2,s*8.61,1.9,4.1,3.6,iron)
   box(j*5.1,4.44,s*11.1,4.34,.48,.23,j%2?gold:light)
   for(const b of [-1,1])rod(j*5.1,1,s*10.4,j*5.1+b*2.1,3.79,s*10.4,.22,steel)
  }
  for(const h of [-1,1]){
   box(s*7.64,4.21,h*4.37,5,1.53,3.2,iron)
   rod(s*7.64,4.98,h*4.37,s*5.59,7.91,h*1.2,.37,steel)
   box(s*5.66,8,h,1.91,.67,1.2,gold)
  }
  for(let i=-11;i<12;i+=2)box(i,5.65,s*10.94,.091,1.38,.095,gold)
  box(0,6.29,s*10.94,23.4,.095,.095,gold)
 }
 // Four-pole truss, a personnel lift and rotating umbilicals.
 const tx=-13,tz=-5
 for(let j=0;j<4;j++){
  const x=tx+(j===0||j===1?3:-3),z=tz+(j===1||j===2?3:-3)
  const dx=tx+(j===0||j===3?3:-3),dz=tz+(j===0||j===1?3:-3)
  tube(x,.4,z,.477,70.5,iron,.42,8)
  for(let i=0;i<10;i++){
   const y=i*7+.5
   rod(x,y,z,dx,y+7,dz,.15,i>7?hot:light)
   rod(x,y+7,z,dx,y,dz,.16,i>7?hot:light)
   rod(x,y,z,dx,y,dz,.23,steel)
  }
 }
 for(let i=0;i<=10;i++){
  const y=.5+i*7
  box(tx,y,tz,7.8,.6,7.8,iron)
  box(tx,y+.41,tz+3.88,7.76,.34,.18,gold)
  if(i>0){
   for(let j=-3;j<=3;j++)box(tx+j*1.17,y+.68,tz+3.83,.088,1.26,.09,gold)
   box(tx,y+1.34,tz+3.83,7.59,.091,.1,gold)
  }
 }
 box(tx,35.3,tz,2.83,70,3.22,dark)
 for(let i=0;i<4;i++)tube(-16.4,.8,tz-2+i*1.17,.31,65,light)
 box(tx,71.21,tz,5.8,1.24,6,hot)
 tube(tx,71.8,tz,.24,7.7,white,.083,8)
 // Insulated cryogenic storage, reservoir and delivery manifolds.
 for(let j=0;j<3;j++){
  const x=27+8*j
  tube(x,.45,-28,3.78,1.01,iron)
  tube(x,1.44,-28,3.42,12.7,white)
  oval(x,14.14,-28,3.42,1.85,3.42,white)
  for(let k=0;k<4;k++)tube(x,2.32+k*3.7,-28,3.5,.27,k===2?navy:steel)
  tube(x,15.88,-28,.36,1.45,dark)
  tube(x,1.28,-24.5,.18,12,steel)
  rod(x,1.42,-24.5,x,1.42,-19,.27,steel)
 }
 for(let j=0;j<3;j++)rod(-13,.99+j*.62,-19,44,.99+j*.62,-19,.273,light)
 for(let i=-12;i<44;i+=4)box(i,1.72,-19.53,.35,2.67,.43,dark)
 // Operations building with cladding, strip windows and vent panels.
 box(-39,4,-28,25,7.3,14,light);box(-39,7.94,-28,25.68,.6,14.78,white)
 box(-39,5.98,-20.94,24,2.03,.22,navy);box(-39,2.2,-20.91,24,3.53,.38,iron)
 for(let i=-11;i<12;i+=2)box(-39+i,5.96,-20.8,.133,2.1,.23,light)
 for(let i=-2;i<=2;i++)box(-39+i*4,8.71,-28,3,1.2,7.1,steel)
 for(const [x,z] of [[-31,20],[33,20],[-27,-12],[33,-12]]){
  tube(x,.48,z,.21,15,iron,.126,8)
  box(x,15.53,z,2.6,1.22,.25,dark)
 }
 finish(site)
 lettering(site,'STARFALL  /  01',-39,2.38,-20.64,15,2.5,'#f4faff')
 for(const [x,z] of [[-31,20],[33,20],[-27,-12],[33,-12]]){
  box(x,15.56,z+.18,2.38,.91,.1,0xffe5a2)
  box(x,15.56,z-.18,2.38,.91,.1,0xffe5a2)
 }
 for(let i=-5;i<=5;i++)for(let s of [-1,1])box(i*8,.57,s*41,.39,.13,.36,0x30e1ff)
 oval(tx,79.5,tz,.36,.46,.36,0xff4641)
 finish(site,true)
 const arms=group(site,tx,0,tz)
 for(const [y,d] of [[14.4,7.44],[38.73,10.4],[53.3,10.8],[63.83,11.3]]){
  const a=-.352
  box(d*.48,y,d*.177,d,1.2,2.44,iron,a)
  for(const j of [-1,1])rod(0,y+.91,j,d*.94,y+.91,d*.344+j,.099,gold)
  box(d*.96,y+.46,d*.361,1.75,2.29,2.69,y===63.83?white:hot,a)
 }
 finish(arms)
 return arms
}
// Bell skirt, feed lines, structural hoops and two separating boosters.
function launchers(site,o){
 const {box,tube,oval,finish}=o,core=group(site),boosters=[]
 function engine(x,z,r){
  tube(x,5,z,r,1.8,black,.49*r,20)
  for(let i=0;i<5;i++)tube(x,5.12+i*.29,z,r*(1.027-i*.084),.07,steel,r*(1.027-i*.084),18)
  tube(x,6.8,z,.52*r,.79,steel)
 }
 engine(0,0,.91)
 for(let i=0;i<6;i++)engine(1.59*sin(i*TAU/6),1.59*cos(i*TAU/6),.769)
 for(const [y,r,h,R,c] of [
  [7.18,2.49,1.7,2.73,dark],[8.88,2.73,1.65,2.73,steel],[10.53,2.73,3.2,2.73,navy],
  [13.73,2.73,26.91,2.73,white],[40.64,2.73,3.66,2.73,navy],
  [44.3,2.73,13.9,2.73,white],[58.2,2.73,1.08,2.81,navy],
  [59.28,2.81,1.34,3.04,black],[60.62,3.04,2.3,2.96,white],
  [62.92,2.96,3.31,2.29,white],[66.23,2.29,1.32,1.61,white],
  [67.55,1.61,.64,1,white],[68.19,1,.36,.32,navy],[68.55,.32,1.63,.092,steel]
 ])tube(0,y,0,r,h,c,R,44)
 for(const y of [9.44,10.16,13.24,13.52,19,24,28,32,36.47,40.51,44.19,56.55,58.06]){
  tube(0,y,0,2.76,.112,y<14?light:steel,2.76,40)
 }
 for(let j=0;j<8;j++){
  const a=j*TAU/8
  box(2.727*sin(a),42.51,2.727*cos(a),.97,2.88,.068,j%2?navy:white,a)
  box(2.62*sin(a),64.67,2.62*cos(a),1.04,1.31,.36,black,a)
  box(2.82*sin(a),64.77,2.82*cos(a),.83,.86,.071,0x153c5a,a)
 }
 for(let h of [-1,1]){
  tube(h*2.12,11.42,1.76,.133,29,light,.11,8)
  tube(h*2.12,44.47,1.76,.127,13.61,light,.11,8)
  for(const y of [15,36.64])box(h*2.86,y,0,1.67,1.67,.96,steel)
 }
 box(0,55.83,2.716,1.46,.73,.11,hot)
 box(0,55.26,2.716,1.46,.24,.11,navy)
 finish(core)
 lettering(core,'ZENIX',0,50.28,2.793,9.02,2.68,'#102849',-PI*.5)
 lettering(core,'01',0,34,2.8,2.9,2.43,'#104d75')
 for(const s of [-1,1]){
  const part=group(site);boosters.push({part,s})
  engine(0,0,1.39)
  tube(0,7.31,0,1.56,2.04,dark,1.55)
  tube(0,9.34,0,1.55,28,white)
  for(let j=0;j<11;j++)tube(0,10+j*2.63,0,1.59,j%5?.13:.47,j%5?steel:navy)
  tube(0,37.34,0,1.55,1,hot)
  tube(0,38.34,0,1.55,3.2,white,.83)
  tube(0,41.54,0,.83,1.54,white,.039)
  box(s*1.55,11.48,0,.12,4.01,2.64,navy)
  tube(0,11,1.55,.123,25,steel,.12,6)
  finish(part)
 }
 return {core,boosters}
}
function exhaust(parent,radius){
 const u={time:{value:0},power:{value:0}}
 const mat=new T.ShaderMaterial({
  uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  vertexShader:`
   uniform float time,power; varying vec2 pos;
   void main(){
    pos=uv;float d=1.-uv.y;
    float k=.95+.07*sin(d*19.-time*24.)+.04*cos(d*62.-time*34.);
    vec3 p=position;
    p.xz*=k*power;
    p.y=(p.y-.5)*power;
    p.xz+=d*d*.043*vec2(cos(time*17.-17.*d),sin(29.*d-time*19.));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying vec2 pos;uniform float time,power;
   void main(){
    float d=1.-pos.y;
    float a=sin(41.*pos.x+31.*d-time*25.)*.07+.84;
    vec3 tint=mix(vec3(1.,.32,.09),vec3(1.,.96,.77),1.-smoothstep(.07,.4,d));
    gl_FragColor=vec4(tint,power*a*pow(1.-d,1.6)*(.76+.18*cos(d*61.-time*4.)));
   }`
 })
 for(const i of [1,2]){
  const j=new T.Mesh(new T.CylinderGeometry(.78,i===1?1.42:.06,1,23,9,true),mat)
  j.scale.set(radius,radius*(i===1?12:8),radius);j.position.y=5.28;j.frustumCulled=false
  parent.add(j)
 }
 return u
}
function fogTexture(){
 const el=document.createElement('canvas')
 el.width=el.height=128
 const g=el.getContext('2d'),dots=g.createImageData(128,128)
 let rng=67
 const hash=()=>((rng=rng*16807%2147483647)/2147483647)
 const n=Array.from({length:65536},hash)
 const at=(x,y)=>n[(x&255)+((y&255)<<8)]
 const noise=(x,y)=>{
  const i=Math.floor(x),j=Math.floor(y),a=ramp(x-i,0,1),b=ramp(y-j,0,1)
  return mix(mix(at(i,j),at(i+1,j),a),mix(at(i,j+1),at(i+1,j+1),a),b)
 }
 for(let j=0;j<128;j++)for(let i=0;i<128;i++){
  const p=4*(j*128+i)
  let a=.55,r=0
  for(let k=4;k<=128;k*=2){r+=noise(i/k,j/k)*a;a*=1.23}
  const coverage=1-ramp(hypot(i-64,j-64)+(r-2.6)*10,13,65)
  const c=min(255,176+r*31-j*.46)
  dots.data.set([c,c,c,coverage*246],p)
 }
 g.putImageData(dots,0,0)
 return new T.CanvasTexture(el)
}
function spray(site,core){
 const n=286,mist=fogTexture(),geometry=new T.InstancedBufferGeometry()
 const base=new T.PlaneGeometry(1,1)
 geometry.index=base.index;geometry.setAttribute('position',base.attributes.position);geometry.setAttribute('uv',base.attributes.uv)
 const plane=new T.InstancedBufferAttribute(new Float32Array(n*4),4),ink=plane.clone()
 geometry.setAttribute('bubble',plane);geometry.setAttribute('ink',ink)
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{cloud:{value:mist}},
  vertexShader:`
   attribute vec4 bubble,ink; varying vec2 st;varying vec4 dye;
   void main(){
    dye=ink;st=uv;
    vec4 p=modelViewMatrix*vec4(bubble.xyz,1.);
    float a=ink.x*19.;
    p.xy+=bubble.w*mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:'uniform sampler2D cloud;varying vec4 dye;varying vec2 st;void main(){gl_FragColor=dye*texture2D(cloud,st);}'
 })
 const cloud=new T.Mesh(geometry,mat);cloud.frustumCulled=false;cloud.renderOrder=4;site.add(cloud)
 const halo=new T.Sprite(new T.SpriteMaterial({map:mist,depthWrite:false,blending:T.AdditiveBlending,color:0xff9b47}))
 core.add(halo);halo.renderOrder=6;halo.position.set(0,4.2,0)
 // Localised spill on the ground. No additional scene lights or shadows.
 const spill=new T.Mesh(new T.PlaneGeometry(42,42),new T.MeshBasicMaterial({map:mist,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:0xff993a}))
 spill.position.y=2.07;spill.rotation.x=-PI/2;site.add(spill)
 return (t,u,height,power)=>{
  let count=0
  const add=(x,y,z,r,a,hot=0)=>{
   if(a<.006||count>=n)return
   plane.setXYZW(count,x,y,z,r)
   const l=.67+.18*sin(count*7)+.1*cos(count*21)
   ink.setXYZW(count++,l+.44*hot,l-.066*hot+.015,l-.42*hot+.043,a)
  }
  const fire=power*(1-ramp(u,4.6,8.24))
  for(let i=0;i<30;i++){
   const p=(t*.42+i*.153)%1,side=i%2?-1:1
   add(2.41*side+5*p,54-6*p+1.8*p*sin(i),1.08+3.5*p*cos(i*4),1.5+p*6,.36*(1-p)*(1-ramp(u,2.45,3.18)))
  }
  // High-pressure deluge impinges on the hot deck before ignition.
  for(let i=0;i<64;i++){
   const p=(t*1.94+i*.671)%1,h=1-p,j=i%2?-1:1,b=1.71*i
   add(j*(10-7*p),6.11+3.4*p-6*p*p,3.55*sin(b),.51+p*1.39,.66*ramp(u,.8,1.7)*(1-ramp(u,4.27,5.3))*h)
  }
  for(let i=0;i<134;i++){
   const p=(u*.242+i*.618+1)%1,a=i*2.4,x=i%2?1:-1
   const alive=ramp(u,2.27+p*1.96,2.95+p*1.96)*(1-ramp(u,6.15+p*2,9.3+p*2))
   const d=3+54*p*(.87+.21*cos(i*9))
   add(x*d,2.3+p*(6+11*sin(i*3)**2)+2.1*p*p,5*cos(a)+p*16*sin(a),7+23*p+5*sin(i*7),alive*.76*(1-.71*p),fire*(1-ramp(p,.04,.61)))
  }
  for(let i=0;i<53;i++){
   const p=(t*.63+i*.618)%1,a=2.4*i,d=mix(26,129,ramp(u,5,10))
   add(1.4*sin(a)+p*5*cos(a),height+4-p*d,cos(a)+p*5*sin(a),3+p*21,.61*power*(1-p)*(1-ramp(u,10,14)),1-ramp(p,.07,.29))
  }
  geometry.instanceCount=count;cloud.visible=count>0
  plane.needsUpdate=ink.needsUpdate=true
  halo.visible=power>.02;halo.scale.setScalar((21+sin(t*37))*power)
  halo.material.opacity=.74*power
  spill.visible=fire>.01;spill.material.opacity=.99*fire
 }
}
// A curved atmospheric limb replaces the local ocean horizon as the
// camera clears the cloud layer. Subpixel star glints sit beyond it.
function edgeOfSpace(site){
 const uniforms={progress:{value:0},age:{value:0}}
 const mat=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,side:T.BackSide,
  vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`
   varying vec3 ray;uniform float progress,age;
   float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   float noise(vec2 p){
    vec2 q=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(q),hash(q+vec2(1.,0.)),f.x),mix(hash(q+vec2(0.,1.)),hash(q+1.),f.x),f.y);
   }
   float fbm(vec2 p){
    float g=.5*noise(p);p=mat2(1.63,1.43,-1.43,1.63)*p;
    g+=.27*noise(p);p=p*2.38+4.;
    return g+.13*noise(p)+.071*noise(p*2.15)+.047*noise(p*4.69);
   }
   void main(){
    vec3 d=normalize(ray);
    vec3 centre=normalize(vec3(-.32,-1.,-.33));
    float k=dot(d,centre),radius=mix(.56,.844,progress),limb=k-radius;
    vec2 p=vec2(atan(d.x,d.z),asin(d.y))*218.;
    float m=hash(floor(p));
    float star=(1.-smoothstep(.0,.31,length(fract(p)-.5)))*smoothstep(.988,.9999,m);
    vec3 space=vec3(.0017,.0036,.013)+vec3(.56,.76,1.)*star;
    vec3 light=normalize(vec3(-.53,.47,-.81));
    float sun=clamp(dot(d,light),0.,1.);
    space+=vec3(1.,.72,.42)*(.57*pow(sun,38.)+pow(sun,570.));
    if(limb>-.006){
     vec3 n=normalize((k-sqrt(max(0.,k*k-radius*radius)))*d-centre);
     vec2 uv=n.xz*vec2(1.,.74)+vec2(age*.014,.1);
     float land=smoothstep(.49,.56,fbm(uv*7.+3.7));
     float glint=pow(max(0.,dot(reflect(d,n),light)),8.);
     float cover=fbm(uv*11.+fbm(uv*6.));
     vec3 planet=mix(vec3(.017,.106,.27),vec3(.125,.206,.172),land);
     planet+=vec3(.67,.82,.96)*glint*.48;
     planet=mix(planet,vec3(.73,.88,1.),smoothstep(.41,.73,cover));
     planet*=.46+.67*max(0.,dot(n,light));
     space=mix(space,planet,smoothstep(-.006,.001,limb));
    }
    space+=vec3(.039,.21,.52)*exp(-abs(limb)*19.)+vec3(.53,.82,1.)*exp(-abs(limb)*117.);
    gl_FragColor=vec4(space,smoothstep(0.,.41,progress));
   }`
 })
 const globe=new T.Mesh(new T.SphereGeometry(178,45,29),mat)
 globe.renderOrder=-.5;globe.frustumCulled=false;site.add(globe)
 return (t,cam)=>{
  globe.visible=t>9
  if(!globe.visible)return
  uniforms.progress.value=ramp(t,9,18.9);uniforms.age.value=t
  globe.position.copy(cam.position);globe.position.x-=X;globe.position.y-=Y;globe.position.z-=Z
 }
}
export function makeLaunch(scene,day){
 const site=group(scene,X,Y,Z);site.name='Starfall Cay • Launch Complex 01'
 const platform=group(site),o=tools(),arms=architecture(platform,o)
 const {core,boosters}=launchers(site,o)
 const plume=exhaust(core,2.5),mist=spray(site,core),rim=edgeOfSpace(site)
 for(const b of boosters)b.glow=exhaust(b.part,1.23)
 const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
 function tick(s,cam,dt){
  const u=s.mode==='rocket'?s.launch:0,t=s.t||0,height=rocketHeight(u)-Y
  site.visible=!!u||hypot(cam.position.x-X,cam.position.z-Z)<1940
  if(!site.visible)return
  platform.visible=height<1170
  arms.rotation.y=-1.22*ramp(u,.13,2.31)
  core.position.y=height
  const power=ramp(u,2.25,3.12)
  plume.power.value=power;plume.time.value=t
  const release=max(0,u-10.2)
  for(const {part,s:side,glow} of boosters){
   part.position.set(side*(4.38+release*7.7),height-release*release*14.2,-release*2.2)
   part.rotation.z=-side*release*.114
   part.visible=release<3.32
   glow.power.value=power*(1-ramp(u,9.65,10.33));glow.time.value=t
  }
  rim(u,cam);mist(t,u,height,power)
 }
 function camera(s,eye,aim){
  const u=s.mode==='rocket'?s.launch:0,h=rocketHeight(u)
  const lift=ramp(u,3,8.48),rise=ramp(u,4.45,9.66),final=ramp(u,10.7,18.8)
  if(s.orbit){
   // Hull camera on the capsule looks along the booster stack.
   eye.set(X+5.4,h+66,Z+7.31)
   aim.set(X+.54,h+30,Z+2.86)
  }else{
   const bearing=.44+.37*rise-.4*final
   const r=79+11*lift-7*final
   const power=still?0:.06*ramp(u,2.4,3.48)*(1-ramp(u,3.75,5.45))
   eye.set(X+r*sin(bearing)+power*sin(u*43),h+8-6*lift+94*rise-22*final+power*cos(u*46),Z+r*cos(bearing))
   aim.set(X-3.55*(1-lift),h+32+.38*lift+2*final,Z)
  }
 }
 return {tick,camera}
}
