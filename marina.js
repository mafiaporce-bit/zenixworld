import {markers} from './boats.js'
import {rampZ} from './freightRoad.js'
import {swellGLSL,waterline} from './spectrum.js'
// Nova Bay. Batch the fixed architecture, then instance the moving fleet.
import * as T from './three.js'
import {sea,ground,eastShore} from './geography.js'
const {sin,cos,PI,min,max,hypot,abs}=Math, tau=PI*2
const ivory=0xf6edd4,red=0xda392b,teal=0x177586,navy=0x243644,oak=0xac7141,iron=0x344453
const mix=(a,b,k)=>a+(b-a)*k
function shapes(day,alpha=false){
 const pos=[],colors=[],indices=[],tint=new T.Color()
 function face(a,b,c,d,color,light=1,opacity=1){
  const n=pos.length/3
  tint.set(color)
  // Matte marine paints in sun or blue hour. Negative light values are lamps.
  const level=light<0?-light:light*(day?1:.32)
  const r=tint.r*level*(day||light<0?1:.68),g=tint.g*level,bv=tint.b*level*(day||light<0?1:1.48)
  const vertices=d?[a,b,c,d]:[a,b,c]
  for(let i=0;i<vertices.length;i++){
   pos.push(...vertices[i]);colors.push(r,g,bv)
   if(alpha)colors.push(typeof opacity==='number'?opacity:opacity[i])
  }
  indices.push(n,n+1,n+2)
  if(d)indices.push(n,n+2,n+3)
 }
 function box(x,y,z,w,h,d,color,k=1){
  const l=x-w*.5,r=x+w*.5,b=z+d*.5,f=z-d*.5,t=y+h
  const a=[l,y,b],i=[r,y,b],j=[r,y,f],m=[l,y,f],A=[l,t,b],I=[r,t,b],J=[r,t,f],M=[l,t,f]
  face(a,i,I,A,color,k*.64);face(i,j,J,I,color,k*.96)
  face(j,m,M,J,color,k*1.1);face(m,a,A,M,color,k*.48)
  face(A,I,J,M,color,k*1.2);face(a,i,j,m,color,k*.37)
 }
 function pillar(x,y,z,w,W,h,color,N=16,k=1){
  const top=[x,y+h,z]
  for(let i=0;i<N;i++){
   const a=i*tau/N,b=(i+1)*tau/N
   const p=[x+w*cos(a),y,z+w*sin(a)],q=[x+w*cos(b),y,z+w*sin(b)]
   const u=[x+W*cos(a),y+h,z+W*sin(a)],v=[x+W*cos(b),y+h,z+W*sin(b)]
   const shade=.57+.56*max(0,cos((a+b)*.5+1.03))
   face(p,q,v,u,color,shade*k)
   if(W>0)face(u,v,top,null,color,1.18*k)
  }
 }
 function rod(a,b,r,c,light=1){
  const v=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize()
  const u=new T.Vector3().crossVectors(v,Math.abs(v.y)>.94?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize()
  const m=new T.Vector3().crossVectors(v,u)
  const point=(p,i)=>p.map((n,j)=>n+r*(u.getComponent(j)*cos(i*PI*.5)+m.getComponent(j)*sin(i*PI*.5)))
  for(let i=0;i<4;i++)face(point(a,i),point(a,i+1),point(b,i+1),point(b,i),c,light*(.70+.11*i))
 }
 function geo(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,alpha?4:3))
  g.setIndex(indices)
  return g
 }
 function finish(scene,count=0){
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:alpha,depthWrite:!alpha})
  material.forceSinglePass=true
  const mesh=count?new T.InstancedMesh(geo(),material,count):new T.Mesh(geo(),material)
  if(count){
   mesh.frustumCulled=false
   material.extensions={...material.extensions,derivatives:true}
   material.customProgramCacheKey=()=>day?'marine-gelcoat':'marine-blue'
   material.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 MarinePos;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     MarinePos=(instanceMatrix*vec4(position,1.)).xyz;
    `)
    s.fragmentShader='varying vec3 MarinePos;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 n=normalize(cross(dFdx(MarinePos),dFdy(MarinePos)));
     vec3 v=normalize(cameraPosition-MarinePos);
     vec3 light=normalize(vec3(.166,.242,-1.));
     float rim=pow(1.-clamp(dot(v,n),0.,1.),3.);
     float glint=pow(max(0.,dot(reflect(-light,n),v)),37.);
     diffuseColor.rgb*=vec3(.69,.74,.78)+max(0.,dot(n,light))*vec3(.54,.46,.38);
     diffuseColor.rgb+=vec3(.48,.68,.88)*(rim*.113+.016*max(0.,n.y))+${day?'vec3(1.3,1.05,.77)':'vec3(.49,.61,.95)'}*glint;
    `)
   }
  }
  scene.add(mesh);return mesh
 }
 return {face,box,pillar,rod,finish}
}
function harbor(scene,day){
 const port=shapes(day),{box,pillar,rod,face}=port
 const shade=shapes(day,true)
 function shadow(x,z,w,d,alpha=.48,dx=0,dz=0){
  const p=(u,v)=>[u,max(ground(u,v)+.12,sea+.32),v]
  const col=0x20191d
  for(let i=0;i<24;i++){
   const at=(i,r)=>p(x+w*r*cos(tau*i/24)+dx*r,z+d*r*sin(tau*i/24)+dz*r)
   const a=at(i,.77),b=at(i+1,.77)
   shade.face(p(x,z),a,b,null,col,1,[alpha,alpha*.78,alpha*.78])
   shade.face(a,b,at(i+1,1),at(i,1),col,1,[alpha*.78,alpha*.78,0,0])
  }
 }
 function ring(x,y,z,r,size,c){
  for(let i=0;i<32;i++){
   const at=i=>[x+r*cos(i*tau/32),y,z+r*sin(i*tau/32)]
   rod(at(i),at(i+1),size,c)
  }
 }
 function buoy(x,y,z,r){
  for(let i=0;i<20;i++){
   const at=(i,s)=>[x+s*r*cos(i*tau/20),y+s*r*sin(i*tau/20),z]
   face(at(i,1),at(i+1,1),at(i+1,.53),at(i,.53),i%5<2?ivory:0xf74319,1.3)
  }
 }
 function roof(x,y,z,w,d,h,c){
  for(let s of [-1,1]){
   const l=x-w*.5,r=x+w*.5,a=z+s*d*.5
   face([l,y,a],[r,y,a],[r,y+h,z],[l,y+h,z],c,s<0?1.21:.8)
   box(x,y-.2,a,w,.24,.17,ivory)
   const e=x+s*w*.5
   face([e,y,z-d*.5],[e,y,z+d*.5],[e,y+h,z],null,ivory,s===1?.85:.47)
   for(let i=0;i<16;i++){
    const tx=mix(l,r,i/16)
    rod([tx,y+.04,a],[tx,y+h+.04,z],.07,c,1.12)
   }
  }
  box(x,y+h,z,w,.2,.23,c)
 }
 function lamp(x,y,z){
  if(!day){
   const p=(angle,width,depth)=>[x+width*cos(angle),y+.055,z+depth*sin(angle)]
   const side=z>85?-1:1
   for(let i=0;i<16;i++){
    const a=side*PI*i/16,b=side*PI*(i+1)/16
    const l=p(a,1.7,1.65),r=p(b,1.7,1.65)
    shade.face([x,y+.055,z],l,r,null,0xffbc6f,-1,[.68,.34,.34])
    shade.face(l,r,p(b,4.4,4.3),p(a,4.4,4.3),0xf8b060,-1,[.34,.34,0,0])
   }
  }
  box(x,y,z,.17,2.8,.17,iron)
  box(x,y+2.8,z,.36,.56,.36,0xffdb85,day?-1.3:-5)
  box(x,y+3.35,z,.55,.1,.55,iron)
 }
 // Segmented masonry and a cast-iron lantern gallery.
 const x=eastShore(-110)-37,z=-110,y=ground(x,z)
 shadow(x-1,z+1,10,10,.74)
 for(let i=0;i<8;i++)shadow(x-2.2*i,z+3.15*i,6.8-i*.29,6.5-i*.28,.25)
 pillar(x,y-1.7,z,9,9,2.15,0x837c6e,32)
 pillar(x,y+.45,z,8.7,8.7,.34,ivory,32)
 pillar(x,y+.79,z,6.6,6.5,1.4,iron,32)
 for(let i=0;i<5;i++){
   const base=y+2.19+i*6.5,a=6.2-i*.46,b=a-.46,c=i%2?red:ivory
   pillar(x,base,z,a,b,6.5,c,32)
   pillar(x,base+6.36,z,b+.10,b+.13,.14,c,32,.75)
   for(let j=0;j<4;j++){
    const angle=j*PI*.5,X=cos(angle),Z=sin(angle)
    const window=(offset,dy,w,h,col,k)=>box(x+X*(b+offset),base+dy,z+Z*(b+offset),j%2?w:.2,h,j%2?.2:w,col,k)
    window(.24,2.18,1.48,2.18,ivory,.77)
    window(.37,2.35,1.13,1.86,day?0x193347:0xfec775,day?1:-1.6)
    window(.46,2.23,1.66,.16,ivory,1.18)
    window(.49,3.22,1.16,.11,ivory,.7)
   }
 }
 box(x,y+.79,z+6.24,2.5,4.75,.42,ivory)
 box(x,y+.79,z+6.5,2,4.48,.21,0x214257)
 box(x,y+5.23,z+6.8,3,.24,1.4,red)
 pillar(x,y+34.68,z,4,5.6,1.58,ivory,32)
 pillar(x,y+36.23,z,5.68,5.68,.52,navy,32)
 pillar(x,y+36.75,z,3.57,3.57,1.5,red,24)
 for(let i=0;i<20;i++){
  const a=i*tau/20,u=x+cos(a)*5.36,v=z+sin(a)*5.36
  box(u,y+36.7,v,.115,1.52,.115,navy)
  if(i%2===0)box(x+cos(a)*3.24,y+38.2,z+sin(a)*3.24,.2,4.62,.2,navy)
 }
 for(let n of [37.27,38.18])ring(x,y+n,z,5.36,.09,navy)
 for(let i=0;i<8;i++)pillar(x,y+38.56+i*.45,z,1.28+sin(i*.4)*.48,1.24+sin(i*.4)*.48,.36,0xffda81,16,day?-2.5:-6)
 pillar(x,y+42.68,z,3.9,3.9,.44,navy,24)
 pillar(x,y+43.12,z,4.05,.55,2.8,red,24)
 pillar(x,y+45.92,z,.48,.20,1.4,iron,12)
 pillar(x,y+47.32,z,.13,.08,1.8,iron,8)
 const hutX=x-12,hutZ=z+15,hy=ground(hutX,hutZ)
 shadow(hutX-2,hutZ+2,10,8,.6)
 box(hutX,hy-1.2,hutZ,12,5.9,8,ivory)
 box(hutX,hy-.5,hutZ,12.2,1.5,8.2,0x88847b)
 roof(hutX,hy+4.72,hutZ,13,9,2.25,red)
 box(hutX+3.9,hy+4.7,hutZ-1.5,1.1,2.9,1.1,ivory)
 for(let i of [-1,1]){
  box(hutX+3.6*i,hy+1.6,hutZ+4.05,2.2,2.14,.2,day?0x214153:0xffc26b,day?1:-2)
  box(hutX+3.6*i,hy+1.6,hutZ+4.19,.13,2.14,.2,ivory)
 }
 box(hutX,hy,hutZ+4.08,2,3.95,.26,teal)
 const beam=new T.Mesh(new T.CylinderGeometry(day?13:21,1.4,day?80:168,24,1,true),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  vertexShader:'varying float v;void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying float v;void main(){float f=(1.-v)*(1.-v);gl_FragColor=vec4(1.,.8,.37,f*'+(day?'.09':'.31')+');}'
 }))
 const base=new T.Group()
 base.position.set(x,y+40.35,z)
 beam.rotation.z=-PI*.5;beam.position.x=day?40:84
 base.add(beam);scene.add(base)
 const lightCanvas=document.createElement('canvas');lightCanvas.width=lightCanvas.height=128
 const g=lightCanvas.getContext('2d'),halo=g.createRadialGradient(64,64,0,64,64,64)
 halo.addColorStop(0,'#fffaec');halo.addColorStop(.12,'#fff1aab6');halo.addColorStop(.35,'#ffcc733b');halo.addColorStop(1,'#ffba5000')
 g.fillStyle=halo;g.fillRect(0,0,128,128)
 const flare=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(lightCanvas),transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 base.add(flare)
 // Timber pier, floating docks, painted roofs and signal lamps.
 const pier=eastShore(85)
 function jetty(X,Z,w,d,Y,plank){
  box(X,Y-.66,Z,w,.56,d,0x77523b)
  const N=Math.ceil(w/plank)
  for(let j=0;j<N;j++)box(X-w/2+w*(j+.5)/N,Y-.17,Z,w/N-.036,.17,d,0xc89962,.82+.19*sin(j*14+Z)**2)
  for(const side of [-1,1]){
   const v=Z+side*(d*.5-.23)
   for(let j=0;j<w;j+=6){
    const u=X-w*.5+j+.4
    box(u,sea-1,v,.46,Y-sea+1.68,.46,0x594336)
    box(u,Y+.34,v,.49,.22,.49,ivory)
    if(j+6<w)rod([u,Y-.3,v],[u+6,sea-.06,v],.16,0x573829)
   }
  }
 }
 jetty(pier+39,85,150,7,1.5,.7)
 for(let i=0;i<=10;i++){
  shadow(pier-35+i*13,85.3,11,5.3,.32)
  for(let side of [-1,1]){
   if(side===-1&&i===7)continue
   lamp(pier-31+i*13,1.5,85+side*3)
  }
 }
 shadow(pier+97,87,16,15,.5)
 shadow(pier+53,78,11,8,.45)
 jetty(pier+54,76.6,15,9.9,1.48,.76)
 jetty(pier+99,85,24,22,1.55,.72)
 jetty(pier+103,105,4,22,sea+.69,.59)
 jetty(pier+96,115,19,3.9,sea+.7,.58)
 for(let i=0;i<15;i++)box(pier+103,1.54-(i+1)*.32,96+i*.44,3.3,.28,.51,oak)
 for(let i=0;i<2;i++){
  const X=pier+(i?96:54),Z=i?85:78,w=i?11:8,d=i?9:6,h=i?4.6:3.33
  box(X,1.52,Z,w,h,d,i?0x208f92:0xdf8d52)
  box(X,2.77,Z,w+.14,h-1.65,d+.14,day?0x1e4654:0xffc276,day?1:-1.42)
  for(let side of [-1,1])for(let j=0;j<=5;j++)
   box(X+w*(j/5-.5),1.56,Z+side*(d*.5+.08),.23,h,.22,ivory)
  roof(X,h+1.52,Z,w+1.32,d+1.04,i?1.94:1.17,i?red:0x107d88)
  box(X,2.56,Z+d*.5,w+.55,.23,.8,ivory)
  buoy(X+1.4,2.9,Z+d*.5+.48,.72)
 }
 for(let i=0;i<4;i++)buoy(pier-20+30*i,1.56,88.64,.66)
 // Lifeguard station and signal flag, with legible painted fascia.
 const gx=eastShore(154)-25,gz=154,gy=ground(gx,gz)
 shadow(gx-1,gz+1,6,5,.64)
 for(let a of [-1,1])for(let b of [-1,1]){
  const top=[gx+2.4*a,gy+3.2,gz+1.83*b],foot=[gx+3*a,gy-.65,gz+2.5*b]
  rod(foot,top,.29,ivory)
  rod(foot,[gx-2.4*a,gy+3.2,gz+1.83*b],.14,oak)
 }
 box(gx,gy+2.9,gz,7,.38,6.2,ivory)
 box(gx,gy+3.26,gz,5.64,1.57,4.8,red)
 box(gx,gy+4.83,gz,5.89,1.38,5.03,day?0x193944:0xffcf7b,day?1:-1.9)
 for(let j=0;j<4;j++)for(let s of [-1,1])box(gx-2.91+j*1.94,gy+4.68,gz+s*2.49,.15,1.68,.14,ivory)
 box(gx,gy+6.21,gz,7.34,.24,6.5,ivory)
 box(gx,gy+6.45,gz,7.12,.45,6.35,red)
 box(gx,gy+6.91,gz,4,.05,1.1,ivory)
 for(let side of [-1,1])box(gx,gy+6.91,gz+side*1.275,4,.05,.31,ivory)
 box(gx+2.63,gy+6.86,gz-.8,.09,3.4,.09,navy)
 face([gx+2.63,gy+10.25,gz-.8],[gx+4.5,gy+10.03,gz-.1],[gx+4.5,gy+8.84,gz-.1],[gx+2.63,gy+9.06,gz-.8],red,1.15)
 for(let i=0;i<10;i++)box(gx-3.61-.48*i,gy+2.98-i*.315,gz,1,.28,2.1,ivory)
 buoy(gx+2.42,gy+3.97,gz+2.62,.62)
 const sign=document.createElement('canvas');sign.width=512;sign.height=128
 const c=sign.getContext('2d');c.fillStyle='#dc3024';c.fillRect(0,0,512,128)
 c.fillStyle='#fffefa';c.font='900 89px Race, Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('ZENIX',256,67,458)
 const logo=new T.CanvasTexture(sign);logo.colorSpace=T.SRGBColorSpace
 const board=new T.Mesh(new T.PlaneGeometry(4.13,1.13),new T.MeshBasicMaterial({map:logo}))
 board.position.set(gx-.39,gy+4.05,gz+2.425);scene.add(board)
 // Sunshades and loungers follow the high-tide line.
 for(let j=0;j<17;j++){
  const Z=118+j*14.2+sin(j*6)*3,X=eastShore(Z)-12-(j%2)*10
  if(Math.abs(Z-gz)<12)continue
  const Y=ground(X,Z)
  shadow(X-1.1,Z+1.64,2.7,2.7,.48)
  pillar(X,Y-.4,Z,.079,.072,3.34,oak,6)
  const c=[0x1899aa,red,0xf3a328][j%3]
  for(let n=0;n<12;n++){
   const p=i=>[X+cos(i*PI/6)*2.37,Y+2.14,Z+sin(i*PI/6)*2.37]
   face(p(n),p(n+1),[X,Y+3,Z],null,n%2?ivory:c,n>5?1.1:.9)
   face(p(n),p(n+1),p(n+1).map((v,i)=>i===1?v-.23:v),p(n).map((v,i)=>i===1?v-.23:v),n%2?ivory:c,.72)
  }
  for(let i of [-1,1]){
   box(X+.66,Y+.17,Z+1.47*i,2.5,.25,.93,oak)
   box(X+.66,Y+.42,Z+1.47*i,2.4,.13,.89,ivory)
   box(X-.41,Y+.55,Z+1.47*i,.34,.16,.83,c)
  }
 }
 const fixed=port.finish(scene),casts=shade.finish(scene)
 return (t,cam)=>{
  const dist=hypot(cam.position.x-x,cam.position.z-z)
  const a=.71*t-1.2
  base.rotation.y=a
  const align=max(0,(cos(a)*(cam.position.x-x)-sin(a)*(cam.position.z-z))/max(.001,dist))
  const turn=align**56
  flare.scale.setScalar((day?12:22)*(1+1.31*turn))
  flare.material.opacity=day?.33+.63*turn:.78+.2*turn
  base.visible=dist<1500
  fixed.visible=casts.visible=board.visible=dist<3350
 }
}
export function makeMarina(scene,day,ocean){
 const harborTick=harbor(scene,day),fleetTick=fleet(scene,day,ocean.surface.material.uniforms)
 return (t,camera,s)=>{harborTick(t,camera);fleetTick(t,camera,s)}
}
// Radiused seat foam, instrument housings, gunwales and molded cowls.
function fittings(boat,day){
 const {box,rod,face,pillar}=boat
 const chrome=0xb2c2ca,trim=0x14202b,leather=0xc3884b
 function molded(x,y,z,w,h,d,r,c,k=1){
  const ring=(i,q,H)=>{
   const j=Math.floor(i/4)%4,a=(j+i%4/3)*PI*.5
   return [x+(j===0||j===3?1:-1)*(w*.5-r)+cos(a)*q,y+H,z+(j<2?1:-1)*(d*.5-r)+sin(a)*q]
  }
  const b=min(h*.3,r*.42)
  for(let i=0;i<16;i++){
   const u=ring(i,r,0),v=ring(i+1,r,0),a=ring(i,r,h-b),f=ring(i+1,r,h-b)
   const H=ring(i,r-b,h),J=ring(i+1,r-b,h)
   face(u,v,f,a,c,k*(.62+.27*sin(i*.4+1.2)))
   face(a,f,J,H,c,k*1.04);face(H,J,[x,y+h,z],null,c,k*1.15)
  }
 }
 function circle(x,y,z,r,w,color,tilt=0){
  const p=i=>[x+r*cos(i*tau/20),y+r*sin(i*tau/20),z-r*tilt*sin(i*tau/20)]
  for(let i=0;i<20;i++)rod(p(i),p(i+1),w,Array.isArray(color)?color[Math.floor(i/3)%2]:color)
 }
 function helm(x,y,z){
  molded(x,y,z,.94,.93,.6,.12,trim)
  box(x,y+.8,z+.31,.66,.36,.05,0x031117)
  box(x,y+.84,z+.34,.54,.28,.016,0x00b6cc,-1.2)
  for(let i=0;i<3;i++)box(x-.15+i*.16,y+.85,z+.352,.11,.025+.048*i,.018,0xcbf4ee,-1.2)
  const Y=y+.73,Z=z+.56
  rod([x,Y-.14,z],[x,Y,Z],.097,chrome)
  for(let j=0;j<3;j++){
   const a=j*tau/3-PI*.5
   rod([x,Y,Z],[x+.28*cos(a),Y+.28*sin(a),Z-.13*sin(a)],.033,chrome)
  }
  circle(x,Y,Z,.292,.039,trim,.44)
  rod([x+.42,y+.67,z+.34],[x+.42,y+.91,z+.51],.035,chrome)
  box(x+.42,y+.89,z+.51,.09,.085,.12,red)
 }
 function seat(x,y,z,w=1){
  molded(x,y,z,w*.87,.31,.76,.12,trim)
  molded(x,y+.31,z,w,.22,.89,.11,ivory)
  molded(x,y+.49,z+.32,w,.54,.27,.124,leather)
  molded(x,y+.99,z+.31,w*.8,.12,.24,.108,ivory)
  for(let i=1;i<=5;i++)box(x+(i-3)*w*.12,y+.55,z+.457,.014,.39,.01,0x91592e)
 }
 function ensign(x,y,z){
  rod([x,y,z],[x,y+1.74,z],.035,chrome)
  for(const j of [0,1,2]){
   const a=y+1.71-j*.21
   face([x,a,z],[x+.85,a-.15,z+.27],[x+.85,a-.36,z+.27],[x,a-.21,z],j===1?ivory:0xe04525)
  }
 }
 function nav(s,x,y,z){
  molded(x,y,z,.2,.115,.32,.06,trim)
  box(x,y+.107,z,.158,.104,.22,s>0?0x00ff9c:0xff180b,day?-1.5:-6)
 }
 function nameplate(y,z,scale){
  // Chrome transom lettering.
  const lines=[[[0,1,1,1],[1,1,0,0],[0,0,1,0]],[[0,1,1,1],[0,1,0,0],[0,.5,.72,.5],[0,0,1,0]],[[0,0,0,1],[0,1,1,0],[1,0,1,1]],[[.5,0,.5,1]],[[0,0,1,1],[0,1,1,0]]]
  lines.forEach((letter,j)=>{
   const p=(x,h)=>[scale*(x-.5+1.52*(j-2)),y+h*scale,z]
   for(const [x,a,X,b] of letter)rod(p(x,a),p(X,b),.099*scale,ivory,day?1.6:-1.2)
  })
 }
 return {molded,helm,seat,circle,ensign,nav,nameplate,chrome,trim}
}
function sport(boat,day){
 const {box,face,rod,pillar}=boat
 const {molded,seat,helm,ensign,nav,nameplate,chrome,trim}=fittings(boat,day)
 const paint=0x008c96,cap=0x11c7bb,glass=0x174758
 // Multiple longitudinal chines run into a sharp, high bow.
 const sections=[[-7.65,.05,2.28],[-7.22,.52,2.15],[-6.57,.98,2.01],[-5.8,1.31,1.86],[-4.77,1.65,1.71],[-3.51,1.92,1.56],[-2.18,2.08,1.47],[-.4,2.19,1.43],[1.2,2.2,1.39],[2.6,2.16,1.38],[4.6,2.1,1.37],[5.74,1.94,1.24],[6.05,1.78,1.21]]
 for(let i=1;i<sections.length;i++){
  const [z,w,h]=sections[i-1],[Z,W,H]=sections[i]
  if(i<=6)face([-w,h,z],[w,h,z],[W,H,Z],[-W,H,Z],ivory,1.05)
  for(const s of [-1,1]){
   const strip=(a,b,c,d,color,k=1)=>face([s*w*a,h*b,z],[s*W*a,H*b,Z],[s*W*c,H*d,Z],[s*w*c,h*d,z],color,k)
   strip(1,1,.98,.93,ivory,1.18);strip(.98,.93,.97,.865,trim)
   strip(.97,.865,.91,.41,paint,s<0?.74:1.11)
   strip(.91,.41,.90,.35,cap,1.1);strip(.90,.35,.88,.19,ivory)
   strip(.88,.19,.75,-.22,trim);strip(.75,-.22,.08,-.91,0x092433)
   if(i>6){
    strip(1,1,.84,1,ivory,1.08);strip(.84,1,.83,.43,0xbbb7a8,.75)
   }
   rod([s*w,h,z],[s*W,H,Z],.042,chrome)
   if(i<6){
    if(i%2===1)rod([s*w,h,z],[s*w,h+.41,z],.036,chrome)
    rod([s*w,h+.41,z],[s*W,H+.41,Z],.045,chrome)
   }
   if(i<=6){
    rod([s*w*.39,h+.02,z],[s*W*.39,H+.02,Z],.062,paint)
    rod([s*w*.26,h+.02,z],[s*W*.26,H+.02,Z],.024,cap)
   }
  }
 }
 box(0,.4,1.92,3.65,.32,7.56,oak)
 for(let i=-10;i<=10;i++)box(i*.166,.72,1.88,.154,.026,7.29,0xc78d60)
 molded(0,.7,-1.94,3.95,.83,.77,.16,ivory)
 molded(0,1.48,-1.98,3.95,.115,.71,.05,trim)
 // Raked wraparound screen and brushed frame.
 const wind=[[-1.99,1.36,.72],[-1.94,1.46,-.86],[-1.74,1.53,-1.82],[-1.31,1.57,-2.13],[0,1.58,-2.24],[1.31,1.57,-2.13],[1.74,1.53,-1.82],[1.94,1.46,-.86],[1.99,1.36,.72]]
 const top=([x,y,z])=>[x*.903,y+(z>.3?.14:z>-.95?.76:1.04),z+(z>.3?.09:.85)]
 for(let i=1;i<wind.length;i++){
  const a=wind[i-1],b=wind[i]
  face(a,b,top(b),top(a),glass,.68+sin(i*.68)**2*.73)
  rod(top(a),top(b),.054,chrome)
  if(i%2)rod(a,top(a),.039,trim)
 }
 helm(.87,.75,-1.1)
 for(let s of [-1,1]){
  nav(s,s*2.014,1.48,-1.93)
  seat(s*.87,.76,.35,1.06)
  seat(s*.74,.76,2.29,1.34)
  molded(s*1.59,.76,1.66,.33,.65,2.42,.132,ivory)
  rod([s*2.1,1.48,2.1],[s*2.06,1.48,4.19],.045,chrome)
  for(const z of [2.1,4.19])rod([s*2.06,1.36,z],[s*2.08,1.49,z],.045,chrome)
 }
 molded(0,.48,4.31,3.72,1.03,2.78,.19,paint)
 for(let i=-2;i<=2;i++)molded(i*.65,1.51,4.16,.634,.21,2.23,.06,i===0?cap:ivory)
 box(0,-.4,5.9,3.52,1.62,.33,trim)
 molded(0,.48,6.09,3.85,.23,.99,.11,0xad764a)
 for(let s of [-1,1]){
  // Twin outboards with raised cowlings, air intakes and polished trim.
  const x=s*1.07
  molded(x,-1,6.38,.49,1.69,.56,.19,trim)
  molded(x,.57,6.45,.94,.95,1.01,.22,0x12212d)
  molded(x,1.49,6.45,.92,.25,.99,.23,0x293841)
  box(x,1.213,6.963,.62,.067,.036,cap,-1.12)
  for(let i=0;i<3;i++)box(x,.81+i*.092,6.968,.55,.052,.026,0x05090c)
  box(x,1.42,6.965,.55,.067,.012,0xff4021,day?-1:-5)
 }
 nameplate(.86,6.084,.133)
 ensign(-1.76,1.39,5.26)
 return boat
}
function freighter(boat,day,carrier=false){
 const {box,rod,face,pillar}=boat
 const {chrome,trim,nameplate,ensign,nav,circle}=fittings(boat,day)
 const stations=[[-24,.12,6.4],[-21,3.4,5.8],[-17,carrier?5.69:5.3,5.35],[-11,6.1,5.1],[13,6.1,5.1],[19,5.6,5],[21,4.72,5]]
 for(let i=1;i<stations.length;i++){
  const [z,w,h]=stations[i-1],[Z,W,H]=stations[i]
  face([-w,h,z],[w,h,z],[W,H,Z],[-W,H,Z],iron)
  for(let s of [-1,1]){
   face([s*w,h,z],[s*W,H,Z],[s*W*.95,.8,Z],[s*w*.95,.8,z],navy)
   face([s*w*.95,.8,z],[s*W*.95,.8,Z],[s*W*.89,-2,Z],[s*w*.89,-2,z],red)
   if(carrier){
    // The paired painted bands trace the camber of the hull. The forward
    // left gunwale opens onto a roll-on, roll-off vehicle platform.
    for(const [o,t,c] of [[.34,.29,0x1d9b9e],[.77,.084,ivory]]){
     const stripe=(x,y,z,u)=>[s*(x*(1-.05*u/(y-.8))+.023),y-u,z]
     face(stripe(w,h,z,o),stripe(W,H,Z,o),stripe(W,H,Z,o+t),stripe(w,h,z,o+t),c,1.35)
    }
    if(i===3)continue
   }
   rod([s*w,h+1,z],[s*W,H+1,Z],.09,ivory)
   for(let j=0;j<4;j++){
    const p=[s*mix(w,W,j/4),mix(h,H,j/4),mix(z,Z,j/4)]
    rod(p,[p[0],p[1]+1,p[2]],.07,ivory)
   }
  }
 }
 box(0,.6,20.88,9.38,4.34,.27,navy);box(0,-2,20.8,8.85,2.67,.3,red)
 for(let i=0;i<3;i++){
  const y=5+i*2.53
  box(0,y,14,9.3,2.56,7.1,ivory)
  box(0,y+1.01,14,9.56,1.04,7.32,0x12455a)
  box(0,y+2.39,14,10.48,.28,7.94,ivory)
  for(let j=-3;j<=3;j++)box(j*1.33,y+1,14,.14,1.33,7.46,ivory)
 }
 for(let s of [-1,1]){
  nav(s,s*4.95,12.89,14)
  pillar(s*3.05,12.78,15.77,.76,.71,3.5,red,12)
  pillar(s*3.05,16.27,15.77,.72,.72,.64,trim,12)
  circle(s*3.33,6.33,17.62,.47,.11,[red,ivory])
 }
 pillar(0,12.82,14,.22,.12,6.6,ivory)
 box(0,17,14,4,.13,.18,chrome);box(0,19.33,14,.37,.29,.4,0xffeeaa,-3)
 // Four real hatch covers. Their locking corners match the crane spreader.
 if(carrier){
  const yellow=0xffb22a,deck=0x627782
  // Keep the whole berth flush with the top of the retracting dock ramp.
  // The carriage uses this exact height (5.65 m above the waterline).
  box(.08,5.05,rampZ,11.36,.51,4.63,navy)
  box(.08,5.56,rampZ,11.36,.09,4.66,deck)
  for(let i=-8;i<9;i++)box(i*.64,5.65,rampZ,.061,.011,3.95,iron)
  for(const s of [-1,1]){
   const z=rampZ+s*2.21
   box(.08,5.65,z,11.36,.046,.211,yellow)
   box(.08,5.65,rampZ+s*1.74,11.36,.032,.092,ivory)
   box(.08,5.651,rampZ+s*1.1,11.21,.012,.38,iron)
   for(let j=-5;j<=5;j++){
    box(j*1.017,5.699,z,.512,.018,.211,navy)
    box(j*1.017,5.717,z,.094,.017,.095,chrome)
   }
   // Rails run fore and aft of the bay without crossing the ramp.
   for(let x=-5;x<=5;x+=2)rod([x,5.54,z],[x,6.42,z],.067,ivory)
   rod([-5.31,6.42,z],[5.64,6.42,z],.073,ivory)
   rod([-5.31,6.06,z],[5.64,6.06,z],.046,ivory)
   box(-5.42,5.69,z,.148,.97,.15,yellow)
   box(-5.42,6.66,z,.194,.168,.187,0xffef9c,-2)
   for(let k=0;k<7;k++){
    const x=s*5.25
    box(x,5.13,9.12-k*2.86,.64,.078,.4,navy)
    pillar(x,5.21,9.12-k*2.86,.151,.145,.32,chrome,8)
    box(x,5.53,9.12-k*2.86,.44,.061,.35,navy)
   }
   // Side rubbing strakes, draft marks and broad teal service stripes.
   for(const y of [1.19,3.51])box(s*(y>3?6.02:5.9),y,1.03,.158,.16,23.79,trim)
   for(let k=0;k<9;k++){
    const x=s*(5.79+k*.017)
    box(x,1.03+k*.234,9.51,.115,.072,k%2?.29:.62,ivory)
   }
   for(let j=0;j<11;j++){
    const z=-8.15+j*1.727
    box(s*6.051,3.79,z,.119,.29,.426,trim)
    box(s*6.12,3.852,z,.032,.136,.305,day?0x587b8e:0xffd680,day?1.3:-1.06)
   }
   box(5.54,5.65,rampZ+s*1.46,.32,.27,.73,yellow)
   box(5.54,5.92,rampZ+s*1.46,.325,.11,.73,trim)
   rod([5.63,5.65,z],[5.63,6.42,z],.067,ivory)
  }
  for(const y of [6.08,6.42])rod([5.63,y,rampZ-2.21],[5.63,y,rampZ+2.21],.07,ivory)
  for(const z of [-9,-4,1,6]){
   box(0,5.1,z,7.54,.06,3.72,0x556575)
   for(const k of [-1,1]){
    box(0,5.162,z+1.73*k,7.46,.022,.13,0xffb135)
    box(3.63*k,5.164,z,.12,.02,3.43,0xffb135)
    for(const m of [-1,1])box(3.37*k,5.16,z+1.4*m,.21,.125,.28,ivory)
   }
   for(let i=-3;i<4;i++)box(i*.84,5.16,z,.037,.008,3.3,iron)
  }
  for(const k of [-1,1]){
   box(k*5.42,5.11,.27,.12,.042,22.3,ivory)
   for(let i=0;i<18;i++)box(k*5.05,5.11,i*1.24-10.23,.22,.032,.58,0xe49c32)
  }
 }else for(let i=-1;i<=1;i++)for(let j=0;j<3;j++)for(let k=0;k<(i===1&&j===0?1:2);k++){
  const x=i*3.27,y=5.1+k*2.79,z=4.12-7.44*j,c=[0x2b7b86,0xca5128,0xb73623,0xe5992b,0x377e9d][(3+i+j*3+k)%5]
  box(x,y,z,3.12,2.74,7.26,c)
  for(let n=0;n<11;n++)box(x,y+.15,z+n*.61-3.07,3.19,2.46,.13,c,.66)
  for(let n of [-1,1])box(x+1.48*n,y,z,.08,2.74,7.32,iron)
 }
 nameplate(2.73,21.07,.73)
 ensign(-4.2,5,20.2)
 return boat
}

