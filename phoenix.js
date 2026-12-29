import {explorerFace} from './explorerFace.js'
import {explorerHair} from './explorerHair.js'
import * as T from './three.js'
import {skeleton,surfaces} from './zenjiArt.js'

// The brothers share the bind-pose topology. Phoenix gets his own proportions,
// facial contours, haircut, clothes, bone weights and shorter stride.
const {sin,cos,PI,pow,min,max,abs,exp}=Math, tau=PI*2
const clamp=x=>max(0,min(1,x)), smooth=x=>clamp(x)**2*(3-2*clamp(x))
const bell=x=>exp(-x*x)
const linear=Array.from({length:256},(_,v)=>pow(v/255,2.2))
const ink=new T.Color()
function shirtPrint(){
 const paper=document.createElement('canvas')
 paper.width=paper.height=512
 const c=paper.getContext('2d')
 c.scale(2,2)
 c.fillStyle='white';c.fillRect(0,0,256,256)
 // Rounded hand lettering keeps the small print consistent on all devices.
 const letters={
  B:'M0 0H23Q48 0 48 17Q48 29 38 33Q50 36 50 50Q50 70 25 70H0Z M17 14V27H23Q30 27 30 20Q30 14 23 14Z M17 41V56H24Q32 56 32 48Q32 41 24 41Z',
  E:'M0 0H45V15H18V27H40V42H18V55H45V70H0Z',
  S:'M45 6L39 20Q28 11 20 16Q13 22 30 28Q48 34 48 49Q47 71 22 71Q8 71 0 64L7 49Q15 58 25 55Q37 49 16 42Q0 35 1 21Q2 0 23 0Q36 -1 45 6Z',
  T:'M0 0H50V16H34V70H16V16H0Z',
  R:'M0 0H24Q48 0 48 22Q48 37 37 42L51 70H31L20 46H17V70H0Z M17 15V31H22Q30 31 30 23Q30 15 22 15Z',
  O:'M25 -1Q51 -1 51 35Q51 71 25 71Q-1 71 -1 35Q-1 -1 25 -1Z M25 15Q17 15 17 35Q17 55 25 55Q33 55 33 35Q33 15 25 15Z'
 }
 c.fillStyle=c.strokeStyle='#26345d'
 c.lineJoin='round';c.lineWidth=1.8
 for(const [word,y,h] of [['BEST',43,1.05],['BRO',129,1.18]]){
  const pitch=211/word.length
  for(let i=0;i<word.length;i++){
   const d=i-(word.length-1)/2,path=new Path2D(letters[word[i]])
   c.save()
   c.translate(128+pitch*d,y+1.8*d*d)
   c.rotate(.047*d);c.transform((pitch-5)/50,0,-.044,h,-pitch*.41,0)
   c.fill(path,'evenodd');c.stroke(path)
   c.restore()
  }
 }
 const map=new T.CanvasTexture(paper)
 map.colorSpace=T.SRGBColorSpace
 return map
}

function makeRig(){
 const joints={},bones=[],centres=[]
 for(const [name,parent,x,y,z] of skeleton){
  const bone=new T.Bone()
  const region=name.split('.')[0]
  if(region==='Head')bone.position.set(0,42.56,-1.48)
  else if(region==='Eye'||region==='Smile')bone.position.set(x,y*.91,z)
  else if(region==='Shoulder')bone.position.set(.78*x,.8*y,.81*z)
  else if(region==='Elbow'||region==='Hand')bone.position.set(0,y*.755,0)
  else if(region==='Thigh')bone.position.set(x*.81,0,0)
  else if(region==='Shin'||region==='Ankle')bone.position.set(0,y*.716,0)
  joints[parent]?.add(bone)
  bone.name='Phoenix '+name
  joints[name]=bone
  bones.push(bone)
 }
 for(const name of ['Hippo','Harness']){
  const b=new T.Bone()
  b.name='Phoenix '+name;joints.Spine.add(b)
  joints[name]=b;bones.push(b)
 }
 joints.Hips.updateMatrixWorld(true)
 for(const bone of bones)centres.push(new T.Vector3().setFromMatrixPosition(bone.matrixWorld))
 return {joints,bones,centres}
}

