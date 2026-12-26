// Freight terminal. Batch the latticework, fittings, deck hardware and
// paint into rigid assemblies so only a few transforms change per frame.
import * as T from './three.js'
import {terminals,rampZ} from './freightRoad.js'
import {truckPose} from './trucks.js'
const {PI,cos,sin,min,max,abs}=Math,TAU=PI*2
const steel=0x31404b,dark=0x1b252e,iron=0x53616a,white=0xfff6de,
 gold=0xffb321,rust=0xa8441b,red=0xe54423,cream=0xd8d1bd,glass=0x274956
function canvas(w,h){
 const el=document.createElement('canvas')
 el.width=w;el.height=h
 return el.getContext('2d')
}
function texture(g){
 const t=new T.CanvasTexture(g.canvas);t.colorSpace=T.SRGBColorSpace
 return t
}
function random(seed=612){
 return ()=>{seed=seed*16807%2147483647;return seed/2147483647}
}
function panels(){
 const g=canvas(1024,1024),r=random()
 g.fillStyle='#fff';g.fillRect(0,0,1024,1024)
 g.fillStyle='#142f39';g.fillRect(0,0,1024,256)
 g.fillStyle='#ffc126';g.fillRect(0,0,27,256)
 g.fillRect(999,0,25,256)
 g.fillStyle='#efffe8';g.textAlign='center'
 g.font='900 195px sans-serif';g.fillText('Z E N I X',512,196,862)
 for(let i=0;i<16000;i++){
  g.fillStyle=r()<.5?'#12141329':'#a9875a25'
  g.fillRect(r()*1024,r()*652,1+r()*5,1+r()*7)
 }
 for(let i=0;i<31;i++){
  const x=7+i*32.7
  g.fillStyle='rgba(39,34,27,.26)';g.fillRect(x,277,13,340)
  g.fillStyle='rgba(22,21,20,.22)';g.fillRect(x,277,4,340)
  g.fillStyle='#fff';g.fillRect(x+14,277,4,340)
  g.fillStyle='rgba(56,27,12,.16)'
  for(let j=0;j<6;j++)g.fillRect(x+r()*19,264,1+r()*4,r()*61)
 }
 g.fillStyle='#b8b4a8';g.fillRect(30,311,130,13)
 g.fillStyle='#fff';g.font='bold 86px sans-serif';g.fillText('ZENIX',513,483)
 g.fillStyle='#383f43';g.font='bold 22px monospace';g.fillText('ZNCU 8192',908,363)
 g.fillRect(0,664,1024,120)
 g.fillStyle='#ffc329'
 for(let i=-1;i<13;i++){
  g.beginPath();g.moveTo(i*92,664);g.lineTo(i*92+48,664);g.lineTo(i*92+118,784);g.lineTo(i*92+70,784);g.fill()
 }
 const sky=g.createLinearGradient(0,800,0,955)
 sky.addColorStop(0,'#1a3445');sky.addColorStop(.52,'#6296a4');sky.addColorStop(.54,'#355965');sky.addColorStop(1,'#13242e')
 g.fillStyle=sky;g.fillRect(0,800,1024,155)
 return texture(g)
}
function paintDeck(cranes,port){
 const g=canvas(1472,1232),r=random(589+port.id)
 g.fillStyle='#8b8880';g.fillRect(0,0,1472,1232)
 for(let z=0;z<13;z++)for(let x=0;x<13;x++){
  const k=123+r()*16
  g.fillStyle='rgb('+k+','+(k-.5)+','+(k-4)+')'
  g.fillRect(x*116,z*98,115,97)
  g.fillStyle='#c2b7a055';g.fillRect(x*116,z*98,115,1)
 }
 g.save();g.scale(16,16);g.translate(-1240,-328)
 // Work lanes and cleanly numbered transfer zones.
 g.fillStyle='#4b5251';g.fillRect(1241,331,90,10);g.fillRect(1241,392,90,10)
 g.fillStyle=port.id?'#20615e':'#283f4e'
 g.fillRect(1248,331.8,31.97,8.2);g.fillRect(1292,331.8,31.97,8.2)
 g.fillStyle=port.id?'#61eed4':'#ffc258'
 for(const x of [1248,1292])g.fillRect(x,331.8,.55,8.2)
 g.fillStyle='#fffee7';g.textAlign='center'
 for(const [i,c] of cranes.entries()){
  g.font='900 3.1px sans-serif';g.fillText(port.name.toUpperCase(),c.x,335.86,28)
  g.font='bold 1.54px sans-serif';g.fillText('Z E N I X   /   C R A N E   0'+(1+i+port.id*2),c.x,338.39,24)
  for(const p of c.slots){
   const x=p.x-3.47,z=p.z-port.dx-1.62
   g.fillStyle='#373e3c29';g.fillRect(x,z,6.94,3.24)
   g.strokeStyle='#e1b84e';g.lineWidth=.095;g.strokeRect(x,z,6.94,3.24)
   g.fillStyle='#f4f0cf'
   for(const n of [0,1])for(const m of [0,1])g.fillRect(x+n*6.23,z+3.15*m,.71,.1)
  }
  g.fillStyle='#fffee7'
 }
 for(const x of [1241,1284,1288,1331]){g.fillStyle='#e6d391';g.fillRect(x,341,.16,51)}
 g.fillStyle='#fff4ca'
 for(let z=342;z<390;z+=4)g.fillRect(1285.9,z,.12,2)
 for(let i=0;i<24;i++){
  g.lineWidth=.06+r()*.1;g.strokeStyle='rgba(19,20,19,.13)'
  g.beginPath();g.arc(1246+r()*81,337+r()*59,3+r()*10,r()*3,3.4+r()*2);g.stroke()
 }
 // Port-side approach curves around the stack ends to the truck ramp.
 const z=367+rampZ
 g.fillStyle='#3e4b4b';g.fillRect(1327.94,z-2.53,3.71,389.5-z+2.53)
 g.fillStyle='#fff7dc'
 for(let v=z+5;v<385;v+=7.45){
  g.beginPath();g.moveTo(1329.78,v-1.5);g.lineTo(1330.94,v-.22);g.lineTo(1330.94,v+.35)
  g.lineTo(1329.78,v-.72);g.lineTo(1328.63,v+.35);g.lineTo(1328.63,v-.22);g.fill()
 }
 g.fillStyle='#ffb726';g.fillRect(1319.25,z-2.42,12.74,4.84)
 g.fillStyle='#1d444c';g.fillRect(1319.46,z-2.16,12.52,4.32)
 g.fillStyle='#fffee4';g.font='900 1.79px sans-serif';g.fillText('RAMP',1323.65,z+.64,6.3)
 for(const x of [1327.68,1328.86]){
  g.strokeStyle='#ffca44';g.lineWidth=.3
  g.beginPath();g.moveTo(x-.63,z-.92);g.lineTo(x+.26,z);g.lineTo(x-.63,z+.92);g.stroke()
 }
 g.restore()
 for(let i=0;i<57000;i++){
  g.fillStyle=r()>.53?'rgba(20,18,18,.092)':'rgba(245,237,219,.078)'
  g.fillRect(r()*1472,r()*1232,1+r()**3*8,1+r()**3*6)
 }
 return texture(g)
}
function paint(day,map){
 const mat=new T.MeshBasicMaterial({map,side:T.DoubleSide,vertexColors:true})
 // Two inexpensive projected shadow casters. In addition to the lower
 // deck, the top of each stack receives the moving spreader silhouette.
 mat.userData.casters=[new T.Vector4(),new T.Vector4()]
 mat.customProgramCacheKey=()=>'crane-steel-'+day
 mat.onBeforeCompile=shader=>{
  shader.uniforms.castBox={value:mat.userData.casters}
  shader.vertexShader='varying vec3 vLocalSteel,vSteel,vWall;\n'+shader.vertexShader.replace('#include <color_vertex>',`
   #include <color_vertex>
   mat4 frame=modelMatrix;
   #ifdef USE_INSTANCING
    frame*=instanceMatrix;
   #endif
   vLocalSteel=position;
   vSteel=(frame*vec4(position,1.)).xyz;
   vec3 N=normalize(mat3(frame)*normal+vec3(1e-6));
   vWall=N;
   float sun=max(0.,dot(N,normalize(vec3(.19,.62,-1.))));
   float sky=clamp(.64+.36*N.y,0.,1.);
   vColor.rgb*=${day?'vec3(.68,.73,.79)*sky+vec3(1.04,.96,.79)*sun':'vec3(.28,.39,.61)*sky+vec3(.48,.52,.66)*sun'};
  `)
  shader.fragmentShader=`
   varying vec3 vLocalSteel,vSteel,vWall;
   uniform vec4 castBox[2];
   float speck(vec3 p){
    p=fract(p*vec3(.1031,.1157,.0973));
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
   }
  `+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 P=vLocalSteel;
   float wear=speck(floor(P*vec3(22.,6.,22.)));
   float grit=speck(floor(P*57.))+wear-1.;
   float lod=1.-smoothstep(22.,87.,length(cameraPosition-vSteel));
   vec3 halfVector=normalize(normalize(vec3(.19,.62,-1.))+normalize(cameraPosition-vSteel));
   float reflected=pow(max(dot(vWall,halfVector),0.),19.);
   diffuseColor.rgb*=1.+grit*.145*lod;
   diffuseColor.rgb+=${day?'.126':'.05'}*reflected*(.86+grit*.53);
   #ifdef USE_INSTANCING
    vec2 uv=abs(P.xz);
    float edge=min(3.14-uv.x,1.25-uv.y);
    float crack=step(.86,wear)*step(edge,.13)*step(.0,edge);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.08,.037),crack*.52*lod);
    diffuseColor.rgb*=.71+.29*smoothstep(.02,.59,P.y);
    for(int i=0;i<2;i++){
     vec4 shadow=castBox[i];
     float h=shadow.y-vSteel.y;
     vec2 p=abs(vSteel.xz-shadow.xz+vec2(.193,-1.18)*h)-vec2(3.13,1.26);
     float blur=.075+.064*max(h,0.);
     float mask=(1.-smoothstep(-blur,blur,max(p.x,p.y)))*smoothstep(-.1,.13,h);
     diffuseColor.rgb*=1.-mask*shadow.w;
    }
   #endif
  `)
 }
 return mat
}
const label=[4,4,1020,252],corr=[4,262,1020,632],hazard=[4,667,1020,781],windowUV=[4,802,1020,953]
function parts(mat){
 const points=[],rgb=[],uv=[],ix=[],tint=new T.Color()
 function face(a,b,c,d,col,k=1,rect){
  const n=points.length/3
  points.push(...a,...b,...c,...d)
  tint.set(col).multiplyScalar(k)
  for(let i=0;i<4;i++)rgb.push(tint.r,tint.g,tint.b)
  if(rect){
   const [x,y,X,Y]=rect.map(v=>v/1024)
   uv.push(x,1-Y,X,1-Y,X,1-y,x,1-y)
  }else for(let i=0;i<4;i++)uv.push(.55,.03)
  ix.push(n,n+1,n+2,n,n+2,n+3)
 }
 function box(x,y,z,w,h,d,col,k=1,rect){
  const X=x+w/2,L=x-w/2,F=z-d/2,B=z+d/2,H=y+h
  const a=[L,y,B],b=[X,y,B],c=[X,y,F],e=[L,y,F],A=[L,H,B],D=[X,H,B],C=[X,H,F],E=[L,H,F]
  face(a,b,D,A,col,k,rect);face(c,e,E,C,col,k,rect)
  face(b,c,C,D,col,k*.93);face(e,a,A,E,col,k*.93)
  face(A,D,C,E,col,k);face(a,e,c,b,col,k*.66)
 }
 function rod(a,b,r,c,k=1,n=5){
  const v=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize()
  const u=new T.Vector3().crossVectors(v,abs(v.y)>.98?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize()
  const w=new T.Vector3().crossVectors(v,u)
  function p(a,j){
   const ca=r*cos(j*TAU/n),sa=r*sin(j*TAU/n)
   return a.map((x,i)=>x+u.getComponent(i)*ca+w.getComponent(i)*sa)
  }
  for(let j=0;j<n;j++)face(p(a,j),p(a,j+1),p(b,j+1),p(b,j),c,k)
 }
 function done(parent,count=0){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals()
  const mesh=count?new T.InstancedMesh(g,mat,count):new T.Mesh(g,mat)
  if(count)mesh.frustumCulled=false
  parent.add(mesh);return mesh
 }
 return {face,box,rod,done}
}
function fixedPort(parent,mat,port){
 const {box,rod,done}=parts(mat)
 box(1286,-5.2,366.5,91,5.11,76,0x68615a)
 box(1286,-.34,366.5,92,1.27,77,0xab9e87)
 // A recessed upper band closes the four sides beneath the deck paint.
 for(const a of [-1,1]){
  box(1286,.915,366.5+a*38.45,92,.085,.1,steel)
  box(1286+a*45.95,.915,366.5,.1,.085,77,steel)
 }
 box(1286,-4.8,366.5,91.3,2,76.2,0x393934)
 for(const i of [-1,1]){
  const z=366.5+i*38.12
  for(let j=0;j<16;j++){
   const x=1242+j*5.86
   box(x,-4.3,z,1.08,4.89,.64,steel)
   box(x,-4.1,z,.59,4.49,.73,dark)
   box(x,1,z-i*1.12,.88,.16,.8,iron)
   box(x,1.16,z-i*1.12,.4,.52,.4,gold)
   box(x,1.68,z-i*1.12,.73,.17,.61,gold)
   if(j%3===1){
    for(const m of [-1,1])box(x+1.4+m*.37,-3.8,z,.09,5.35,.13,gold)
    for(let k=0;k<12;k++)box(x+1.4,-3.72+k*.46,z,.81,.083,.11,gold)
   }
  }
  box(1286,-2.74,z,11,2.64,.74,white,1.77,label)
  const x=1286+45.63*i
  for(let j=0;j<13;j++){
   const a=330+6.06*j
   box(x,-4.4,a,.58,5.17,1.02,steel)
   box(x,-4.1,a,.71,4.43,.64,dark)
   // Keep both the causeway mouth and the roll-on ramp flush.
   if(i<0&&abs(a-389.5)<10.5||i>0&&abs(a-367-rampZ)<5.48)continue
   box(x-i*.38,1.01,a,.5,.13,5.85,j%2?steel:gold)
  }
  for(const q of [-1,1]){
   const x=1286+q*42,z=366.5+i*33
   box(x,1,z,1.2,1.1,1.2,cream)
   rod([x,2,z],[x,13.45,z],.15,iron)
   box(x,12.88,z,3.1,.19,.45,dark)
   for(const s of [-1,0,1]){
    box(x+s,13,z,.91,.62,.36,steel)
    box(x+s,13.09,z-i*.2,.73,.46,.06,white,4.4)
   }
  }
 }
 // Narrow central inspection kiosks and a service lane.
 for(const z of [334]){
  box(1286,1,z,4,3.2,4,cream)
  box(1286,1.25,z,4.1,.37,4.1,port.id?0x14aa97:red)
  box(1286,2.36,z,4.12,1.28,4.12,white,1,windowUV)
  box(1286,4.06,z,4.68,.28,4.74,steel)
  for(let i=-1;i<=1;i+=2)for(let j=-1;j<=1;j+=2)box(1286+i*2.02,1,z+j*2.02,.14,3.1,.14,white)
  box(1286,4.34,z,1.54,.68,1.1,iron)
 }
 return done(parent)
}
function container(parent,mat){
 const {box,face,done}=parts(mat)
 box(0,.13,0,6.34,2.46,2.56,0xffffff,1.13,corr)
 for(const i of [-1,1]){
  for(const y of [.016,2.49])box(0,y,1.24*i,6.5,.2,.18,white)
  for(const k of [-1,1])box(3.16*i,0,1.23*k,.19,2.71,.21,white)
  for(const k of [-1.01,-.26,.26,1.01])box(3.22*i,.21,k,.09,2.29,.08,0xd4dad5)
 }
 // Rolled roof flutes with creases, corner castings and door seals.
 for(let i=-12;i<=12;i++){
  const x=i*.236,k=.83+.075*cos(i*3.47)
  const p=(a,y,b)=>[x+a,y,b]
  face(p(-.098,2.589,1.14),p(-.056,2.635,1.05),p(-.056,2.635,-1.05),p(-.098,2.589,-1.14),white,k*.73)
  face(p(-.056,2.635,1.05),p(.056,2.635,1.05),p(.056,2.635,-1.05),p(-.056,2.635,-1.05),white,k*1.19)
  face(p(.056,2.635,1.05),p(.098,2.589,1.14),p(.098,2.589,-1.14),p(.056,2.635,-1.05),white,k)
 }
 for(const a of [-1,1]){
  box(a*3.18,1.27,0,.15,.09,2.58,cream)
  for(const b of [-1,1]){
   box(a*3.12,2.56,b*1.2,.28,.145,.26,0xb0bac2)
   box(a*3.12,2.707,b*1.2,.154,.008,.11,dark)
   box(a*3.27,.98,b*.6,.038,.122,.34,0xc4c4bb)
  }
 }
 return done(parent,144)
}
function mechanism(parent,mat,c,i,H,port){
 const base=parts(mat),arm=parts(mat),trolley=parts(mat),hook=parts(mat),lines=parts(mat)
 const paint=port.id?(i?0x0e8c92:0x20b09d):(i?0xe4692c:0xf89416)
 const accent=port.id?(i?0xe1eee8:0xffbe2d):(i?gold:0xf3501b)
 const {x,y}=c,z=c.z-port.dx
 base.box(x,1,z,7.5,.83,7.5,0x88847b)
 base.box(x,1.83,z,7.42,.71,7.42,dark,1,hazard)
 const n=8+i,span=(y-4.2)/n
 for(const a of [-1,1])for(const b of [-1,1]){
  base.rod([x+3.09*a,2.4,z+3.09*b],[x+1.55*a,7,z+1.55*b],.31,paint)
  base.box(x+1.55*a,2.53,z+1.55*b,.38,y-4.12,.38,paint)
  for(let j=0;j<n;j++){
   const h=2.53+j*span
   base.rod([x+1.55*a,h,z+1.55*b],[x-1.55*b,h+span,z+1.55*a],.143,j%3===0?accent:paint)
  }
 }
 for(let j=0;j<n;j++){
  const h=2.53+j*span
  base.box(x,h,z,3.52,.2,3.52,j%3?paint:steel)
 }
 for(let j=0;j<2;j++)base.box(x-.39+j*.78,2.4,z+1.84,.072,y-4.1,.071,white)
 for(let j=0;j<(y-4.22)/.4;j++)base.box(x,2.65+.4*j,z+1.84,.85,.068,.074,white)
 base.box(x,y-1.84,z,4.5,.51,4.5,steel)
 base.done(parent)
 const {box,rod}=arm
 box(0,-1.31,0,4.4,.45,5.16,paint)
 // Wraparound smoked glass cab, access walk, and rear machinery.
 box(0,-.88,-1.13,3.55,.47,3.03,cream)
 box(0,-.41,-1.13,3.49,1.88,2.98,white,1.2,windowUV)
 box(0,1.46,-1.13,3.83,.27,3.36,cream)
 for(const a of [-1,1]){
  for(const k of [.35,-1.16,-2.62])box(a*1.77,-.62,k,.115,2.1,.116,steel)
  box(a*2.14,-.93,1.48,.19,.21,6.9,steel)
  for(let j=0;j<7;j++)box(a*2.16,-.88,-1.63+j*.95,.059,1.01,.061,cream)
  box(a*2.16,.09,1.24,.068,.072,5.86,cream)
 }
 box(0,-.71,2.43,3.71,2.56,3.73,paint)
 for(let j=0;j<10;j++)box(0,-.34+j*.16,4.31,2.8,.062,.11,steel)
 box(0,1.78,4,3.68,.51,13.8,steel)
 box(0,2.24,7.25,3.64,2,6.17,paint)
 for(let j=0;j<4;j++)box(0,1.13+j*.65,10.13,3.92,.61,1.34,0x9d988b)
 box(0,1.37,10.89,3.85,1.02,.17,white,1.86,label)
 const extra=i?15.6:0
 // Triangular lattice boom. Separate rails carry the reeving block.
 for(const a of [-1,1]){
  box(a*1.03,2.15,-10.24-extra*.5,.26,.25,21.98+extra,paint)
  box(a*.67,1.97,-10.22-extra*.5,.16,.19,21.96+extra,iron)
  for(let j=0;j<(i?24:14);j++){
   const z=.66-1.56*j
   rod([a*1.06,2.24,z],[0,4.15,z-.78],.12,j%3?paint:accent)
   rod([0,4.15,z-.78],[a*1.06,2.24,z-1.56],.118,paint)
   if(a===1)box(0,2.24,z,2.17,.14,.21,accent)
  }
  rod([a*1.35,2.25,1.72],[a*.52,10.42,.3],.2,paint)
  rod([a*1.16,2.27,-2.3],[a*.52,10.42,.3],.15,accent)
  for(const t of [-20.92-extra,-13.36-.37*extra,10.6])rod([a*.54,10.36,.3],[a*.97,t<0?2.4:3.79,t],.077,steel)
  for(let j=0;j<6;j++)box(1.89*a,2.71,5.57+j*.32,.09,1.1,.11,steel)
 }
 box(0,4.1,-10.27-extra*.5,.18,.23,21.91+extra,paint)
 box(0,10.33,.3,1.32,.34,.61,paint)
 box(0,10.68,.3,.27,.29,.28,red,6)
 box(0,2.16,-21.25-extra,2.42,.72,.38,white,1,hazard)
 const swivel=arm.done(parent);swivel.position.set(x,y,z)
 trolley.box(0,1.41,0,2.16,.56,1.71,steel)
 trolley.box(0,1.1,0,1.68,.35,1.25,paint)
 const rail=trolley.done(swivel)
 // The lower sheave assembly turns with the boom. A geared swivel
 // beneath it keeps the spreader aligned with the container rows.
 const lamps=parts(mat),block=parts(mat),stripe=0xffd142,railSteel=0x879698
 for(const a of [-1,1]){
  trolley.box(a*.68,1.04,0,.31,.15,1.22,iron)
  block.rod([a*.68,1.32,-.38],[a*.68,1.32,.38],.28,iron,1,12)
  for(const b of [-1,1]){
   block.box(a*.68,1.15,b*.38,.63,.45,.108,paint)
   block.rod([a*.68,1.33,b*.39],[a*.68,1.33,b*.5],.117,steel,1,12)
   // Each pair of falls is an outward feed and a return over a sheave.
   for(const k of [-1,1]){
    const px=a*.68+b*.25,pz=k*.242
    lines.rod([px,0,pz],[px,1,pz],.029,steel,1.32,6)
   }
  }
 }
 block.box(0,1.03,0,1.93,.15,.89,steel)
 block.rod([0,.83,0],[0,1.09,0],.55,iron,1,18)
 const sheave=block.done(parent),cable=lines.done(parent)
 cable.matrixAutoUpdate=false;cable.frustumCulled=false
 hook.box(0,.34,0,2.17,.43,1.81,paint)
 hook.box(0,.763,0,1.56,.061,1.48,steel)
 hook.rod([0,.817,0],[0,.917,0],.73,railSteel,1,20)
 for(const a of [-1,1]){
  // Welded twin box girders, open center, diagonal gussets,
  // silver rams, high visibility stripes, and locking corners.
  hook.box(0,.139,.803*a,5.95,.38,.28,stripe)
  hook.box(0,.504,.803*a,5.97,.092,.395,paint)
  hook.box(0,.129,.803*a,5.97,.05,.354,steel)
  hook.box(0,.186,.951*a,5.35,.31,.016,white,.82,hazard)
  hook.box(2.93*a,.102,0,.4,.35,2.56,paint)
  hook.box(2.93*a,.445,0,.53,.081,2.63,stripe)
  hook.box(1.84*a,.26,0,1.73,.16,.26,dark)
  hook.box(1.12*a,.141,0,.2,.49,1.61,paint)
  hook.box(1.82*a,.37,0,.33,.063,1.5,paint)
  hook.face([2.77*a,.53,1.05],[2.77*a,.53,-1.05],[3.11*a,.53,-1.05],[3.11*a,.53,1.05],white,1,hazard)
  for(const b of [-1,1]){
   hook.rod([.86*a,.56,.394*b],[1.8*a,.56,.394*b],.106,iron,1,9)
   hook.rod([1.79*a,.56,.394*b],[2.91*a,.56,.394*b],.062,0xc2d7dc,1.26,9)
   hook.box(2.78*a,.4,.394*b,.19,.27,.16,steel)
   hook.box(3.06*a,.013,1.155*b,.32,.59,.33,iron)
   hook.box(3.06*a,.591,1.155*b,.335,.085,.344,paint)
   lamps.box(3.06*a,.676,1.155*b,.17,.115,.168,white,2)
   hook.box(.72*a,.566,.727*b,.08,.274,.08,cream)
   hook.box(1.31*a,.598,.811*b,.26,.064,.21,steel)
   hook.rod([1.09*a,.664,.328*b],[2.71*a,.547,.85*b],.047,paint)
  }
 }
 const beam=hook.done(parent),offset=new T.Matrix4().makeTranslation(0,-H,0)
 const loadPose=new T.Matrix4()
 // Steady indicators confirm all four locks are engaged.
 const status=lamps.done(beam)
 status.material=new T.MeshBasicMaterial({color:0xffca4a})
 return (c,x,z)=>{
  status.material.color.setHex(c.held?0x56ffd6:0xffca4a)
  swivel.rotation.y=c.yaw
  rail.position.z=-c.radius
  const X=x+c.swingX,Z=z+c.swingZ,Y=c.hook
  beam.position.set(X,Y,Z)
  beam.rotation.set(c.lean,c.twist,c.bank,'YXZ')
  sheave.position.set(X,Y,Z)
  sheave.rotation.y=c.yaw
  const co=cos(c.yaw),si=sin(c.yaw)
  // Shear only the cable axes. Every end stays registered to a pulley,
  // independently of cable payout, slewing direction or swing angle.
  cable.matrix.set(co,-c.swingX,si,X, 0,c.y-Y-.26,0,Y+1.32, -si,-c.swingZ,co,Z, 0,0,0,1)
  cable.matrixWorldNeedsUpdate=true
  if(c.held){
   beam.updateMatrix()
   return loadPose.multiplyMatrices(beam.matrix,offset)
  }
 }
}
function deckShadows(g,cranes,port){
 g.clearRect(0,0,736,616);g.save()
 g.scale(8,8);g.translate(-1240,-328-port.dx)
 g.strokeStyle=g.fillStyle='#0b1a29';g.lineJoin='round'
 function line(x,z,X,Z,w){
  g.lineWidth=w;g.beginPath();g.moveTo(x,z);g.lineTo(X,Z);g.stroke()
 }
 for(const c of cranes){
  const {x,z,y}=c
  const px=x-3.3,pz=z+(y-1)*1.18,dx=-sin(c.yaw),dz=-cos(c.yaw)
  line(x,z,px,pz,3.58)
  const boom=c.ship?36.85:21
  line(px-10*dx,pz-10*dz,px+boom*dx,pz+boom*dz,1.74)
  line(px-10*dx,pz-10*dz,px,pz,3.84)
  line(px-1.6,pz+10,px+boom*dx,pz+boom*dz,.16)
  g.fillRect(x-3.87,z-3.87,7.74,8.6)
  for(const p of c.slots)if(p.stock.length){
   const h=p.stock.length
   g.save();g.translate(p.x,p.z);g.transform(1,0,-.14,1,0,0)
   g.fillRect(-3.34,-1.31,6.68,2.74+h*3.34)
   g.restore()
  }
  const rise=c.hook-1-(c.held?2.72:0)
  g.fillRect(x+dx*c.radius+c.swingX-.193*rise-3.25,z+dz*c.radius+c.swingZ+rise*1.18-1.31,6.5,2.62)
 }
 g.restore()
}
// Steel transfer bridge between the quay and the ship's forward vehicle bay.
// Fold from a hinge on the quay so the ship can leave either port behind.
function ramp(parent,mat){
 const bridge=parts(mat),frame=parts(mat),rise=.63,run=3.4,length=Math.hypot(run,rise)
 const x=1331.6,z=367+rampZ
 bridge.box(length*.5,-.185,0,length,.185,4.39,iron)
 for(let j=0;j<24;j++){
  const u=.072+j*(length-.105)/24
  bridge.box(u,.002,0,.078,.025,3.94,j%6?0x768089:0x9eaaa8)
 }
 for(const d of [-1,1]){
  const v=2.2*d
  bridge.box(length*.5,-.29,v,length,.37,.17,dark,1,hazard)
  bridge.box(length*.5,.022,v,length,.126,.18,gold)
  bridge.box(length*.5,.03,d*1.68,length,.006,.083,white)
  bridge.box(length*.5,-.38,d*.93,length,.22,.22,steel)
  frame.box(x-.07,.96,z+v,.68,.34,.53,dark)
  frame.rod([x,1.22,z+v-.29],[x,1.22,z+v+.29],.177,gold,1.4,10)
  frame.box(x+.19,1,z+v*1.19,.35,.91,.31,steel)
  frame.box(x+.19,1.7,z+v*1.19,.37,.17,.32,white)
  frame.box(x+.19,1.92,z+v*1.19,.43,.1,.39,dark)
  for(const side of [-1,1]){
   const post=side>0?.17:length-.17
   bridge.box(post,.148,v,.152,.15,.15,white,3)
  }
 }
 const panel=bridge.done(parent)
 panel.position.set(x,1.02,z)
 const lights=parts(mat)
 for(const side of [-1,1]){
  const v=z+2.62*side
  lights.box(x+.19,2.02,v,.29,.21,.3,white)
  lights.box(1325,1.008,z+side*2.294,11.44,.014,.164,white)
 }
 frame.done(parent)
 const signal=lights.done(parent)
 signal.material=new T.MeshBasicMaterial({color:0xffb221})
 let open=0,time=-10
 return (t,b,here)=>{
  const active=!!b?.docked&&here
  // Retract once Atlas is released. Start smoothly during the final slide.
  const near=here&&b?.docking&&!b.docking.out&&abs(b.z-367-parent.position.z)<.1
  const goal=active?1:near?max(0,min(1,1-(b.x-1340.5)/1.4)):0
  const dt=t-time
  open=dt<0||dt>.4||b?.rampTruck&&active?goal:open+max(-3*dt,min(3*dt,goal-open))
  time=t
  // Retracted, the bridge hangs down against the wall.
  panel.rotation.z=-PI/2+(PI/2+Math.atan2(rise,run))*open
  signal.material.color.setHex(active?0x5dffbd:0xffb838)
 }
}
function yard(scene,day,H,target,initial,port,map){
 const group=new T.Group(),anchor=new T.Vector3(1286,12,port.z)
 group.position.z=port.dx;scene.add(group)
 const mat=paint(day,map),first=port.loader-1
 const source=initial.slice(first,first+2)
 fixedPort(group,mat,port)
 const gangway=ramp(group,mat)
 const deck=new T.PlaneGeometry(92,77)
 const layer=(map,h,opacity=1)=>{
  const m=new T.Mesh(deck,new T.MeshBasicMaterial({map,transparent:opacity<1,opacity,
   color:day?0xfff6de:0x899ec7,depthWrite:opacity===1,polygonOffset:true,
   polygonOffsetFactor:opacity<1?-.45:0,polygonOffsetUnits:opacity<1?-2:-1}))
  m.rotation.x=-PI/2;m.position.set(1286,h,366.5);group.add(m)
 }
 layer(paintDeck(source,port),1)
 const shade=canvas(736,616),shadow=texture(shade)
 layer(shadow,1.026,day?.48:.31)
 const crates=container(group,mat),m=new T.Matrix4(),color=new T.Color()
 const arms=source.map((c,i)=>mechanism(group,mat,c,i,H,port))
 const guide=new T.Group(),high=new T.MeshBasicMaterial({color:0x48ffea})
 for(const x of [-1,1])for(const z of [-1,1]){
  for(const side of [false,true]){
   const h=new T.Mesh(new T.BoxGeometry(side?.186:1.52,.17,side?1.04:.186),high)
   h.position.set(x*(side?3.43:2.76),0,z*(side?1.07:1.53));guide.add(h)
  }
 }
 group.add(guide)
 let stamp=-10,state=''
 return (t,cam,s,all,b)=>{
  group.visible=cam.position.distanceToSquared(anchor)<1700**2
  if(!group.visible)return
  const cranes=all.slice(first,first+2),here=(b?.port??0)===port.id
  gangway(t,b,here)
  let n=0,key=''
  guide.visible=false
  for(const [i,c] of cranes.entries()){
   const x=c.x-sin(c.yaw)*c.radius,z=c.z-cos(c.yaw)*c.radius
   key+=c.yaw.toFixed(3)+':'+c.moves+':'+((x+c.swingX).toFixed(1)+'/'+(z+c.swingZ).toFixed(1)+'/'+c.hook.toFixed(1)+'/'+!!c.held)
   const hanging=arms[i](c,x,z-port.dx)
   mat.userData.casters[i].set(x+c.swingX,c.hook-(c.held?H:0),z+c.swingZ,c.held?.52:.37)
   for(const p of c.slots)for(let h=0;h<p.stock.length;h++){
    m.makeTranslation(p.x,1.04+h*H,p.z-port.dx)
    crates.setMatrixAt(n,m);crates.setColorAt(n++,color.set(p.stock[h]))
   }
   if(c.held){
    crates.setMatrixAt(n,hanging)
    crates.setColorAt(n++,color.set(c.held))
   }
   if((s.mode==='crane'&&s.vehicle===c)||c.workingTruck){
    const p=target(c)
    if(p&&(!p.ship||here&&b?.docked)){
     const full=p.stock.length>=(p.truck?1:p.ship?3:6)
     high.color.set(c.held&&full?0xff5938:c.held?0xffc334:0x56ffeb)
     const y=p.truck?2.52:p.ship?1.16:1.04
     guide.position.set(p.x,y+.17+H*p.stock.length+.065*sin(t*4),p.z-port.dx)
     guide.visible=true
    }
   }
  }
  crates.count=n;crates.instanceMatrix.needsUpdate=true
  if(crates.instanceColor)crates.instanceColor.needsUpdate=true
  if(key!==state&&(t-stamp>.08||stamp>t)){
   deckShadows(shade,cranes,port);shadow.needsUpdate=true;stamp=t;state=key
  }
 }
}
export function buildPort(scene,day,H,target,initial){
 const map=panels()
 const yards=terminals.map(port=>yard(scene,day,H,target,initial,port,map))
 // Ship and truck freight exist once, outside either port's local frame.
 // Their world matrices stay valid even far beyond both ports at sea.
 const mat=paint(day,map),freight=container(scene,mat)
 const shipFrame=new T.Object3D(),m=new T.Matrix4(),color=new T.Color()
 const payload=new T.Matrix4().makeRotationY(-PI/2).setPosition(0,1.52,1.37)
 const add=col=>{
  freight.setMatrixAt(freight.count,m)
  freight.setColorAt(freight.count++,color.set(col))
 }
 return (t,cam,s)=>{
  const all=s.cranes||initial,b=all[1]?.ship||all[3]?.ship||s.boats?.find(v=>v.atlas)
  for(const update of yards)update(t,cam,s,all,b)
  freight.count=0
  if(b?.deck&&Math.hypot(b.x-cam.position.x,b.z-cam.position.z)<2060){
   shipFrame.position.set(b.x,b.floatY??b.y,b.z)
   shipFrame.rotation.set(b.floatPitch||0,b.yaw,b.floatRoll||0,'YXZ')
   shipFrame.updateMatrix()
   for(const p of b.deck)for(let h=0;h<p.stock.length;h++){
    m.makeTranslation(0,5.16+h*H,p.dz).premultiply(shipFrame.matrix);add(p.stock[h])
   }
  }
  if(!s.underwater)for(const v of s.rides||[]){
   if(!v.truck||!v.stock.length||Math.hypot(v.x-cam.position.x,v.z-cam.position.z)>=860)continue
   truckPose(v,m).multiply(payload);add(v.stock[0])
  }
  freight.visible=freight.count>0
  if(freight.visible){freight.instanceMatrix.needsUpdate=true;freight.instanceColor.needsUpdate=true}
 }
}
