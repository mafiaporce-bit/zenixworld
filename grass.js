import {bridgeAt} from './bridges.js'
// The near field is seeded in world-space cells. Each cell borrows the exact
// coastal triangles beneath it, so even very small details sit on the sand.
import * as T from './three.js'
import {wildlifeShadow} from './shadows.js'
import {islands,sea,ground} from './geography.js'
const {abs,max,min,cos,sin,atan2,floor,PI}=Math,turn=PI*2
function rng(x,z){
 let a=Math.imul(x,72791351)^Math.imul(z,198491317)
 return ()=>{a=(Math.imul(a,1664525)+1013904223)|0;return (a>>>0)/4294967296}
}
function sampler(b,geo){
 const pos=geo.attributes.position.array,d=geo.attributes.inland.array
 let stride=1
 while(stride<d.length&&d[stride]>-13)stride++
 const n=d.length/stride
 // A radial strip spans two neighbouring coastline samples. Interpolate
 // within its two triangles, including their actual slope and inland value.
 function sample(x,z,a,c,e){
  const i=3*a,j=3*c,k=3*e
  const u=pos[j]-pos[i],v=pos[j+2]-pos[i+2],U=pos[k]-pos[i],V=pos[k+2]-pos[i+2]
  const det=u*V-U*v
  if(abs(det)<.00001)return
  const X=x-pos[i],Z=z-pos[i+2]
  const s=(X*V-Z*U)/det,t=(Z*u-X*v)/det
  if(s<-.0001||t<-.0001||s+t>1.0001)return
  const h=pos[j+1]-pos[i+1],g=pos[k+1]-pos[i+1]
  return [pos[i+1]+h*s+g*t,d[a]+(d[c]-d[a])*s+(d[e]-d[a])*t,(h*V-g*v)/det,(u*g-U*h)/det]
 }
 if(!b){
  // The city mesh uses denser, irregular rays around Palm River. Find
  // the enclosing ray and radial interval before testing exact triangles.
  const {rays,stride:S}=geo.userData
  return (x,z)=>{
   const angle=atan2(z,x)
   let lo=0,hi=rays.length-1
   while(hi-lo>1){
    const mid=(hi+lo)>>1
    if(rays[mid]<=angle)lo=mid
    else hi=mid
   }
   const a=lo*S,c=hi*S,target=x*x+z*z,f=(angle-rays[lo])/(rays[hi]-rays[lo])
   let l=0,r=S-1
   while(r-l>1){
    const m=(l+r)>>1,i=(a+m)*3,k=(c+m)*3
    const X=pos[i]+(pos[k]-pos[i])*f,Z=pos[i+2]+(pos[k+2]-pos[i+2])*f
    if(X*X+Z*Z>target)l=m
    else r=m
   }
   for(let j=max(0,l-1);j<=min(S-2,l+1);j++){
    const hit=sample(x,z,a+j,a+j+1,c+j)||sample(x,z,c+j,a+j+1,c+j+1)
    if(hit)return hit
   }
  }
 }
 return (x,z)=>{
  const angle=atan2((z-b.z)/b.rz,(x-b.x)/b.rx)
  const strip=(floor(angle*n/turn)+n)%n
  const a=strip*stride,c=(strip+1)%n*stride
  // Each ring is a scaled copy of the shoreline. Solve for that scale
  // from the two radial directions instead of searching all 86 rings.
  const i=3*(a+1),k=3*(c+1)
  const u=pos[i]-b.x,v=pos[i+2]-b.z,U=pos[k]-b.x,V=pos[k+2]-b.z
  const fraction=((x-b.x)*(V-v)+(z-b.z)*(u-U))/(u*V-U*v)
  if(fraction>1)return
  const j=max(1,min(stride-2,floor(stride-1-fraction*(stride-2))))
  return sample(x,z,a+j,a+j+1,c+j)||sample(x,z,c+j,a+j+1,c+j+1)
 }
}
// Small bent ribbons for grass and leaves, plus folded petals, seed spikes,
// rounded pebbles and ribbed shell fans. Wind stiffness is stored per vertex.
function shape(type){
 const p=[],pigment=[],wind=[],indices=[],c=new T.Color(),r=rng(27,type)
 function vert(x,y,z,color,value=1,bend=0){
  p.push(x,y,z);c.setHex(color)
  pigment.push(c.r*value,c.g*value,c.b*value)
  wind.push(bend)
  return wind.length-1
 }
 function patch(i,j,k,l){indices.push(i,j,k,k,j,l)}
 function blade(x,z,a,h,len,w,color,fold=1){
  const u=sin(a),v=cos(a),t=h>0?1:0,base=h>0?-.024:.014
  const A=vert(x+w*v,base,z-w*u,color,.29*fold)
  const B=vert(x-w*v,base,z+w*u,color,.39*fold)
  const X=x+len*.42*u,Z=z+len*.42*v
  const C=vert(X+w*.75*v,base+h*.71+.011,Z-w*.75*u,color,.91*fold,t*.38)
  const D=vert(X-w*.75*v,base+h*.71+.011,Z+w*.75*u,color,.68*fold,t*.38)
  const E=vert(x+len*u,base+h,z+len*v,color,1.39*fold,t)
  patch(A,B,C,D);indices.push(C,D,E)
 }
 if(type===0){
  for(let i=0;i<11;i++){
   const a=i*2.391+.38*r(),f=r(),rad=.031+.121*f
   blade(cos(a)*rad,sin(a)*rad,PI/2-a+.49*(r()-.5),.37-.21*f+.12*r(),.06+.24*f,.011+.019*r(),
    [0x7a932d,0x8a9e42,0x53722c,0x617c29,0xa6ae4e][i%5],.79+r()*.44)
  }
 }else if(type===1||type===2){
  for(let k=0;k<3;k++){
   const angle=k*2.16,u=.175*sin(angle),v=.175*cos(angle),h=.34+.17*r()
   const a=vert(-.006,-.012,0,0x46501d),b=vert(.006,-.012,0,0x435927)
   const c=vert(u-.005,h,v,0xb6b65e,1,1),d=vert(u+.005,h,v,0xb6b65e,1,1)
   patch(a,b,c,d)
   if(type===1){
    const shade=k===0?0xffdd58:0xfffbdf
    for(let j=0;j<7;j++){
     const t=j*turn/7,U=.058*sin(t),V=.058*cos(t)
     const m=vert(u,h+.009,v,0xed9329,.96,1)
     const l=vert(u+U*.62-V*.26,h+.015,v+V*.62+U*.26,shade,1.08,1)
     const n=vert(u+U*.62+V*.26,h+.017,v+V*.62-U*.26,shade,.85,1)
     const o=vert(u+U,h+.004+r()*.016,v+V,shade,1.24,1)
     patch(m,l,n,o)
    }
   }else{
    for(let j=0;j<8;j++){
     const a=j*2.37,f=j/8,X=u*(1+f*.39),Z=v*(1+f*.39),Y=h+.125*f
     const w=.019*(1-.61*f),dx=w*cos(a),dz=w*sin(a)
     const i=vert(X,Y,Z,0x898644,1,1)
     vert(X+dx-dz*.44,Y+.031,Z+dz+dx*.44,0xe3cb82,1.03,1)
     vert(X+dx+dz*.44,Y+.031,Z+dz-dx*.44,0xd1b775,1.03,1)
     vert(X+dx*1.48,Y+.069,Z+dz*1.48,0xebd992,.98,1)
     patch(i,i+1,i+2,i+3)
    }
   }
  }
 }else if(type===3){
  blade(0,0,0,0,.224,.046,0x885327)
  blade(.03,-.05,1.25,0,.163,.038,0xb28138)
  blade(-.052,.03,-2.1,0,.109,.021,0x81501f)
 }else if(type===4){
  for(let k=0;k<3;k++){
   const ox=k===0?0:k===1?.241:-.178,oz=k===0?0:k===1?.082:-.189
   const size=k===0?.124:k===1?.071:.047
   const shade=[0x927961,0xd8ba86,0x776656][k]
   const base=wind.length
   for(let i=0;i<7;i++){
    const a=i*turn/7,u=cos(a)*size,v=sin(a)*size*.797,f=.96+.31*r()
    vert(ox+u,-.012,oz+v,shade,.43)
    vert(ox+u*f,.127*size,oz+v*f,shade,.61)
    vert(ox+u*.64,.39*size,oz+v*.64,shade,.81+.16*cos(a))
    vert(ox+.02,.46*size,oz,shade,1.12)
    const j=base+i*4,n=base+((i+1)%7)*4
    for(let z=0;z<3;z++)patch(j+z,n+z,j+z+1,n+z+1)
   }
  }
 }else{
  const base=vert(0,.012,0,0xa16c49)
  let l,h
  for(let j=0;j<=12;j++){
   const a=(j/12-.5)*2.39,x=.11*sin(a),z=.11*cos(a),ridge=j%2?.006:0
   const i=vert(x*.6,.043+ridge,z*.6,0xeac6a0,j%2?.84:1)
   const k=vert(x,.008+ridge,z,0xffefce,j%2?.85:1.08)
   if(j){indices.push(base,i,l);patch(l,h,i,k)}
   l=i;h=k
  }
 }
 const g=new T.InstancedBufferGeometry()
 g.setIndex(indices)
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('pigment',new T.Float32BufferAttribute(pigment,3))
 g.setAttribute('wind',new T.Float32BufferAttribute(wind,1))
 return g
}
export function makeGrass(scene,day){
 const clock={value:0},target={value:new T.Vector4()}
 const mat=new T.ShaderMaterial({
  uniforms:{clock,target,sunPower:{value:0},sunMatrix:{value:new T.Matrix4()},shadeMap:{value:null}},side:T.DoubleSide,
  vertexShader:`
   uniform float clock;
   uniform vec4 target;
   attribute vec4 place,local;
   attribute vec3 pigment;
   attribute float wind;
   varying vec3 shade,at;
   void main(){
    vec3 centre=place.xyz;
    float dist=distance(cameraPosition,centre);
    float range=1.-smoothstep(12.,19.5,dist);
    float a=local.x,c=cos(a),s=sin(a);
    vec3 p=position*(range*place.w);
    p.xz=mat2(c,-s,s,c)*p.xz;
    if(wind>0.){
     float wave=clock*1.71+centre.x*.79+centre.z*.36;
     float flutter=sin(wave*1.543+centre.z*1.81);
     float push=wind*range*place.w;
     p.xz+=push*vec2(.039+.061*sin(wave)+.026*flutter,.016*flutter);
     // Part the grass under the player, with a soft recovery at the edges.
     vec2 delta=centre.xz-target.xz;
     float strength=1.-smoothstep(target.w*.48,target.w+.076,length(delta));
     p.xz+=delta*push*.23*strength;
     p.y*=1.-.81*strength;
    }
    p.y+=dot(local.yz,p.xz);
    shade=pigment*local.w*${day?'vec3(1.,.993,.91)':'vec3(.159,.209,.429)'};
    at=centre+p;gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
   }`,
  fragmentShader:wildlifeShadow+`
   varying vec3 shade,at;
   void main(){
    gl_FragColor=vec4(shade*(1.-.61*occlusion(at,.0018)),1.);
    #include <colorspace_fragment>
   }`
 })
 const batches=[4400,310,480,690,690,410].map((cap,type)=>{
  const geometry=shape(type)
  const place=new T.InstancedBufferAttribute(new Float32Array(cap*4),4).setUsage(T.DynamicDrawUsage)
  const local=new T.InstancedBufferAttribute(new Float32Array(cap*4),4).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('place',place);geometry.setAttribute('local',local)
  const mesh=new T.Mesh(geometry,mat)
  mesh.visible=false;mesh.frustumCulled=false;mesh.userData.noReflection=true
  mesh.name=['Wind grass','Wildflowers','Seed stems','Leaf litter','Beach pebbles','Shells'][type]
  scene.add(mesh)
  return {geometry,mesh,place,local,cap}
 })
 const terrain=scene.children.filter(o=>o.geometry?.attributes.inland)
 let active=null,sample=null,priorX=Infinity,priorZ=Infinity
 const cells=new Map(),size=6
 const look=new T.Vector3(),prev=new T.Vector3()
 let viewRatio=0
 function grow(i,j){
  const entries=[],r=rng(i,j)
  for(let k=0;k<99;k++){
   const x=(i+r())*size,z=(j+r())*size
   const surface=sample(x,z)
   if(!surface||bridgeAt(x,z))continue
   const [y,d,gx,gz]=surface
   if(d<.57||y<sea+.086||gx*gx+gz*gz>.46)continue
   const patch=.49+.21*sin(.78*x+sin(z*.51)*1.5)+.22*cos(.56*z+.71*x)+.19*sin(1.5*z-.31*x)
   const warm=.92+.11*patch+.07*sin(x*.19+z*.34)
   const add=(type,scale,tint=1)=>entries.push([type,x,y,z,scale,r()*turn,gx,gz,tint*(.79+r()*.35)])
   if(active===-1&&d<15){
    if(d<2.1||patch<.35){
     if(r()<.38)add(4,.5+r())
    }else{
     const h=.69+patch
     add(0,h,1.15)
     if(r()<.18)add(r()<.25?1:2,h*1.46)
    }
   }else if(d<42&&y<2.9){
    const dune=d>20&&patch>.72
    const bank=abs(d-6.5-sin(z*.57+x*.29)*2)
    if(dune&&r()<.52){
     add(0,.44+.82*r(),1.35)
     if(r()<.31)add(2,1.03,1.14)
    }else if(r()<(bank<1.9?.28:.092)){
     const q=r()
     if(q<.56)add(4,.41+.82*r())
     else if(q<.78)add(5,.79+r()*.62)
     else add(3,.61+1.07*r())
    }
   }else if(patch>r()*.81){
    const h=.38+.75*patch+.22*r()
    add(0,h,warm)
    const seed=r()
    if(seed<.074&&patch>.46)add(2,h*(.84+r()*.46))
    else if(seed<.127&&patch>.59)add(1,h*(.73+r()*.36))
    else if(seed>.903)add(3,.79+r()*.92)
   }else if(r()<.057)add(3,.76+1.07*r())
  }
  return entries
 }
 function hide(){
  for(const b of batches)b.mesh.visible=false
  priorX=Infinity
 }
 return (t,cam,s)=>{
  const {x,y,z}=cam.position
  if(z< -9900||x>9000&&z<8700||s.underwater||!s.herds?.length)return hide()
  // Skip the entire layer in flight, out at sea, or far from wildlife.
  const river=x>879&&x<1210&&z>410&&z<558
  if(!river&&!s.herds.some(a=>abs(a.x-x)<51&&abs(a.z-z)<51&&abs(a.y-y)<30))return hide()
  if(y-ground(x,z)>26)return hide()
  const index=islands.findIndex(b=>abs(x-b.x)<b.rx*1.26+24&&abs(z-b.z)<b.rz*1.26+24)
  if((index===-1&&!river)||!terrain[index+1])return hide()
  if(active!==index){
   active=index;cells.clear()
   sample=sampler(islands[index],terrain[index+1].geometry)
   priorX=Infinity
  }
  clock.value=t%12000
  target.value.set(s.x,s.y,s.z,s.mode==='animal'?(s.vehicle.kind<2?1.49:.86)*s.vehicle.scale:s.mode==='zenji'?.55:.0)
  cam.getWorldDirection(look)
  if(abs(x-priorX)<1.55&&abs(z-priorZ)<1.55&&look.dot(prev)>.989&&viewRatio===cam.aspect)return
  prev.copy(look);viewRatio=cam.aspect
  // A loose horizontal cone includes the corners of the current view,
  // plus enough margin to orbit or take a step before rebuilding.
  const slope=Math.tan(cam.fov*PI/360),fwd=Math.hypot(look.x,look.z)
  const rear=Math.cos(Math.atan(Math.hypot(cam.aspect,1)*slope)+.19)
  const skip=(dx,dz,margin)=>fwd>.38&&dx*look.x+dz*look.z+margin<Math.hypot(dx,dz)*(rear-.19)
  priorX=x;priorZ=z
  const cx=floor(x/size),cz=floor(z/size)
  for(const b of batches)b.geometry.instanceCount=0
  for(const [key,c] of cells)if(abs(c.i-cx)>6||abs(c.j-cz)>6)cells.delete(key)
  // Add the closest cells first when dense grass reaches the instance limit.
  for(let ring=0;ring<=5;ring++)for(let i=cx-ring;i<=cx+ring;i++)for(let j=cz-ring;j<=cz+ring;j++){
   if(max(abs(i-cx),abs(j-cz))!==ring)continue
   const u=(i+.5)*size-x,v=(j+.5)*size-z
   if(u*u+v*v>26**2||skip(u,v,10))continue
   const key=i*65536+j
   let cell=cells.get(key)
   if(!cell){cell={i,j,entries:grow(i,j)};cells.set(key,cell)}
   for(const e of cell.entries){
    const b=batches[e[0]],n=b.geometry.instanceCount
    if(n>=b.cap)continue
    const dx=e[1]-x,dz=e[3]-z
    if(dx*dx+dz*dz>22**2||skip(dx,dz,4.1))continue
    b.place.setXYZW(n,e[1],e[2],e[3],e[4])
    b.local.setXYZW(n,e[5],e[6],e[7],e[8])
    b.geometry.instanceCount++
   }
  }
  for(const b of batches){
   b.mesh.visible=b.geometry.instanceCount>0
   if(b.mesh.visible)b.place.needsUpdate=b.local.needsUpdate=true
  }
 }
}