function phoenixMesh(){
 const {joints,bones,centres}=makeRig()
 const pos=[],rgb=[],uv=[],flavor=[],indices=[],skin=[],weights=[]
 function point(k,x,y,z,color,type,j=k,w=0,u=.01,v=.01){
  const origin=centres[k]
  pos.push(origin.x+x,origin.y+y,origin.z+z)
  rgb.push(color.r,color.g,color.b)
  uv.push(u,v);flavor.push(type)
  skin.push(k,j,0,0);weights.push(1-w,w,0,0)
 }
 function grid(n,m,flags,vertex){
  const wrap=flags&1,width=n+(wrap?0:1),start=pos.length/3
  for(let y=0;y<=m;y++)for(let x=0;x<width;x++){
   vertex(x/n,y/m,y,x)
   if(y===m||x===n)continue
   const l=start+y*width+x,r=start+y*width+(x+1)%width
   if(flags&2)indices.push(l,r,l+width,r,r+width,l+width)
   else indices.push(l,l+width,r,r,l+width,r+width)
  }
 }
 const data=atob(surfaces)
 let offset=0
 const byte=()=>data.charCodeAt(offset++)
 const short=()=>byte()+(byte()<<8)
 const trims=[.58,.68,.51,.46,.9,.86]
 const footwear=[]
 while(offset<data.length){
  const k=byte()
  if(k===255)break
  const next=byte(),flex=!!skeleton[next],j=flex?next:k
  const finish=byte(),count=short()
  const part=skeleton[k][0].split('.')[0]
  // Keep the ears, replace the original face, hair and palm-tree print.
  const skip=part==='Eye'||part==='Head'&&(flex||count!==5)||finish===2||part==='Spine'&&finish===4&&count>1
  const patches=[]
  for(let q=0;q<count;q++)patches.push([byte(),byte(),byte()])
  for(let q=0;q<count;q++){
   const [n,m,flags]=patches[q],stride=flex?10:9
   const start=offset,width=n+1-(flags&1)
   offset+=width*(m+1)*stride
   if(skip||part==='Ankle'&&finish===1&&q>=10||part==='Spine'&&finish===4&&n<10)continue
   // Keep garment seams at full resolution along the vertical axis.
   const cut=part==='Spine'&&n>=32||part==='Hips'
   const cols=cut?Math.ceil(n*.5):n,rows=m
   if(part==='Ankle'&&q===2&&finish===1)footwear.push([k,start,width,stride])
   grid(cols,rows,flags,(a,brow)=>{
    let at=start+(Math.round(brow*m)*width+Math.round(a*n))*stride
    const read=()=>data.charCodeAt(at++),length=()=>((read()+(read()<<8))<<16>>16)/512
    let x=length(),y=length(),z=length()
    const r=read(),g=read(),b=read()
    let w=flex?read()/255:0
    let u=.01,v=.01,rough=trims[finish]
    ink.setRGB(linear[r],linear[g],linear[b])
    if(part==='Head'){
     // Ears sit slightly wider on Phoenix's rounder head.
     x+=(x-Math.sign(x)*7.24)*.5
     y=.91*y+(y+2.6)*.26
     z*=.96
    }else if(part==='Spine'){
     if(finish===4){
      if(flex){
       w=w*w*(3-2*w)
       const gusset=bell((y-32)/2.6)*bell((abs(x)-14)/3.1)
       y+=.93*gusset
      }
      const white=linear[r]
      ink.setRGB(white*1.14,white*1.11,white*1.13)
      if(!flex&&z<0&&n===58){
       u=clamp(.5-(x-.42)/22.9);v=clamp(.5+(y-22.9)/22.9)
      }
     }
     const loose=1+.079*smooth((11-y)/9)
     x*=.78*loose;y*=.8;z*=.81*loose
    }else if(part==='Shoulder'||part==='Hand'){
     if(part==='Hand'){
      // Curve the fingertips gently around the toy, or into a relaxed
      // half-fist on the free hand. Keep the thumb outside the palm.
      const side=skeleton[k][0]==='Hand.L'?1:-1
      if(y<-4.7&&z>-2.89){
       const radius=side===-1?4.42:8.1,angle=(-y-4.7)/radius
       y=-4.7-(radius+side*x)*sin(angle)
       x=x*cos(angle)-side*radius*(1-cos(angle))
      }
     }
     const bulk=part==='Shoulder'?1-.64*smooth((y+14.5)/9.5):1
     x*=.864*bulk;y*=.755;z*=.862*bulk
    }else if(part==='Ankle'){
     if(finish===1){
      const hue=q===2&&y>-4.62?0x253955:q===3||q===0&&y>=-6.43||q===2&&y<=-4.62?0x1263d9:q<=1?0xe0eafb:0x123683
      ink.setHex(hue).multiplyScalar(.86+.14*smooth((y+6)*.43))
     }else ink.setHex(0x171e2b)
     x*=.86;y*=.80;z*=.80
    }else if(part==='Hips'){
     ink.setHex(0x1b1a1f).multiplyScalar(.35+linear[r]*220)
     x*=.81;y=y*.749-smooth((-y-9)/7);z*=.792
    }else if(part==='Thigh'){
     x*=.84;y*=.716;z*=.812
    }
    point(k,x,y,z,ink,rough,j,w,u,v)
   })
  }
 }

 // Fine vent pattern on the dark perforated uppers. Interpolate along
 // the moulded toe so every opening follows the curvature of the shoe.
 for(const [k,start,width,stride] of footwear){
  const read=(i,j,a)=>{
   const b=start+((i+width)%width+j*width)*stride+2*a
   return (data.charCodeAt(b)+(data.charCodeAt(b+1)<<8)<<16>>16)/512
  }
  function surface(x,y,a){
   const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j
   return (1-fy)*(read(i,j,a)*(1-fx)+read(i+1,j,a)*fx)+fy*(read(i,j+1,a)*(1-fx)+read(i+1,j+1,a)*fx)
  }
  for(let row=0;row<6;row++)for(let dot=-4;dot<=4;dot++){
   if(abs(dot)>3&&row>3)continue
   const x=dot*(.72+.096*row)+(row%2?.26:0),y=10.2+row*1.068
   grid(7,1,1,(u,v)=>{
    const col=x+.228*v*sin(tau*u),line=y+.31*v*cos(tau*u)
    ink.setHex(0x08152d)
    point(k,surface(col,line,0)*.87,surface(col,line,1)*.80+.047,surface(col,line,2)*.80-.054,ink,.75)
   })
  }
 }

 // Shoulder gussets preserve the shirt silhouette as a sleeve lifts.
 for(const suffix of ['R','L']){
  const shoulder=bones.indexOf(joints['Shoulder.'+suffix])
  grid(16,10,1,(u,v)=>{
   const a=tau*u,b=PI*(v-.5)
   ink.setHex(0xf1edec).multiplyScalar(.91+.095*sin(b))
   point(shoulder,3.03*sin(a)*cos(b),2.64*sin(b)-.79,-3.53*cos(a)*cos(b),ink,.90)
  })
 }

 const crown=bones.indexOf(joints.Head),locks=explorerHair(true),start=pos.length/3
 for(let k=0;k<locks.p.length;k+=3){
  ink.fromArray(locks.c,k)
  point(crown,locks.p[k],locks.p[k+1],locks.p[k+2],ink,.514)
 }
 for(const i of locks.i)indices.push(i+start)

 // A single soft lavender hippo. The belly rests in the crook of his arm,
 // with the free hand still able to balance on a ride or wave in flight.
 const plush=bones.indexOf(joints.Hippo),harness=bones.indexOf(joints.Harness)
 function plushPart(rgb,x,y,z,rx,ry,rz,tilt=0,n=12,rough=.91){
  grid(n,Math.ceil(n*.55),1,(u,v)=>{
   const a=u*tau,b=PI*(v-.5),vx=rx*sin(a)*cos(b),vy=ry*sin(b)
   ink.setHex(rgb).multiplyScalar(.91+.11*sin(b)+.021*cos(a*4))
   point(plush,x+vx*cos(tilt)-vy*sin(tilt),y+vy*cos(tilt)+vx*sin(tilt),z-rz*cos(a)*cos(b),ink,rough)
  })
 }
 const violet=0x9679a5,mauve=0xaf90bf,rose=0xc88295,cream=0xebc9da
 plushPart(violet,0,0,0,5.13,5.52,4.45,0,20)
 plushPart(0xa88ab7,0,-.25,-2.98,3.64,4.35,1.71,0,16)
 plushPart(mauve,-3.72,-1.27,2.87,2.63,.71,.81,-.16)
 plushPart(mauve,0,6.96,-.27,5.86,4.57,4.42,0,24)
 plushPart(0xa481ad,0,5.42,-3.04,5.26,2.94,2.7,0,18)
 plushPart(0xbf9fca,0,6.05,-3.56,5.34,2.71,2.98,0,24)
 for(let q=-1;q<=1;q++)plushPart(cream,q*.46,11.48,-.42,.21,.45,.29,-q*.49,8)
 // Embroidered smile follows the rounded muzzle, just below the tusks.
 grid(5,16,1,(u,v)=>{
  const x=7.4*(v-.5),y=4.47+.081*x*x,a=tau*u
  const z=-3.56-2.98*Math.sqrt(1-(x/5.34)**2-((y-6.05)/2.71)**2)
  ink.setHex(0x503467)
  point(plush,x,y+.1*sin(a),z+.11*cos(a),ink,.91)
 })
 for(const d of [-1,1]){
  plushPart(violet,d*4.29,10.46,-.21,1.52,1.86,1.02,-d*.53)
  plushPart(rose,d*4.42,10.56,-.86,.91,1.18,.48,-d*.53)
  plushPart(0x271930,d*2.59,9,-3.74,.55,.91,.51,0,12,.42)
  plushPart(0xfff6e3,d*2.59+.12,9.29,-4.19,.154,.17,.093,0,8)
  plushPart(0x745281,d*1.84,7.19,-6.04,.39,.48,.31,d*.33,10)
  plushPart(0x51374d,d*2.67,10.24,-2.76,.52,.105,.16,-d*.45,10)
  plushPart(0xfcfaf0,d*2.17,4.45,-5.57,.51,.46,.33,d*.06,10)
  plushPart(mauve,d*4.97,.81,-1.42,1.84,2.76,1.82,d*.68)
  plushPart(violet,d*3.09,-4.2,-1.79,2.26,2.29,2.98,d*.29,14)
  plushPart(0xbc9abd,d*3.04,-4.29,-4.49,1.39,1.35,.39,d*.29)
  for(let q=-1;q<=1;q++)plushPart(cream,d*3.04+q*.77,-3.56-.15*abs(q),-4.86,.237,.28,.11,0,7)
  // Two narrow bands turn the toy into a little backpack in the water.
  grid(8,30,1,(u,v)=>{
   const a=tau*u,b=tau*v
   ink.setHex(0x41638d).multiplyScalar(.93+.14*cos(a))
   point(harness,d*(6.99+sin(a)*.734-.72*cos(b)),18+(10.38+.24*cos(a))*sin(b),(7.12+.24*cos(a))*cos(b),ink,.89)
  })
 }

 const geo=new T.BufferGeometry(),mat=new T.MeshStandardMaterial({
  roughness:.76,side:T.DoubleSide,vertexColors:true,map:shirtPrint()
 })
 function attr(label,array,n=3){geo.setAttribute(label,new T.Float32BufferAttribute(array,n))}
 attr('position',pos);attr('color',rgb);attr('uv',uv,2);attr('surface',flavor,1)
 attr('skinWeight',weights,4);geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(skin,4))
 geo.setIndex(indices);geo.computeVertexNormals()
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float surface; varying float vSurface;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vSurface=surface;`)
  shader.fragmentShader='varying float vSurface;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=vSurface;`).replace('#include <opaque_fragment>',`
    float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
    if(abs(vSurface-.58)<.01){
      outgoingLight+=diffuseColor.rgb*vec3(.135,.122,.119);
      outgoingLight+=rim*vec3(.092,.042,.028);
    }
    if(abs(vSurface-.514)<.01)outgoingLight+=vec3(.02,.016,.02)*rim;
    if(abs(vSurface-.46)<.01)outgoingLight=mix(outgoingLight,diffuseColor.rgb,.42);
    if(vSurface>.81)outgoingLight+=(.025+rim*.05)*diffuseColor.rgb;
    #include <opaque_fragment>`)
 }
 // Bone transforms stay in local centimetres even kilometres from
 // the origin, avoiding floating-point jitter on small facial details.
 const mesh=new T.SkinnedMesh(geo,mat)
 mesh.name='Phoenix • Best Bro'
 mesh.bindMode=T.DetachedBindMode
 mesh.bind(new T.Skeleton(bones),new T.Matrix4())
 mesh.scale.setScalar(.01)
 mesh.boundingSphere=new T.Sphere(new T.Vector3(0,32,0),91)
 geo.addEventListener('dispose',()=>mesh.skeleton.dispose())
 return {mesh,joints}
}

