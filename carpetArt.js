// Flight silk. The weave and knotwork are original canvas motifs, drawn
// once. Only the cloth, edge cords, tassels and wake change during flight.
import * as T from './three.js'
import {ground,sea} from './geography.js'
import {skyFloor} from './skylands.js'
const {abs,sin,cos,PI,min,max,pow}=Math,tau=2*PI
const clamp=x=>max(0,min(1,x))
const blend=x=>clamp(x)**2*(3-2*clamp(x))
const width=1.03,length=1.57
export function carpetCanvas(low=true){
 const canvas=document.createElement('canvas'),N=low?768:1024
 canvas.width=N;canvas.height=1.5*N
 const c=canvas.getContext('2d',{alpha:false})
 c.scale(N/1024,N/1024);c.translate(512,768)
 const red='#b41137',deep='#610c29',ruby='#f1433d',teal='#00777c',leaf='#42d3b9',blue='#083755',ink='#091e3b',gold='#ffc15d',light='#fff1b3',tan='#b4772d'
 function finish(fill,edge,w){
  if(fill){c.fillStyle=fill;c.fill()}
  if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}
 }
 function at(x,y,a,f){c.save();c.translate(x,y);c.rotate(a);f();c.restore()}
 function star(n,outer,inner,fill,edge,w=1,rot=0){
  c.beginPath()
  for(let i=0;i<2*n;i++){
   const a=rot+i*PI/n,k=i%2?inner:outer
   c.lineTo(k*sin(a),-k*cos(a))
  }
  c.closePath();finish(fill,edge,w)
 }
 function bud(x,y,r,fill,edge,w=1){
  c.beginPath();c.arc(x,y,r,0,tau);finish(fill,edge,w)
 }
 function petal(x,y,d,b,a,fill,edge,w=1){
  at(x,y,a,()=>{
   c.beginPath();c.moveTo(0,0)
   c.bezierCurveTo(b,-d*.16,b*.66,-d*.5,0,-d)
   c.bezierCurveTo(-b*.66,-d*.5,-b,-d*.16,0,0)
   finish(fill,edge,w)
  })
 }
 function bloom(x,y,r){
  at(x,y,.39,()=>{
   star(8,r,.71*r,ink,gold,1+.05*r)
   star(8,.74*r,.38*r,gold)
   bud(0,0,.32*r,ruby,light,1+.026*r)
  })
 }
 function sun(x,y,r){
  at(x,y,0,()=>{
   c.scale(r/100,r/100)
   star(8,100,67,ink,gold,4)
   star(8,90,62,teal,light,1.8)
   for(let j=0;j<8;j++)at(0,0,j*PI/4,()=>{
    petal(0,-29,52,26,0,ink,gold,2.2)
    petal(0,-35,37,12,0,leaf)
    bud(0,-58,4,light)
    petal(15,-35,18,9,.4,light)
   })
   star(8,51,37,deep,gold,3)
   star(8,44,28,ruby)
   star(8,32,17,light,gold,1.2,PI/8)
   bud(0,0,13,teal,ink,3);bud(0,0,6,light)
  })
 }
 function frame(d,col){c.fillStyle=col;c.fillRect(d-512,d-768,1024-d*2,1536-d*2)}
 for(const [d,col] of [[0,deep],[6,gold],[13,tan],[16,ink],[36,light],[40,deep],[47,ink],[54,teal],[116,ink],[122,gold],[129,deep],[148,light],[153,blue],[159,red]])frame(d,col)
 const sides=(d,count,f)=>{
  for(let j=0;j<4;j++)at(0,0,PI*j*.5,()=>{
   const y=(j%2?512:768)-d,x=(j%2?768:512)-d
   const n=Math.round(count*x/430)
   for(let i=-n;i<n;i++)at(x*i/n,y,0,()=>f(i))
  })
 }
 sides(26,23,()=>star(4,8.5,4,gold))
 sides(139,21,()=>bud(0,0,5.4,ruby,gold,1.7))
 sides(85,5,i=>{
  bloom(0,0,29)
  for(let k of [-1,1]){
   petal(k*27,0,25,13,k*1.12,leaf,gold,1.3)
   petal(k*23,0,23,12,k*2.51,ink,light,1.5)
  }
 })
 // Four matching corners fold into sprays of leaves and little flowers.
 for(let d of [-1,1])for(let h of [-1,1]){
  c.save();c.scale(h,d)
  c.beginPath();c.moveTo(352,305);c.lineTo(352,608);c.lineTo(49,608)
  c.bezierCurveTo(211,576,172,454,272,467)
  c.bezierCurveTo(310,435,292,389,352,305)
  finish(ink,gold,5)
  petal(201,583,98,29,-1.15,teal,light,3)
  petal(319,466,94,33,.165,teal,light,3)
  sun(269,526,72)
  bloom(296,291,31);bloom(97,366,18);bloom(172,416,30)
  for(let i=0;i<3;i++){
   const x=316-26*i,y=155+88*i
   petal(x,y,83-i*7,25,-.3*i-.52,deep,gold,4)
   petal(x,y-3,60-i*7,13,-.3*i-.52,ruby)
   bloom(x-11,y+7,16)
  }
  c.restore()
 }
 for(let d of [-1,1]){
  c.save();c.scale(1,d)
  for(let k of [-1,1]){
   c.beginPath();c.moveTo(0,536);c.bezierCurveTo(k*138,525,k*187,317,k*112,277)
   c.bezierCurveTo(k*41,239,k*68,335,k*102,310)
   finish(null,gold,6)
   petal(k*88,500,83,24,k*1.03,teal,light,3)
   petal(k*128,438,52,15,k*.05,gold)
   bloom(k*117,282,23)
  }
  sun(0,437,89);petal(0,529,65,34,PI,deep,gold,5)
  c.restore()
 }
 sun(0,0,314)
 // Low contrast variations in the spun yarn survive mip filtering.
 let seed=6391
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let j=-768;j<768;j+=2){
  c.fillStyle=rand()>.44?'#150a2431':'#ffe5a423';c.fillRect(-512,j,1024,1)
 }
 for(let i=-512;i<512;i+=3){
  c.fillStyle=rand()>.28?'#0d0c230f':'#ffeca412';c.fillRect(i,-768,1,1536)
 }
 // A soft contact occlusion under Zenji and his shoes grounds him on silk.
 const shade=(x,y,a,b,k)=>{
  c.save();c.translate(x,y);c.scale(a,b)
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,'rgba(10,5,25,'+k+')');g.addColorStop(1,'rgba(10,5,25,0)')
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 shade(0,60,243,234,.83);shade(-69,203,197,306,.4)
 for(let h of [-1,1])shade(125*h,-299,73,123,.71)
 return canvas
}
function textile(low){
 const map=new T.CanvasTexture(carpetCanvas(low))
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
function meshData(n,index){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage))
 g.setIndex(index)
 return g
}
// The weave around the seat stays quiet. Ripples originate at the nose,
// travel out to the tips and break into a faster wave at the trailing hem.
function silk(group,day,low){
 const across=low?18:28,along=low?28:42,cols=across+1
 const uv=[],indices=[],shades=[]
 for(let j=0;j<=along;j++)for(let i=0;i<=across;i++){
  const u=i/across,v=j/along
  uv.push(u,1-v)
  const a=j*cols+i
  if(i&&j)indices.push(a-cols-1,a-1,a-cols,a-cols,a-1,a)
  const b=.93+.075*cos(i*2.5+j*.1)
  shades.push(b,b,b)
 }
 const cloth=meshData(cols*(along+1),indices)
 cloth.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 cloth.setAttribute('color',new T.Float32BufferAttribute(shades,3))
 const map=textile(low)
 const mat=new T.MeshStandardMaterial({side:T.DoubleSide,map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:day?.31:.48,vertexColors:true,roughness:.82})
 const body=new T.Mesh(cloth,mat)
 body.frustumCulled=false;group.add(body)
 const color=new T.Color()
 // Every tassel and embroidered outer cord shares one dynamic geometry.
 const colors=[],knots=[],faces=[]
 const add=(x,z,a,r,k,c)=>{
  knots.push(x,z,a,r,k)
  color.setHex(c).toArray(colors,colors.length)
 }
 function strip(i,n,loop){
  for(let j=0;j<(loop?n:n-1);j++){
   const v=i+j,w=i+((j+1)%n)
   faces.push(v,w,v+n,v+n,w,w+n)
  }
 }
 const strands=low?32:48
 for(let d of [-1,1]){
  // Sew the edge down from the gold line, around its underside.
  for(let side=0;side<2;side++){
   const n=side?along:across
   for(let i=0;i<=n;i++){
    const q=2*i/n-1,u=side?d:q,v=side?q:d,f=knots.length/5
    add(u,v,-1,.004,0,0xffe8ac)
    add(u,v,-1,-.013,.009,0xe7a237)
    add(u,v,-1,-.031,0,0x7c2124)
    if(i)strip(f-3,3,false)
   }
  }
  for(let j=0;j<=strands;j++){
   const x=j*2/strands-1,tip=j===0||j===strands
   const scale=tip?1:j%4===0?.51:.35+.042*cos(j*12.625)
   const profile=tip?[[0,.017,0xb0751c],[.18,.016,0xf3c33c],[.24,.023,0xe44521],[.27,.034,0xe4422c],[.35,.039,0xff6751],[.38,.022,0x96201a],[.4,.022,0x0b8295],[.49,.038,0x0aa597],[.53,.036,0xffc943],[.56,.039,0xffe192],[.71,.051,0xc67c34],[.94,.059,0xffcd5a],[.99,0,0xf68d1a]]:[[0,.013,0xe6a335],[.29,.01,0xfcdb79],[.36,.016,0xffc741],[1,.006,j%2?0xffeb96:0xe89329]]
   const n=tip?8:3
   for(const [v,r,c] of profile){
    const f=knots.length/5
    for(let b=0;b<n;b++){
     const theta=b*tau/n
     add(x,d,v*scale*(d<0?.29:.42),r*cos(theta),r*sin(theta),c)
    }
    if(v)strip(f-n,n,true)
   }
   if(tip)for(let k=0;k<14;k++){
    const a=k*tau/14
    for(const v of [.54,.92,1.06+.066*sin(12*k)]){
     const f=knots.length/5
     for(let i=0;i<3;i++){
      const h=tau*i/3
      const w=sin(v*PI)*.006+.006,radius=.03+(v-.54)*.084
      add(x,d,scale*v*(d<0?.29:.42),radius*cos(a)+w*cos(h),radius*sin(a)+w*sin(h),k%2?0xffc534:0xffe696)
     }
     if(v>.54)strip(f-3,3,true)
    }
   }
  }
 }
 const trim=meshData(colors.length/3,faces)
 trim.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const braid=new T.Mesh(trim,new T.MeshStandardMaterial({side:T.DoubleSide,metalness:.24,roughness:.5,vertexColors:true,emissive:day?0x5a3612:0x795523}))
 braid.frustumCulled=false;group.add(braid)
 let phase=0,bank=0,pitch=0,pace=0
 const vec=new T.Vector3()
 function surface(x,z){
  const edge=x*x,corner=edge*z*z,tail=max(0,z),nose=max(0,-z)
  const amp=.88+.5*pace
  const a=phase-5.3*z-.41*x
  const lift=(.26+.14*pace)*nose*nose*nose*nose+.077*tail*tail*tail*tail+.087*edge*edge+(.14+.078*pace)*corner
  const wave=blend(max(abs(x)*1.3,abs(z))*1.48-.52)*amp*((.169*tail*tail+.067*nose*nose+.052*edge)*sin(a)+.044*corner*cos(phase*1.31-8*z+3*x))
  const roll=.047*edge*sin(phase*.78+1.88*x)+.155*bank*edge*x+.096*pitch*z*z*z
  const pulse=cos(a)*.009
  return vec.set(x*width*(1-.027*z*z+pulse*corner),(lift+wave+roll)*blend((max(abs(x),abs(z))-.27)*4.4),z*length*(1-.068*nose*nose*nose-.06*tail*tail*tail+pulse*x))
 }
 return (t,s,ends)=>{
  pace=clamp(s.speed/100);phase=t*4.25;bank=s.bank||0;pitch=s.pitch||0
  const pos=cloth.attributes.position
  for(let j=0;j<=along;j++)for(let i=0;i<=across;i++){
   const p=surface(i*2/across-1,j*2/along-1)
   pos.setXYZ(j*cols+i,p.x,p.y,p.z)
  }
  pos.needsUpdate=true;cloth.computeVertexNormals()
  const q=trim.attributes.position
  let u=Infinity,v=Infinity,p,twist,run=-1,dx,dy,dz
  for(let i=0,j=0;i<q.count;i++,j+=5){
   const x=knots[j],z=knots[j+1],a=knots[j+2],r=knots[j+3],k=knots[j+4]
   if(u!==x||v!==z){p=surface(x,z);u=x;v=z;run=-1;twist=phase*1.66+yarnAngle(x)}
   if(a<0){q.setXYZ(i,p.x+k*x,p.y+r,p.z+k*z);continue}
   if(a!==run){
    const angle=twist-10*a
    dx=(.24*x+.12*sin(angle*.73))*a
    dy=(-.75+.55*pace+.26*sin(angle))*a
    dz=(z>0?.84+.19*pace:-.74+.22*pace)*a
    run=a
   }
   q.setXYZ(i,p.x+dx+r,p.y+dy+k,p.z+dz)
  }
  q.needsUpdate=true;trim.computeVertexNormals()
  for(let i=0;i<2;i++)ends[i].copy(surface(2*i-1,1))
 }
}
const yarnAngle=x=>2.1*sin(7*x)+1.4*cos(13*x)
// A short ribbon on each corner is swept along the path that the carpet
// actually flew. Old samples are clear on a teleport or a switch of ride.
function makeWake(scene,low){
 const effects=new T.Group()
 effects.userData.noReflection=true;scene.add(effects)
 const N=low?17:29,trails=[],stage=new T.Vector3()
 const faces=[],buffer=[]
 for(let j=0;j<N;j++){
  const u=j/(N-1),d=1-u
  for(let i=0;i<5;i++){
   const q=j*5+i
   if(i&&j)faces.push(q-6,q-1,q-5,q-5,q-1,q)
   buffer.push(1,i===2?.73:.46,i===2?.26:.08,d*d*[0,.21,1,.21,0][i])
  }
 }
 const arch=meshData(N*5*2,faces.concat(faces.map(v=>v+N*5)))
 arch.setAttribute('color',new T.Float32BufferAttribute(buffer.concat(buffer),4))
 const ribbon=new T.Mesh(arch,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 ribbon.frustumCulled=false;ribbon.material.forceSinglePass=true;effects.add(ribbon)
 for(const side of [-1,1])trails.push({side,points:Array.from({length:N},()=>new T.Vector3())})
 const count=low?64:126,glints=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const size=new T.BufferAttribute(new Float32Array(count),1).setUsage(T.DynamicDrawUsage)
 glints.setAttribute('position',pos);glints.setAttribute('radius',size)
 const glitter=new T.Points(glints,new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
    attribute float radius;
    varying float gleam;
    void main(){
     vec4 pt=modelViewMatrix*vec4(position,1.);
     gl_Position=projectionMatrix*pt;
     gleam=smoothstep(.05,.66,radius)*smoothstep(.21,1.11,-pt.z);
     gl_PointSize=clamp(radius*(54./max(1.,-pt.z)),1.,19.);
    }`,
  fragmentShader:`
    varying float gleam;
    void main(){
     vec2 v=abs(gl_PointCoord-.5)*2.;
     float d=dot(v,v);
     float point=exp(-d*12.);
     float star=(1.-smoothstep(0.,.045,v.x*v.y))*(1.-smoothstep(.0,1.,d));
     gl_FragColor=vec4(mix(vec3(1.,.6,.12),vec3(1.,1.,.8),point+.3*star),
                         gleam*(point+.6*star+.27*exp(-4.*d)));
    }`
 }))
 glitter.frustumCulled=false;effects.add(glitter)
 const basis=new T.Vector3(),closest=new T.Vector3()
 let age=-20
 return (group,t,s,ends)=>{
  effects.visible=group.visible
  if(!group.visible){age=-20;return}
  const pace=blend(s.speed/93),dt=t-age,expand=s.boost?1.21:1
  const interval=.29/(N-1),shift=dt/interval
  const fresh=dt<0||dt>.32||trails[0].points[0].distanceToSquared(group.position)>68**2
  let index=0
  const positions=arch.attributes.position
  for(const {side,points} of trails){
   stage.copy(ends[side===1?1:0]).applyQuaternion(group.quaternion).add(group.position)
   basis.set(1,0,0).applyQuaternion(group.quaternion)
   closest.copy(points[0])
   for(let j=N-1;j>0;j--){
    const n=j-shift,f=Math.floor(n)
    if(fresh)points[j].copy(stage)
    else if(shift<=0)continue
    else if(n<0)points[j].copy(stage).lerp(closest,j/max(.001,shift))
    else points[j].copy(points[f]).lerp(points[f+1],n-f)
   }
   points[0].copy(stage)
   for(let j=0;j<N;j++){
    const u=j/(N-1),p=points[j],taper=.015*expand*(.75+pace)*(1-u*.61)
    for(let i=0;i<5;i++){
     const offset=(i-2)*taper
     positions.setXYZ(index++,p.x+offset*basis.x,p.y+offset*basis.y-.1*u,p.z+offset*basis.z)
    }
   }
  }
  positions.needsUpdate=true;ribbon.material.opacity=blend(s.speed/20)*(.25+.36*pace)
  for(let j=0;j<count;j++){
   const side=j%2,points=trails[side].points
   const u=(j*.61803+t*2.11)%1,k=u*(N-1),idx=Math.floor(k)
   stage.copy(points[idx]).lerp(points[idx+1],k-idx)
   const sway=.078+u*(.38+.5*pace)
   pos.setXYZ(j,stage.x+sway*sin(75*j+t),stage.y+sway*cos(j*123+t)-u*.36,stage.z+sway*sin(32*j+t))
   const pulse=.52+.45*cos(14*t+15*j),spark=j%11===0?1.55:.75
   size.setX(j,expand*spark*pow(sin(u*PI),.55)*pulse*(.55+.62*pace))
  }
  pos.needsUpdate=size.needsUpdate=true
  age=t
 }
}
function shadow(scene){
 const tex=document.createElement('canvas');tex.width=tex.height=96
 const c=tex.getContext('2d'),g=c.createRadialGradient(48,48,2,48,48,48)
 g.addColorStop(0,'#011124');g.addColorStop(.38,'#011124de');g.addColorStop(1,'#01112400')
 c.fillStyle=g;c.fillRect(0,0,96,96)
 const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(tex),transparent:true,depthWrite:false})
 const geo=new T.PlaneGeometry(3.61,4.6,6,6);geo.rotateX(-PI/2)
 const mesh=new T.Mesh(geo,mat),pos=geo.attributes.position,flat=pos.array.slice()
 mesh.frustumCulled=false;mesh.renderOrder=1;mesh.userData.noReflection=true
 scene.add(mesh)
 return (active,s)=>{
  mesh.visible=false
  if(!active)return
  const x=s.x,z=s.z,h=s.y
  const land=ground(x,z),ridge=skyFloor(x,z,h),floor=max(sea,land,ridge)
  const height=h-floor
  if(height>23||height<0)return
  mesh.visible=true
  const a=cos(s.yaw),b=sin(s.yaw),k=1+height*.061
  mat.opacity=.57*(1-blend(height/23))
  mesh.position.set(x,floor,z)
  for(let j=0;j<pos.count;j++){
   const u=k*flat[j*3],v=k*flat[j*3+2]
   const X=u*a+v*b,Z=v*a-u*b
   const surf=land<ridge?ridge:ground(x+X,z+Z)
   pos.setXYZ(j,X,max(sea+.165,surf+.077)-floor,Z)
  }
  pos.needsUpdate=true
 }
}
export function makeCarpet(scene,day,low){
 const group=new T.Group()
 group.name='Garden silk';group.visible=false;scene.add(group)
 const cast=shadow(scene),wake=makeWake(scene,low),ends=[new T.Vector3(),new T.Vector3()]
 let wave=null
 return (t,cam,s)=>{
  group.visible=s.mode==='carpet'
  if(group.visible){
   if(!wave)wave=silk(group,day,low)
   group.position.set(s.x,s.y,s.z)
   group.rotation.set(s.pitch||0,s.yaw,s.bank||0,'YXZ')
   wave(t,s,ends)
  }
  cast(group.visible,s);wake(group,t,s,ends)
 }
}
