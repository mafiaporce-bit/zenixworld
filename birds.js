// Each flock follows a fixed route, so a change of ride never resets its flight.
// One draw per species, with elbow and wingtip deflection per instance.
import * as T from './three.js'
import {ground,sea,eastShore} from './geography.js'
const {sin,cos,abs,floor,max,min,atan2,hypot,PI}=Math, tau=2*PI
const types=[
 // span, wingbeat rate, chest, mantle, outer wing, bill, tail
 ['Gull',2.22,2.55,0xfffdf2,0xb0bfd1,0x232738,0xffaf26,0xf4f1eb],
 ['Pelican',3.53,1.62,0xfff5df,0xf8ead2,0x24201e,0xe69235,0xb8afa5],
 ['Macaw',1.94,3.43,0xf0311b,0xe73615,0x005cb6,0xf6ce92,0xb71d19],
 ['Sea eagle',3.09,1.85,0x533d2d,0x40271b,0x241e1f,0xf39c21,0xfffcdf],
 ['Egret',2.36,2.19,0xfffdf9,0xfff6eb,0xe5dcd8,0xffb73b,0xf1e8e2]
]
function model(k,day){
 const [name,span,hz,body,back,tip,bill,tail]=types[k],pel=k===1,red=k===2,eagle=k===3,egret=k===4
 const p=[],c=[],i=[],wing=[],tint=new T.Color()
 function v(x,y,z,color,shade=1,flex=0){
  p.push(x,y,z)
  tint.setHex(color).multiplyScalar(shade*(day?1.2:.38))
  c.push(tint.r,tint.g,tint.b);wing.push(flex)
  return wing.length-1
 }
 function ball(x,y,z,r,h,d,color){
  let start=wing.length
  for(let n=0;n<=4;n++){
   const a=n*PI/4,rad=sin(a)
   for(let m=0;m<7;m++){
    let b=m*tau/7
    v(x+r*sin(b)*rad,y+h*cos(a),z+d*cos(b)*rad,color,.87+.29*cos(a)-.09*sin(b))
    if(n<4){
     let u=start+n*7+m,q=start+n*7+(m+1)%7
     if(n)i.push(u,q,u+7)
     if(n<3)i.push(q+7,q,u+7)
    }
   }
  }
 }
 const face=pel?.36:egret?.39:.278
 ball(0,0,0,pel||eagle?.127:.093,.097,.328,body)
 ball(0,.036,.011,.098,.07,.256,back)
 if(egret||pel)ball(0,.056,-.26,.067,.08,.2,body)
 ball(0,.099,-face,red?.103:.082,red?.102:.084,.104,eagle?0xfffae6:body)
 const beak=pel?.223:egret?.172:.066
 ball(0,.087,-face-.064-beak,pel?.047:.037,pel?.041:.026,beak+.025,bill)
 if(pel)ball(0,.045,-face-.26,.044,.05,.164,0xe38f43)
 if(red||eagle)ball(0,.062,-face-.178,.037,.055,.043,red?0x332324:bill)
 for(const side of [-1,1]){
  if(red)ball(side*.084,.099,-face-.034,.024,.055,.073,0xffead7)
  ball(side*(red?.106:.077),.112,-face-.039,.014,.015,.016,0x1f1a18)
  if(egret)ball(side*.035,-.036,.41,.012,.012,.33,0x40342f)
  // Splayed rectrices. Macaws trail two long graduated central plumes.
  for(let n=0;n<4;n++){
   const x=side*(n+.1)*.038,len=red?.86-.096*n:.474-.012*n
   let u=v(0,.018,.15,tail)
   v(x-side*.035,-.035,len,tail,.98)
   v(x+side*.034,-.029,len-.012,red&&n===3?tip:tail,.81)
   v(x+side*.018,0,.21,tail,.84)
   i.push(u,u+1,u+2,u,u+2,u+3)
  }
  const broad=pel||eagle||egret,gull=k===0
  // Curved shoulder, wrist, slotted primaries. Local -Z points to the bill.
  const rings=[[.05,-.151,.16],[.28,-.16,.155],[.56,-.21,broad?.11:.058],[.77,-.142,broad?.095:.052],[.91,-.04,.073],[1,.084,.09]]
  for(let m=0;m<rings.length-1;m++){
   let a=rings[m],b=rings[m+1]
   for(let n=0;n<2;n++){
    const base=wing.length,color=red?(m===0?body:m===1?(n?0x26944e:0xffce18):tip):m>=3?tip:back
    for(const [x,f,r] of [a,b])for(const s of [n*.5,(n+1)*.5]){
     const z=f+(r-f)*s
     v(x*side,.053*sin(x*PI)+.019*sin(PI*s),z,color,1.05-s*.24,1)
    }
    i.push(base,base+1,base+2,base+1,base+2,base+3)
   }
  }
  for(let n=0;n<12;n++){
   const f=n/11,x=.19+.68*f,len=(broad?.19:.12)+.065*f
   const z=.143-.13*f+.074*f*f,off=.03+.15*f*f
   let color=red?(f<.35?0x2c80d6:0x10459b):f>(gull?.76:.49)?tip:back
   const b=v(side*(x-.058),.018,z-.104,color,1,1)
   v(side*(x+.058),.018,z-.104,color,.86,1)
   v(side*(x+off+.025),-.016,z+len*(1-f*f*.7),color,.84,1)
   v(side*(x+off),-.021,z+len*(1-f*f*.7)+.025,color,.7,1)
   v(side*(x+off-.031),-.018,z+len*(1-f*f*.7),color,.93,1)
   i.push(b,b+1,b+2,b,b+2,b+3,b,b+3,b+4)
  }
 }
 const geo=new T.BufferGeometry(),pose=new T.InstancedBufferAttribute(new Float32Array(72*2),2)
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
 geo.setAttribute('wing',new T.Float32BufferAttribute(wing,1))
 geo.setAttribute('pose',pose)
 geo.setIndex(i)
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec2 pose;attribute float wing;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   vec3 transformed=position;
   if(wing>.5){
    float x=abs(position.x)-.05;
    float a=pose.x+pose.y*smoothstep(.20,.97,x);
    transformed.x=sign(position.x)*(.05+x*cos(a));
    transformed.y+=x*sin(a)+position.z*x*pose.y*.52;
   }`)
 }
 const mesh=new T.InstancedMesh(geo,mat,pose.count)
 mesh.name=name;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.count=0
 return {mesh,pose,hz,scale:span*.5}
}
const routes=[
 // Species, group size, centre, altitude, ellipse radii, speed, initial angle
 [0,6,1352,470,29,43,35,9,1.68],
 [1,4,1327,405,16,47,16,10,-1.38],
 [0,7,1263,219,7,42,47,10,0],
 [0,5,eastShore(255)+20,211,31,52,37,9,2.25],
 [1,4,1241,107,10,58,30,12,2.4],
 [4,6,1918,761,9,47,21,8,-1.42],
 [2,6,1924,696,24,39,43,9,.85],
 [3,2,1901,577,53,104,117,15,2.1],
 [2,5,3390,2364,24,41,30,10,.4],
 [3,3,3431,2301,61,98,92,15,.67],
 [1,4,2157,201,13,64,27,11,.23],
 [0,5,2126,142,41,59,29,12,-.63]
]
export function makeBirds(scene,day){
 const rig=new T.Object3D(),batches=types.map((_,k)=>model(k,day))
 for(const b of batches)scene.add(b.mesh)
 let cellX,cellZ,local=[]
 // Extend routes into remote islands and open water. Rebuild only at cell crossings.
 function discover(cx,cz){
  cellX=cx;cellZ=cz;local=[]
  for(let i=cx-2;i<=cx+2;i++)for(let j=cz-2;j<=cz+2;j++){
   const seed=abs((Math.imul(i,73856093)^Math.imul(j,19349663))|0)
   const x=i*202+sin(seed)*53,z=j*202+cos(seed*2)*59
   if(routes.some(([,n,X,Z])=>(X-x)**2+(Z-z)**2<138**2))continue
   const city=max(abs(x),abs(z))<982,k=city?3:ground(x,z)>sea?[2,3,4][seed%3]:seed%2
   let y=sea
   for(let n=0;n<12;n++)y=max(y,ground(x+76*cos(tau*n/12),z+65*sin(tau*n/12)))
   local.push([k,k===3?2:4+seed%4,x,z,city?231:y+(y>sea?39:8)+seed%29,77,64,11+seed%5,seed%45])
  }
 }
 return function tick(t,cam,s){
  s.birds??=[];s.birds.length=0
  const {x,y,z}=cam.position,cx=floor(x/202+.5),cz=floor(z/202+.5)
  if(cx!==cellX||cz!==cellZ)discover(cx,cz)
  for(const {mesh} of batches)mesh.count=0
  for(const paths of [routes,local])for(const [k,n,X,Z,Y,rx,rz,v,a] of paths){
   if(abs(X-x)>442||abs(Z-z)>442||abs(Y-y)>361)continue
   const {mesh,pose,hz,scale}=batches[k],rate=2*v/(rx+rz)
   for(let j=0;j<n&&mesh.count<pose.count;j++){
    const seed=a+j*7.841,phase=t*rate+a-j*.104,dr=(j%2?1:-1)*(j*1.31+2.5)+sin(t*.64+seed)*1.7
    const dx=-(rx+dr)*sin(phase),dz=(rz+dr)*cos(phase)
    const px=X+(rx+dr)*cos(phase),pz=Z+(rz+dr)*sin(phase)
    const py=Y+2.33*sin(t*.57+seed)+1.44*cos(phase*2)+.21*j
    const range=hypot(px-x,py-y,pz-z)
    if(range>354)continue
    const evade=max(0,1-hypot(px-s.x,py-s.y,pz-s.z)/14)
    const flutter=.5+.5*sin(seed+t*(k===3?.68:1.36)),strength=min(1,max(evade,(flutter-(k===3?.78:.34))*4))
    const wave=t*tau*hz*(1+.044*sin(seed))+seed
    rig.position.set(px,py+evade*5-.056*strength*sin(wave),pz)
    if(s.mode==='drone'&&evade>0)s.birds.push({x:px,y:rig.position.y,z:pz})
    rig.rotation.set(.11*cos(t*.57+seed)+evade*.4,atan2(-dx,-dz),-.24+.123*sin(t*.79+seed),'YXZ')
    rig.scale.setScalar(scale*(1+.092*sin(seed))*min(1,(354-range)*.02))
    rig.updateMatrix()
    pose.setXY(mesh.count,.13+strength*.72*sin(wave),-.22+strength*.57*sin(wave-1.23))
    mesh.setMatrixAt(mesh.count++,rig.matrix)
   }
  }
  for(const {mesh,pose} of batches){
   mesh.visible=!!mesh.count
   if(mesh.count){mesh.instanceMatrix.needsUpdate=true;pose.needsUpdate=true}
  }
 }
}
