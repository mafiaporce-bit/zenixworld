// Tropical hardwoods. Each crown grows from a permanent set of fork tips,
// shared between levels of detail so that branches stay put on approach.
import {registerTrees} from './field.js'
import * as T from './three.js'
import {randomizer} from './shift.js'
const {cos,sin,PI,min,max,floor,sqrt}=Math,TAU=2*PI,V=T.Vector3
const resources=new WeakMap()

// Optical density, leaf age and warm rims in linear space. The two first
// quadrants are individual sprays, the third a composite of distant sprays.
function canopyAtlas(){
 const el=document.createElement('canvas');el.width=el.height=1024
 const g=el.getContext('2d'),r=randomizer(9801)
 function line(x,y,X,Y,w,c){
  g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=c;g.lineWidth=w;g.stroke()
 }
 function leaf(x,y,a,len,b,light){
  const dx=cos(a)*len,dy=sin(a)*len,xm=x+.52*dx,ym=y+.52*dy
  for(const side of [-1,1]){
   const w=b*side,v=min(1,light*(side===1?.68+r()*.19:1.05))
   g.fillStyle='rgb('+floor(v*(207+47*r()))+','+floor(v*253)+','+floor(v*(156+66*r()))+')'
   g.beginPath();g.moveTo(x,y)
   g.quadraticCurveTo(xm-dy*w,ym+dx*w,x+dx,y+dy)
   g.quadraticCurveTo(xm+dy*.04*side,ym-dx*.04*side,x,y)
   g.fill()
  }
  if(len>30)line(x,y,x+.83*dx,y+.83*dy,1.15,'#e3f5bf6b')
 }
 function twig(x,y,u,v,scale,bright,species){
  line(x,y,u,v,2.5*scale,'#3c3720')
  const a=Math.atan2(v-y,u-x)
  for(let j=0;j<8;j++){
   const t=.16+j*.11,dir=(j%2===1?1:-1)
   const L=(24+r()*33)*scale*(species===0?1:.81)
   leaf(x+(u-x)*t,y+(v-y)*t,a+dir*(.38+r()*1.2),L,species===0?.26:.39,bright*(.49+.34*t+.36*r()))
  }
 }
 for(let k=0;k<2;k++){
  g.save();g.translate(k*512,0)
  for(let i=0;i<9;i++){
   const a=-2.76+2.38*(i+r()*.8)/9
   const h=(.7+r()*.29),X=256+176*h*cos(a),Y=335+h*sin(a)*189
   line(258,474,X,Y,4,'#3a2d22')
   for(let j=0;j<6;j++){
    const t=.28+.72*j/5,d=65+36*r(),theta=a+(j%2?1:-1)*(.34+r()*.78)
    const x=258+(X-258)*t,y=474+(Y-474)*t
    const u=max(60,min(452,x+d*cos(theta))),v=max(56,min(450,y+d*sin(theta)))
    twig(x,y,u,v,.8+r()*.23,(.39+.55*(1-v/505)+.25*r())*(i%3===2?1.18:.91),k)
   }
  }
  g.restore()
 }
 // Build the coarser mip-friendly canopy from the same leaves.
 const source=document.createElement('canvas');source.width=1024;source.height=512
 source.getContext('2d').drawImage(el,0,0)
 for(let i=0;i<23;i++){
  const a=TAU*r(),d=151*sqrt(r()),x=256+d*cos(a),y=768+d*sin(a),w=144+78*r()
  g.save();g.translate(x,y);g.rotate(a+PI/2+(r()-.5)*1.3)
  g.drawImage(source,512*(i%2),0,512,512,-w*.5,-w*.43,w,w)
  g.restore()
 }
 // Deep reddish heartwood, grey ridges, fine fissures and moss.
 g.fillStyle='#685540';g.fillRect(512,512,512,512)
 for(let i=0;i<4100;i++){
  const x=512+r()*512,y=485+540*r(),w=1+9*r()**3,h=12+r()**3*142
  line(x,y,x+6*sin(y*.05)+r()*3,min(y+h,1024),w,['#20160d55','#e1bd9251','#291c145b','#9a966255','#d0c39942'][i%5])
 }
 // Guard bands prevent mip bleeding along the atlas edges.
 g.clearRect(0,497,1024,28);g.clearRect(0,1008,512,16)
 g.clearRect(498,0,28,1024);g.clearRect(0,0,16,1024);g.clearRect(1008,0,16,512)
 const map=new T.CanvasTexture(el);map.anisotropy=2
 return map
}