function contactShadow(day){
 const pixels=new Uint8Array(32*32*4)
 for(let j=0;j<32;j++)for(let i=0;i<32;i++){
  const offset=(j*32+i)*4
  pixels.fill(255,offset,offset+3)
  pixels[offset+3]=255*smooth(1-((i-15.5)**2+(j-15.5)**2)/244)
 }
 const map=new T.DataTexture(pixels,32,32)
 map.magFilter=T.LinearFilter;map.needsUpdate=true
 const shadow=new T.Mesh(new T.PlaneGeometry(.55,.32),
  new T.MeshBasicMaterial({color:0x10131c,map,transparent:true,depthWrite:false,opacity:day?.36:.51}))
 shadow.rotation.x=-PI*.5;shadow.position.set(0,.009,-.028)
 return shadow
}

// Local -Z faces forward. Origin below the soles, or at seat contact.
export function makePhoenix(day=true){
 const group=new T.Group(),{mesh,joints}=phoenixMesh(),shadow=contactShadow(day)
 group.name='Phoenix';group.add(mesh,shadow)
 // The skeleton is detached, in centimetres. Keep the free palm available
 // to the orchard in the same world space as the visible skinned mesh.
 const hand=new T.Object3D()
 hand.name='Phoenix hand';group.add(hand)
 const {Hips:hips,Spine:spine,Head:head}=joints
 head.scale.setScalar(1.27)
 const face=explorerFace(true),toMetres=new T.Matrix4().makeScale(.01,.01,.01)
 face.matrixAutoUpdate=false
 group.add(face)
 const limbs=['R','L'].map((s,i)=>({
  side:i?1:-1,arm:joints['Shoulder.'+s],elbow:joints['Elbow.'+s],wrist:joints['Hand.'+s],
  thigh:joints['Thigh.'+s],knee:joints['Shin.'+s],ankle:joints['Ankle.'+s]
 }))
 const downward=new T.Vector3(0,-1,0),local=new T.Vector3(),mix=new T.Quaternion()
 function foldLeg(side,thigh,knee,ankle){
  thigh.rotation.set(1.66,-side*.747,0,'YXZ')
  local.set(-side*15.1,-2.75,side===1?-8.5:2.37).normalize()
  mix.copy(thigh.quaternion).invert()
  knee.quaternion.setFromUnitVectors(downward,local)
  knee.quaternion.premultiply(mix)
  ankle.rotation.set(0,side*1.49,0)
  ankle.quaternion.premultiply(mix).premultiply(mix.copy(knee.quaternion).invert())
 }
 const holding=limbs[0],free=limbs[1],grip=new T.Quaternion(),armRest=new T.Quaternion(),holdWrist=new T.Quaternion(),
  across=new T.Vector3(-.75,.65,.19).normalize(),palm=new T.Vector3(.25,.06,.96),thumbUp=new T.Vector3()
 thumbUp.crossVectors(palm,across).normalize()
 palm.crossVectors(across,thumbUp).normalize()
 holdWrist.setFromRotationMatrix(new T.Matrix4().makeBasis(palm,across,thumbUp))
 function hug(t,back,wave){
  const toy=joints.Hippo
  joints.Harness.scale.setScalar(back?1:.0001)
  if(back){
   toy.position.set(0,15.84,10.67);toy.rotation.set(.03,PI,.075*sin(t*3.24))
   return
  }
  const bob=.46*wave+.17*sin(t*3.15)
  toy.position.set(-12.82,6.2+bob,-9.78)
  toy.rotation.set(-.073+.037*wave,-.4,-.05+.04*wave)
  holding.arm.rotation.set(.15+.017*wave,0,-.59,'ZXY')
  local.set(-2.9,-4.23+bob,-11.2).normalize()
  armRest.copy(holding.arm.quaternion).invert()
  grip.setFromUnitVectors(downward,local)
  holding.elbow.quaternion.copy(armRest).multiply(grip)
  holding.wrist.quaternion.copy(grip).invert().multiply(holdWrist)
 }
 function reachFor(food,t,move){
  const u=(t-food.start)/(food.until-food.start)
  if(!(u>=0&&u<1))return
  const grass=food.type==='grass',f=smooth(5*u)*smooth(5-5*u)
  const reach=1-smooth((u-.51)*3.6),squat=grass?reach*f*(1-move):0
  function aim(b,x,y,z,w=f){
   const r=b.rotation
   r.set(r.x+(x-r.x)*w,r.y+(y-r.y)*w,r.z+(z-r.z)*w)
  }
  hips.position.y-=36.5*(1-cos(squat*1.04));hips.position.z+=4.3*squat
  aim(spine,grass?-.04-1.17*reach*(1-move):.11*reach,.115,.08)
  aim(head,grass?-.13:.158*reach-.13,-.121,-.06)
  const {arm,elbow,wrist}=free
  aim(arm,.61+reach*(grass?.64:1.42),.12,grass?.39:.57)
  aim(elbow,1.62-1.45*reach,-.09,-.43)
  aim(wrist,.23,-.51,-.25)
  for(const {side,thigh,knee,ankle} of limbs){
   aim(thigh,1.04,0,.24*side,squat)
   aim(knee,-2.08,0,0,squat)
   aim(ankle,1.04,-side*.21,-side*.24,squat)
  }
 }
 let last=0,cycle=0
 function pose(t,kind='walk',speed=0,bank=0,pitch=0,look=0,tree,food){
  const carpet=kind==='carpet',seat=kind==='seat',surf=kind==='surf'
  const ride=seat||carpet||kind==='saddle'||surf
  const swim=kind==='swim',jump=kind==='jump'||kind==='fall'||kind==='down',climb=kind==='climb'
  const vine=kind==='swing',perch=kind==='perch'
  const u=tree?.u||0,hold=smooth(u*9)*smooth((1-u)*8),kick=-cos(PI*u)
  const pace=abs(speed),move=smooth(pace/1.02),run=smooth((pace-1.47)/2.5)
  const dt=clamp((t-last)*12)/12
  last=t;cycle=(cycle+dt*(swim?4.3+move*2.17:tau*(.81+.81*move+1.16*run)))%tau
  const phase=sin(cycle),breath=sin(t*2.82+.33),sway=sin(t*1.31)
  const still=(1-move)*sway,wind=sin(t*3.81)
  shadow.visible=!ride&&!swim&&!jump&&!climb&&!perch&&!vine
  hips.position.set(0,42,0);hips.rotation.set(0,0,0)
  spine.scale.y=1+.008*breath
  if(ride){
   hips.position.y=carpet?6.93:seat?5.81:6.35
   const lean=surf?-.29:seat?-.098:carpet?-.07-.16*smooth(pace/90):-.118
   spine.rotation.set(lean+.016*breath-.16*pitch,.053*sway+.21*bank,.028*wind-.31*bank)
  }else if(swim){
   hips.position.y=42+1.3*sin(cycle*2)
   spine.rotation.set(-.32-.23*move,.21*phase,.107*cos(cycle))
  }else if(vine){
   spine.rotation.set(.14*kick,.025*sin(PI*u),.033*cos(u*tau))
  }else if(perch){
   hips.position.y=40.3
   spine.rotation.set(-.077,.053*sway,.04*sway)
  }else if(jump||climb){
   if(climb&&tree)hips.position.z=-hold*(23+24*tree.to.s)
   spine.rotation.set(climb?-.28:-.12,.075*phase,.05*cos(cycle))
  }else{
   const land=.5-.5*cos(2*cycle)
   hips.position.set(.59*still+1.07*phase*move,41.83+move*(-3.11+land*2.7+run*(.72+2.3*land)),0)
   hips.rotation.y=.062*move*cos(cycle)
   spine.rotation.set(-.025-move*.051-.109*run+.012*breath,
    .064*move*cos(cycle)+.037*still,.026*move*cos(cycle+.4)+.025*still)
  }
  const survey=ride?.26*bank+.16*sin(t*.97+.3):.116*still
  head.rotation.set(-.89*spine.rotation.x+.027*breath+.058-.32*pitch+(climb?.38:0),
    survey+look-.68*(hips.rotation.y+spine.rotation.y),-.038*sway-.17*bank)
  const blink=1-.951*smooth(1-min(abs((t+.29)%7.53-1.22),abs((t+.29)%7.53-5.36))/.139)
  const delight=smooth((sin(t*1.5+.7)+.31)/1.16)
  const giggle=delight*(.54+.46*sin(t*16.76))
  head.rotation.x+=delight*.055+.038*giggle
  head.rotation.z+=.048*delight
  spine.rotation.x+=.027*giggle
  for(const {side,arm,elbow,wrist,thigh,knee,ankle} of limbs){
   const swing=side*cos(cycle),rise=side*phase
   wrist.rotation.set(.097+.07*wind,-side*.147,-side*.128)
   if(ride){
    const breeze=carpet?smooth((side*bank+.38)*1.18):0
    arm.rotation.set(carpet?.21:seat?.41:surf?.75:.48,-.05*side,side*(carpet?.693+.28*breeze+.077*breath:.244))
    elbow.rotation.set(carpet?.17:seat?.94:.76,-side*.087,side*(carpet?.074:-.17))
    if(carpet){
     foldLeg(side,thigh,knee,ankle)
    }else{
     const spread=seat?.165:surf?.86:.98
     thigh.rotation.set(seat?1.449:.81,0,side*spread,'ZXY')
     knee.rotation.set(seat?-1.195:-1.26,0,seat?0:-side*.58)
     ankle.rotation.set(-.12,-side*.23,seat?0:-side*.36)
    }
   }else if(vine){
    arm.rotation.set(2.61-.19*kick,0,.05*side)
    elbow.rotation.set(.19,-side*.02,-.71*side)
    wrist.rotation.set(.11,side*.68,-side*.25)
    thigh.rotation.set(.27+.71*kick+side*.25,0,side*.16)
    knee.rotation.set(-.82-.35*sin(PI*u)-side*.3,0,0)
    ankle.rotation.set(-.35,-.14*side,-.1*side)
   }else if(perch){
    arm.rotation.set(.044,0,side*.87+.12*sway)
    elbow.rotation.set(.25,-side*.24,-side*.14)
    thigh.rotation.set(.27,0,.16*side)
    knee.rotation.set(-.55,0,0)
    ankle.rotation.set(.27,-.22*side,-.16*side)
   }else if(swim||jump||climb){
    arm.rotation.set(swim?.78+.78*swing:climb?1.83+.55*rise:-side*.51,0,
      side*(swim?1.06+.64*rise:climb?.31:.89))
    elbow.rotation.set(swim?.83+.26*rise:climb?.5-.32*rise:.55,-side*.11,climb?-side*.24:0)
    thigh.rotation.set(swim?.31+.41*rise:climb?.88-.46*rise:.31+.51*side,0,.177*side)
    knee.rotation.set(swim?-.54-.33*swing:climb?-.99:-.88,0,0)
    ankle.rotation.set(swim?-.68:-.21,-side*.174,-side*.16)
   }else{
    arm.rotation.set(-.108-.156*run-swing*move*(.42+.28*run)+.02*breath,
      -.14*side,side*(.264+.054*run+.018*wind)+.038*still)
    elbow.rotation.set(.27+.171*move+.72*run+.12*rise*move,-.142*side,-.12*side)
    // Solve a heel-strike, planted sole, then toe-off for each leg.
    const fraction=(cycle/tau+(side>0?0:.5))%1,contact=.57-.22*run
    const u=clamp(fraction/contact),v=clamp((fraction-contact)/(1-contact)),lift=sin(PI*v)
    const stride=(14.7+run*5.29)*move
    const reach=stride*(1-2*u+2*smooth((v-.09)*1.36)-lift*(.26+.28*run))
    const toe=.34+.44*run
    const tilt=move*(.168*(1-smooth(u*3.74))-toe*smooth((u-.63)*2.7)+(.168+toe)*smooth((v-.26)*1.45))
    const spread=side*(.08-.032*run)-.016*still
    const foot=5.6*cos(tilt)+max(-9.5*sin(tilt),4.6*sin(tilt))+lift**1.58*move*(6+run*9.8)
    const h=(hips.position.y-foot)/cos(spread)
    const a=18.616,b=17.9
    const flex=Math.acos(max(-1,min(1,(h*h+reach*reach-a*a-b*b)/(2*a*b))))
    const hip=Math.atan2(reach,h)+Math.atan2(b*sin(flex),a+b*cos(flex))
    thigh.rotation.set(hip,0,spread,'ZXY')
    knee.rotation.set(-flex,0,0)
    ankle.rotation.set(tilt-hip+flex,-side*.146,-spread)
   }
  }
  if(food&&(perch||kind==='walk'))reachFor(food,t,move)
  hug(t,climb||vine||swim,giggle)
  hips.updateMatrixWorld(true)
  if(vine){
   // Place both palms on the shared vine despite the shorter arm span.
   local.set(0,0,0)
   for(const {wrist,side} of limbs)local.add(hand.position.set(-side*1.2,-4.2,-.32).applyMatrix4(wrist.matrixWorld))
   hips.position.addScaledVector(local,-.5*hold)
   hips.position.y+=hold*tree.grip*100
   hips.updateMatrixWorld(true)
  }
  face.matrix.multiplyMatrices(toMetres,head.matrixWorld)
  face.matrixWorldNeedsUpdate=true
  face.morphTargetInfluences[0]=1-blink*(1-.154*delight-.05*giggle)
  face.morphTargetInfluences[1]=.33*delight+.58*giggle+.12*breath
  hand.position.set(-1.2,-4.2,-.32).applyMatrix4(free.wrist.matrixWorld).multiplyScalar(.01)
 }
 pose(0)
 return {group,pose}
}

