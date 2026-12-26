import * as T from './three.js'

// Low, continuous fumaroles above the crater and a slower drifting cloud.
// All the steam uses one draw call. The molten droplets use a second one.
const {sin,cos,sqrt,min,max,PI}=Math, tau=2*PI
const smooth=T.MathUtils.smoothstep

// Periodic noise, generated once when the island first comes into view.
// Mipmaps keep the finest wisps from shimmering on a moving phone.
function vapourMap(random){
 const n=128,field=new Float32Array(n*n),pixels=new Uint8Array(n*n*4)
 for(let size=4,gain=.46;size<=128;size*=2,gain*=.58){
  const a=Float32Array.from({length:size*size},random)
  for(let j=0;j<n;j++){
   const y=j*size/n,y0=(y|0)*size,y1=(y0+size)%a.length,ty=smooth(y%1,0,1)
   for(let i=0;i<n;i++){
    const x=i*size/n,x0=x|0,x1=(x0+1)%size,tx=smooth(x%1,0,1)
    field[i+j*n]+=gain*((1-ty)*((1-tx)*a[y0+x0]+tx*a[y0+x1])+ty*((1-tx)*a[y1+x0]+tx*a[y1+x1]))
   }
  }
 }
 for(let i=0;i<n*n;i++){
  for(let j=0;j<3;j++)pixels[4*i+j]=min(255,max(0,128+378*(field[(i+4697*j)%field.length]-.537)))
  pixels[i*4+3]=255
 }
 const tex=new T.DataTexture(pixels,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.magFilter=T.LinearFilter
 tex.minFilter=T.LinearMipmapLinearFilter
 tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}

const quad=jet=>`
 attribute vec4 sheet;
 attribute vec4 state;
 varying vec2 pt;
 varying vec4 info;
 varying float dist;
 void main(){
  vec4 p=modelViewMatrix*vec4(sheet.xyz,1.);
  pt=position.xy;
  dist=length(p.xyz);
  info=state;
  ${jet?`
   vec2 dir=(mat3(viewMatrix)*state.xyz).xy;
   float speed=length(dir);
   dir=speed>.001?dir/speed:vec2(0.,1.);
   p.xy+=sheet.w*(pt.x*vec2(dir.y,-dir.x)+pt.y*dir*(1.+.047*speed));
  `:`
   p.xy+=pt*sheet.w;
  `}
  gl_Position=projectionMatrix*p;
 }`

function batch(parent,n,jet,uniforms,code){
 const plane=new T.PlaneGeometry(2,2)
 const geo=new T.InstancedBufferGeometry()
 geo.setIndex(plane.index)
 for(const k of ['position','uv'])geo.setAttribute(k,plane.attributes[k])
 const attr=k=>{
  const a=new T.InstancedBufferAttribute(new Float32Array(n*4),4)
  a.setUsage(T.DynamicDrawUsage);geo.setAttribute(k,a);return a
 }
 const sheet=attr('sheet'),state=attr('state')
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms,
  vertexShader:quad(jet),
  fragmentShader:`
   uniform float time,day,haze;
   varying vec2 pt;
   varying vec4 info;
   varying float dist;
   uniform sampler2D grains;
   void main(){
    float fog=exp(-dist*dist*haze*haze);
    ${code}
    #include <colorspace_fragment>
   }`})
 const mesh=new T.Mesh(geo,mat)
 mesh.renderOrder=jet?4:3;mesh.frustumCulled=false
 parent.add(mesh)
 return {sheet,state,update(k){
  mesh.visible=k>0;geo.instanceCount=k
  if(k)sheet.needsUpdate=state.needsUpdate=true
 }}
}

const cloud=`
 float c=cos(info.y),s=sin(info.y);
 vec2 uv=mat2(c,s,-s,c)*pt;
 vec2 p=uv*.443+vec2(info.z,.028*time);
 vec3 base=texture2D(grains,p).rgb;
 vec2 roll=uv*.728+.17*base.gb+vec2(.009*time,info.z);
 vec3 curls=texture2D(grains,roll).rgb;
 float noise=.65*base.r+.25*curls.g+.1*curls.b;
 float edge=max(length(pt+(.36*base.gb+.196*curls.br-.278)),length(pt)*.82);
 float density=(1.-smoothstep(.012,.975,edge))*(.39+.92*noise);
 density*=smoothstep(.08,.66,noise+.36-.54*edge)*(1.-smoothstep(.8,.991,length(pt)));
 float billow=clamp(.23*pt.y+.08*pt.x+1.44*noise-.239,.0,1.);
 vec3 cool=mix(mix(vec3(.031,.033,.054),vec3(.16,.185,.214),billow),
               mix(vec3(.078,.093,.128),vec3(1.,.989,.93),billow),day);
 float heat=info.w*(.85-.29*pt.y);
 vec3 steam=mix(cool,vec3(1.,.314,.089),heat*.864);
 gl_FragColor=vec4(steam,info.x*fog*density);
`
const ember=`
 float d=length(pt);
 float core=1.-smoothstep(.07,.49,d);
 float glow=1.-smoothstep(.03,.994,d);
 vec3 fire=mix(vec3(1.15,.076,.008),vec3(1.9,.74,.108),core*core);
 gl_FragColor=vec4(fire,info.w*fog*(.82*core+.38*glow));
`