function hardwood(species,lod){
 const bush=species===2,close=lod===0,far=lod===2
 const r=randomizer(72694+species*8249),rand=randomizer(134898+species*317)
 const xyz=[],normals=[],uv=[],ambient=[],index=[]
 const pt=(x,y,z)=>new V(x,y,z),polar=(a,d,y)=>pt(cos(a)*d,y,sin(a)*d)
 const base=bush?.28:species===0?3.2:2.5,sub=bush?1.35:1
 function vertex(p,n,u,v,ao,tile){
  const i=xyz.length/3
  xyz.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z)
  uv.push(.008+(tile%2)*.5+.484*u,.008+(tile<2?.5:0)+.484*v)
  ambient.push(tile===3?-ao:ao)
  return i
 }
 // A tapered tube follows the full bend of each branch. Rings are shared
 // across segments and their bark seams wrap around the stem.
 function branch(path,radii,sides){
  const axis=path.at(-1).clone().sub(path[0]).normalize()
  const U=new V().crossVectors(axis,Math.abs(axis.x)<.75?pt(1,0,0):pt(0,0,1)).normalize()
  const W=new V().crossVectors(axis,U)
  for(let j=0;j<path.length;j++){
   for(let k=0;k<=sides;k++){
    const a=TAU*k/sides,n=U.clone().multiplyScalar(cos(a)).addScaledVector(W,sin(a))
    const p=path[j].clone().addScaledVector(n,radii[j]*(1+.074*sin(3*a)))
    const i=vertex(p,n,k/sides,j/(path.length-1),.38+.5*min(1,max(0,p.y*.28)),3)
    if(j&&k)index.push(i-1,i,i-sides-2,i,i-sides-1,i-sides-2)
   }
  }
 }
 const trunk=[pt(0,-.66,0),pt(0,.4,0),pt(.12,base,-.27),pt(-.25,base+1.76,.12),pt(.24,6.86,-.28),pt(-.25,8.9,.32)]
 if(!bush||close)branch(far?[trunk[0],trunk[4]]:trunk,far?[.3,.18]:[.55,.4,.26,.21,.16,.067],close?9:far?3:5)
 if(close&&!bush)for(let i=0;i<6;i++){
  const a=i*1.047+rand()*.63
  branch([polar(a,.12,1.65),polar(a,.5,.24),polar(a,1.3,-.16)],[.13,.23,.11],5)
 }
 function spray(center,dir,incline,w,h,tile,light,bend){
  const U=polar(dir+PI*.5,w*.5,0),B=polar(dir,cos(incline)*h*.5,sin(incline)*h*.5)
  const N=polar(dir,sin(incline),-cos(incline)),k=xyz.length/3
  for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1],[0,0]]){
   if(!bend&&!u)break
   const p=center.clone().addScaledVector(U,u).addScaledVector(B,v)
   if(!u)p.addScaledVector(N,bend)
   const n=pt(p.x*.29,p.y*.28-(bush?1.10:1.66),p.z*.29)
   n.addScaledVector(N,N.y<-.12?-.6:.66).addScaledVector(U,u*.51/w).addScaledVector(B,v*.46/h).normalize()
   const age=(.31+max(0,min(1,(p.y-2)*.12))*.81)*light*(v===-1?.76:v===1?1.1:1)
   vertex(p,n,u*.5+.5,v*.5+.5,age,tile)
  }
  if(bend)for(let i=0;i<4;i++)index.push(k+i,k+(i+1)%4,k+4)
  else index.push(k,k+1,k+2,k,k+2,k+3)
 }
 if(far){
  for(let i=0;i<6;i++){
   const a=i*2.4,d=i===5?0:1.96,h=i===5?8.21:6.14+(rand()-.5)*1.45
   spray(polar(a,d,bush?h*1.29-2.88:h),a,i===5?2.92:1.15+rand()*.95,6.64,6.86*sub,2,1,0)
  }
 }else{
  // A lower spreading tier, a fan of lateral boughs and the leader.
  for(let i=0;i<16;i++){
   const a=i*2.4+r()*.6,t=i/15
   const d=(.75+r()*.32)*sqrt(1-t)*4*(species===1?1.08:.89)
   const y=(bush?1.7:species===1?4.3:4.65)+(bush?6.6:4.37)*t+(r()-.5)*1.34
   const tip=polar(a,d,y),start=trunk[i<8||bush?2:i<13?3:4]
   const elbow=tip.clone().lerp(start,.44).add(polar(a+.24,.27,-.45-r()*.23))
   const width=(1.78+r()*.46)*(species===1?1.13:.99),brightness=.77+r()*.51
   if(close)branch([start,elbow,tip],[.15,.093,.026],5)
   else if(i<7)branch([start,tip],[.12,.04],3)
   // The dense centre of the cluster gathers the more transparent sprays.
   spray(tip,a,1.8+rand()*.66,width*1.92,width*1.81*sub,2,brightness*.83,.31)
   spray(tip,a+1.95,2.49+rand()*.64,width*2.17,width*2.11,2,brightness,.35)
   if(!close)continue
   for(let j=0;j<6;j++){
    const dir=a+1.047*j+rand()*.47,tilt=rand()*2.21-.66,scale=width*(.81+rand()*.51)
    const reach=polar(dir,cos(tilt)*scale*.69,sin(tilt)*scale*.66)
    const p=tip.clone().add(reach)
    if(j%2===0)branch([elbow,p],[.059,.015],3)
    spray(p,dir,tilt,scale*1.36,scale*1.36,floor(rand()*2),brightness*(.81+rand()*.48),-.24)
   }
  }
 }
 const geo=new T.BufferGeometry()
 for(const [name,values,size] of [['position',xyz,3],['normal',normals,3],['uv',uv,2],['exposure',ambient,1]])
  geo.setAttribute(name,new T.Float32BufferAttribute(values,size))
 geo.setIndex(index);return geo
}

