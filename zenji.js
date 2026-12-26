import {animalSeat} from './herds.js'
import * as T from './three.js'

// Local model units are centimetres, with the origin between the shoe soles.
// Rigid surfaces sharing an articulation are welded into one indexed mesh.
export function makeZenji(scene,day,craft){
 const {sin,cos,PI,sqrt,exp,abs,min,max,pow}=Math, tau=PI*2
 const sat=x=>max(0,min(1,x)),soft=x=>sat(x)*sat(x)*(3-2*sat(x))
 const V=(x,y,z)=>new T.Vector3(x,y,z),col=n=>new T.Color(n)
 const material=new T.MeshStandardMaterial({roughness:.74,vertexColors:true,side:T.DoubleSide})
 // A small diffuse floor keeps the shaded side of the face warm at dusk.
 material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*vec3(.092,.064,.054);\n#include <opaque_fragment>')
 }
 const root=new T.Group()
 scene.add(root);root.name='Zenji';root.visible=false;root.scale.setScalar(.01)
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
 // Cross-sections describe width, depth, centre and occlusion. Interpolate
 // the sections by height, including shallow folds along the woven fabric.
 function section(shape,y){
  let i=1
  while(i<shape.length-1&&shape[i][0]<y)i++
  const p=shape[i-1],q=shape[i],a=shape[max(i-2,0)],b=shape[min(i+1,shape.length-1)]
  const t=sat((y-p[0])/(q[0]-p[0])),out=[]
  for(let j=1;j<p.length;j++)out.push(p[j]+.5*t*(q[j]-a[j]+t*(2*a[j]-5*p[j]+4*q[j]-b[j]+t*(3*(p[j]-q[j])+b[j]-a[j]))))
  return out
 }
 function loft(g,k,shape,fold=0,n=24){
  const m=(shape.length-1)*3
  grid(g,n,m,true,(u,v)=>{
   const j=min(shape.length-2,v*m/3|0),t=v*m/3-j
   const y=shape[j][0]*(1-t)+shape[j+1][0]*t
   const [rx,rz,z=0,light=1,dx=0]=section(shape,y)
   const a=u*tau,r=1+fold*(sin(9*a+y*.16)+sin(13*a-y*.24)*.58+cos(4*a+y*.39)*.66)
   return [dx+rx*sin(a)*r,y,z-rz*cos(a)*r,k,light*(1+(r-1)*1.7)]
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
 const skin=0xe2a580,cheek=0xde8972,ear=0xb86e59,brown=0x281c20
 const cotton=0xf9f2df,seam=0xd7cfbc,blue=0x213954,navy=0x14253e
 const rubber=0x1d3967,strapBlue=0x395581,sole=0x132b50,vent=0x071b35
 const body=group(root,0,58,0),torso=group(body),head=group(torso,0,50.71,-1.48)
 head.scale.set(1.04,1,1.018)
 // A full, curved cranium, high cheeks and a much smaller lower jaw.
 // Tangents are measured per centimetre to keep the contour smooth at
 // each change in spacing, particularly where the chin meets the jaw.
 const skull=[
  [-12.97,.04,.05,-6.12],[-12.68,2.48,2.63,-5.83],[-12.01,4.16,4.54,-4.89],
  [-10.92,5.79,6.51,-3.43],[-9.37,7.17,7.95,-2.13],[-7.36,8.43,9.09,-1.02],
  [-5.36,9.26,9.84,-.36],[-3.42,9.52,10.27,.1],[-1.03,9.41,10.67,.47],
  [1.46,9.5,10.96,.62],[3.5,9.36,10.92,.68],[5.55,9.18,10.39,.84],
  [7.51,8.52,9.58,.95],[9.65,7.24,8.08,1.01],[11.46,5.29,5.87,1.1],
  [12.58,2.89,3.11,1.11],[12.97,.02,.03,1.11]]
 function cranium(y){
  let j=1
  while(j<skull.length-1&&skull[j][0]<y)j++
  const a=skull[max(0,j-2)],b=skull[j-1],c=skull[j],d=skull[min(skull.length-1,j+1)]
  const span=c[0]-b[0],t=sat((y-b[0])/span)
  return [1,2,3].map(i=>b[i]+(c[i]-b[i])*soft(t)+t*(1-t)*span*((1-t)*(c[i]-a[i])/(c[0]-a[0])-t*(d[i]-b[i])/(d[0]-b[0])))
 }
 const bell=(a,b)=>exp(-a*a-b*b)
 function features(x,y){
  const a=abs(x)
  return .83*bell((a-4.97)/2.56,(y+4.44)/2.51)-.43*bell((a-3.77)/2.5,(y+1.37)/1.38)
   +.27*bell((a-4.26)/2.74,(y-.5)/.8)+.58*bell(x/1.23,(y+2.36)/2.28)
   +1.44*bell(x/1.21,(y+4.72)/1.04)+.73*bell((a-1.14)/.76,(y+5.02)/.6)
   +.46*bell(x/3.28,(y+7.37)/1.73)+.23*bell(x/2.93,(y+10.6)/1.42)
   -.165*bell((a-3.46)/.63,(y+7.33)/.57)-.12*bell(x/.44,(y+6)/.67)
 }
 const faceZ=(x,y,shape=cranium(y))=>{
  const [w,r,z]=shape
  return z-r*pow(max(0,1-(x/w)**2),.445)-(1-soft((abs(x/w)-.7)/.3))*features(x,y)
 }
 grid(head,96,88,true,(u,v)=>{
  const a=tau*u,y=12.97*sin((v-.5)*PI),shape=cranium(y),[w,r,z]=shape,x=w*sin(a)
  const front=cos(a)>0,depth=front?faceZ(x,y,shape):z-r*cos(a)
  const blush=front?bell((abs(x)-5.45)/2.75,(y+4.89)/1.73)*.47+bell(x/1.88,(y+4.83)/.75)*.24:0
  const shade=1-.17*soft((y-1.87)/3.7)-.105*soft((-y-9.5)/3)
    -(front?.14*bell((abs(x)-3.82)/2.69,(y+1.18)/1.37)+.09*bell(x/1.82,(y+5.36)/.4):0)
  return [x,y,depth,col(skin).lerp(col(cheek),blush),shade]
 })
 const eyes=[]
 for(const side of [-1,1]){
  oval(head,skin,side*9.15,-3.35,-.31,1.49,2.61,1.3,-side*.25,22)
  oval(head,ear,side*9.54,-3.04,-1.03,.88,1.74,.56,-side*.27,18)
  oval(head,0xe69b78,side*9.37,-3.6,-1.23,.65,.94,.56,-side*.14)
  const eye=group(head,0,-1.37,0)
  eyes.push(eye)
  const eyePt=(u,v)=>{
   const x=side*(3.8+u*2.04),h=pow(max(.0001,1-u*u),.72)
   const y=.184*u+(.069+.882*v)*h+.065*(1-u*u)
   return [x,y,faceZ(x,y-1.37)-.08-.395*h*(1-v*v)]
  }
  grid(eye,58,28,false,(a,b)=>{
   const u=a*2-1,v=b*2-1,[x,y,z]=eyePt(u,v)
   const d=Math.hypot(u*2.04+.05,y-.124)
   const iris=col(0x3b2723).lerp(col(0x734932),sat(-y+.11))
      .lerp(col(0x21181a),soft((d-.88)/.23)).lerp(col(0x130f16),soft((.84-d)/.19))
   const tone=iris.lerp(col(0xfff6ea),soft((d-1.125)/.105))
   return [x,y,z,tone,1-.32*b*b-.14*pow(abs(u),3)]
  })
  const edge=v=>Array.from({length:17},(_,j)=>eyePt(1-j/8,v))
  strand(eye,brown,edge(1),.153,.075,22,8)
  strand(eye,0x975a46,edge(-1),.064,.02,18)
  const fold=edge(1).slice(1,15).map(([x,y])=>[x,y+.33,faceZ(x,y-1.04)-.044])
  strand(head,0xba7c64,fold.map(([x,y,z])=>[x,y-1.37,z]),.059,.024,17)
  oval(eye,0xffffff,side*3.8-.353,.455,eyePt(-side*.173,.38)[2]-.074,.242,.23,.08,0,12)
  oval(eye,0xffdbb0,side*3.8+.44,-.41,eyePt(side*.216,-.56)[2]-.051,.09,.086,.06,0,8)
  for(let j=0;j<5;j++){
   const pts=[]
   for(let i=0;i<=12;i++){
    const f=i/12,x=side*(1.58+5.15*f+.094*j),y=.93+.45*sin(PI*f)-.21*f+.103*j*(1-f*f)+side*.057
    pts.push([x,y,faceZ(x,y)-.082])
   }
   strand(head,j===4?0x513530:0x372522,pts,.154,.023,16,7)
  }
  const x=side*.94
  oval(head,0x955744,x,-5.24,faceZ(x,-5.24)-.044,.31,.11,.1,side*.13,12)
 }
 // Lip edges turn up at the cheeks. The upper teeth sit partly behind
 // the lip, with faint variation at their edges.
 function smile(k,lower,upper,deep,width=3.57,teeth=false){
  grid(head,64,8,false,(u,v)=>{
   const t=u*2-1,x=t*width,bend=pow(max(.0001,1-(x/3.57)**2),.665)
   const y=-6.82-.51*bend+(lower+(upper-lower)*v)*bend+.094*t
     +(teeth?.076*(1-v)*pow(.5+.5*cos(x*5.28),5):0)
   return [x,y,faceZ(x,y)-.048-deep*bend,k,teeth?1-.22*pow(abs(t),3)-.11*v:1-.12*v]
  })
 }
 smile(0xb96254,-1.91,.44,.16)
 smile(0x562529,-1.42,.112,.224,3.46)
 smile(0xfff6e7,-.54,.075,.3,2.98,true)
 smile(0xd87972,-1.45,-1.05,.275,2.16)
 // Short brushed fringe. An unbroken scalp shell follows a rounded dome;
 // individual ribbons taper out of it along the forehead and above each ear.
 let seed=729
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 const hairline=a=>{
  const c=cos(a)
  return -8.16+6.82*soft((c+.52)/.52)+6.46*soft((c-.014)/.554)
    +.43*sin(3*a+.9)+.21*cos(8*a-.4)+.14*sin(17*a)
 }
 const fringe=a=>soft((cos(a)-.39)/.41)
 function hairPt(a,y,h){
  const [rx,rz,z]=cranium(y),p=cos(a),tilt=soft((y-1.43)/11.54)
  return [(rx+h*(1-tilt*.8))*sin(a)+.18*tilt,y+h*tilt,z-(rz+h*(1-.79*tilt))*(p>0?pow(p,.89):p)]
 }
 const dark=0x17171b
 grid(head,132,34,true,(u,v)=>{
  const a=tau*u,base=hairline(a),y=base+(12.97-base)*sin(v*PI*.5)
  const lift=.44+soft((y+1)/13)*(1.18+.16*sin(a*3)*sin(PI*v))+.23*fringe(a)
  const p=hairPt(a,y,lift)
  return [p[0]*(1-soft((v-.95)/.05))+.18*soft((v-.95)/.05),p[1],p[2],dark,.8+.32*v]
 })
 for(let j=0;j<255;j++){
  const a=j<189?j*2.4:(j-222)*.031,front=fringe(a)
  const y0=10.4+random()*2.49
  const y1=hairline(a)+(j<106||j>=189?-.11-front*(.35+1.84*random())-.42*random():1.8+random()*5.12)
  const width=(j>=189?.045:.052)+random()*.071,bend=.046+random()*.14
  const tint=[0x1c1c20,0x16161b,0x29272a,0x1d1c20,0x17171c][j%5]
  const loft=.34*random()
  grid(head,4,12,false,(u,v)=>{
   const b=a+(u-.5)*width*(.053+sin(2.37*v))+(bend-front*.39)*v+front*.082*(1-v)*cos(3*a)-.127*sin(PI*v)
   const y=y1+(y0-y1)*sin(v*PI*.5)
   const h=.46+1.15*soft((y+1)/13)+front*.17+(.23+loft)*sin(PI*v)+.088*sin(PI*u)
   return [...hairPt(b,y,h),tint,.68+.39*sin(u*PI)+v*.22]
  })
 }
 // Short uneven tips break the crown silhouette without a sharp hairline.
 for(let j=0;j<152;j++){
  const a=j*2.4,base=7.16+random()*5.58,width=.22+random()*.57
  const rise=.22+random()*.86,dx=(random()-.35)*.74
  grid(head,3,4,false,(u,v)=>{
   const y=min(12.96,base+v),p=hairPt(a,y,.95+.52*soft((y-4)/9))
   return [p[0]+dx*v+(u-.5)*width*(1-v),p[1]+rise*v,p[2]-.66*v+.14*sin(u*PI),j%3?dark:0x211f22]
  })
 }
 // Soft cotton drape, raglan sleeves and the small beach print.
 loft(torso,skin,[[31.5,5.7,5.61,.18,.83],[36,4.45,4.24,.05,.67],[40,3.92,4.02,-.28,.57],[44,4.68,4.36,-.61,.5]])
 const tee=[
  [-2.54,12.2,8.33,0,.46],[-2.46,14.88,10.87,.52,.69],[-2.11,15.27,11.12,.51,.93],
  [-1.21,15.35,11.26,.45,1],[-.89,15.18,11.23,.39,.87],[-.61,15.19,11.18,.38,.97],
  [1.7,15.06,11.13,.22,.99],[4.32,14.58,10.86,.25,.93],[6,14.31,10.96,.14,.98],
  [9,14.27,11.01,.11,.95],[14,13.79,10.72,.1,1],[19,13.68,10.11,.37,1],
  [24,13.74,9.72,.67,.97],[28,13.75,9.29,.91,1],[30.6,13.93,8.79,.78,.98],
  [32.44,13.22,7.95,.32,.98],[34.03,10.1,6.87,.1,.97],[35.61,6.2,5.45,-.28,.94],[36,4.2,3.91,-.23,.65]]
 function clothPoint(y,a){
  const [rx,rz,z,l]=section(tee,y)
  const fl=soft((24-y)/18),side=abs(sin(a))
  const fold=(.21+.79*side)*(.17*sin(8*a-.17*y)+.19*sin(13*a+.065*y)+.21*cos(5*a-.23*y))
    +.22*fl*sin(.91*y+2.7*cos(a)+2.8*sin(a))
  const slope=.44*sin(a+.13)*fl-.31*cos(a)*fl+.22*sin(a*3)*fl
  return [(rx+.5*fl+fold)*sin(a),y+slope,z-(rz+.21*fl+fold)*cos(a),cotton,l*(1+.105*fold-.073*side**4)]
 }
 grid(torso,64,51,true,(u,v)=>{
  const h=v*(tee.length-1),i=min(tee.length-2,Math.floor(h)),t=h-i
  return clothPoint(tee[i][0]*(1-t)+tee[i+1][0]*t,tau*u)
 })
 grid(torso,48,7,true,(u,v)=>{
  const a=tau*u,front=max(0,cos(a)),r=sin(v*PI)
  return [sin(a)*(6.39-1.9*v+.33*r),35.7+v*.95-1.09*front**3,-.28-(5.7-1.3*v+.52*r)*cos(a)-1.45*front**3,v<.18?seam:cotton,.94+.036*r]
 })
 const print=(x,y)=>{
  const a=Math.asin(x/section(tee,y)[0]),p=clothPoint(y,a)
  return [x,y,p[2]-.2]
 }
 const motif=(k,points,w,e)=>strand(torso,k,points.map(p=>print(...p)),w,e)
 const coral=0xe46443
 motif(coral,[[-5.1,19],[-5.5,22],[-5.5,24.7]],.44,.26)
 for(let j=0;j<5;j++){
  const a=j*.93-.3,x=cos(a),y=sin(a)
  motif(j===1?coral:blue,[[-5.5,24.4],[-5.5+1.44*x,24.86+1.32*y],[-5.5+2.65*x,24.15+3.11*y]],.52,.08)
 }
 for(let j=0;j<2;j++)motif(blue,[[-6.9,17.7-j],[-5.65,18.09-j],[-4.86,17.67-j],[-3.62,18-j]],.28,.25)
 loft(body,blue,[[-7.04,6.3,4.81,1,.66],[-5.11,11.62,8.37,.82,.8],[-1.42,13.68,9.33,.68,.94],[2,13.73,9.57,.21,.95],[6,12.53,9.12,0,.75]],.015)
 // Each arm or leg has a continuous surface. Blend the joint rotation
 // across the crease so no separate elbow or kneecap can poke through.
 const flexors=[]
 function bendSurface(parent,hinge,profile,zone){
  const begin=parts.get(parent)?.p.length/3||0
  loft(parent,skin,profile,0,20)
  const end=parts.get(parent).p.length/3
  flexors.push({parent,hinge,begin,end,zone})
 }
 const limbs=[]
 for(const side of [-1,1]){
  const arm=group(torso,side*12.17,29.55,.52),elbow=group(arm,0,-16.2,0)
  loft(arm,cotton,[[-13.58,3.9,4.34,.34,.47],[-13.36,6.35,6.88,.33,.77],[-13.05,6.52,6.96,.36,1],
    [-12.13,6.44,6.91,.32,.99],[-11.86,6.3,6.8,.31,.87],[-11.5,6.37,6.84,.29,1],[-8,6.04,6.87,.37,.98],
    [-4,5.9,6.82,.4,.97],[-.56,5.42,6.56,.31,.99],[1.65,4.55,5.83,.24,.99],[3.23,2.98,4.36,.18,1,-side*1.13],
    [4.48,.47,1.64,0,.97,-side*3.31]].map(p=>[...p.slice(0,5),p[5]||0]),.021,32)
  bendSurface(arm,elbow,[
   [-33.9,1.33,2,-.26,.94],[-32.43,2.04,2.34,-.19,1],[-30.62,2.21,2.39,-.05,1],
   [-28.71,2.34,2.51,.08,1],[-24,2.98,3.08,.08,.98],[-20.8,3.37,3.54,.17,1],[-18.41,3.46,3.66,.29,1],
   [-16.5,3.46,3.68,.32,.98],[-14.86,3.5,3.7,.2,.91],[-13,3.61,3.78,.08,.76],[-9,3.98,4.16,0,.71],[-4,4.15,4.19,0,.67]],5)
  const hand=group(elbow,0,-15,0)
  // Anchor picked fruit inside the palm, independent of body or camera yaw.
  if(side===1)group(hand,-2,-4,-.4).name='Zenji hand'
  loft(hand,skin,[[-5.85,.93,1.76,-.04,.95],[-4.9,1.63,2.76,-.12,1],[-3.1,1.98,3.02,-.09,1],[-1.07,2.09,2.5,-.05,1],[.67,1.9,2.19,-.15,1]],0,22)
  for(let j=0;j<4;j++){
   const z=-2.06+j*1.35,end=-8.63+abs(1.23-j)*.85,hook=-side*(1.33+.17*j)
   strand(hand,skin,[[0,-4.55,z],[side*-.22,-6.32,z],[hook,end,z-.14]],.8,.573,7,8)
   oval(hand,skin,hook,end,z-.14,.59,.63,.59,0,9)
  }
  strand(hand,skin,[[0,-1.12,-1.92],[-.91*side,-2.85,-3.12],[-1.58*side,-4.69,-3.18]],1.12,.78)
  oval(hand,skin,-1.58*side,-4.69,-3.18,.79,.96,.77,0,9)
  const thigh=group(body,side*6.58,0,0),shin=group(thigh,0,-26,0),ankle=group(shin,0,-25,0)
  loft(thigh,blue,[[-19.88,5.16,5.51,0,.4],[-19.61,7.21,7.69,.16,.77],[-19.17,7.33,7.89,.16,.97],
   [-18.1,7.32,7.96,.16,1],[-17.8,7.19,7.88,.16,.8],[-17.28,7.29,8.01,.18,.99],[-12,7.05,8.47,.27,1],
   [-6.75,6.98,8.67,.29,.94],[-2,6.42,7.83,.29,.94],[.55,6.35,7.46,.46,.86],[3.62,5.46,6.27,.75,.78],[5.39,1.93,2.9,.81,.71]],.022,32)
  strand(thigh,navy,[[side*6.83,-1,0],[side*7.18,-10,0],[side*7.27,-19.31,0]],.124)
  bendSurface(thigh,shin,[
   [-53,2.43,2.71,0,.61],[-51,2.86,3.04,0,.96],[-49.24,2.79,3.2,.14,1],
   [-46.83,2.93,3.39,.34,1],[-43.11,3.42,3.86,.69,1],[-38.33,4.07,4.63,.95,1],
   [-35.14,4.21,4.84,.93,1],[-31.4,4.05,4.48,.61,1],[-28.79,4.13,4.4,-.09,1],
   [-26.7,4.27,4.83,-.22,1],[-25.12,4.4,4.96,-.12,1],[-23,4.71,5.23,.08,.99],
   [-19,5.32,5.83,.19,.78],[-13,5.82,6.14,.24,.59]],6.2)
  oval(ankle,skin,0,-2.56,-2.52,3.61,3.61,6.13)
  loft(ankle,sole,[[-7,3.7,8.7,-3.26],[-6.81,4.42,9.37,-3.26],[-6,4.68,9.51,-3.26],[-5.11,4.78,9.54,-3.26]],0,32)
  const upper=[[-5.65,4.74,9.55,-3.3,1],[-4,4.86,9.64,-3.3,.94],[-2.1,4.73,8.87,-3.46,1],[-.9,4.28,6.27,-5.83,1],[.54,3.56,4.21,-5.71,1],[1.37,2.47,2.04,-5.51,.89],[1.54,.15,.21,-5.53,.77]]
  loft(ankle,rubber,upper,0,48)
  const strap=[]
  for(let n=0;n<=12;n++){
   const a=PI*n/12;strap.push([4.51*cos(a),-1.58+1.43*sin(a),-2+6.25*sin(a)])
  }
  strand(ankle,strapBlue,strap,.72,.72,16,8)
  for(const s of [-1,1])oval(ankle,vent,4.53*s,-1.66,-2,.4,.94,.94,0,10)
  // Fit each vent to the actual curved upper and give it a rolled lip.
  const toe=(x,z)=>{
   let a=-4,b=1.54
   for(let k=0;k<10;k++){
    const y=.5*(a+b),[w,d,cz]=section(upper,y)
    if((x/w)**2+((z-cz)/d)**2>1)b=y;else a=y
   }
   return a+.067
  }
  for(let row=0;row<3;row++)for(let j=-1;j<=1;j++){
   const x=j*(2.01-.13*row),z=-5.99-row*1.94
   grid(ankle,13,3,true,(u,v)=>{
    const px=x+.574*v*sin(tau*u),pz=z+.65*v*cos(tau*u)
    return [px,toe(px,pz)+(v>.97?.021:0),pz,v>.97?rubber:vent,v>.97?.8:.59]
   })
  }
  limbs.push({side,arm,elbow,hand,thigh,shin,ankle})
 }
 const bendQ=new T.Quaternion(),jointPoint=V(),restQ=new T.Quaternion()
 function flex(){
  for(const item of flexors){
   const {parent,hinge,begin,end,zone}=item
   if(!item.mesh){
    item.mesh=parent.children.find(o=>o.isMesh).geometry
    const a=item.mesh.attributes
    item.rest=a.position.array.slice(begin*3,end*3)
    item.normal=a.normal.array.slice(begin*3,end*3)
    item.weights=Array.from({length:end-begin},(_,n)=>soft(.5+(hinge.position.y-item.rest[n*3+1])/(2*zone)))
    a.position.setUsage(T.DynamicDrawUsage);a.normal.setUsage(T.DynamicDrawUsage)
    item.mesh.computeBoundingSphere();item.mesh.boundingSphere.radius+=42
   }
   const {position,normal}=item.mesh.attributes
   for(let j=0;j<end-begin;j++){
    const weight=item.weights[j]
    if(!weight)continue
    bendQ.slerpQuaternions(restQ,hinge.quaternion,weight)
    jointPoint.fromArray(item.rest,3*j).sub(hinge.position).applyQuaternion(bendQ).add(hinge.position)
    jointPoint.toArray(position.array,3*(begin+j))
    jointPoint.fromArray(item.normal,3*j).applyQuaternion(bendQ).toArray(normal.array,3*(begin+j))
   }
   position.needsUpdate=normal.needsUpdate=true
  }
 }
 for(const [g,{p,c,i}] of parts){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
  geo.setIndex(i);geo.computeVertexNormals()
  g.add(new T.Mesh(geo,material))
 }
 parts.clear()
 // A radial falloff fades the contact shadows as the feet leave the ground.
 const ink=document.createElement('canvas')
 ink.width=ink.height=64
 const ctx=ink.getContext('2d'),grad=ctx.createRadialGradient(32,32,0,32,32,32)
 grad.addColorStop(0,'#fff');grad.addColorStop(.46,'#ffffff99');grad.addColorStop(1,'#ffffff00')
 ctx.fillStyle=grad;ctx.fillRect(0,0,64,64)
 const shadowMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(ink),color:0x10131c,transparent:true,opacity:.55,depthWrite:false})
 const shadow=new T.Mesh(new T.PlaneGeometry(68,39),shadowMat)
 shadow.rotation.x=-PI*.5;shadow.position.set(-1,1.1,0);root.add(shadow)
 const spray=group(root,0,92,0)
 spray.userData.noReflection=true
 const foamMat=new T.MeshBasicMaterial({color:day?0xd5fbff:0x92d8ff,transparent:true,opacity:.76,depthWrite:false})
 const beads=new T.InstancedMesh(new T.SphereGeometry(1,6,4),foamMat,30)
 const drop=new T.Object3D()
 beads.frustumCulled=false;spray.add(beads)
 // Reuse the articulated character in every mount. The origin of each
 // seat is the contact point on the animal, not the middle of its body.
 const saddle=group(root)
 const leather=0x6b3822,stitch=0xe9aa46,edge=0x31201c
 const textiles=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.71})
 // Curve the panel over the withers, and weave a two-colour border.
 grid(saddle,64,46,false,(u,v)=>{
  const x=u*2-1,z=v*2-1
  const d=max(abs(x),abs(z)),r=soft((d-.91)*12),hem=d>.92
  let k=d>.965?0x59301e:hem?0xffc26b:d>.87?0xaa4830:d>.79&&sin((x+z)*51)>.12?0xf0b852:0x11676c
  return [x*45*(1-.08*pow(z,6)),1-19*x*x-r+cos(11*x)*.22,32*z*(1-.09*pow(x,6)),k,1-.32*abs(x)]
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
 // A seated rider balances against the bank and looks into the turn.
 // With legs bent, each clog meets the rug just ahead of the hip.
 function flySilk(t,s){
  const pace=soft(s.speed/105),pitch=s.pitch||0,bank=s.bank||0
  const wind=sin(t*4.25+.8),breath=sin(t*2.36)
  if(anchor.parent!==scene)scene.add(anchor)
  if(root.parent!==anchor)anchor.add(root)
  anchor.position.set(s.x,s.y,s.z);anchor.rotation.set(pitch,s.yaw,bank,'YXZ')
  root.position.set(0,0,.12);root.rotation.set(0,0,0);root.scale.setScalar(.0157)
  shadow.visible=spray.visible=saddle.visible=life.visible=false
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
 function mount(t,s){
  if(s.mode==='carpet')return flySilk(t,s)
  const v=s.vehicle,m=s.mode
  const helm=m==='boat',pilot=m==='drone'||helm,whale=m==='whale',surf=whale||m==='dolphin',fly=m==='eagle'||m==='dragon'
  let parent=scene,k=1,wide=0
  if(helm){
    const [x,y,z]=v.helmSeat
    frame.rotation.set(v.floatPitch||0,v.yaw,v.floatRoll||0,'YXZ')
    anchor.position.set(x,y,z).applyQuaternion(frame.quaternion)
    anchor.position.x+=v.x;anchor.position.y+=v.floatY??v.y;anchor.position.z+=v.z
    anchor.quaternion.copy(frame.quaternion);k=1.7*v.scale
  }else if(pilot){
    parent=craft
    anchor.position.set(0,.92,.105)
    anchor.rotation.set(0,0,0)
    k=1.85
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
  root.scale.setScalar(k*.01)
  const motion=m==='animal'?v.motion||0:0,phase=m==='animal'?v.cycle:t*2.7
  const bob=sin(phase*2-.5)*motion
  const breath=sin(t*2.51),look=sin(t*1.27+.65)
  const w=m==='animal'?(v.kind===8?.728:v.kind===7?.91:v.kind===10?1.23:1):1
  saddle.scale.set(w,1,w<.75?.82:1)
  shadow.visible=spray.visible=false;saddle.visible=!pilot&&!surf;life.visible=surf||helm
  body.position.set(.72*motion*cos(phase),pilot?helm?1.22:2.5:surf?6:14+.76*bob,helm?(v.kind===4?-8.1:-2.3):0)
  const lean=pilot?helm?-.16:-.094:whale?-.29:surf?-.67:fly?-.22:-.132
  torso.rotation.set(lean-.08*motion+.043*bob+.009*breath,.03*sin(phase)*motion+.017*look,-.055*motion*cos(phase)+.019*sin(t*1.17))
  torso.scale.y=1+.006*breath
  const selfie=s.portrait||s.orbit
  const glance=selfie?m==='drone'?-.374:helm?(v.kind<=1?.58:-.56):-.56:.023
  head.rotation.set(-torso.rotation.x*.86+.021*breath+.022,glance+.077*sin(t*.94),.031*sin(1.44*t)-.038)
  blink(t)
  for(const {side,arm,elbow,hand,thigh,shin,ankle} of limbs){
    const reach=pilot?helm?.57:.34:surf?.36:.28
    arm.rotation.set(reach-torso.rotation.x+.02*side*sin(phase)*motion,0,side*(pilot?helm?.201:.209:.177))
    elbow.rotation.set(pilot?helm?.704:.865:surf?.28:.83,-side*.063,side*(pilot?helm?-.061:-.09:-.191))
    hand.rotation.set(.014,-side*.08,-side*.12)
    thigh.rotation.set(pilot?1.395:.78+wide*.25,0,side*(pilot?.126:1.11+wide*.10),'ZXY')
    shin.rotation.set(pilot?-1.27:-1.1+.05*bob,0,side*(pilot?0:-.14))
    ankle.rotation.set(.028,-side*.18,side*(pilot?0:-.65))
  }
  flex()
 }
 function blink(t){
  const u=(t+1.85)%8.3
  // The eyelids close for a short blink, with a slightly slower reopening.
  const close=(d,width)=>1-abs(d)/(width*(d<0?.79:1.21))
  const amount=max(0,close(u-1,.105),close(u-5.44,.091))
  for(const eye of eyes)eye.scale.y=1-.966*soft(amount)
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
 return function pose(t,cam,s){
  const riding=s.mode==='boat'&&!!s.vehicle?.helmSeat||['animal','drone','dragon','dolphin','eagle','whale','carpet'].includes(s.mode)
  root.visible=s.mode==='zenji'||riding
  const dt=min(.08,max(0,t-previous));previous=t
  if(!root.visible)return
  if(riding){mount(t,s);return}
  if(root.parent!==scene)scene.add(root)
  root.scale.setScalar(.01);saddle.visible=life.visible=false
  root.position.set(s.x,s.y,s.z);root.rotation.set(0,s.facing??s.yaw,0)
  const tree=s.tree,swim=s.swimming&&!tree
  const pace=tree?.mode==='approach'?7*sin(PI*tree.u):abs(s.speed||0)
  const moving=soft(pace/2.6),run=soft((pace-3)/5)
  const jump=!swim&&abs(s.vy)>.01
  cycle+=dt*(swim?3.4+moving*2.15:6.7+5.22*run+1.65*moving)
  const phase=sin(cycle),breath=sin(t*2.53),bounce=moving*(.5-.5*cos(2*cycle))
  const rest=swim||jump?0:1-moving,shift=rest*(.38+.62*sin(t*1.14+.6)),liftHead=s.orbit?.05:.012
  blink(t)
  body.position.set(swim?0:1.13*cos(cycle)*moving+1.34*shift,57.8+(swim?1.19*sin(2*cycle):jump?-1.5:bounce*(2.28+run*2.8)),0)
  torso.rotation.set(swim?-.28-.12*moving:-.032-moving*.065-run*.12+.013*breath,
    swim?.27*phase:.134*phase*moving+rest*.039*sin(t*.85+.49),swim?.096*cos(cycle):.032*cos(cycle)*moving+.033*shift)
  torso.scale.y=1+.007*breath
  head.rotation.set(-torso.rotation.x+.02*breath+liftHead,-.71*torso.rotation.y+.091*sin(t*.91)*(1-moving),.025*sin(1.6*t)-.071*shift)
  shadow.visible=!tree&&!swim&&!jump
  spray.visible=!!swim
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
    arm.rotation.set(-.12-stride*moving*(.46+.47*run)-.26*run+.066*rest*side,side*-.043,side*(.293+.019*breath+.054*run)+.017*shift)
    elbow.rotation.set(.285+moving*.24+run*.69+rest*.095*side,-side*.17,-side*(.215-.13*moving))
    bend+=rest*(.103-.064*side*shift)
    lift+=rest*(.044+.037*side)
   }
   hand.rotation.set(.061+.038*sin(t*1.73+side),-side*(.145+.23*moving),side*.014)
   const spread=side*(.069+.014*rest)-.026*shift
   thigh.rotation.set(lift+.23*bend,0,spread,'ZXY')
   shin.rotation.set(-bend,0,0)
   ankle.rotation.set(-lift+.77*bend-(swim?.84:jump?.47:.38*recover*moving),side*-.152,-spread)
  }
  if(tree)canopyPose(t,tree)
  if(!swim&&!jump&&s.actionFood&&(!tree||tree.mode==='perch'))gather(t,s.actionFood,moving)
  flex()
  if(swim){
   for(let i=0;i<beads.count;i++){
    const q=(t*(1.19+.68*moving)+i*.618)%1,angle=i*2.4+q*.66
    const radius=21+q*(16+11*moving)
    drop.position.set(cos(angle)*radius,q*(1-q)*(17+51*moving)*(.67+.31*cos(i*3.8)),sin(angle)*radius+q*41*moving)
    drop.scale.setScalar((.76+.48*sin(i*7))*sin(q*PI)*1.5)
    drop.scale.y*=1.65;drop.updateMatrix();beads.setMatrixAt(i,drop.matrix)
   }
   beads.instanceMatrix.needsUpdate=true
  }
 }
}
