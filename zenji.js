import {explorerFace} from './explorerFace.js'
import {explorerHair} from './explorerHair.js'
import {makeCompanion} from './companion.js'
import {dressClog} from './clogs.js'
import {skeleton,surfaces} from './zenjiArt.js'
import {sea} from './geography.js'
import {animalSeat} from './herds.js'
import * as T from './three.js'

// Local model units are centimetres, with the origin between the shoe soles.
// Poses use the same sculpt and rig for walking, flying, climbing and riding.
export function makeZenji(scene,day,craft,cabin){
 const {sin,cos,PI,sqrt,exp,abs,min,max,pow}=Math, tau=PI*2
 const sat=x=>max(0,min(1,x)),soft=x=>sat(x)*sat(x)*(3-2*sat(x))
 const V=(x,y,z)=>new T.Vector3(x,y,z),col=n=>new T.Color(n)
 const material=new T.MeshStandardMaterial({roughness:.74,vertexColors:true,side:T.DoubleSide})
 const root=new T.Group()
 scene.add(root);root.name='Zenji';root.visible=false;root.scale.setScalar(.01)
 const brother=makeCompanion(scene,day,root)
 const together=s=>s.players!=='phoenix'&&s.players!=='zenji'
 function group(parent,x=0,y=0,z=0){
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
 }
 const parts=new Map()
 function grid(g,n,m,wrap,fn){
  if(!parts.has(g))parts.set(g,{p:[],i:[],c:[]})
  const {p,i,c}=parts.get(g),w=wrap?n:n+1,offset=p.length/3
  for(let y=0;y<=m;y++)for(let x=0;x<w;x++){
   const [a,b,d,k,light=1]=fn(x/n,y/m)
   const color=k.isColor?k:col(k)
   p.push(a,b,d);c.push(color.r*light,color.g*light,color.b*light)
   if(y<m&&x<n){
    const l=offset+y*w+x,r=offset+y*w+(x+1)%w
    i.push(l,l+w,r,r,l+w,r+w)
   }
  }
 }
 function oval(g,k,x,y,z,rx,ry,rz,tilt=0,n=16){
  grid(g,n,Math.ceil(n*.6),true,(u,v)=>{
   const a=u*tau,b=PI*(v-.5),dx=sin(a)*cos(b)*rx,dy=sin(b)*ry
   return [x+dx*cos(tilt)-dy*sin(tilt),y+dy*cos(tilt)+dx*sin(tilt),z-cos(a)*cos(b)*rz,k]
  })
 }
 function strand(g,k,points,r,end=r,n=8,sides=6){
  const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)))
  const frames=curve.computeFrenetFrames(n,false)
  const nodes=curve.getPoints(n)
  grid(g,sides,n,true,(u,v)=>{
   const j=Math.round(v*n),a=tau*u,h=r+(end-r)*v
   const p=nodes[j].clone().addScaledVector(frames.normals[j],h*cos(a)).addScaledVector(frames.binormals[j],-h*sin(a))
   return [p.x,p.y,p.z,k]
  })
 }
 // A continuous skin in bind space. Most sections only have a single
 // influence. The small weighted regions use a volume-preserving quaternion
 // blend shared by the color and shadow passes.
 const bones=[],joints={},flexors=[],hands=[]
 for(const [name,parent,x,y,z] of skeleton){
   const b=group(joints[parent]||root,x,y,z)
   b.name=name
   bones.push(b);joints[name]=b
 }
 const {Hips:body,Spine:torso,Head:head}=joints
 head.position.y+=1.04
 head.scale.setScalar(1.19)
 const face=explorerFace(false)
 head.add(face)
 const eyes=[joints['Eye.R'],joints['Eye.L']]
 const limbs=['R','L'].map((s,i)=>({
   side:i?1:-1,arm:joints['Shoulder.'+s],elbow:joints['Elbow.'+s],hand:joints['Hand.'+s],
   thigh:joints['Thigh.'+s],shin:joints['Shin.'+s],ankle:joints['Ankle.'+s]
 }))
 group(limbs[1].hand,-1.56,-5.46,-.4).name='Zenji hand'
 // Keep one draw per parent and use a per-point material mask for skin,
 // cotton, hair, moulded soles and linen.
 material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float finish;varying float vFinish;varying vec3 bindPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>', `
   #include <begin_vertex>
   vFinish=finish;
   bindPoint=position;`)
  shader.fragmentShader='varying float vFinish;varying vec3 bindPoint;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
   #include <roughnessmap_fragment>
   roughnessFactor=abs(vFinish-.49)<.01 ? .543 : vFinish;
   if(vFinish>.81){
    vec3 freq=bindPoint*17.;
    float t=length(fwidth(freq));
    float weave=sin(freq.x+freq.z)*sin(freq.y*1.2);
    diffuseColor.rgb*=1.+.061*weave*(1.-smoothstep(1.,4.,t));
   }`).replace('#include <opaque_fragment>', `
    float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
    if(abs(vFinish-.56)<.01){
     outgoingLight+=diffuseColor.rgb*vec3(.135,.122,.119);
     outgoingLight+=rim*vec3(.092,.042,.028);
    }
    if(abs(vFinish-.49)<.01){
     float stripe=(bindPoint.x*bindPoint.z+.28*bindPoint.y*bindPoint.y)*2.83;
     float filterWidth=fwidth(stripe);
     float fine=sin(stripe)*.064+sin(stripe*.76)*.035;
     outgoingLight*=1.+fine*(1.-smoothstep(.5,3.,filterWidth));
     outgoingLight+=vec3(.014,.016,.022)*rim;
    }
    if(vFinish>.81)outgoingLight+=(.042+rim*.071)*diffuseColor.rgb;
    #include <opaque_fragment>`)
 }
 material.extensions={derivatives:true}
 function dress(){
  const raw=atob(surfaces)
  let j=0
  const read=()=>raw.charCodeAt(j++),short=()=>read()+(read()<<8),coord=()=>((short()<<16)>>16)/512
  const catalog=new Map(),roughness=[.56,.53,.49,.25,.88,.84],toLinear=Array.from({length:256},(_,i)=>pow(i/255,2.2))
  while(j<raw.length){
   const key=read()
   if(key===255)break
   const bone=bones[key],child=bones[read()],finish=roughness[read()],count=short()
   if(!catalog.has(bone))catalog.set(bone,{p:[],c:[],i:[],f:[],flex:[]})
   const {p,c,i,f,flex}=catalog.get(bone)
   let nvert=0
   // Keep the ear patches. The new head has its own skin and expressions.
   const skip=bone===head&&(child||count!==5||finish===.49)||eyes.includes(bone)
   for(let q=0;q<count;q++){
    const n=read(),m=read(),flags=read(),w=n+1-(flags&1),base=p.length/3+nvert
    if(!skip)for(let row=0;row<m;row++)for(let a=0;a<n;a++){
     const left=base+row*w+a,right=base+row*w+(a+1)%w
     if(flags&2)i.push(left,right,left+w,right,right+w,left+w)
     else i.push(left,left+w,right,right,left+w,right+w)
    }
    nvert+=w*(m+1)
   }
   if(skip){j+=nvert*(child?10:9);continue}
   const start=p.length/3,weights=[]
   const shirt=bone===torso&&finish===.88&&count===1&&nvert>100
   const shorts=bone===body&&finish===.84
   const arm=bone===limbs[0].arm||bone===limbs[1].arm
   for(let i=0;i<nvert;i++){
    let x=coord(),y=coord(),z=coord()
    if(bone===head){
     x+=(x-Math.sign(x)*7.24)*.43
     y+=(y+2.6)*.26
    }
    // Taper the hidden upper arm so the skin stays inside a lifted sleeve.
    if(arm){
     const bulk=1-.69*soft((y+14.5)/9.5)
     x*=bulk;z*=bulk
    }
    // Lengthen the cuffs while leaving the seat and waistband in place.
    if(shorts)y-=1.6*soft((-y-9)/7)
    p.push(x,y,z)
    const r=toLinear[read()],g=toLinear[read()],b=toLinear[read()]
    if(shirt)c.push(r*1.14,r*1.058,r*.954)
    else if(shorts)c.push(r*1.61,g*.89,b*.79)
    else c.push(r,g,b)
    f.push(finish)
    if(child)weights.push(read()/255)
   }
   if(child){
     // Skip rigid vertices outside the influence range.
     const left=weights.findIndex(w=>w>0)
     if(left>=0){
      let right=weights.length
      while(right>left&&!weights[right-1])right--
      flex.push({child,start:start+left,weights:weights.slice(left,right)})
     }
    }
  }
  for(const [part,{p,c,i,f,flex}] of catalog){
   if(part===torso){
    // A seven-petal flower between the palm tree and the waves.
    parts.set(part,{p,c,i})
    grid(part,42,2,true,(u,v)=>{
     const a=u*tau,r=v*(.63+.35*cos(7*a)),x=r*sin(a),y=r*cos(a)
     return [-6.68+x,21.44+y,-8.04-.57*x+.07*y+.081*v,0x343951]
    })
    parts.delete(part)
    while(f.length<p.length/3)f.push(.88)
   }
   if(!p.length&&part!==head)continue
   if(part===head){
    const locks=explorerHair(false),base=p.length/3
    p.push(...locks.p);c.push(...locks.c)
    for(const index of locks.i)i.push(index+base)
    while(f.length<p.length/3)f.push(.49)
   }
   // Faces −Z. From the front, the loader is on screen left (+X).
   if(part.name.startsWith('Ankle.'))dressClog({p,c,i,f},part===limbs[1].ankle)
   const geo=new T.BufferGeometry()
   const attribute=(key,values,n=3)=>geo.setAttribute(key,new T.Float32BufferAttribute(values,n))
   attribute('position',p);attribute('color',c);attribute('finish',f,1)
   geo.setIndex(i);geo.computeVertexNormals()
   const {position,normal}=geo.attributes
   if(part.name.startsWith('Hand.')){
    hands.push({position,normal,side:part===limbs[1].hand?1:-1,rest:position.array.slice(),ns:normal.array.slice()})
    position.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage)
   }
   if(flex.length){
    geo.computeBoundingSphere();geo.boundingSphere.radius+=61
    position.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage)
   }
   for(const {child,start,weights} of flex){
    const offset=start*3,limit=(start+weights.length)*3
    flexors.push({position,normal,weights,offset,child,rest:position.array.slice(offset,limit),ns:normal.array.slice(offset,limit)})
   }
   part.add(new T.Mesh(geo,material))
  }
 }
 dress()
 const bendQ=new T.Quaternion(),jointPoint=V(),restQ=new T.Quaternion()
 function flex(curl=.073){
  for(const {position,normal,side,rest,ns} of hands){
   for(let i=0;i<rest.length;i+=3){
    const x=rest[i],y=rest[i+1],z=rest[i+2]
    if(y>-4.28)continue
    if(z<-2.88){position.array[i+1]=y+1.96*curl*soft((-y-4.28)*.51);continue}
    const len=-y-4.28,angle=.48*max(.002,curl)*len
    const c=cos(angle),s=sin(angle),r=len/angle
    position.array[i]=x*c-side*r*(1-c)
    position.array[i+1]=-4.28-(r+side*x)*s
    normal.array[i]=c*ns[i]+side*s*ns[i+1]
    normal.array[i+1]=c*ns[i+1]-side*s*ns[i]
   }
   position.needsUpdate=normal.needsUpdate=true
  }
  for(const {position,normal,weights,offset,child,rest,ns} of flexors){
    for(let j=0;j<weights.length;j++){
     const w=weights[j]
     if(!w)continue
     const q=w===1?child.quaternion:bendQ.slerpQuaternions(restQ,child.quaternion,w)
     const k=3*j
     jointPoint.fromArray(rest,k).sub(child.position).applyQuaternion(q).add(child.position)
     jointPoint.toArray(position.array,offset+k)
     jointPoint.fromArray(ns,k).applyQuaternion(q).toArray(normal.array,offset+k)
    }
    position.needsUpdate=normal.needsUpdate=true
  }
 }
 // A radial falloff fades the contact shadows as the feet leave the ground.
 const ink=document.createElement('canvas')
 ink.width=ink.height=64
 const ctx=ink.getContext('2d'),grad=ctx.createRadialGradient(32,32,0,32,32,32)
 grad.addColorStop(0,'#fff');grad.addColorStop(.46,'#ffffff99');grad.addColorStop(1,'#ffffff00')
 ctx.fillStyle=grad;ctx.fillRect(0,0,64,64)
 const shadowMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(ink),color:0x10131c,transparent:true,opacity:.55,depthWrite:false})
 const shadow=new T.Mesh(new T.PlaneGeometry(68,39),shadowMat)
 shadow.rotation.x=-PI*.5;shadow.position.set(-1,1.1,0);root.add(shadow)
 // Small contact shadows underneath each sole track the rolling steps.
 const groundContact=new T.InstancedMesh(new T.PlaneGeometry(20,30),shadowMat,2)
 groundContact.frustumCulled=false
 const stamp=new T.Object3D(),footV=V(),footQ=new T.Quaternion()
 root.add(groundContact)
 function footprints(){
  let i=0
  for(const {thigh,shin,ankle} of limbs){
   footQ.copy(thigh.quaternion).multiply(shin.quaternion)
   footV.copy(ankle.position).applyQuaternion(footQ)
     .addScaledVector(jointPoint.copy(shin.position).applyQuaternion(thigh.quaternion),1)
     .add(thigh.position)
   footQ.multiply(ankle.quaternion)
   footV.add(jointPoint.set(0,-6,-3.7).applyQuaternion(footQ)).applyQuaternion(body.quaternion).add(body.position)
   const f=1-soft((footV.y-2.1)/11)
   stamp.position.set(footV.x,.95,footV.z)
   stamp.rotation.set(-PI*.5,0,ankle.rotation.y)
   stamp.scale.set(.83*f+.005,1.08*f+.005,1);stamp.updateMatrix()
   groundContact.setMatrixAt(i++,stamp.matrix)
  }
  groundContact.instanceMatrix.needsUpdate=true
 }
 const spray=group(root,0,92,0)
 spray.userData.noReflection=true
 const foamMat=new T.MeshBasicMaterial({color:day?0xd5fbff:0x92d8ff,transparent:true,opacity:.76,depthWrite:false})
 const beads=new T.InstancedMesh(new T.SphereGeometry(1,6,4),foamMat,30)
 const drop=new T.Object3D()
 beads.frustumCulled=false;spray.add(beads)
 // Reuse the articulated character in every mount. The origin of each
 // seat is the contact point on the animal, not the middle of its body.
 const saddle=group(root),pad=group(saddle),contour=group(saddle)
 const leather=0x6b3822,stitch=0xe9aa46,edge=0x31201c
 const textiles=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.71})
 // Curve the panel over the withers, and weave a two-colour border.
 grid(pad,64,46,false,(u,v)=>{
  const x=u*2-1,z=v*2-1
  const d=max(abs(x),abs(z)),r=soft((d-.91)*12),hem=d>.92
  let k=d>.965?0x59301e:hem?0xffc26b:d>.87?0xaa4830:d>.79&&sin((x+z)*51)>.12?0xf0b852:0x11676c
  return [x*45*(1-.08*pow(z,6)),1-19*x*x-r+cos(11*x)*.22,32*z*(1-.09*pow(x,6)),k,1-.32*abs(x)]
 })
 grid(contour,64,46,false,(u,v)=>{
  const x=u*2-1,z=v*2-1
  const d=max(abs(x),abs(z)),r=soft((d-.91)*12),hem=d>.92
  let k=d>.965?0x59301e:hem?0xffc26b:d>.87?0xaa4830:d>.79&&sin((x+z)*51)>.12?0xf0b852:0x11676c
  return [x*50*(1-.08*pow(z,6)),1.68-13.33*x*x-2.61*x**4+z*1.92-.21*r+cos(11*x)*.17,37*z*(1-.09*pow(x,6)),k,1-.19*abs(x)]
 })
 oval(saddle,edge,0,2,0,23,4,23)
 oval(saddle,leather,0,5,0,21.7,4,22.9)
 oval(saddle,leather,0,9,16,17,5,6)
 strand(saddle,stitch,[[-16,10,15],[0,13.67,14],[16,10,15]],.64,.64)
 strand(saddle,leather,[[-13,5,-15],[-17,21,-23],[0,21.6,-25],[17,21,-23],[13,5,-15]],1.85,1.85,24,10)
 for(let h of [-1,1]){
  oval(saddle,stitch,16*h,21,-23,2.37,2.39,2.37)
  strand(saddle,edge,[[h*8,21.56,-25],[h*12,21.31,-24],[h*15,21,-23]],2.04,2.04)
 }
 // Extend the blanket and contour the second seat towards the withers.
 const pillion=group(saddle)
 oval(pillion,edge,0,2,-42,20,4,26)
 oval(pillion,leather,0,5.8,-42,19,4.8,24)
 strand(pillion,stitch,[[-17,7,-47],[-13,7,-59],[0,7,-64],[13,7,-59],[17,7,-47]],.95,.95,28)
 strand(pillion,leather,[[-13,6,-58],[-15,18,-63],[0,21,-68],[15,18,-63],[13,6,-58]],1.67,1.67,24,10)
 const life=group(torso)
 for(let h of [-1,1]){
  oval(life,0xe57622,h*10,20,1,6.5,16,10.7,h*.11)
  strand(life,0xffc445,[[11*h,5,-8],[9*h,23,-10],[9*h,35,-3],[11*h,26,9],[10*h,5,9]],2.9,2.9)
 }
 for(const [parent,{p,c,i}] of parts){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  g.setIndex(i);g.computeVertexNormals()
  parent.add(new T.Mesh(g,textiles))
 }
 parts.clear()
 const anchor=new T.Group(),frame=new T.Object3D()
 anchor.name='Rider socket';scene.add(anchor)
 let cycle=0,previous=0
 // Walk, jog and sprint share heel strike, a load-bearing phase and toe-off.
 // Solve the ankle track first, then the knee. The stance phase shortens as
 // pace rises to keep the foot stationary on the sand for each contact.
 function walkLeg(side,thigh,shin,ankle,run,stamina,shift){
   const q=(cycle/tau+(side>0?0:.5))%1
   const contact=.59-.23*run-.075*stamina
   const t=sat(q/contact),u=sat((q-contact)/(1-contact)),swing=sin(PI*u)
   const stride=20.5+5.95*run+4.5*stamina
   const toe=.42+.38*run+.24*stamina,heel=.215-.14*run
   const alpha=heel*(1-soft(t*4.1))-toe*soft((t-.67)*3.04)
   const pitch=q<contact?alpha:-toe-.25*sin(PI*u)+(toe+heel)*soft((u-.22)*1.47)
   const dz=q<contact?stride*(1-2*t):-stride+2*stride*soft((u-.098)*1.39)-swing*(6+10*run)
   const height=7*cos(pitch)+max(-12.17*sin(pitch),5.12*sin(pitch))
            +pow(swing,1.34)*(7.67+10.77*run+8.25*stamina)*(1.37-.81*u)
   const spread=side*(.071-.039*run)-.018*shift
   const h=(body.position.y-height)/cos(spread),d=Math.min(50.998,Math.hypot(dz,h))
   const reach=Math.atan2(dz,h),knee=Math.acos((d*d-1301)/1300)
   const hip=reach+Math.atan2(25*sin(knee),26+25*cos(knee))
   thigh.rotation.set(hip,0,spread,'ZXY')
   shin.rotation.x=-knee
   ankle.rotation.set(pitch-hip+knee,-side*(.111-.072*run),-spread)
 }
 // Keep both wrists on the saddle bar as the rider looks around, banks,
 // and shifts his weight. The elbows bend toward the outside of the torso.
 const axis=V(0,-1,0),target=V(),bend=V(),reach=V(),relative=new T.Quaternion(),undo=new T.Quaternion()
 function grip(side,arm,elbow,hand,w){
  target.set(side*11.04*w,24.25,-20.73)
  target.sub(body.position).applyQuaternion(undo.copy(torso.quaternion).invert()).divide(torso.scale).sub(arm.position)
  const d=Math.min(target.length(),35.19),along=(d*d+18.6*18.6-16.7*16.7)/(2*d)
  reach.copy(target).normalize()
  bend.set(side*.44,-.65,1)
  bend.addScaledVector(reach,-bend.dot(reach)).normalize().multiplyScalar(sqrt(max(0,18.6**2-along**2)))
  bend.addScaledVector(reach,along)
  arm.quaternion.setFromUnitVectors(axis,bend.normalize())
  target.addScaledVector(bend,-18.6).normalize()
  relative.setFromUnitVectors(axis,target)
  elbow.quaternion.copy(arm.quaternion).invert().multiply(relative)
  hand.rotation.set(1.69,0,side*PI*.5,'ZXY')
  hand.quaternion.premultiply(undo).premultiply(relative.invert())
 }
 // A seated rider balances against the bank and looks into the turn.
 // With legs bent, each clog meets the rug just ahead of the hip.
 function flySilk(t,s){
  const pace=soft(s.speed/105),pitch=s.pitch||0,bank=s.bank||0
  const wind=sin(t*4.25+.8),breath=sin(t*2.36)
  if(anchor.parent!==scene)scene.add(anchor)
  if(root.parent!==anchor)anchor.add(root)
  anchor.position.set(s.x,s.y,s.z);anchor.rotation.set(pitch,s.yaw,bank,'YXZ')
  if(together(s))root.position.set(.322,0,.412)
  else root.position.set(0,0,.12)
  root.rotation.set(0,0,0);root.scale.setScalar(.0157)
  shadow.visible=spray.visible=saddle.visible=life.visible=false
  if(!body.visible)return
  body.position.set(0,8.11+.15*wind,0)
  const lean=-.082-.214*pace-.17*pitch+.016*breath
  torso.rotation.set(lean,.08*sin(t*1.77)+bank*.24,.024*cos(2.36*t)-bank*.28)
  torso.scale.y=1+.009*breath
  const glance=s.orbit?-.395:.168*sin(.91*t)
  head.rotation.set(-.87*lean-.32*pitch+.023*wind,.49*bank+glance,.026*sin(1.37*t)-.2*bank)
  blink(t)
  for(const {side,arm,elbow,hand,thigh,shin,ankle} of limbs){
   const lift=soft((side*bank+.22)*1.61)
   const up=side===1?.69+.19*sin(t*1.38):.078+.06*breath
   const reach=soft(up+.26*pace+.64*lift)
   arm.rotation.set(.115-.39*lean+.277*reach,.05*side,side*(.43+1.05*reach)+.036*wind)
   elbow.rotation.set(.14+.23*reach,-side*.081,side*(-.095+.13*reach))
   hand.rotation.set(.19+.098*breath,-side*.214,-side*(.128+.08*wind))
   const hip=2.037+side*.053
   const knee=Math.acos((body.position.y-7.15-26*cos(hip))/25)
   thigh.rotation.set(hip,-side*.29,0,'YXZ')
   shin.rotation.set(knee-hip,0,0)
   ankle.rotation.set(-knee,side*.082,side*.013)
  }
  flex()
 }
 function mount(t,s,inside=false){
  if(s.mode==='carpet')return flySilk(t,s)
  const v=s.vehicle,m=s.mode,pair=together(s)
  const helm=m==='boat',pilot=m==='drone'||helm,whale=m==='whale',surf=whale||m==='dolphin',fly=m==='eagle'||m==='dragon'
  let parent=scene,k=1,wide=0
  if(helm){
    const [x,y,z]=v.helmSeat
    frame.rotation.set(v.floatPitch||0,v.yaw,v.floatRoll||0,'YXZ')
    anchor.position.set(x,y,z).applyQuaternion(frame.quaternion)
    anchor.position.x+=v.x;anchor.position.y+=v.floatY??v.y;anchor.position.z+=v.z
    anchor.quaternion.copy(frame.quaternion);k=1.7*v.scale
  }else if(pilot){
    parent=inside?cabin:craft
    anchor.position.set(0,.92,inside||pair?.105:-.06)
    anchor.rotation.set(0,0,0)
    k=1.61
  }else if(m==='animal'){
    const seat=animalSeat(v,t)
    frame.rotation.set(seat.pitch,s.yaw,seat.roll,'YXZ')
    anchor.position.set(seat.x,seat.y,seat.z).multiplyScalar(v.scale).applyQuaternion(frame.quaternion)
    anchor.position.x+=v.x;anchor.position.y+=v.y;anchor.position.z+=v.z
    anchor.quaternion.copy(frame.quaternion)
    const broad=v.kind<2||v.kind===10
    wide=broad?1:v.kind===5?.63:v.kind===8?-1.58:0
    k=(v.kind===8?.94:v.kind===5?1.49:v.kind===10?1.52:broad?1.37:1.17)*min(1.13,max(.84,v.scale*.82))
  }else if(fly){
    const dragon=m==='dragon'
    parent=scene.getObjectByName(dragon?'Cloudwing':'Sea eagle')
    anchor.position.set(0,dragon?1.53:.46,dragon?.79:.02)
    anchor.rotation.set(0,PI,0)
    wide=dragon?1:.55;k=dragon?1.99:1.32
  }else if(whale){
    parent=scene.getObjectByName('HumpbackMount')
    anchor.position.set(0,.124,-.171)
    anchor.rotation.set(0,0,0)
    k=2.08/16.7;wide=1
  }else if(surf){
    parent=scene.getObjectByName('DolphinMount')
    anchor.position.set(0,.131,-.135)
    anchor.rotation.set(0,0,0)
    k=1.22/3.5
  }
  if(!parent){root.visible=false;return}
  if(anchor.parent!==parent)parent.add(anchor)
  if(root.parent!==anchor)anchor.add(root)
  root.position.set(0,0,0);root.rotation.set(0,0,0)
  if(m==='animal'&&v.kind===0)k=min(k,1.203*v.scale)
  // Split the two riders across the original saddle centre.
  if(pair){
   if(m==='animal'||fly)root.position.z=k*.225
   else if(surf)root.position.z=k*(whale?.245:.21)
   else if(m==='drone')root.position.set(.261,0,.038)
  }
  root.scale.setScalar(k*.01)
  const hippo=m==='animal'&&v.kind===0
  pad.visible=!hippo;contour.visible=hippo
  if(hippo)contour.scale.y=k/(1.1234*v.scale)
  const motion=m==='animal'?v.motion||0:0,phase=m==='animal'?v.cycle:t*2.7
  const bob=sin(phase*2-.5)*motion
  const breath=sin(t*2.51),look=sin(t*1.27+.65)
  const w=m==='animal'?(v.kind===8?.728:v.kind===7?.91:v.kind===10?1.23:1):1
  saddle.scale.set(w,1,1)
  pad.scale.z=contour.scale.z=pair?1.66:1
  pad.position.z=contour.position.z=pair?-19.7:0
  pillion.visible=pair
  pillion.scale.z=m==='animal'?(v.kind<2||v.kind===10?1.12:v.kind===8||v.kind===11?.87:1):1
  shadow.visible=spray.visible=false;saddle.visible=!pilot&&!surf;life.visible=body.visible&&(surf||helm)
  if(!body.visible)return
  body.position.set(.72*motion*cos(phase),pilot?helm?1.22:2.5:surf?6:14+.76*bob,helm?(v.kind===4?-8.1:-2.3):0)
  const lean=pilot?helm?-.16:-.094:whale?-.29:surf?-.67:fly?-.22:hippo?-.098+.055*(v.wet||0):-.132
  torso.rotation.set(lean-.08*motion+.043*bob+.009*breath,.03*sin(phase)*motion+.017*look,-.055*motion*cos(phase)+.019*sin(t*1.17))
  torso.scale.y=1+.006*breath
  const selfie=s.portrait||s.orbit
  const glance=selfie?m==='drone'?-.374:helm?(v.kind<=1?.58:-.56):-.56:.023
  head.rotation.set(-torso.rotation.x*.86+.021*breath+.022,glance+.077*sin(t*.94),.031*sin(1.44*t)-.038)
  blink(t)
  for(const {side,arm,elbow,hand,thigh,shin,ankle} of limbs){
    if(hippo){
     grip(side,arm,elbow,hand,1)
     const buoy=v.wet||0
     thigh.rotation.set(.887+.02*bob,0,side*1.236,'ZXY')
     shin.rotation.set(-1.23+.04*bob+.05*buoy,0,-side*.296)
     ankle.rotation.set(.184,-side*.26,-side*.504)
     continue
    }
    const reach=pilot?helm?.57:.34:surf?.36:.28
    arm.rotation.set(reach-torso.rotation.x+.02*side*sin(phase)*motion,0,side*(pilot?helm?.201:.209:.177))
    elbow.rotation.set(pilot?helm?.704:.865:surf?.28:.83,-side*.063,side*(pilot?helm?-.061:-.09:-.191))
    hand.rotation.set(.014,-side*.08,-side*.12)
    thigh.rotation.set(pilot?1.395:.78+wide*.25,0,side*(pilot?.126:1.11+wide*.10),'ZXY')
    shin.rotation.set(pilot?-1.27:-1.1+.05*bob,0,side*(pilot?0:-.14))
    ankle.rotation.set(.028,-side*.18,side*(pilot?0:-.65))
  }
  flex(hippo?.815:.35)
 }
 function blink(t,smile=0){
  const breath=.45+.31*sin(t*2.36+.2)+.12*sin(t*1.71-1.2)+.08*cos(t*4.86)
  const u=(t+1.85)%8.3
  // The eyelids close for a short blink, with a slightly slower reopening.
  const close=(d,width)=>1-abs(d)/(width*(d<0?.79:1.21))
  const amount=max(0,close(u-1,.105),close(u-5.44,.091))
  face.morphTargetInfluences[0]=soft(amount)
  face.morphTargetInfluences[1]=breath*.36+.54*smile
 }
 // Blend each action from the current walk cycle. The shoulders, elbows,
 // knees and ankles retain the rig's existing soft joint deformation.
 function aim(j,x,y,z,f){
  const r=j.rotation
  r.set(r.x+(x-r.x)*f,r.y+(y-r.y)*f,r.z+(z-r.z)*f)
 }
 function canopyPose(t,r){
  const {mode,u}=r
  if(mode==='climb'){
   // Opposite hands and feet move together, with a small weight shift
   // towards the supporting hand as the next foot leaves the bark.
   const f=soft(u*9)*soft((1-u)*8),p=tau*(r.to.level*.63+.4)*soft(u)
   const pull=sin(p)
   body.position.x+=f*4.2*cos(p)
   body.position.z=-f*(17+24*r.to.s)
   body.position.y+=f*(2.7*sin(p*2)-3.3)
   aim(torso,-.27+.032*sin(p*2),-.148*pull,.076*cos(p),f)
   aim(head,.65,-.16*pull,0,f)
   for(const {side,arm,elbow,hand,thigh,shin,ankle} of limbs){
    const stride=side*pull
    aim(arm,1.92+.58*stride,0,side*.29,f)
    aim(elbow,.62-.43*stride,-.11*side,-side*.28,f)
    aim(hand,.29,-side*.57,-side*.09,f)
    aim(thigh,1.01-.59*stride,0,.29*side,f)
    aim(shin,-.94+.47*stride,0,0,f)
    aim(ankle,.17,-.23*side,-.17*side,f)
   }
  }else if(mode==='swing'){
   // Both hands meet the vine. Legs trail on the downswing, then
   // extend ahead of the hips as the next branch comes into reach.
   const f=soft(u*9)*soft((1-u)*8),arc=sin(PI*u),kick=-cos(PI*u)
   body.position.y+=f*(r.grip*100-56.4-body.position.y)
   body.position.z=f*(13.8-3.45*kick)
   aim(torso,.15*kick,.026*arc,.036*cos(u*tau),f)
   aim(head,.037-.125*kick,-.082*arc,.061*arc,f)
   for(const {side,arm,elbow,hand,thigh,shin,ankle} of limbs){
    aim(arm,2.61-.19*kick,0,.05*side,f)
    aim(elbow,.19,-side*.02,-.697*side,f)
    aim(hand,.1,side*.69,-side*.25,f)
    aim(thigh,.28+.74*kick+side*.26,0,side*.156,f)
    aim(shin,-.77-.37*arc-side*.31,0,0,f)
    aim(ankle,-.37,-.16*side,-.09*side,f)
   }
  }else if(mode==='perch'){
   const sway=sin(t*2.4)
   body.position.y-=2.9
   aim(torso,-.074,.062*sway,.046*sway,1)
   aim(head,.069,.122*sin(t*.95),-.063*sway,1)
   for(const {side,arm,elbow,thigh,shin,ankle} of limbs){
    aim(arm,.042,0,side*.884+.119*sway,1)
    aim(elbow,.27,-side*.26,-side*.139,1)
    aim(thigh,.27,0,.17*side,1)
    aim(shin,-.55,0,0,1)
    aim(ankle,.28,-.24*side,-.17*side,1)
   }
  }else if(mode==='fall'||mode==='down'){
   const f=soft(u*7)*soft((1-u)*6),leap=mode==='fall',spread=leap?1.56:1.1
   aim(torso,-.115,.064*sin(u*tau),0,f)
   aim(head,-.24,0,.04,f)
   for(const {side,arm,elbow,thigh,shin,ankle} of limbs){
    aim(arm,.19*side,0,side*(spread+.34*sin(PI*u)),f)
    aim(elbow,.42,-side*.12,0,f)
    aim(thigh,.61+side*.34,0,.17*side,f)
    aim(shin,-.96-side*.14,0,0,f)
    aim(ankle,-.16,-.16*side,-.17*side,f)
   }
  }
 }
 function gather(t,food,moving){
  const u=(t-food.start)/(food.until-food.start)
  if(!(u>=0&&u<1))return
  const f=soft(u*5)*soft((1-u)*5),reach=1-soft((u-.534)*3.61)
  const grass=food.type==='grass',bend=grass?f*reach*(1-moving):0
  // A deep squat keeps both soles on the ground. Bring the plucked
  // blade or fruit back to eye level before releasing the pose.
  body.position.y-=51*(1-cos(1.01*bend))
  body.position.z+=bend*6
  aim(torso,grass?-.039-1.195*reach*(1-moving):.101*reach,.116,.08,f)
  aim(head,grass?-.127:.156*reach-.12,-.109,-.052,f)
  for(const {side,arm,elbow,hand,thigh,shin,ankle} of limbs){
   if(side>0){
    aim(arm,.60+reach*(grass?.654:1.38),.135,grass?.346:.61,f)
    aim(elbow,1.64-reach*1.46,-.092,-.41,f)
    aim(hand,.21,-.52,-.28,f)
   }else{
    aim(arm,grass?.48*reach:.18,-.11,-.73,f)
    aim(elbow,.46,.11,.17,f)
   }
   aim(thigh,1.01,0,.25*side,bend)
   aim(shin,-2.02,0,0,bend)
   aim(ankle,1.01,-side*.23,-.25*side,bend)
  }
 }
 function splash(t,moving){
  for(let i=0;i<beads.count;i++){
   const q=(t*(1.19+.68*moving)+i*.618)%1,angle=i*2.4+q*.66
   const radius=21+q*(16+11*moving)
   drop.position.set(cos(angle)*radius,q*(1-q)*(17+51*moving)*(.67+.31*cos(i*3.8)),sin(angle)*radius+q*41*moving)
   drop.scale.setScalar((.76+.48*sin(i*7))*sin(q*PI)*1.5)
   drop.scale.y*=1.65;drop.updateMatrix();beads.setMatrixAt(i,drop.matrix)
  }
  beads.instanceMatrix.needsUpdate=true
 }
 const seated={mode:'drone',portrait:false,bank:0,pitch:0,speed:0}
 return function pose(t,cam,s){
  // The mount and saddle are shared even when Zenji stays home. The shadow
  // pass checks each mesh's immediate joint, so hide the whole rig together.
  const zenji=s.players!=='phoenix',phoenix=s.players!=='zenji'
  if(body.visible!==zenji)for(const joint of bones)joint.visible=zenji
  if(!phoenix)brother.hide()
  const riding=s.mode==='boat'&&!!s.vehicle?.helmSeat||['animal','drone','dragon','dolphin','eagle','whale','carpet'].includes(s.mode)
  root.visible=s.mode==='zenji'||riding
  const dt=min(.08,max(0,t-previous));previous=t
  body.rotation.set(0,0,0)
  groundContact.visible=false
  if(!root.visible){
   if(!cabin){brother.hide();return}
   root.visible=true
   seated.players=s.players
   seated.speed=s.speed||0
   seated.bank=s.bank||0
   seated.pitch=s.pitch||0
   mount(t,seated,true)
   if(phoenix)brother.ride(t,seated)
   return
  }
  if(riding){
   mount(t,s)
   if(root.visible&&phoenix)brother.ride(t,s)
   else brother.hide()
   return
  }
  if(phoenix)brother.onFoot(t,s)
  if(root.parent!==scene)scene.add(root)
  root.scale.setScalar(.01);saddle.visible=life.visible=false
  pad.visible=contour.visible=pillion.visible=false
  root.position.set(s.x,s.y,s.z);root.rotation.set(0,s.facing??s.yaw,0)
  const tree=s.tree,swim=s.swimming&&!tree
  const pace=tree?.mode==='approach'?7*sin(PI*tree.u):abs(s.speed||0)
  const moving=soft(pace/1.17),run=soft((pace-1.65)/2.53),sprint=soft((pace-4.27)/4.55)
  spray.visible=!!swim&&s.dip==null
  if(spray.visible){
   spray.position.y=zenji?92:(sea-s.y)*100
   splash(t,moving)
  }
  if(!zenji){shadow.visible=false;root.visible=spray.visible;return}
  const jump=!swim&&abs(s.vy)>.01
  cycle+=dt*(swim?3.4+moving*2.15:tau*(.73+.61*moving+1.17*run+.41*sprint))
  const phase=sin(cycle),breath=sin(t*2.53),bounce=moving*(.5-.5*cos(2*cycle))
  const rest=swim||jump?0:1-moving,shift=rest*(.38+.62*sin(t*1.14+.6)),liftHead=.011
  // A glance towards the camera fades as his attention returns to the trail.
  const relativeAngle=(s.yaw||0)+(s.orbit||0)-(s.facing??s.yaw??0)
  const front=soft((-cos(relativeAngle)-.68)/.31),
    interest=(tree||jump||swim?0:front)*(.66+.34*cos(t*1.66-.22))
  const lookY=-sin(relativeAngle)*interest*(.35-.193*moving)
  const lookX=interest*(.094-.058*moving)
  blink(t,interest+.207*run)
  body.position.set(swim?0:1.13*cos(cycle)*moving+1.34*shift,57.8+(swim?1.19*sin(2*cycle):jump?-1.5:bounce*(2.28+run*2.8)),0)
  if(!swim&&!jump){
   const q=(cycle/tau)%.5
   const contact=.59-.23*run-.075*sprint
   const walkH=53.06+3.72*(.5-.5*cos(2*cycle))
   const jogH=54.92-3.61*cos(2*tau*(q-contact*.5))+sprint*1.86
   body.position.y=57.72*(1-moving)+moving*(walkH*(1-run)+jogH*run)
   body.position.x=1.11*(1-moving)*shift+moving*(1.57-.68*run)*sin(cycle+.041)
   // Pelvis leads the weight transfer, opposite shoulder swings through.
   body.rotation.y=tree?0:moving*(.061+.018*run)*cos(cycle-.038)
   body.position.z=moving*(.48+.17*run)*sin(2*cycle-.26)
  }
  torso.rotation.set(swim?-.28-.12*moving:-.032-moving*.065-run*.12+.013*breath,
    swim?.27*phase:-body.rotation.y+(.108+.042*run)*cos(cycle+.047+.18*run)*moving+rest*.047*sin(t*.85+.49)+.21*lookY,
    swim?.096*cos(cycle):.026*cos(cycle+.21)*moving+.031*shift+.011*sin(t*1.48+.017))
  torso.scale.y=1+.007*breath
  head.rotation.set(-torso.rotation.x+.021*breath+liftHead+lookX-.017*moving*sin(2*cycle-.51),
    -.81*(body.rotation.y+torso.rotation.y)+.081*sin(t*.91)*(1-.78*moving)+lookY,
    .023*sin(1.6*t)-.049*shift+.029*interest-.018*moving*cos(cycle-.09))
  shadow.visible=!tree&&!swim&&!jump
  for(const {side,arm,elbow,hand,thigh,shin,ankle} of limbs){
   const stride=side*phase,back=side*cos(cycle),recover=max(0,back)
   let lift=moving*(.38+.36*run)*stride
   let bend=moving*(.13+recover*(.55+.82*run))
   if(jump){
    lift=side>0?.83:-.33;bend=side>0?.94:.79
    arm.rotation.set(-side*.45,0,side*(.69+.26*sat(s.vy/4)))
    elbow.rotation.set(.59,0,0)
   }else if(swim){
    lift=.42*stride+.12;bend=.51+.36*recover
    arm.rotation.set(.87+.94*back,0,side*(.92+.72*phase*side))
    elbow.rotation.set(.66+.32*stride,0,0)
   }else{
    const swing=side*cos(cycle+.023+.15*run)
    const trail=side*sin(cycle-.064)
    arm.rotation.set(-.127-swing*moving*(.344+.29*run)-.201*run+.044*rest*side+.017*sin(2.13*t+side),
      side*(-.065-.055*moving+.094*run*swing),side*(.232+.018*breath+.063*run+.027*moving*trail)+.021*shift)
    elbow.rotation.set(.316+moving*.136+run*.694+rest*.073*side+(.094*trail-.068*swing)*moving,
      -side*(.195+.106*run-.094*trail*moving),-side*(.154-.08*moving+.10*run))
    bend+=rest*(.103-.064*side*shift)
    lift+=rest*(.044+.037*side)
   }
   hand.rotation.set(.045+.049*sin(t*1.73+side)-.107*stride*moving,-side*(.184+.193*moving),side*(.021-.073*back*moving))
   const spread=side*(.069+.014*rest)-.026*shift
   thigh.rotation.set(lift+.23*bend,0,spread,'ZXY')
   shin.rotation.set(-bend,0,0)
   ankle.rotation.set(-lift+.77*bend-(swim?.84:jump?.47:.38*recover*moving),side*-.152,-spread)
   if(!swim&&!jump&&moving){
    const a=thigh.rotation.x,b=shin.rotation.x,c=ankle.rotation.x
    walkLeg(side,thigh,shin,ankle,run,sprint,shift)
    thigh.rotation.x=a+(thigh.rotation.x-a)*moving
    shin.rotation.x=b+(shin.rotation.x-b)*moving
    ankle.rotation.x=c+(ankle.rotation.x-c)*moving
   }
  }
  if(tree)canopyPose(t,tree)
  if(!swim&&!jump&&s.actionFood&&(!tree||tree.mode==='perch'))gather(t,s.actionFood,moving)
  flex(s.actionFood ? .67:.093+.021*sin(2.19*t)+.228*moving+.249*run)
  groundContact.visible=shadow.visible
  if(groundContact.visible)footprints()
 }
}