function canopyMaterial(map,day,district,clock,path){
 return new T.ShaderMaterial({
  side:T.DoubleSide,fog:true,
  defines:{...(district?{DISTRICT:1}:{}),...(day?{DAY:1}:{})},
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),leaf:{value:map},cascade:{value:district},clock,path,perched:{value:0}},
  vertexShader:`
   #include <fog_pars_vertex>
   uniform float clock;
   attribute float exposure;
   varying vec3 radiance,relativePoint;
   varying vec2 st;
   #ifdef DISTRICT
    uniform sampler2D cascade;
   #endif
   void main(){
    st=uv;
    vec3 wp=(instanceMatrix*vec4(position,1.)).xyz;
    vec3 n=normalize(mat3(instanceMatrix)*normal);
    vec3 lamp=normalize(vec3(.166,.242,-1.));
    float s=dot(n,lamp);
    float direct=smoothstep(-.24,1.,s);
    // Project the occluding crown around each leaf. Branches deep in the
    // crown or on the leeward face receive less direct sunlight.
    vec3 radial=mat3(instanceMatrix)*(position-vec3(0.,6.5,0.));
    radial/=max(.2,length(instanceMatrix[0].xyz));
    float upper=smoothstep(1.,4.1,radial.y);
    direct*=mix(.32,1.,smoothstep(-1.5,2.8,dot(radial,lamp))+upper*.62);
    #ifdef DISTRICT
     vec2 proj=(wp.xy+vec2(.62,.73)*wp.z+vec2(1390.,650.))/vec2(2780.,1520.);
     float depth=dot(texture2D(cascade,proj).rg,vec2(256.,1.))*(255./31.)-1024.;
     direct*=1.-smoothstep(1.2,3.6,wp.z-depth);
    #endif
    float visibility=abs(exposure);
    vec3 fill=vec3(.38,.45,.60)*(.76+.34*n.y);
    vec3 light=vec3(1.42,1.18,.84)*direct;
    if(exposure>0.){
     // Translucence lifts the edges of backlit crowns.
     float edge=pow(1.-abs(dot(n,normalize(wp-cameraPosition))),3.);
     float glow=pow(max(0.,dot(lamp,normalize(wp-cameraPosition))),5.);
     light+=vec3(.76,.59,.18)*edge*glow;
     radiance=instanceColor*visibility*(fill+light);
     float phase=clock*1.37+wp.z*.29+wp.x*.12;
     float air=sin(phase)+.43*sin(2.14*phase+wp.y*.78);
     float sway=air*(.013+position.y*.0078)*smoothstep(0.,3.,wp.y-instanceMatrix[3].y);
     wp.xz+=vec2(1.,.32)*sway;
     wp.y+=.28*sway;
    }else{
     radiance=vec3(.27,.23,.19)*visibility*(fill+light*.64);
    }
    #ifndef DAY
     radiance*=vec3(.16,.28,.59);
    #endif
    relativePoint=wp-cameraPosition;
    vec4 mvPosition=viewMatrix*vec4(wp,1.);
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader:`
   #include <fog_pars_fragment>
   varying vec3 radiance,relativePoint;
   varying vec2 st;
   uniform sampler2D leaf;
   uniform vec3 path;
   uniform float perched;
   void main(){
    vec4 texel=texture2D(leaf,st);
    if(texel.a<.34)discard;
    if(dot(relativePoint,relativePoint)<512.){
     bool leafCell=st.x<.5||st.y>.5;
     float axial=dot(relativePoint,path)/max(.01,dot(path,path));
     if(perched>.5&&axial<1.05&&axial>0.&&length(relativePoint-path*axial)<.18+1.02*axial)discard;
     if(leafCell){
     float nearest=clamp(dot(relativePoint,path)/max(.01,dot(path,path)),0.,1.);
     float gap=length(relativePoint-nearest*path);
     float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
     if(gap<1.21+nearest*1.3+grain*.46)discard;
     }
    }
    gl_FragColor=vec4(texel.rgb*radiance/max(.58,texel.a),1.);
    #include <colorspace_fragment>
    #include <fog_fragment>
   }`
 })
}

export function makeForest(scene,day,district=null){
 if(!resources.has(scene))resources.set(scene,{map:canopyAtlas(),trees:[0,1,2].map(k=>[0,1,2].map(i=>hardwood(k,i)))})
 const {map,trees}=resources.get(scene),clock={value:0},path={value:new V()}
 const mat=canopyMaterial(map,day,district,clock,path)
 const mobile=globalThis.matchMedia?.('(pointer:coarse)')?.matches
 const near=mobile?66:87,mid=mobile?214:295
 const pools=trees.map(group=>group.map((geo,lod)=>{
  const mesh=new T.InstancedMesh(geo,mat,[95,690,4800][lod])
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count=0;mesh.visible=false;scene.add(mesh)
  return mesh
 }))
 const all=pools.flat(),view=new T.Frustum(),proj=new T.Matrix4(),bound=new T.Sphere()
 const lastEye=new V(Infinity,Infinity,Infinity),lastDir=new V(),dir=new V(),pose=new T.Matrix4(),pigment=new T.Color()
 let craft,stamp,aspect,fov,source
 return (t,camera,items)=>{
  if(district&&source!==items){registerTrees(items);source=items}
  craft??=scene.getObjectByName('ZENIX / ZX-01')
  mat.uniforms.perched.value=camera.userData.canopyFocus?1:0
  if(camera.userData.canopyFocus)path.value.subVectors(camera.userData.canopyFocus,camera.position)
  else if(craft?.visible)path.value.subVectors(craft.position,camera.position)
  else path.value.set(0,0,0)
  clock.value=t%3600
  const eye=camera.position
  camera.getWorldDirection(dir)
  if(items.stamp===stamp&&aspect===camera.aspect&&Math.abs(fov-camera.fov)<5&&lastEye.distanceToSquared(eye)<8**2&&lastDir.dot(dir)>.995)return
  lastEye.copy(eye);lastDir.copy(dir);stamp=items.stamp;aspect=camera.aspect;fov=camera.fov
  view.setFromProjectionMatrix(proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  for(const b of all)b.count=0
  const maxD=(1.98/scene.fog.density)**2
  for(const tree of items){
   const {x,y,z,s,a,tall,tint,bush}=tree
   bound.center.set(x,y+s*tall*5.7,z)
   const d2=eye.distanceToSquared(bound.center)
   if(d2>maxD||d2>(s*1800+175)**2)continue
   const dst=sqrt(d2)
   bound.radius=10+s*9+dst*.15
   if(!view.intersectsSphere(bound))continue
   const kind=bush?2:a*7%1>.54?1:0
   const lod=dst<near*s+15?0:dst<mid*s+34?1:2
   const layers=pools[kind]
   let b=layers[lod]
   if(b.count>=b.instanceMatrix.count)b=layers[lod+1]
   if(!b||b.count>=b.instanceMatrix.count)continue
   const u=cos(a)*s,v=sin(a)*s
   pose.set(u,0,-v,x,0,s*tall,0,y,v,0,u,z,0,0,0,1)
   b.setMatrixAt(b.count,pose)
   const tone=.76+(.28+.22*tint)*(a*13%1)+tint*.14
   pigment.setRGB((.145+.104*tint)*tone,(.245+.059*tint)*tone,(.138-.051*tint)*tone)
   b.setColorAt(b.count++,pigment)
  }
  for(const b of all){
   b.visible=b.count>0
   if(!b.visible)continue
   // Only the active prefix of each preallocated buffer changed.
   for(const a of [b.instanceMatrix,b.instanceColor]){
    a.clearUpdateRanges();a.addUpdateRange(0,b.count*a.itemSize)
    a.needsUpdate=true
   }
  }
 }
}