// Hull centreline is local -Z. Stitched, cambered sailcloth catches the wind.
function vessel(day,kind){
 const boat=shapes(day),{box,rod,face,pillar}=boat
 if(kind===3){
  pillar(0,-.6,0,1.44,1.58,1.02,red,12)
  pillar(0,.42,0,1.23,.44,1.9,red,12)
  pillar(0,1.13,0,1,.75,.43,ivory,12)
  pillar(0,2.32,0,.45,.45,.28,navy,8)
  pillar(0,2.60,0,.26,.26,.61,0xff360c,8,-7)
  return boat
 }
 if(kind===4)return sport(boat,day)
 if(kind===5)return freighter(boat,day)
 const {molded,seat,helm,circle,ensign,nameplate,chrome}=fittings(boat,day)
 const motor=kind===2
 const accent=[0xe34b28,0x0787a2,0xe8a226][kind]
 const section=[[-9.6,.13,2.47],[-8,1.31,2.22],[-5,2.15,1.99],[-.5,2.6,1.78],[4.7,2.43,1.72],[7.4,2.09,1.7]]
 for(let i=1;i<section.length;i++){
  const [z,w,h]=section[i-1],[Z,W,H]=section[i]
  face([-w,h,z],[w,h,z],[W,H,Z],[-W,H,Z],motor?ivory:0xcba578)
  for(const j of [-1,1]){
   face([w*j,h,z],[W*j,H,Z],[W*j*.82,.04,Z],[w*j*.82,.04,z],motor?navy:ivory,j<0?.81:1.2)
   face([w*j*.82,.04,z],[W*j*.82,.04,Z],[W*j*.66,-1.66,Z],[w*j*.66,-1.66,z],0x224465)
   face([w*j*.99,h-.21,z],[W*j*.99,H-.21,Z],[W*j*.96,H-.51,Z],[w*j*.96,h-.51,z],accent)
   rod([w*j,h,z],[w*j,h+.74,z],.059,ivory)
   rod([w*j,h+.74,z],[W*j,H+.74,Z],.058,chrome)
   rod([w*j,h+.39,z],[W*j,H+.39,Z],.029,chrome)
   rod([w*j,h+.055,z],[W*j,H+.055,Z],.075,0xb48251)
   const a=mix(w,W,.5)*j,g=mix(h,H,.5),q=mix(z,Z,.5)
   rod([a,g,q],[a,g+.74,q],.039,chrome)
  }
 }
 box(0,-.68,7.31,4.08,2.37,.23,motor?navy:ivory)
 box(0,.61,7.77,3.92,.19,.94,navy)
 for(let j=-9;j<=9;j++)box(j*.19,.8,7.8,.179,.051,.82,0xb98250)
 molded(0,1.19,7.47,2.56,.48,.13,.06,navy)
 nameplate(1.28,7.55,.27)
 for(let s of [-1,1]){
  rod([s*2.09,1.7,7.4],[s*2.09,2.43,7.4],.047,chrome)
  rod([s*2.09,2.43,7.4],[s*.53,2.43,7.4],.047,chrome)
  circle(1.56*s,2.12,7.47,.328,.074,[ivory,red])
  box(s*1.6,1.03,7.457,.52,.115,.06,0xff3814,-1.82)
 }
 ensign(-2.02,2.41,7.37)
 for(let i=-9;i<=9;i++)box(i*.2,1.77,5.55,.186,.03,3.46,0xb1764c)
 helm(.41,1.8,4.23)
 seat(.4,1.8,5.49,1.1)
 seat(-.95,1.8,5.49,1.05)
 box(0,1.82,.04,3.86,.74,7.76,ivory)
 box(0,2.54,.36,3.61,motor?1.97:.71,6.3,0x0b3e56,1.48)
 box(0,motor?4.5:3.22,.36,3.92,.2,6.97,ivory)
 for(let s of [-1,1]){
  for(let i=0;i<4;i++)box(s*1.8,2.56,2.96-1.86*i,.13,motor?2:.7,.14,ivory)
  box(s*2.15,2.04,-1.25,.24,.25,.51,s>0?0x1cf5b3:0xff260d,day?-1.4:-7)
 }
 if(motor){
  box(0,4.7,.5,2.76,.86,2.86,ivory)
  for(let s of [-1,1])rod([1.4*s,4.77,.91],[1.4*s,6.26,2.1],.14,ivory)
  box(0,6.23,1.94,3.56,.23,3.12,0x156280)
  box(0,6.45,1.94,.09,2.07,.12,navy)
  box(0,8.47,1.94,.34,.3,.3,0xffd483,day?-1.3:-5)
  for(let s of [-1,1]){
   rod([s*1.51,5.59,-.92],[s*1.51,5.59,2.81],.05,chrome)
   rod([s*1.51,4.64,2.81],[s*1.51,5.59,2.81],.051,chrome)
  }
  molded(0,4.71,-.55,2.84,.93,1.87,.28,0x12384a)
  pillar(0,6.54,1.22,.37,.31,.45,ivory)
  box(0,7.02,1.22,2.28,.19,.28,ivory)
 }else{
  pillar(0,1.78,-2,.195,.093,21.16,ivory)
  for(let s of [-1,1]){
   rod([0,14,-2],[s*1.5,14,-1.5],.053,chrome)
   rod([s*1.5,14,-1.5],[s*2.11,2.12,4.89],.025,ivory)
   rod([s*1.5,14,-1.5],[0,22.74,-2],.024,ivory)
  }
  box(0,22.96,-2,.36,.34,.36,0xffd488,day?-1.3:-6)
  for(let s of [-1,1])rod([0,22,-2],[s*2.4,1.91,2],.038,iron)
  rod([0,22.8,-2],[0,2.24,-9.46],.044,iron)
  rod([0,4.06,-2],[2.35,4.06,6.1],.13,ivory)
  for(let jib=0;jib<2;jib++){
   const point=(u,v)=>{
    const z=jib?mix(-9.16+6.94*v,-2.42,u):mix(-1.94,6.05-7.35*v,u)
    const x=(jib?0:u*2.32)*(1-v)+sin(u*PI)*(1-v)*1.68
    return [x,jib?3.13+v*16.3:4.2+v*17.94,z]
   }
   for(let i=0;i<6;i++)for(let j=0;j<16;j++){
    const u=i/6,v=j/16,b=(i+1)/6,k=(j+1)/16
    const col=j>=13||j===10||j===4&&jib||j===1&&!jib?accent:0xfff6d8
    face(point(u,v),point(b,v),point(b,k),point(u,k),col,.67+.51*(i/5))
   }
  }
 }
 return boat
}
// Foam sheets follow the same spectrum as the ocean. The front contact
// patch darkens the waterline and the trailing V frays into turbulent spray.
function spray(scene,day,count,seaUniforms){
 const geometry=new T.PlaneGeometry(31,56,14,38).rotateX(-PI/2).translate(0,0,16)
 const moving=new T.InstancedBufferAttribute(new Float32Array(count),1)
 geometry.setAttribute('throttle',moving)
 geometry.setAttribute('rudder',new T.InstancedBufferAttribute(new Float32Array(count),1))
 const mat=new T.ShaderMaterial({
  uniforms:{clock:seaUniforms.clock,ripples:seaUniforms.ripples},
  transparent:true,depthWrite:false,
  vertexShader:`
   uniform float clock;
   attribute float throttle,rudder;
   varying float speed;
   varying vec2 local;
   varying vec3 world;
   void wave(vec2 p,vec2 k,float h,float freq,inout vec3 delta,inout vec3 crest){
    delta.y+=h*sin(dot(p,k)+clock*freq);
   }
   void main(){
    speed=throttle;
    local=position.xz;
    vec3 p=position;
    float trail=max(0.,p.z-5.);
    p.x+=rudder*trail*trail*.016;
    world=(instanceMatrix*vec4(p,1.)).xyz;
    vec2 xz=world.xz; vec3 delta=vec3(0.),swell=vec3(0.);
    ${swellGLSL}
    float d=distance(xz,cameraPosition.xz);
    world.y+=delta.y*(1.-smoothstep(57.,290.,d))+.11;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
  fragmentShader:`
   varying float speed;
   varying vec2 local;
   varying vec3 world;
   uniform sampler2D ripples;
   uniform float clock;
   void main(){
    float d=distance(world,cameraPosition);
    float bow=local.y+8.;
    vec4 layer=texture2D(ripples,world.xz*.057+vec2(.03,-.05)*clock);
    vec4 foam=texture2D(ripples,(world.xz+layer.rg)*.203-vec2(.016,.04)*clock);
    float grain=.71*layer.r+.29*foam.r;
    vec2 hull=local/vec2(4.94,11.48);
    float ao=1.-smoothstep(.1,1.,length(hull)+.21*(grain-.5));
    float v=abs(local.x)+(1.28+.041*bow)*(grain-.5)+.43*(foam.g-.5);
    float flank=abs(v-.9-.246*bow);
    float ripple=1.-smoothstep(.12,.64+max(0.,bow)*.046,flank);
    vec4 jets=texture2D(ripples,local*vec2(.157,.063)+vec2(.04,-.32)*clock);
    float distJet=abs(abs(local.x+.72*(jets.r-.5))-1.22);
    float prop=(1.-smoothstep(.27,.81+.082*max(0.,bow-14.),distJet))*smoothstep(13.5,16.5,bow);
    float churn=(1.-smoothstep(.4,2.4+.088*bow,v))*smoothstep(14.,18.,bow);
    churn=churn*.67+prop*(.61+.43*jets.r+.39*jets.b);
    float chine=(1.-smoothstep(.31,.88+foam.a,abs(v-1.83-.09*(bow-5.))))*smoothstep(3.,7.,bow)*(1.-smoothstep(9.,17.,bow));
    float wake=(ripple+.72*churn+.56*chine)*smoothstep(-.6,5.,bow)*(1.-smoothstep(9.,50.,bow))*speed;
    float fizzle=.54*grain+.68*foam.b+.56*layer.b+.62*foam.a;
    float coverage=min(.94,wake*(.12+fizzle))*(.61+.39*smoothstep(.24,.84,fizzle));
    coverage*=1.-smoothstep(44.,51.,bow);
    vec3 pale=${day?'vec3(.81,.949,.91)':'vec3(.076,.226,.326)'};
    float alpha=min(.95,.52*ao+.86*coverage);
    vec3 color=mix(vec3(.003,.014,.018),pale,coverage);
    gl_FragColor=vec4(color,alpha*(1.-smoothstep(245.,645.,d)));
   }`
 })
 const m=new T.InstancedMesh(geometry,mat,count)
 m.frustumCulled=false;m.userData.noReflection=true
 scene.add(m);return m
}
// The stern lays down a ribbon in world space. Each section keeps its
// original wheel angle and speed. Old foam can linger through a turn,
// engine stop, or disembarkation without rotating with the hull.
function trail(scene,day,seaUniforms){
 const rows=118,columns=8,history=[],mesh=new T.BufferGeometry(),idx=[]
 const pos=new T.BufferAttribute(new Float32Array(rows*(columns+1)*3),3).setUsage(T.DynamicDrawUsage)
 const wash=new T.BufferAttribute(new Float32Array(rows*(columns+1)*2),2).setUsage(T.DynamicDrawUsage)
 for(let i=0;i<rows-1;i++)for(let j=0;j<columns;j++){
  const k=i*(columns+1)+j
  idx.push(k,k+1,k+columns+1,k+columns+1,k+1,k+columns+2)
 }
 mesh.setAttribute('position',pos);mesh.setAttribute('wake',wash);mesh.setIndex(idx)
 const foam=new T.Mesh(mesh,new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  uniforms:{clock:seaUniforms.clock,ripples:seaUniforms.ripples},
  vertexShader:`
   uniform float clock;
   attribute vec2 wake;
   varying vec2 water,stress;
   void wave(vec2 p,vec2 k,float h,float freq,inout vec3 delta,inout vec3 crest){
    delta.y+=h*sin(dot(p,k)+clock*freq);
   }
   void main(){
    vec2 xz=position.xz;vec3 delta=vec3(0.),swell=vec3(0.);
    ${swellGLSL}
    float d=distance(xz,cameraPosition.xz);
    vec3 p=position;
    p.y+=delta.y*(1.-smoothstep(57.,290.,d))+.098;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    stress=wake;water=xz;
   }`,
  fragmentShader:`
   uniform sampler2D ripples;
   uniform float clock;
   varying vec2 water,stress;
   void main(){
    vec4 noise=texture2D(ripples,water*.032+clock*vec2(.009,-.006));
    vec4 net=texture2D(ripples,water*.131+noise.xy*.39-clock*vec2(.018,.013));
    float u=abs(stress.x+.47*(noise.x-.5)+.25*(net.g-.5));
    float sheets=.89*(1.-smoothstep(.048,.25,abs(u-.65)))+.62*(1.-smoothstep(.14,.71,u));
    float lace=.44*noise.a+.72*net.a+.38*net.b+.24*noise.g;
    float a=stress.y*sheets*(.18+smoothstep(.12,.86,lace))*(1.-smoothstep(.72,1.,abs(stress.x)));
    gl_FragColor=vec4(${day?'vec3(.85,.98,.95)':'vec3(.13,.4,.51)'},a);
   }`
 }))
 foam.frustumCulled=false;foam.userData.noReflection=true;foam.material.forceSinglePass=true
 scene.add(foam)
 let previous=null
 return (t,b)=>{
  if(b&&b.speed>1.6){
   const size=b.scale*(b.kind===5?2.56:b.kind===4?.83:1),u=sin(b.yaw),v=cos(b.yaw)
   const x=b.x+u*size*7.4,z=b.z+v*size*7.4
   if(b!==previous||history.length&&(t-history[0].t>.48||hypot(history[0].x-x,history[0].z-z)>31))history.length=0
   const last=history[0]
   if(!last||t-last.t>=.045&&hypot(last.x-x,last.z-z)>.42){
    history.unshift({x,z,t,size,u,v,w:min(1,b.speed/16)})
    if(history.length>rows)history.pop()
   }
   previous=b
  }
  while(history.length&&t-history[history.length-1].t>5.2)history.pop()
  foam.visible=history.length>1
  if(!foam.visible)return
  let n=0
  for(const section of history){
   const {u,v,x,z,size,w}=section,age=t-section.t
   const width=size*3.28+age*(1.85+1.34*w)
   const strength=w*min(1,age*4)*max(0,1-age/5.2)**1.34*.89
   for(let k=0;k<=columns;k++){
    const f=k*2/columns-1
    pos.setXYZ(n,x+v*f*width,sea,z-u*f*width)
    wash.setXY(n++,f,strength)
   }
  }
  mesh.setDrawRange(0,(history.length-1)*6*columns)
  pos.needsUpdate=wash.needsUpdate=true
 }
}
// A bounded pool of droplets thrown off the chines and twin propellers.
// Every particle remembers its launch point, then falls under gravity.
function mist(scene,day){
 const count=940,g=new T.BufferGeometry()
 const position=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const velocity=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const launch=new T.BufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',position);g.setAttribute('velocity',velocity);g.setAttribute('launch',launch)
 const clock={value:0}
 const cloud=new T.Points(g,new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{clock},
  vertexShader:`
   attribute vec3 velocity;
   attribute vec4 launch;
   uniform float clock;
   varying float alpha;
   void main(){
    float age=clock-launch.x,phase=age/max(.001,launch.y);
    vec3 p=position+age*velocity;
    p.y-=4.91*age*age;
    vec4 view=viewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*view;
    alpha=launch.w*(1.-smoothstep(.34,1.,phase))*smoothstep(-4.4,-3.94,p.y);
    gl_PointSize=clamp(750.*launch.z*(1.+.42*phase)/max(.16,-view.z),1.3,58.);
    if(alpha<=.001||phase>=1.)gl_Position=vec4(2.,2.,2.,1.);
   }`,
  fragmentShader:`
   varying float alpha;
   void main(){
    float d=length(gl_PointCoord-.5);
    gl_FragColor=vec4(${day?'vec3(.90,.98,1.)':'vec3(.21,.57,.68)'},alpha*(1.-smoothstep(.09,.49,d)));
   }`
 }))
 cloud.frustumCulled=false;cloud.userData.noReflection=true;scene.add(cloud)
 let cursor=0,old=-5,latest=-5,budget=0,seed=17021
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 return (t,b)=>{
  const dt=max(0,min(.11,t-old));old=t;clock.value=t
  const v=b?abs(b.speed):0
  if(b&&v>2.9&&dt){
   const r=min(1,(v-2.9)/(b.top*.64)),small=b.kind===4,big=b.kind===5
   const scale=b.scale*(big?2.6:small?.86:1)
   const u=sin(b.yaw),c=cos(b.yaw),f=b.speed>0?1:-1
   const surge=1+.2*sin(t*5.8)+.18*cos(t*8.4)
   budget+=dt*r*(small?1630:1170)
   while(budget>=1){
    budget--
    const i=cursor++%count,side=rand()<.5?1:-1,prop=rand()<.36
    const age=dt*rand(),jet=(prop?1:2.2)*scale,beam=side*(jet+rand()*.27)
    const offset=scale*(prop?7.82+rand()*.7:(rand()*4.8-3.2)*f)
    const reach=offset+age*b.speed
    const x=b.x+c*beam+u*reach,z=b.z-u*beam+c*reach
    const lift=(prop?2.45:4.5)*(.42+.72*rand())*r*surge
    const across=side*(prop?2.8:6.9)*r*(.42+.67*rand())
    const back=prop?2.8+5*r:-v*(.22+.56*rand())
    const y=b.floatY+.13+rand()*.27
    position.setXYZ(i,x,y,z)
    velocity.setXYZ(i,c*across+u*back*f,lift,c*back*f-u*across)
    const fine=rand()<.77
    launch.setXYZW(i,t-age,.25+.31*rand(),(fine?.021+.081*rand():.23+.49*rand())*min(scale,1.69),r*(fine?.74:.20))
   }
   latest=t;position.needsUpdate=velocity.needsUpdate=launch.needsUpdate=true
  }
  cloud.visible=t-latest<.61
 }
}
function fleet(scene,day,seaUniforms){
 const plume=mist(scene,day),ribbon=trail(scene,day,seaUniforms)
 const types=[0,1,2,3,4,5].map(i=>vessel(day,i).finish(scene,116))
 types.push(freighter(shapes(day),day,true).finish(scene,1))
 const wakes=spray(scene,day,128,seaUniforms),frame=new T.Object3D()
 const throttle=wakes.geometry.getAttribute('throttle')
 const rudder=wakes.geometry.getAttribute('rudder')
 return (t,cam,s)=>{
  for(const m of types)m.count=0
  wakes.count=0
  for(const b of [...(s?.boats||[]),...markers]){
   const {kind,x,z,speed,scale,yaw}=b
   const dist=hypot(x-cam.position.x,z-cam.position.z)
   if(dist>2060)continue
   const mesh=types[b.atlas?6:kind],time=t%12000,ratio=Math.min(1,Math.abs(speed)/(b.top||1))
   const big=kind===5,small=kind===4,active=s?.mode==='boat'&&s.vehicle===b
   const len=(big?15:small?4.36:6)*scale
   // The bow, stern and gunwales sample the displaced ocean under
   // the hull. Low-pass filtering keeps a fast crossing from vibrating.
   let lift=waterline(x,z,time,cam),pitch=0,roll=0
   if(dist<300&&kind!==3){
    const U=len*sin(yaw),V=len*cos(yaw)
    const fore=waterline(x-U,z-V,time,cam),aft=waterline(x+U,z+V,time,cam)
    const star=waterline(x+V*.43,z-U*.43,time,cam),port=waterline(x-V*.43,z+U*.43,time,cam)
    lift=.44*lift+.14*(fore+aft+star+port)
    pitch=(fore-aft)/(2*len)
    roll=(star-port)/(1.09*len)
   }
   const dt=t-(b.floated??-10),smooth=dt<=0||dt>.25?1:1-Math.exp(-dt*(big?3.4:small?8.4:6.8))
   const plane=active?b.trim:ratio*(big?.008:small?.081:.035)
   const heel=active?b.heel:kind<2?.066*sin(yaw+1.9)*ratio:0
   const ride=sea+.069+lift*(big?.65:kind===3?1:.93)+ratio*(small?.165:.07)
   const trim=pitch+plane+.004*sin(t*1.4+yaw)
   const rollGoal=roll+heel+(big?.007:.018)*sin(t*.83+yaw*2)
   b.floatY=mix(b.floatY??ride,ride,smooth)
   b.floatPitch=mix(b.floatPitch??trim,trim,smooth)
   b.floatRoll=mix(b.floatRoll??rollGoal,rollGoal,smooth)
   if(b.docked){b.floatY=sea;b.floatPitch=b.floatRoll=0}
   b.floated=t
   frame.position.set(x,b.floatY,z)
   frame.scale.setScalar(scale)
   frame.rotation.set(b.floatPitch,yaw,b.floatRoll,'YXZ')
   frame.updateMatrix();mesh.setMatrixAt(mesh.count++,frame.matrix)
   if(dist<676){
    frame.position.y=sea
    frame.rotation.set(0,yaw+(speed<0?PI:0),0)
    const size=scale*(big?2.44:small?.79:1)
    frame.scale.set(size,1,size)
    if(kind===3)frame.scale.set(scale*.73,1,scale*.32)
    throttle.setX(wakes.count,min(1.58,abs(speed)*.163)*(.78+ratio*.33))
    rudder.setX(wakes.count,active?b.helmRate*ratio*.51:0)
    frame.updateMatrix();wakes.setMatrixAt(wakes.count++,frame.matrix)
   }
  }
  const helm=s?.mode==='boat'?s.vehicle:null
  plume(t,helm);ribbon(t,helm)
  throttle.needsUpdate=rudder.needsUpdate=true
  for(const m of [...types,wakes]){
   m.visible=m.count>0
   if(m.visible)m.instanceMatrix.needsUpdate=true
  }
 }
}
// A flock circles the sea breeze. Body, inner and outer wings share one
// dynamic vertex buffer. When gliding, the elbows stay above the wingtips.
