// A compact flight system with independent terrestrial and orbital cameras.
import * as T from './three.js'
const {PI,sin,cos,hypot,max,min,exp,abs}=Math,TAU=PI*2
const bodies=[
 ['Earth',-393,-316,-591,354],['Moon',-112,34,-1234,109],
 ['Aurelia',829,32,-1528,281],['Vesta',-1315,236,804,241],
 ['Calypso',1690,-266,394,308],['Oris',355,278,1818,328],
 ['ZENIX Station',174,-88,-246,46]
]
function rng(seed){return ()=>{seed=seed*16807%2147483647;return seed/2147483647}}
export function moveSpace(s,dt,input){
 const {f=0,r=0,up=0,boost,turn=0}=input
 const power=(boost?483:168)/max(1,hypot(f,r,up)),k=1-exp(-dt*5.5)
 const q=sin(s.yaw),c=cos(s.yaw)
 s.vx=(s.vx||0)*(1-k)+(r*c-f*q)*power*k
 s.vz=(s.vz||0)*(1-k)+(-r*q-f*c)*power*k
 s.vy=(s.vy||0)*(1-k)+up*power*k
 s.x+=dt*s.vx;s.y+=dt*s.vy;s.z+=dt*s.vz
 // Slide along the atmosphere instead of catching on the day/night boundary.
 let nearest=Infinity
 for(const [name,x,y,z,radius] of bodies){
  const dx=s.x-x,dy=s.y-y,dz=s.z-z,d=max(.0001,hypot(dx,dy,dz))
  if(d-radius<nearest){nearest=d-radius;s.area=name}
  const clearance=radius+34
  if(d>=clearance||name==='ZENIX Station')continue
  const n=(clearance-d)/d
  s.x+=dx*n;s.y+=dy*n;s.z+=dz*n
  const radial=min(0,(s.vx*dx+s.vy*dy+s.vz*dz)/(d*d))
  s.vx-=dx*radial;s.vy-=dy*radial;s.vz-=dz*radial
 }
 const boundary=hypot(s.x,s.y,s.z)
 if(boundary>2950){
  const n=2950/boundary
  s.x*=n;s.y*=n;s.z*=n
 }
 s.speed=hypot(s.vx,s.vy,s.vz)
 s.bank=(s.bank||0)*(1-k)+(.41*turn-.54*r)*k
 s.pitch=(s.pitch||0)*(1-k)+(.43*up-.063*f)*k
 s.boost=boost&&!!(f||r||up)
}
function canvas(w,h){
 const el=document.createElement('canvas');el.width=w;el.height=h
 return el.getContext('2d')
}
function map(g){
 const m=new T.CanvasTexture(g.canvas)
 m.colorSpace=T.SRGBColorSpace;return m
}
// The map is a longitude / latitude coastline mask. The fragment program
// supplies mountains, snow, ocean, moving weather, cities and a day terminator.
function continents(){
 const g=canvas(1024,512)
 g.fillStyle='#000';g.fillRect(0,0,1024,512)
 g.fillStyle='#fff'
 for(const line of [
 [-17,28,-7,36,12,37,22,32,33,32,44,12,51,11,44,1,40,-12,33,-22,31,-31,19,-35,12,-25,9,-8,9,4,-2,5,-11,6,-17,15],
 [-10,36,-10,44,-4,44,-5,49,7,55,17,55,21,60,8,58,5,64,25,71,41,68,52,71,72,75,99,77,117,72,138,73,147,69,160,70,180,66,173,61,158,51,157,61,139,58,143,49,131,41,127,34,120,39,121,30,110,20,106,19,109,12,104,9,100,15,103,2,99,8,92,22,88,22,80,9,76,8,70,21,62,25,56,27,52,26,55,18,43,13,37,25,34,31,27,36,31,41,23,41,23,37,16,44,14,38,9,44,0,43,2,38],
 [-168,66,-161,72,-144,71,-129,69,-114,70,-100,73,-82,68,-98,58,-87,54,-76,61,-78,65,-67,61,-55,51,-69,46,-71,41,-78,35,-81,25,-86,30,-96,28,-97,20,-90,18,-88,22,-86,21,-86,16,-78,8,-82,7,-95,16,-106,21,-116,31,-124,42,-124,49,-136,57,-148,60,-158,55,-166,58,-160,62],
 [-80,9,-70,12,-61,10,-51,4,-49,-1,-36,-6,-35,-10,-42,-22,-49,-29,-58,-36,-63,-42,-68,-52,-74,-55,-73,-42,-72,-29,-71,-17,-81,-5],
 [-73,76,-58,83,-25,83,-17,80,-21,69,-45,59,-55,66],
 [112,-21,122,-15,132,-12,137,-17,143,-11,152,-25,147,-39,140,-37,132,-31,115,-35],
 [46,-16,51,-12,48,-25,44,-25],[-8,50,-6,58,1,52],[137,32,142,45,145,42,139,33],
 [95,5,104,0,110,-7,101,-4],[109,3,118,6,117,-4,109,-4],[132,-2,147,-4,151,-10,139,-8],
 [-180,-73,-145,-72,-105,-75,-63,-64,-55,-76,-12,-70,44,-69,102,-67,157,-71,180,-70,180,-90,-180,-90]
 ]){
  g.beginPath()
  for(let i=0;i<line.length;i+=2)g.lineTo((line[i]+180)*1024/360,(90-line[i+1])*512/180)
  g.closePath();g.fill()
 }
 return map(g)
}
function noiseMap(){
 const b=new Uint8Array(256*256),r=rng(119)
 for(let i=0;i<b.length;i++)b[i]=255*r()
 const map=new T.DataTexture(b,256,256,T.RedFormat)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
 return map
}
const fields=`
uniform sampler2D field;
float grain(vec3 p){
 vec3 u=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 vec2 q=u.xy+f.xy+u.z*vec2(41.,97.)+.5;
 return mix(texture2D(field,q/256.).r,texture2D(field,(q+vec2(41.,97.))/256.).r,f.z);
}
float fbm(vec3 p){
 float a=.52*grain(p);p=p*2.17+7.;
 a+=.255*grain(p);p=p*2.11+3.6;
 a+=.134*grain(p);p=p*2.23+3.1;
 return a+.069*grain(p)+.035*grain(p*2.06);
}`
function globe(scene,entry,id,field,land,clock){
 const [,x,y,z,r]=entry
 const geo=new T.SphereGeometry(r,64,40)
 const body=new T.Mesh(geo,new T.ShaderMaterial({
  uniforms:{field,land,clock,kind:{value:id}},
  vertexShader:`varying vec3 n;varying vec3 ray;varying vec2 atlas;
  void main(){vec4 p=modelMatrix*vec4(position,1.);n=normal;atlas=uv;ray=cameraPosition-p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:fields+`
   uniform sampler2D land;uniform int kind;uniform float clock;
   varying vec3 n;varying vec3 ray;varying vec2 atlas;
   void main(){
    vec3 p=normalize(n),v=normalize(ray),l=normalize(vec3(-.63,.73,.39));
    float d=dot(p,l),sun=smoothstep(-.09,.55,d),edge=pow(1.-max(dot(p,v),0.),3.);
    float a=fbm(p*5.7),b=fbm(p*38.+a);
    vec3 col=vec3(0.),haze=vec3(.08,.38,.91);
    if(kind==0){
     vec2 q=atlas+vec2(.193+.023*sin(clock*.025),0.)+vec2(a-.5,b-.5)*.044;
     float dirt=texture2D(land,vec2(fract(q.x),q.y)).r;
     float dry=smoothstep(.22,.4,abs(p.y))*(1.-smoothstep(.43,.74,abs(p.y)));
     vec3 soil=mix(vec3(.027,.12,.065),vec3(.48,.284,.114),clamp(dry*.84+1.4*(b-.49),0.,1.));
     vec3 water=vec3(.004,.049,.154)*(.52+a);
     col=mix(water,soil,dirt);
     col=mix(col,vec3(.86,.89,.94),smoothstep(.86,.955,abs(p.y)+.18*(a-.53)));
     float clouds=fbm(p*10.+vec3(a*2.,b*.37+clock*.005,a*3.6));
     clouds=smoothstep(.43,.75,clouds+.14*(b-.48));
     col=mix(col,vec3(.93,.967,1.),clouds);
     col+=vec3(.93,.81,.68)*pow(max(0.,dot(normalize(l+v),p)),107.)*(1.-dirt)*.69;
     col*=.034+max(0.,d)*1.42;
     col+=vec3(1.,.42,.092)*smoothstep(.8,.98,grain(p*338.))*dirt*(1.-sun)*.69;
    }else if(kind==1){
     col=vec3(.62,.61,.59)*(.38+a*a+b*.72)*(.07+max(0.,d));
     // Impact pits with sun-facing rims.
     vec2 tile=atlas*vec2(36.,18.);
     vec2 shift=vec2(grain(vec3(floor(tile),6.)),grain(vec3(floor(tile),11.)));
     vec2 delta=fract(tile)-.5+.24*(shift-.5);
     float crater=length(delta)/(.06+.27*shift.x);
     float pit=1.-smoothstep(.64,.93,crater);
     float rim=1.-smoothstep(.0,.23,abs(crater-1.));
     col*=1.-pit*.35+rim*.38+delta.y*pit*.84;
     haze=vec3(.03);
    }else if(kind==2||kind==5){
     float band=sin(p.y*54.+a*3.6+.36*b)+.47*sin(p.y*138.+a*8.)+.13*sin(p.y*380.+11.*b);
     float q=clamp(.51+.22*band+.62*(a-.44)+.18*(b-.5),0.,1.);
     col=kind==2?mix(vec3(.29,.066,.024),vec3(.99,.76,.48),q):mix(vec3(.016,.044,.22),vec3(.32,.65,.92),q);
     haze=kind==2?vec3(.86,.44,.14):vec3(.16,.42,.89);
     col*=.027+max(0.,d)*1.33;
    }else{
     col=kind==3?mix(vec3(.19,.015,.009),vec3(.88,.31,.127),a*b*2.):mix(vec3(.015,.067,.138),vec3(.13,.84,.72),a*b*2.);
     col*=.048+max(0.,d)*1.47;
     haze=kind==3?vec3(.53,.16,.08):vec3(.05,.72,.78);
    }
    col+=haze*edge*(.23+sun*1.43)+vec3(.002,.003,.009);
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`
 }))
 body.position.set(x,y,z);scene.add(body)
 if(id===0||id===4){
  const shell=new T.Mesh(geo,new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
   vertexShader:`varying vec3 n;varying vec3 ray;
   void main(){vec4 p=modelMatrix*vec4(position,1.);n=normal;ray=cameraPosition-p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
   fragmentShader:`varying vec3 n;varying vec3 ray;
   void main(){
    vec3 normal=normalize(n);
    float a=smoothstep(.0,.31,abs(dot(normal,normalize(ray))));
    float light=smoothstep(-.48,.53,dot(normal,normalize(vec3(-.63,.73,.39))));
    gl_FragColor=vec4(vec3(.055,.33,.89),a*(.19+.65*light));
    #include <colorspace_fragment>
   }`
  }))
  shell.scale.setScalar(1.047)
  body.add(shell)
 }
 if(id===2||id===4){
  const ring=new T.Mesh(new T.RingGeometry(r*1.27,r*2.22,144),new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:`varying float radius;
   void main(){radius=length(position.xy)/${r}.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying float radius;
    void main(){float k=.62+.11*sin(radius*54.)*(1.-smoothstep(.012,.08,fwidth(radius)))+.06*sin(radius*172.)*(1.-smoothstep(.002,.024,fwidth(radius)))+.12*sin(radius*16.);
     k*=smoothstep(.012,.02,abs(radius-1.82))*smoothstep(.008,.015,abs(radius-1.417));
     gl_FragColor=vec4(mix(vec3(.42,.27,.18),vec3(.93,.78,.62),k),min(.89,k));
     #include <colorspace_fragment>
    }`
  }))
  ring.rotation.set(1.31,-.07,.1);ring.rotation.order='ZXY'
  ring.rotation.z=.24
  body.add(ring)
 }
}
function sky(scene,field){
 const backdrop=new T.Mesh(new T.SphereGeometry(4600,40,26),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{field},
  vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:fields+`varying vec3 ray;void main(){
    vec3 p=normalize(ray);
    float f=fbm(p*3.6),gas=fbm(p*9.+f*2.4);
    float dust=max(0.,1.-abs(p.y-.24*p.x-.13+(f-.54)*.61)*2.8);
    vec3 tint=mix(vec3(.04,.14,.35),vec3(.36,.081,.16),smoothstep(.32,.74,f));
    vec3 col=vec3(.0013,.0025,.009)+tint*dust*dust*pow(gas,3.)*.97;
    float a=length(p-normalize(vec3(-.71,.29,-1.)));
    col+=vec3(1.,.64,.3)*(.0022/(a*a+.0002)+.00085/(a+.005));
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
  }`
 }))
 backdrop.renderOrder=-9;scene.add(backdrop)
 const star=[],tint=[],r=rng(4411)
 for(let i=0;i<6700;i++){
  const a=TAU*r(),z=r()*2-1,q=Math.sqrt(1-z*z)
  star.push(cos(a)*q*4140,z*4140,sin(a)*q*4140)
  const k=.17+r()**4*1.34
  tint.push(k*(.45+r()*.59),k*(.6+.34*r()),k*(.7+.47*r()))
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(star,3));g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
 const stars=new T.Points(g,new T.PointsMaterial({size:1.32,vertexColors:true,sizeAttenuation:false,blending:T.AdditiveBlending,opacity:.87,transparent:true,depthWrite:false}))
 backdrop.add(stars)
 return backdrop
}
const frost=0xe9e3d8,metal=0x495666,carbon=0x1c2936,signal=0xec3925,glass=0x294d69,trim=0xe59636
function factory(parent){
 const p=[],color=[],n=[],tint=new T.Color()
 function part(g,x,y,z,c,rx=0,ry=0,rz=0,k=1){
  g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z)
  const o=g.index?g.toNonIndexed():g
  p.push(...o.attributes.position.array);n.push(...o.attributes.normal.array)
  tint.set(c).multiplyScalar(k)
  for(let i=0;i<o.attributes.normal.count;i++)color.push(tint.r,tint.g,tint.b)
  if(g!==o)g.dispose()
  o.dispose()
 }
 const box=(x,y,z,w,h,d,c,rx=0,ry=0,rz=0,k=1)=>part(new T.BoxGeometry(w,h,d),x,y,z,c,rx,ry,rz,k)
 const tube=(x,y,z,a,b,l,c,k=1)=>part(new T.CylinderGeometry(a,b,l,16),x,y,z,c,-PI/2,0,0,k)
 function oval(x,y,z,w,h,d,c){
  const g=new T.SphereGeometry(1,20,11);g.scale(w,h,d);part(g,x,y,z,c)
 }
 function done(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  g.setAttribute('color',new T.Float32BufferAttribute(color,3))
  const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  m.customProgramCacheKey=()=>'orbital-alloys'
  m.onBeforeCompile=s=>{
   s.vertexShader=s.vertexShader.replace('#include <color_vertex>',`
    #include <color_vertex>
    vec3 norm=normalize(mat3(modelMatrix)*normal);
    vec3 viewDir=normalize(cameraPosition-(modelMatrix*vec4(position,1.)).xyz);
    vec3 sunDir=normalize(vec3(-.62,.68,-.44));
    float diffuse=max(0.,dot(norm,sunDir));
    float gloss=pow(max(0.,dot(norm,normalize(sunDir+viewDir))),43.);
    vColor.rgb*=vec3(.31,.43,.62)+vec3(1.09,.97,.8)*diffuse;
    vColor.rgb+=vec3(.59,.77,.97)*gloss*.79;
   `)
  }
  const mesh=new T.Mesh(g,m);parent.add(mesh);return mesh
 }
 return {part,box,oval,tube,done}
}
function insignia(parent,x,y,z,size){
 const g=canvas(512,128)
 g.fillStyle='#182a3c';g.fillRect(0,0,512,128)
 g.fillStyle='#fff';g.font='bold 91px sans-serif';g.textAlign='center';g.fillText('Z E N I X',256,94,452)
 const label=new T.Mesh(new T.PlaneGeometry(size,size/4),new T.MeshBasicMaterial({map:map(g)}))
 label.position.set(x,y,z);parent.add(label);return label
}
function plane(scene){
 const vessel=new T.Group();scene.add(vessel)
 const {part,box,tube,oval,done}=factory(vessel)
 tube(0,0,-7.27,.081,1.41,5.55,frost)
 tube(0,0,-2.04,1.39,1.67,5,frost)
 tube(0,0,3.46,1.67,1,6.05,frost)
 oval(0,.86,-2.31,1.23,1.05,3.94,carbon)
 oval(0,.95,-2.39,1.17,1.03,3.68,glass)
 box(0,1.87,-2.15,.154,.16,3.21,frost)
 box(0,1.6,.3,1.38,.13,.76,signal)
 for(const s of [-1,1]){
  const wing=new T.Shape()
  wing.moveTo(s*.88,-5.46);wing.lineTo(s*9.64,3.77);wing.lineTo(s*9.78,5.35)
  wing.lineTo(s*3.8,4.37);wing.lineTo(s*1.15,5.12);wing.closePath()
  part(new T.ExtrudeGeometry(wing,{depth:.27,bevelSegments:1,bevelSize:.08,bevelThickness:.051}),0,.27,0,frost,PI/2)
  box(5.17*s,.34,-.73,.5,.081,11.87,signal,0,s*.754)
  box(6.27*s,.365,2.32,.11,.063,5.11,carbon,0,s*.755)
  box(7.03*s,.33,4.55,4.4,.1,.5,signal,0,-s*.169)
  for(const f of [-1,1])box((7.13+.34*f)*s,.401,3.32,.31,.081,1.54,signal,0,.48*f*s)
  tube(s*9.54,.22,4.44,.04,.23,2.29,carbon)
  tube(s*9.54,.22,5.55,.21,.16,.43,s<0?0xff1e35:0x14f9ac,4.2)
  tube(2.37*s,.07,-1.09,.31,1.23,5.8,metal)
  tube(2.37*s,.07,2.94,1.25,1.19,4.26,frost)
  tube(2.37*s,.07,4.11,1.29,1.31,.52,signal)
  tube(2.37*s,.07,5.68,1.09,.96,1.38,carbon)
  for(let i=0;i<4;i++)tube(2.37*s,.07,5.19+i*.32,1.13-i*.037,1.12-i*.037,.123,metal)
  tube(2.37*s,.07,6.42,.91,.79,.22,0x078bdd,3.4)
  tube(2.37*s,.07,6.54,.61,.67,.13,0x84fbff,4)
  box(s*2.78,1.81,3.88,.27,3.69,2.18,carbon,.43,0,-s*.31)
  box(s*2.84,1.91,3.87,.32,3.43,1.77,frost,.43,0,-s*.31)
  box(s*3.25,3.43,4.56,.42,.62,2.12,signal,.43,0,-s*.31)
  for(let j=0;j<6;j++)box(s*2.34,1.32,1.51+j*.28,.65,.072,.144,metal)
 }
 tube(0,.04,6.19,.96,.82,.92,carbon)
 tube(0,.04,6.71,.71,.72,.21,0x4ce8ff,3.1)
 box(0,1.26,3.54,1.67,.27,3.94,metal,.119)
 const mark=insignia(vessel,0,1.73,2.94,2.79)
 mark.rotation.x=-PI/2-.119
 done()
 const g=canvas(128,128)
 const l=g.createRadialGradient(64,64,0,64,64,64)
 for(const [stop,c] of [[0,'#ffffff'],[.23,'#0adfffca'],[.55,'#0c6bff71'],[1,'#1740ff00']])l.addColorStop(stop,c)
 g.fillStyle=l;g.fillRect(0,0,128,128)
 const glow=map(g),lamps=[]
 for(const x of [-2.37,0,2.37]){
  const halo=new T.Sprite(new T.SpriteMaterial({map:glow,blending:T.AdditiveBlending,depthWrite:false}))
  halo.position.set(x,.07,6.92);vessel.add(halo)
  const jet=new T.Mesh(new T.ConeGeometry(.68,1,16),new T.MeshBasicMaterial({color:0x36bcff,depthWrite:false,transparent:true,opacity:.74,blending:T.AdditiveBlending}))
  jet.rotation.x=PI/2;vessel.add(jet)
  lamps.push({halo,jet,x})
 }
 return {vessel,lamps}
}
function station(scene){
 const group=new T.Group();scene.add(group)
 group.position.set(...bodies[6].slice(1,4))
 group.rotation.set(.21,-.55,-.21)
 const {box,tube,part,done}=factory(group)
 tube(0,0,0,5.8,5.8,24,frost)
 tube(0,0,13,5.76,3.3,4,metal)
 tube(0,0,15,3.23,3.2,2,frost)
 tube(0,0,16,3.15,2.68,.6,glass)
 for(let j=-2;j<=2;j++)tube(0,0,j*5,6.17,6.17,.87,j%2?signal:carbon)
 part(new T.TorusGeometry(17,1.48,8,60),0,0,-5,frost)
 part(new T.TorusGeometry(17,1.3,8,60),0,0,-3.82,metal)
 for(let i=0;i<8;i++){
  const a=i*PI/4
  box(11*cos(a),11*sin(a),-5,11,1.22,2.3,metal,0,0,a)
  box(17*cos(a),17*sin(a),-5,4,3.11,4.04,i%2?frost:trim,0,0,a)
 }
 box(0,0,0,81,2,2.17,metal)
 for(const s of [-1,1]){
  tube(s*11,0,0,2.7,2.7,12,frost)
  for(let j=0;j<2;j++){
   const x=s*(26+j*13)
   box(x,0,0,.73,36,.73,trim)
   for(const h of [-1,1]){
    box(x,10*h,.11,12.33,15.72,.41,trim)
    for(let a=0;a<4;a++)for(let b=0;b<7;b++)box(x+3*(a-1.5),10*h+(b-3)*2.15,.46,2.84,2.01,.15,(a+b)%2?0x1559a2:0x244987)
   }
  }
 }
 done()
 insignia(group,0,-.36,16.36,5.31)
 return group
}
function dustTrails(scene){
 const points=[],r=rng(117)
 for(let j=0;j<780;j++){
  const v=[r()*320,r()*320,r()*320]
  points.push(...v,...v)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const velocity=new T.Vector3()
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{velocity:{value:velocity}},
  vertexShader:`uniform vec3 velocity;varying float intensity;
   void main(){
    vec3 d=mod(position-cameraPosition+160.,320.)-160.;
    float tail=mod(float(gl_VertexID),2.);
    intensity=(1.-tail*.94)*(1.-smoothstep(74.,151.,length(d)))*smoothstep(13.,42.,length(d));
    gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+d-velocity*.025*tail,1.);
   }`,
  fragmentShader:`varying float intensity;void main(){gl_FragColor=vec4(.52,.77,1.,intensity*.65);}`
 })
 const lines=new T.LineSegments(g,m)
 lines.frustumCulled=false;scene.add(lines)
 return s=>{velocity.set(s.vx||0,s.vy||0,s.vz||0);lines.visible=s.speed>95}
}
export function makeSpace(scene,day){
 const orbital=new T.Scene()
 orbital.background=new T.Color(0x04081b)
 const {vessel,lamps}=plane(scene);vessel.visible=false
 let ready=false,background,hub,dust
 const clock={value:0}
 function prepare(){
  const field={value:noiseMap()},land={value:continents()}
  background=sky(orbital,field)
  for(let i=0;i<6;i++)globe(orbital,bodies[i],i,field,land,clock)
  hub=station(orbital);dust=dustTrails(orbital)
  ready=true
 }
 function tick(t,cam,s){
  const offworld=s.mode==='orbit'
  vessel.visible=offworld||s.mode==='jet'
  if(!vessel.visible)return
  if(offworld){
   if(!ready)prepare()
   background.position.copy(cam.position)
   hub.rotation.z=-.21+.065*t
   clock.value=t;dust(s)
  }
  const parent=offworld?orbital:scene
  if(vessel.parent!==parent)parent.add(vessel)
  vessel.position.set(s.x,s.y,s.z)
  vessel.rotation.set(s.pitch||0,s.yaw||0,s.bank||0,'YXZ')
  const power=s.boost?1.2:min(.67,.21+(s.speed||0)/360)
  for(const {halo,jet,x} of lamps){
   const intensity=power*(.95+.1*sin(t*38+x))
   halo.scale.setScalar(2.72+intensity*4.28)
   jet.scale.y=.69+intensity*5.36
   jet.position.set(x,.075,6.57+jet.scale.y*.5)
  }
 }
 function dispose(){
  const resources=new Set()
  orbital.traverse(o=>{
   if(o.geometry)resources.add(o.geometry)
   const m=o.material
   if(!m)return
   resources.add(m)
   if(m.map)resources.add(m.map)
   for(const uni of Object.values(m.uniforms||{}))if(uni.value?.isTexture)resources.add(uni.value)
  })
  for(const resource of resources)resource.dispose()
 }
 return {tick,orbital,dispose}
}
