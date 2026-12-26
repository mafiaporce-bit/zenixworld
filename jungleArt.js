// The same plant library serves the .blend master and this mobile tree renderer.
import * as T from './three.js'
import {groves} from './jungleAsset.js'
import {jungleLayout} from './groveLayout.js'
import {registerSkyTrees} from './field.js'
const {cos,sin,PI,abs,min,max,floor,ceil,hypot,sqrt}=Math,turn=2*PI
function random(seed){
 let x=seed|0
 return ()=>{x=(Math.imul(x,1664525)+1013904223)|0;return (x>>>0)/4294967296}
}
// Generate the cutout atlas from individual stems, pinnae and veins. The
// Blender source keeps a packed copy with the same UVs as these runtime cards.
export function jungleTexture(){
 const c=document.createElement('canvas');c.width=2048;c.height=1024
 const ctx=c.getContext('2d'),r=random(591)
 const ink=v=>{const i=floor(min(255,max(0,v)));return 'rgb('+i+','+i+','+i+')'}
 function stem(x,y,X,Y,w,l){
  ctx.strokeStyle=ink(l);ctx.lineWidth=w
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke()
 }
 function leaf(x,y,d,w,a,l){
  const X=x+d*cos(a),Y=y+d*sin(a)
  const dx=w*cos(a+PI/2),dy=w*sin(a+PI/2)
  ctx.fillStyle=ink(l)
  ctx.beginPath();ctx.moveTo(x,y)
  ctx.quadraticCurveTo(x*.59+X*.41+dx,y*.59+Y*.41+dy,X,Y)
  ctx.quadraticCurveTo(x*.51+X*.49-dx,y*.51+Y*.49-dy,x,y)
  ctx.fill()
 }
 for(let k=0;k<8;k++){
  ctx.save();ctx.translate(k%4*512,floor(k/4)*512)
  ctx.beginPath();ctx.rect(9,9,494,494);ctx.clip()
  if(k<2){
   // One rounded and one spreading crown. Deep shade at branch interiors.
   let sprays=[]
   for(let j=0;j<37;j++){
    const a=j*2.399963+1.37*k,t=sqrt((j+1)/37)
    const d=(168+18*cos(4*a)+10*sin(7*a))*t
    const x=256+cos(a)*d,y=256+sin(a)*d*(1-.075*k)
    stem(256,397,x,y,4+5*(1-t),68+21*r())
    for(let i=0;i<9;i++){
     const b=r()*turn,f=sqrt(r())
     const X=x+cos(b)*52*f,Y=y+sin(b)*41*f
     const V=(.71+(.53-y/512)*.45+.24*t-.21*sin(b)+.24*(r()-.5))*178
     sprays.push({x:X,y:Y,a:b,l:V})
    }
   }
   sprays.sort((a,b)=>b.y-a.y)
   for(let t of sprays){
    const {x,y,l}=t
    for(let j=0;j<20;j++){
     const a=r()*turn,d=r()*23
     leaf(x+cos(a)*d,y+sin(a)*d,11+r()*22,6+r()*10,a+r()*.5,l*(.6+.55*r()))
    }
   }
   for(let {x,y,l} of sprays){
    for(let j=0;j<26;j++){
     const a=r()*turn,d=r()*26
     leaf(x+cos(a)*d,y+sin(a)*d,7+r()*13,3+r()*7,a+r()*.42,l*(.58+.65*r()))
    }
   }
  }else if(k===2||k===4){
   const fern=k===4,count=fern?25:72
   for(let s of [-1,1])for(let j=0;j<count;j++){
    const f=j/count,x=21+f*436
    const d=sin((f+.019)*2.94)**.47
    const y=s*(188+41*f)*d*(.78+.34*r()),L=(.57+.43*d)*(34+57*r())
    const w=(.34+d*.75)*(fern?16+12*r():3+7*r())
    ctx.beginPath();ctx.moveTo(x-w,256)
    ctx.quadraticCurveTo(x+.12*L-w,256+y*.6,x+L,256+y)
    ctx.quadraticCurveTo(x+.22*L+w,256+y*.58,x+w,256)
    ctx.fillStyle=ink(107+r()*129+s*19);ctx.fill()
    if(fern)stem(x,256,x+L*.33,256+y*.68,1.7,216)
   }
   stem(17,256,478,256,9,176);stem(18,254,465,254,3,240)
  }else if(k===3){
   for(let i=0;i<24;i++){
    const phase=r()*turn,h=(80+r()*347)*(1-.39*abs(i/12-1))+(i%6===0?54:0)
    let x=44+i*18+22*r()
    for(let y=11;y<h;y+=6){
     const X=x+.78*sin(phase+y*.083)+.9*cos(y*.021+phase)
     stem(x,y,X,y+7,2+r()*2,77+r()*44)
     for(let s of [-1,1]){
      const f=(1-y/h*.54)*(.55+r()*.72)
      leaf(X,y+1,22*f,11*f,1.5+s*(.62+.75*r()),92+r()*132)
     }
     x=X
    }
   }
  }else if(k===5){
   stem(14,258,488,258,9,196)
   for(let s of [-1,1])for(let j=0;j<137;j++){
    const f=j/137,x=104+f*378,d=sin(f*PI)**.69
    const y=s*d*(194+10*sin(4*f)+16*r())*(r()<.12?.68:1)
    stem(x,256,x+74*d+7,256+y,5,145+19*s+17*d+52*r())
   }
   stem(14,254,483,254,4,236)
  }else{
   ctx.fillStyle=ink(183);ctx.fillRect(0,0,512,512)
   for(let j=0;j<580;j++){
    const x=r()*512,y=r()*512
    stem(x,y,x+r()*20-10,y+3+r()*64,1+r()*5,88+r()*138)
   }
  }
  ctx.restore()
 }
 return c
}
function model(name){
 const bit=atob(groves[name]),bytes=Uint8Array.from(bit,k=>k.charCodeAt(0))
 const d=new DataView(bytes.buffer),count=d.getUint16(0,true)
 const geo=new T.BufferGeometry(),v=[],uv=[],shade=[]
 for(let j=0;j<count;j++){
  const p=j*10+2
  const x=d.getInt16(p,true)/1024,y=d.getInt16(p+2,true)/1024,z=d.getInt16(p+4,true)/1024
  v.push(x,y,z)
  const u=bytes[p+6]/255,w=bytes[p+7]/255,t=bytes[p+8]
  uv.push((t%4+.015+.97*u)*.25,1-(floor(t/4)+.015+.97*w)*.5)
  shade.push(t,bytes[p+9]/100,u,w)
 }
 const id=[]
 for(let j=2+count*10;j<bytes.length;j+=2)id.push(d.getUint16(j,true))
 geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('botany',new T.Float32BufferAttribute(shade,4))
 geo.setIndex(id)
 return geo
}
function leafShader(day,uniforms,mist){
 const atlas=new T.CanvasTexture(jungleTexture())
 atlas.minFilter=T.LinearMipMapLinearFilter
 atlas.anisotropy=2
 return new T.ShaderMaterial({defines:{DAY:+day},uniforms:{...uniforms,leafMap:{value:atlas}},side:T.DoubleSide,
 vertexShader:`
  uniform float clock;
  attribute vec4 botany;
  varying vec2 st;
  varying vec3 pigment,wp;
  void main(){
   wp=(instanceMatrix*vec4(position,1.)).xyz;
   float kind=botany.x,val=botany.y;
   vec3 twig=wp-instanceMatrix[3].xyz;
   st=uv;
   float phase=clock*1.15+wp.x*.18+wp.z*.24+cos(wp.z*.42);
   float sway=sin(phase)*.067+sin(phase*1.74)*.044;
   if(kind<5.5)wp.x+=sway*(kind==3.?botany.w*botany.w*2.:kind<1.5?.72:botany.z);
   vec3 N=normalize(vec3(twig.x,max(0.,twig.y-3.)*.48+.3,twig.z));
   float sun=max(0.,dot(N,normalize(vec3(-.55,.655,-.64))));
   float warm=instanceColor.r;
   float wet=instanceColor.b;
   float light=val*(.55+.62*sun)*instanceColor.g;
   vec3 base=mix(vec3(.018,.123,.059),vec3(.183,.319,.054),warm);
   base*=mix(vec3(.91,.96,1.20),vec3(1.16,1.,.67),wet);
   if(kind==2.)base*=vec3(1.17,1.07,.74);
   if(kind==3.)base*=vec3(1.37,1.36,1.21);
   if(kind==5.)base*=vec3(.98,1.32,.65);
   if(kind>5.5)base=vec3(.423,.276,.179);
   pigment=base*light*(.61+.54*light)+vec3(.045,.027,.003)*sun*sun*light;
   gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
  }`,
 fragmentShader:mist+`
  uniform sampler2D leafMap;
  varying vec2 st;varying vec3 pigment;
  void main(){
   vec4 pick=texture2D(leafMap,st);
   if(pick.a<.355)discard;
   float l=pick.r/max(.49,pick.a);
   float hazeLight=texture2D(noiseField,wp.xz*.008+vec2(0.,wp.y*.003)).r;
   vec3 lit=pigment*(.34+1.72*l*l)*(.61+.78*hazeLight);
   lit+=vec3(.109,.093,.016)*smoothstep(.82,.99,l)*sqrt(pigment.g);
   gl_FragColor=vec4(air(lit),1.);
   #include <colorspace_fragment>
  }`
 })
}
export function makeJungle(scene,day,low,uniforms,mist){
 const shader=leafShader(day,uniforms,mist),meshes=[]
 // Pack plant transforms into compact interleaved buffers, grouping
 // plants into coarse clusters so whole cliff faces can be culled.
 const names=Object.keys(groves)
 const forest=jungleLayout()
 registerSkyTrees(forest)
 const points=forest.map(({b,list})=>{
  const bins=new Map()
  for(const t of list){
   const id=floor(t.x/60)+floor(t.y/60)*128+floor(t.z/60)*8192
   let group=bins.get(id)
   if(!group){
    group={x:floor(t.x/60)*60+30,y:floor(t.y/60)*60+30,z:floor(t.z/60)*60+30,reach:0,raw:[]}
    bins.set(id,group)
   }
   const {x,y,z,sx,sy,sz,u,v,red,green,blue}=t
   group.raw.push(x,y,z,sx,sy,sz,u,v,red,green,blue,names.indexOf(t.key))
   group.reach=max(group.reach,14*sy+8*sx)
  }
  return {b,groups:Array.from(bins.values(),g=>({...g,raw:new Float32Array(g.raw)}))}
 })
 const models={}
 for(const [key,cap] of Object.entries({kapok:235,raintree:364,palm:148,palmFar:145,liana:930,lianaFar:2800,fern:130,banana:135,shrub:9600,far:9600})){
  const count=ceil(cap*(low?.63:1))
  const m=new T.InstancedMesh(model(key),shader,count)
  m.frustumCulled=false;m.name='Rainforest · '+key;m.count=0;m.visible=false;scene.add(m)
  models[key]=m;meshes.push(m)
 }
 const matrix=new T.Matrix4(),color=new T.Color(),view=new T.Frustum(),pr=new T.Matrix4(),ball=new T.Sphere()
 const lastEye=new T.Vector3(50000,0,0),dir=new T.Vector3(),lastDir=new T.Vector3()
 return (cam,visible)=>{
  if(!visible){lastEye.set(50000,0,0);for(const m of meshes)m.visible=false;return}
  cam.getWorldDirection(dir)
  if(lastEye.distanceToSquared(cam.position)<4&&lastDir.dot(dir)>.999)return
  lastDir.copy(dir);lastEye.copy(cam.position)
  view.setFromProjectionMatrix(pr.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  for(const m of meshes)m.count=0
  const eye=cam.position
  for(let i=0;i<points.length;i++){
   const p=points[i],b=p.b
   p.d=(eye.x-b.x)**2+(eye.y-b.y)**2+(eye.z-b.z)**2
  }
  points.sort((a,b)=>a.d-b.d)
  for(const {b,groups,d} of points){
   if(d>2280**2)break
   ball.center.set(b.x,b.y,b.z)
   ball.radius=.5*(b.top-b.bottom)+1.6*max(b.rx,b.rz)+66
   if(!view.intersectsSphere(ball))continue
   for(const g of groups){
    ball.center.set(g.x,g.y,g.z);ball.radius=52+g.reach
    if(!view.intersectsSphere(ball))continue
    const p=g.raw
    for(let j=0;j<p.length;j+=12){
    const x=p[j],y=p[j+1],z=p[j+2],sx=p[j+3],sy=p[j+4],sz=p[j+5],u=p[j+6],v=p[j+7]
    const dist=(eye.x-x)**2+(eye.y-y)**2+(eye.z-z)**2
    if(dist>min(2290,169+sx*1190)**2)continue
    let key=names[p[j+11]]
    const factor=(low?.65:1)*min(1.5,sx)
    if(key==='banana'||key==='fern'){
     if(dist>(173*factor)**2)continue
    }else if(key==='kapok'||key==='raintree'){
     if(dist>(286*factor)**2||models[key].count>=models[key].instanceMatrix.count)key='far'
    }else if(key==='palm'){
     if(dist>(738*factor)**2)continue
     if(dist>(182*factor)**2||models[key].count>=models[key].instanceMatrix.count)key='palmFar'
    }else if(key==='liana'){
     if(dist>(987*factor)**2)continue
     if(dist>(298*factor)**2||models[key].count>=models[key].instanceMatrix.count)key='lianaFar'
    }else if(dist>(667*factor)**2)continue
    const M=models[key]
    if(M.count>=M.instanceMatrix.count)continue
    ball.center.set(x,y,z);ball.radius=14*sy+8*sx
    if(!view.intersectsSphere(ball))continue
    matrix.set(u*sx,0,-v*sz,x,0,sy,0,y,v*sx,0,u*sz,z,0,0,0,1)
    M.setMatrixAt(M.count,matrix)
    M.setColorAt(M.count++,color.setRGB(p[j+8],p[j+9],p[j+10]))
    }
   }
  }
  for(const b of meshes){
   b.visible=b.count>0
   for(const a of [b.instanceMatrix,b.instanceColor])if(a&&b.count>0){
    a.clearUpdateRanges();a.addUpdateRange(0,b.count*a.itemSize);a.needsUpdate=true
   }
  }
 }
}