export function volcanicAir(scene,day,low){
 const mobile=low||globalThis.matchMedia?.('(pointer:coarse)')?.matches
 const root=new T.Group()
 root.name='Caldera • drifting steam and lava'
 root.position.set(-7550,248,-2400)
 scene.add(root)
 let seed=15683
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 const uniforms={time:{value:0},haze:{value:0},day:{value:day?1:0},grains:{value:null}}
 const count=mobile?49:78,total=mobile?124:215,lines=mobile?18:30
 const mist=batch(root,count,false,uniforms,cloud)
 const lava=batch(root,total+lines,true,uniforms,ember)
 const puffs=Array.from({length:count},(_,i)=>({
  start:(i+random()*.62)/count,span:29+random()*8,seed:random()*tau,
  size:.75+random()*.54,wind:.84+random()*.32,rise:.83+random()*.31
 }))
 const spray=Array.from({length:total},(_,i)=>({
  vent:i%3,time:random(),angle:random()*tau,power:random(),spread:random(),
  radius:random(),phase:random()*tau
 }))
 const vents=[[9,-11,18.7,2.8],[-26,13,14.1,7.7],[24,23,22.4,12.4]]
 const camera=new T.Vector3()
 return (t,cam,s)=>{
  camera.copy(cam.position).sub(root.position)
  const d=camera.length()
  root.visible=!s?.underwater&&d<4060
  if(!root.visible)return
  if(!uniforms.grains.value)uniforms.grains.value=vapourMap(random)
  uniforms.time.value=t;uniforms.haze.value=scene.fog?.density||.0006
  const fade=1-smooth(d,2570,4010)
  const x=camera.x,y=camera.y,z=camera.z
  for(const p of puffs){
   const age=(t/p.span+p.start)%1,seed=p.seed
   // Cooling steam rises at a decreasing rate, spreading in the trade winds.
   const h=(477*age-136*age*age)*p.rise
   const width=27+118*age+39*age*age
   p.x=-p.wind*(15*age+346*age*age)+width*(.45*sin(seed+age*2.4)+.22*cos(t*.31-age*12))
   p.y=h-7
   p.z=52*age*age+width*(.41*cos(seed+age*2.03)+.206*sin(t*.43-age*14))
   p.radius=p.size*width*(1+.083*sin(8*age+seed))
   p.dist=(x-p.x)**2+(y-p.y)**2+(z-p.z)**2
   p.spin=seed+age*(1.98*sin(seed*5)+1.08)
   p.alpha=(mobile ? .365 : .242)*smooth(age,0,.102)*(1-smooth(age,.48,1))*fade
   p.alpha*=smooth(sqrt(p.dist)/p.radius,.64,1.62)
  }
  puffs.sort((a,b)=>b.dist-a.dist)
  let n=0
  for(const p of puffs)if(p.alpha>.001){
   mist.sheet.setXYZW(n,p.x,p.y,p.z,p.radius)
   mist.state.setXYZW(n++,p.alpha,p.spin,p.seed,1-smooth(p.y,6,112))
  }
  mist.update(n)
  let j=0
  if(d<2300){
   for(let k=0;k<lines;k++){
    const vent=k%3,p=spray[k]
    const [ax,az,period,offset]=vents[vent]
    const clock=t+offset,phase=clock%period
    const lift=smooth(phase,.16,1.67)*(1-smooth(phase,2.32,4.3))
    if(!lift)continue
    const radius=(3.6+4.63*p.radius)*(.88+.12*cos(3*clock+p.phase))
    const stream=lift*(.65+.35*sin(p.angle+2*clock))*smooth(d,3,23)*(1-smooth(d,1520,2300))
    const scale=lift*(.68+.32*cos(Math.floor(clock/period)*3.4+vent*1.8))
    const length=38+scale*(88+99*p.power)
    const vx=length*(.19*cos(p.angle)+.12*sin(2*clock+p.phase))
    const vz=length*(.34*sin(p.angle)+.11*cos(2*clock+p.phase))
    const step=.035*radius
    lava.sheet.setXYZW(j,ax+vx*step*.73+2.1*sin(p.phase),step*length*.55,az+vz*step*.73+2.2*cos(p.phase),radius)
    lava.state.setXYZW(j++,vx,length,vz,.68*stream)
   }
   for(const p of spray){
    const [ax,az,period,offset]=vents[p.vent]
    // Stagger the three vents. Emission rises and falls over seconds;
    // a droplet already in flight always finishes its ballistic arc.
    const clock=t+offset,burst=Math.floor(clock/period),phase=clock-period*burst
    const age=phase-p.time*3.7
    if(age<0)continue
    const strength=.74+.26*cos(burst*3.4+p.vent*1.8)
    const rise=(10+38*p.power)*(.57+.43*sin(p.time*PI))*strength
    const altitude=age*(rise-4.905*age)
    if(altitude<0)continue
    const aim=p.angle+1.39*burst,speed=1.14+4.26*p.spread
    const vx=cos(aim)*speed,vz=sin(aim)*speed
    const sz=(.72+3.63*p.radius**3)*(1-.028*age)
    const alpha=smooth(altitude,0,3.45)*smooth(d,3,23)*(1-smooth(d,1520,2300))
    lava.sheet.setXYZW(j,ax+vx*age+1.8*sin(p.phase),altitude+.62,az+vz*age+1.85*cos(p.phase),sz)
    lava.state.setXYZW(j++,vx,rise-9.81*age,vz,alpha)
   }
  }
  lava.update(j)
 }
}
