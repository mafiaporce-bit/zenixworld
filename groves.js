import * as T from './three.js'
import {sea,ground} from './geography.js'
import {stride,grow} from './orchard.js'
import {makeForest} from './forest.js'
const {cos,sin,abs,min,max,PI,floor,sqrt}=Math,tau=2*PI
function rng(seed){
 let h=seed|0
 return ()=>{h=(Math.imul(1664525,h)+1013904223)|0;return (h>>>0)/4294967296}
}
function leafAtlas(){
 const el=document.createElement('canvas');el.width=el.height=1024
 const g=el.getContext('2d'),r=rng(7257)
 const line=(x,y,u,v,w,c)=>{
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=w;g.strokeStyle=c;g.stroke()
 }
 // A pair of ragged, backlit frond silhouettes for middle and far LOD.
 for(let row=0;row<2;row++){
  const mid=175+352*row
  for(const side of [-1,1])for(let j=0;j<31;j++){
   const f=j/31,b=8+f*678+5*r(),k=sin(PI*(.955*f+.028))**.55
   const l=(.52+f*.36+r()*.59)*(19+k*70)
   const d=(17+123*k)*side*(.88+.23*r())*(r()<.17?.66:1)
   const w=(6.13+4.21*r())*(.76+k*.24)
   g.beginPath();g.moveTo(b-w,mid)
   g.quadraticCurveTo(b+l*.13-w,mid+d*.68,b+l,mid+d)
   g.quadraticCurveTo(b+l*.13+w,mid+d*.63,b+w,mid)
   const v=161+92*r()
   g.fillStyle='rgb('+v+','+min(255,v*1.07)+','+v*.91+')';g.fill()
   if(j%3===1)line(b,mid,b+l*.33,mid+d*.65,1.8,'#fffcce90')
  }
  line(1,mid,720,mid,row?8:11,'#d6cfa4')
  line(1,mid-1,720,mid-1,3,'#fff9b0')
 }
 g.fillStyle='#fff';g.fillRect(360,734,344,256)
 // Folded, striated pinnae. Each half catches a different amount of light.
 const fold=g.createLinearGradient(0,738,0,822)
 for(const [p,c] of [[0,'#fffde7'],[.17,'#e1e6d9'],[.47,'#d2d9ca'],[.49,'#fbf9dd'],[.52,'#fcfadf'],[.58,'#f0f1db'],[.9,'#fdfff5'],[1,'#fff9e1']])fold.addColorStop(p,c)
 g.fillStyle=fold;g.fillRect(364,738,328,84)
 for(let i=0;i<87;i++){
  const y=741+79*r(),x=369+173*r()
  line(x,y,x+54+r()*(634-x),y+r()*3-1.5,.48+r()*.84,r()<.45?'#48522138':'#fff4c380')
 }
 const grad=g.createRadialGradient(163,861,0,163,861,158)
 for(const [p,a] of [[0,.97],[.36,.76],[.68,.31],[1,0]])grad.addColorStop(p,'rgba(255,255,255,'+a+')')
 g.fillStyle=grad;g.fillRect(0,704,319,320)
 // Weathered, fibrous coconut bark with irregular scales on old sheath scars.
 g.save();g.translate(748,0)
 g.fillStyle='#d6cec2';g.fillRect(0,0,276,1024)
 for(let i=0;i<8400;i++){
   const px=r()*276,py=r()*1024
   line(px,py,px+r()*3-1,py+2+r()*23,.6+r()*2,r()>.6?'#42281949':'#fff3db61')
 }
 for(let y=44;y<1010;){
   const base=y,sl=(r()-.5)*12
   for(let i=-1;i<279;i++){
    const j=base+Math.sin(i*.061)*1.84+i/270*sl+r()*3
    line(i,j-1,i,j+2+4*r(),2,'#493a317a')
    if(r()<.7)line(i,j+7,i,j+9+r()*3,1.8,'#ffe8c09b')
    if(r()<.65)line(i,j+6,i+r()*4,j+15+6*r(),2,'#36241a2e')
   }
   y+=15+floor(r()*15)
 }
 g.restore()
 const atlas=new T.CanvasTexture(el);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=1
 return atlas
}
function batch(){
 const P=[],uv=[],C=[],gust=[],type=[],I=[],color=new T.Color()
 function v(p,tint,shade,wind=0,tissue=0,map=[.52,.15]){
  P.push(...p);color.set(tint)
  C.push(color.r*shade,color.g*shade,color.b*shade)
  gust.push(wind);type.push(tissue);uv.push(map[0],map[1])
  return gust.length-1
 }
 function q(a,b,c,d){I.push(a,b,c);if(c!==d)I.push(a,c,d)}
 function done(){
  const g=new T.BufferGeometry()
  for(const [k,values,n] of [['position',P,3],['uv',uv,2],['color',C,3],['gust',gust,1],['tissue',type,1]])g.setAttribute(k,new T.Float32BufferAttribute(values,n))
  g.setIndex(I);g.computeVertexNormals()
  return g
 }
 return {v,q,done}
}
function palm(quality,seed){
 const {v,q,done}=batch(),rand=rng(seed*993+218)
 const near=quality===2,mid=quality===1
 const lean=1.32+rand()*2.44,bow=.55+rand()*.93,curve=rand()-.5
 const bend=f=>lean*f+bow*sin(PI*f)
 const n=near?10:mid?6:4,rings=near?26:mid?9:4
 for(let j=0;j<=rings;j++){
   const f=j/rings,y=11.97*f-.86,tx=bend(f),tz=curve*sin(PI*f)
   const radius=.152+.122*(1-f)+.21*Math.exp(-f*14)+.16*f**19
   for(let k=0;k<=n;k++){
     const a=k*tau/n+.08*sin(f*8)
     const R=radius*(1+.04*sin(a*3.19+4*f)+.06*cos(a*4.08-18*f))
     const shade=(f<.1?.64:.98)*(1-.53*f**3)*(1+.08*sin(81*f))
     const ix=v([tx+cos(a)*R,y,tz+sin(a)*R],0xcab4a3,shade,0,0,[.742+.248*k/n,.995-.99*f])
     if(k&&j)q(ix-n-2,ix-1,ix,ix-n-1)
   }
 }
 if(near){
  const random=rng(481)
  // Fibrous brown skirt of old petioles and tucked clusters of young fruit.
  for(let j=0;j<28;j++){
   const a=j*2.399,dx=cos(a),dz=sin(a),h=10.27+.72*random()
   const w=.13+.1*random(),r=.37+.35*random()
   const point=(dist,k,y)=>[lean+dist*dx-k*dz,y,dist*dz+k*dx]
   const color=random()>.4?0x766042:0x45352a
   q(v(point(.22,-w,h+.57),color,.75),v(point(.22,w,h+.57),color,.94),v(point(r,.035,h-r*.65),color,.76),v(point(r,-.04,h-r*.77),color,.65))
  }
  for(let i=0;i<9;i++){
   const a=tau*i/9,x=lean+cos(a)*.5,z=sin(a)*.5,y=10.86+random()*.44
   for(let j=0;j<5;j++)for(let k=0;k<7;k++){
    const h=j*PI/4,R=sin(h)*.18
    const b=v([x+R*cos(k*tau/7),y+cos(h)*.24,z+R*sin(k*tau/7)],i%3?0x939a43:0x986327,.45+.32*cos(h))
    if(j>0){const p=k?b-1:b+6;q(p-7,b-7,b,p)}
   }
  }
 }
 // Every successive level uses the same frond origins, silhouette and curl.
 const count=24
 for(let j=0;j<count;j++){
   const f=j/count,a=j*2.39996+.36*rand(),dx=cos(a),dz=sin(a)
   const dry=j<2||rand()<.015
   const reach=3.09+2.7*sin(PI*f)+1.28*rand()-2.21*f**8
   const lift=.47+3.98*f+1.29*rand(),fall=4.17-3.51*f+1.25*rand()
   const tangent=(rand()-.5)*1.91,roll=(rand()-.5)*1.07
   const tone=dry?0x855d31:f<.27?0x40643e:f<.47?0x49713e:f<.71?0x628443:0x798f44
   const light=(.64+.39*f)*(.79+.37*rand())
   const width=1.03+.27*rand()-.22*f**7
   const tilt=rand()*.21-.055
   const point=(u,side=0,tip=0)=> {
     const d=reach*(u+.073*sin(PI*u)),k=tangent*u*u+side
     const y=10.92+.57*f+lift*(2*u-u*u)-(fall+tilt)*u*u+side*roll-tip
     return [lean+d*dx-k*dz,y,d*dz+k*dx]
   }
   if(near){
    // Narrow midrib, tapering to a whip tip.
    for(let k=0;k<=12;k++){
     const u=k/12,w=.052*(1-u)+.014
     const h=v(point(u,-w),0x938941,.4+.66*u,u*.66,1)
     v(point(u,w),0x938941,.59+.78*u,u*.66,1)
     if(k)q(h-2,h-1,h+1,h)
    }
    const random=rng(seed*7311+j*687)
    // Thread each pinna independently. Veering and curling each point creates
    // dappled gaps and soft feathered edges even at grazing angles.
    for(const side of [-1,1])for(let k=0;k<38;k++){
     const u=.075+.895*(k+random()*.64)/38
     const amp=sin(PI*(u-.05)/.95)**.58
     const len=(.913*amp+.103)*width*(.81+.32*random())*(random()<.055?.57:1)
     const span=(.81+.32*random())*(.59+.47*amp)*.0275
     const sweep=(.052+.11*u)*(.65+.53*random())*amp
     const down=len*(.15+.38*random()+.42*(1-f))
     const curl=(random()-.5)*.55
     const tint=light*(.61+.68*u)*(.76+.46*random())
     const blade=(w,s)=>{
      const h=u+s*span*.5*(1-w*.68)+sweep*(.32+w*.68)*w
      const k=side*w*len
      const shade=tint*(1+.14*s+.13*w)
      return v(point(h,k,down*(w*w-.21*w)+curl*w+s*.021),tone,shade,.66*u+.43*w,1,[(371+w*309)/1024,1-(780+38*s)/1024])
     }
     const b=blade(0,-1);blade(0,1);blade(.52,-1);blade(.52,1);blade(1,0)
     q(b,b+1,b+3,b+2);q(b+2,b+3,b+4,b+4)
    }
   }else{
    if(!mid&&(j%4===0||j%11===0))continue
    const segs=mid?6:3,sides=mid?3:2
    const row=j%2
    for(let k=0;k<=segs;k++)for(let i=0;i<sides;i++){
     const u=k/segs,b=i/(sides-1),side=(b*2-1)
     const px=(.006+.709*u),py=1-(row*352+6+b*338)/1024
     const corner=abs(side)*width*(.52-.29*f+.22*u)
     const id=v(point(u,side*width,corner),tone,light*(.95+.91*u),u*.79,1,[px,py])
     if(k&&i)q(id-sides-1,id-sides,id,id-1)
    }
   }
 }
 return done()
}
// Beach sedges, sea purslane and small rosettes. Keep the tips free to move
// independently and bury the roots where the sand changes underneath.
function undergrowth(){
 const {v,q,done}=batch(),r=rng(6751)
 for(let i=0;i<13;i++){
  const a=2.397*i+r()*.7,d=.38+r()*1.28+i*.091
  const x=d*cos(a),z=d*sin(a),size=.5+r()*.73
  const sedge=i%3!==0,N=sedge?10:7
  const base=sedge?0x758436:0x578044
  for(let k=0;k<N;k++){
   const a=k*2.4+r()*.62,dx=cos(a),dz=sin(a)
   const len=(.26+r()*.57)*size,h=size*(.37+.62*r())*(sedge?1:.73)
   const width=(.73+.65*r())*(sedge?.029:.106)
   const shade=.78+.57*r(),tone=r()>.84?0xcb9f57:base
   const point=(u,w)=>{
    const side=w*width*(sedge?1.2:1.)
    const radius=.054+u*u*len
    const height=h*u*(2.17-1.33*u)-(1-u)*.32
    return v([x+radius*dx+side*dz,height,z+radius*dz-side*dx],tone,
      (.19+u*.87)*shade*(1.+w*.18),u*u*.36,1)
   }
   const b=point(0,-1);point(0,1);point(.61,-1);point(.61,1);point(1,0)
   q(b,b+1,b+3,b+2);q(b+2,b+3,b+4,b+4)
  }
 }
 return done()
}
function boulder(){
 const {v,q,done}=batch(),r=rng(878)
 for(let i=0;i<8;i++){
  const a=i*tau/8,b=(i+1)*tau/8
  const col=i%3===1?0x948379:i%2?0x897b72:0x937c6b
  const light=.91+.43*cos(a+1.29)
  const ring=(q,f,y,l)=>v([cos(q)*f+.18*y,y+.082*sin(3*q),sin(q)*f*.8],col,l*light)
  const p=ring(a,1,-.57,.46),j=ring(b,1,-.57,.46),s=ring(b,.9,.48,.83),t=ring(a,.9,.48,.83)
  const u=ring(a,.56,.82,1.16),w=ring(b,.56,.82,1.16)
  q(p,j,s,t);q(t,s,w,u)
  const c=v([.16,.92,0],0xbcb09a,.96+r()*.1)
  q(u,w,c,c)
 }
 return done()
}
function shade(){
 const {v,q,done}=batch()
 for(let i=0;i<4;i++){
  const u=i===1||i===2?1:0,w=i>1?0:1
  v([u*2-1,0,w*2-1],0x101820,1,0,0,[(8+309*u)/1024,1-(708+305*w)/1024])
 }
 q(0,1,2,3);return done()
}
export function makeGroves(scene,day){
 const forest=makeForest(scene,day),treeArray=[]
 treeArray.stamp=0
 const atlas=leafAtlas(),clock={value:0},path={value:new T.Vector3()},perched={value:0}
 const mat=new T.MeshBasicMaterial({vertexColors:true,map:atlas,side:T.DoubleSide,alphaTest:.294,color:day?0xffffff:0x8394d0})
 const animation=`
   #include <begin_vertex>
   vec2 offset=instanceMatrix[3].xz;
   float phase=offset.x*.19+offset.y*.058+position.z*.36;
   transformed.xz+=gust*vec2(.16*sin(phase+swayClock*1.73),.13*cos(phase+swayClock*1.41));
   transformed.y+=gust*.093*sin(phase*2.7+swayClock*2.57+position.x*.46);
 `
 mat.customProgramCacheKey=()=>'coastal-groves-'+day
 mat.onBeforeCompile=shader=>{
  shader.uniforms.swayClock=clock;shader.uniforms.boom=path;shader.uniforms.perched=perched
  const varyings='varying vec3 grovePoint;varying vec3 lighting;varying vec3 sheen;\n'
  shader.vertexShader='attribute float gust;attribute float tissue;uniform float swayClock;\n'+varyings+shader.vertexShader.replace('#include <begin_vertex>',animation+`
   grovePoint=(instanceMatrix*vec4(transformed,1.)).xyz-cameraPosition;
   vec3 N=normalize(mat3(instanceMatrix)*normal+vec3(.000001));
   vec3 L=normalize(vec3(.166,.32,-1.)),V=normalize(-grovePoint);
   float source=dot(N,L),broad=mix(max(source,0.),abs(source),tissue);
   float through=pow(max(0.,dot(-V,L)),3.)*tissue;
   lighting=vec3(.45,.56,.74)*(.56+.52*abs(N.y))+
     vec3(1.31,1.27,.91)*broad*(1.+.61*through);
   sheen=vec3(1.,.89,.54)*(pow(abs(dot(N,normalize(L+V))),28.)*.082+
       through*.037*broad)*tissue*${day?'1.':'.13'};
  `)
  shader.fragmentShader='uniform vec3 boom;uniform float perched;\n'+varyings+shader.fragmentShader.replace('#include <alphatest_fragment>',`
   #include <alphatest_fragment>
   diffuseColor.rgb=diffuseColor.rgb*lighting+sheen;
   if(dot(grovePoint,grovePoint)<440.){
    float q=clamp(dot(grovePoint,boom)/max(.01,dot(boom,boom)),0.,1.);
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    // A tapered opening matches the projected aircraft at every depth.
    vec3 gap=mat3(viewMatrix)*(grovePoint-boom*q);
    if(perched>.5&&q>0.&&dot(grovePoint,boom)<dot(boom,boom)*1.044&&length(gap)<.18+1.05*q)discard;
    gap.y*=1.74;
    if(q>0.&&vMapUv.x<.73&&length(gap)<q*(2.8+.21*grain)+.025) discard;
   }
  `)
 }
 const ink=new T.MeshBasicMaterial({map:atlas,vertexColors:true,transparent:true,depthWrite:false,opacity:day?.62:.43,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
 // Project the actual swaying crowns onto the local beach slope.
 const cast=new T.MeshBasicMaterial({map:atlas,side:T.DoubleSide,color:0x152234,transparent:true,depthWrite:false,opacity:day?.184:.115,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
 cast.forceSinglePass=true
 cast.customProgramCacheKey=()=>'projected-grove'
 cast.onBeforeCompile=shader=>{
  shader.uniforms.swayClock=clock
  shader.vertexShader='attribute float gust;uniform float swayClock;\n'+shader.vertexShader.replace('#include <begin_vertex>',animation)
  .replace('#include <color_vertex>','vColor=vec3(1.);')
  .replace('#include <project_vertex>',`
   vec4 contactPoint=instanceMatrix*vec4(transformed,1.);
   // Reduce folds in the penumbra where curled leaves graze the sunlight.
   contactPoint.y-=(position.y-10.96)*instanceMatrix[1].y*min(1.,gust*5.)*.7;
   vec3 delta=contactPoint.xyz-instanceMatrix[3].xyz;
   vec3 ray=vec3(-.24,-1.,1.42);
   float height=(delta.y-dot(delta.xz,instanceColor.rg))/(1.+dot(instanceColor.rg,ray.xz));
   contactPoint.xyz+=ray*height;
   contactPoint.y+=.16;
   vec4 mvPosition=viewMatrix*contactPoint;
   gl_Position=projectionMatrix*mvPosition;
  `)
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   float a=texture2D(map,vMapUv).a;
   float rib=abs(2.*fract((1.-vMapUv.y)*2.90909)-1.);
   float tip=smoothstep(.0,.09,vMapUv.x)*(1.-smoothstep(.57,.725,vMapUv.x));
   float soft=1.-smoothstep(.08,.89,rib);
   diffuseColor.a*=a*(vMapUv.x>.73?1.:1.62*soft*tip);
  `)
 }
 const batches=[],patches=new Map()
 function layer(geometry,limit,material=mat){
  const mesh=new T.InstancedMesh(geometry,material,limit)
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.count=0
  if(material!==mat)mesh.userData.noReflection=true
  batches.push(mesh);scene.add(mesh);return mesh
 }
 const seeds=[1,2,3]
 const near=seeds.map(i=>layer(palm(2,i),18)),mid=seeds.map(i=>layer(palm(1,i),180)),far=seeds.map(i=>layer(palm(0,i),720))
 const shrubs=layer(undergrowth(),96)
 shrubs.userData.noReflection=true
 const stone=layer(boulder(),780),shadow=layer(shade(),2600,ink),silhouette=mid.map(b=>layer(b.geometry,90,cast)),distantShade=far.map(b=>layer(b.geometry,160,cast))
 const m=new T.Matrix4(),c=new T.Color()
 function contact(x,z,rx,rz,a){
  const y=ground(x,z)
  if(y<sea+.29)return
  const slopeX=(ground(x+rx,z)-ground(x-rx,z))*.5/rx,slopeZ=(ground(x,z+rz)-ground(x,z-rz))*.5/rz
  if(abs(slopeX)+abs(slopeZ)>.43)return
  const ca=cos(a),sa=sin(a)
  m.set(ca*rx,0,-sa*rz,x,(ca*slopeX+sa*slopeZ)*rx,1,(ca*slopeZ-sa*slopeX)*rz,y+.18,sa*rx,0,ca*rz,z,0,0,0,1)
  return m.clone()
 }
 function draw(t,d2){
  const {x,y,z,kind,s,a,tall,tint}=t
  const palmTree=kind===0,rock=kind===2
  if(d2>1.12e6&&s<.95||d2>4e5&&s<.46||d2>5e5&&tint<.4)return
  if(palmTree||rock){
   const index=floor(tint*3),dx=cos(a)*s,dz=sin(a)*s
   let mesh=stone
   if(palmTree){
    mesh=d2<(min(78,52*s))**2&&near[index].count<18?near[index]:d2<51000&&mid[index].count<180?mid[index]:far[index]
   }
   if(mesh.count>=mesh.instanceMatrix.count)return
   m.set(dx,0,-dz,x,0,s*tall,0,y,dz,0,dx,z,0,0,0,1)
   mesh.setMatrixAt(mesh.count,m)
   if(palmTree)c.setRGB(.71+.45*tint,.79+.32*tint,.68+.25*tint)
   else c.setScalar(.63+.48*tint)
   mesh.setColorAt(mesh.count++,c)
   if(palmTree&&d2<94000&&y>sea+.39){
    const obj=d2<12300?silhouette[index]:distantShade[index]
    if(!t.slope)t.slope=new T.Color((ground(x+6,z)-ground(x-6,z))/12,(ground(x,z+15)-ground(x,z))/15,0)
    if(abs(t.slope.r)+abs(t.slope.g)<.36&&obj.count<obj.instanceMatrix.count){
     obj.setMatrixAt(obj.count,m)
     obj.setColorAt(obj.count++,t.slope)
     if(s>.64&&d2<19600&&shrubs.count<96&&tint>.12){
      const sx=t.slope.r,sz=t.slope.g,k=min(1,(140-sqrt(d2))*.028)
      m.set(dx,0,-dz,x,sx*dx+sz*dz,s*(.79+.49*tint)*k,sz*dx-sx*dz,y,dz,0,dx,z,0,0,0,1)
      shrubs.setMatrixAt(shrubs.count++,m)
     }
    }
   }
  }
  if(d2>122500||y<sea+.45)return
  if(t.contact===undefined)t.contact=contact(x,z,s*(rock?1.6:palmTree?3.04:7.1),s*(rock?1.36:palmTree?2.98:6),a)||null
  if(t.contact&&shadow.count<shadow.instanceMatrix.count)shadow.setMatrixAt(shadow.count++,t.contact)
 }
 let craft,aspect,fov,px=Infinity,pz=Infinity,py=Infinity
 const props=[],look=new T.Vector3(),last=new T.Vector3()
 return (t,camera)=>{
  craft??=scene.getObjectByName('ZENIX / ZX-01')
  perched.value=camera.userData.canopyFocus?1:0
  if(camera.userData.canopyFocus)path.value.subVectors(camera.userData.canopyFocus,camera.position)
  else if(craft?.visible)path.value.subVectors(craft.position,camera.position)
  else path.value.set(0,0,0)
  clock.value=t%3600
  const {x,y,z}=camera.position
  camera.getWorldDirection(look)
  const rebuild=(x-px)**2+(z-pz)**2+(y-py)**2>14**2
  if(!rebuild&&look.dot(last)>.978&&camera.aspect===aspect&&abs(camera.fov-fov)<4)return forest(t,camera,treeArray)
  aspect=camera.aspect;fov=camera.fov
  if(rebuild){
   treeArray.length=0;treeArray.stamp++
   px=x;py=y;pz=z
   props.length=0
   // The nearest patches are always first when a dense forest fills a pool.
   const range=min(1580,1040+.65*y),r=Math.ceil(range/stride)+1,tiles=[]
   const ix=floor(x/stride),iz=floor(z/stride)
   for(let i=ix-r;i<=ix+r;i++)for(let j=iz-r;j<=iz+r;j++){
    const d2=((i+.5)*stride-x)**2+((j+.5)*stride-z)**2
    if(d2>(range+125)**2)continue
    const id=i*1024+j
    if(!patches.has(id))patches.set(id,grow(i,j))
    const trees=patches.get(id)
    if(trees.length)tiles.push({trees,d2})
   }
   if(patches.size>510)for(const id of patches.keys()){
    const col=Math.round(id/1024),row=id-col*1024
    if(abs(col-ix)>r||abs(row-iz)>r)patches.delete(id)
   }
   tiles.sort((a,b)=>a.d2-b.d2)
   for(const {trees} of tiles)for(const tree of trees){
    const d2=(x-tree.x)**2+(z-tree.z)**2
    if(d2>=range*range)continue
    if(tree.kind===1)treeArray.push(tree)
    if(tree.kind!==1||d2<143000)props.push(tree)
   }
  }
  last.copy(look)
  for(const b of batches)b.count=0
  // Include a wide margin for camera motion, low sun and reflected crowns.
  const cone=cos(Math.atan(Math.tan(camera.fov*PI/360)*sqrt(1+camera.aspect**2))+.24)
  for(const tree of props){
   const dx=tree.x-x,dy=tree.y-y,dz=tree.z-z,d2=dx*dx+dy*dy+dz*dz
   if(look.x*dx+look.z*dz+look.y*dy<sqrt(d2)*cone-18-tree.s*24)continue
   draw(tree,d2)
  }
  forest(t,camera,treeArray)
  for(const b of batches){
   b.visible=b.count>0
   if(!b.visible)continue
   b.instanceMatrix.needsUpdate=true
   if(b.instanceColor)b.instanceColor.needsUpdate=true
  }
 }
}
