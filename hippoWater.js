// Displacement at the surface of the lagoon. This runs in the ocean's
// own shader, before its reflection lookup, so that both the sky and the
// banks bend around the animal. The foam sits on the displaced water.
import * as T from './three.js'
import {sea} from './geography.js'
const {abs,sin,cos,floor,max,min,PI}=Math
const sat=x=>min(1,max(0,x)),smooth=x=>sat(x)**2*(3-2*sat(x))
const fract=x=>x-floor(x)
const waterCode=`
    float churn=0.;
    float pocket=0.;
    if(hippo.w>0. && radius<13.){
     vec2 side=hippo.xy, stern=vec2(-side.y,side.x);
     vec2 pos=vec2(dot(offset,side),dot(offset,stern))/hippo.z;
     float fast=abs(drive.x), wet=hippo.w;
     float afloat=smoothstep(.22,.75,wet);
     float nose=mix(1.22,2.69,smoothstep(.29,.76,wet));
     float cutoff=(1.-smoothstep(7.,12.,radius))*smoothstep(0.,.09,wet);
     float pulse=drive.y, rippleOffset=.133*(seaC.x-.5)+.069*(seaD.y-.5);
     pos.x-=.031*drive.z;
     // Breathing and slow paddling. The muzzle and broad back each
     // launch slightly different wave trains in response to the gait.
     vec2 face=pos+vec2(0.,nose-.36),torso=pos*vec2(1.,.58);
     float r=length(face),h=length(torso);
     float a=r+rippleOffset,b=h+rippleOffset;
     float breath=sin(14.*a-t*4.7+pulse*.36);
     float rolling=sin(17.*b-t*5.9+.42*drive.z);
     vec2 slope2=face/max(.1,r)*breath*(.066+.058*fast)*(1.-smoothstep(.6,2.,r));
     slope2+=torso/max(.1,h)*rolling*(.072+.09*fast)*(1.-smoothstep(.95,2.6,h));
     // The crest wraps around the muzzle and trails along both flanks.
     // When backing up, the shorter stern takes over as leading edge.
     float rear=drive.x<0.?-1.:1.;
     float u=pos.y*rear+(rear<0.?1.83:nose);
     float bow=abs(pos.x)+rippleOffset+.097*(seaD.x-.5);
     float lead=length(vec2(bow,min(u-.48,0.)*1.23))-.672;
     float wedge=lead-.232*max(.0,u-.48);
     float shape=1.-smoothstep(1.,7.95,u);
     float crest=1.-smoothstep(.0,.252+.038*max(.0,u),abs(wedge));
     float tow=1.-smoothstep(.04,.45,abs(wedge-.55));
     float power=fast*shape*afloat;
     vec2 across=vec2(sign(pos.x),rear*clamp((u-.48)*2.,-1.,-.22));
     slope2+=across*power*(.27*crest*sin(13.*wedge)+.17*tow*sin(10.*wedge+1.1));
     float belly=1.-smoothstep(.06,.4,abs(b-.955));
     float cling=1.-smoothstep(.04,.251,abs(a-.648));
     float stream=smoothstep(2.,4.3,u)*(1.-smoothstep(4.8,8.1,u))*(1.-smoothstep(.31,1.66,bow));
     float eddy=max(belly,cling);
     churn=afloat*(eddy*(.092+.40*fast)+fast*(.28*stream+shape*(.58*crest+.14*tow)));
     pocket=afloat*cutoff*(.18*eddy+.27*power*tow);
     slope2+=(seaD.xy-.5)*churn*.6;
     slope2*=mix(.27,1.,afloat);
     // Four pressure pulses remain at their respective prints as the
     // animal moves forward. The forward heel and hind heel hit separately.
     if(wet<.84){
      for(int i=0;i<4;i++){
       vec4 hit=prints[i];
       vec2 d=(p-hit.xy)/hippo.z;
       float age=hit.z;
       float rr=length(d)+.74*rippleOffset;
       float wave=rr-.221-age*1.26;
       float arc=hit.w*(1.-smoothstep(.0,.37,abs(wave)));
       slope2+=vec2(dot(d,side),dot(d,stern))*(sin(22.*wave)*arc*.24/max(.08,rr));
       churn+=arc*(.92-.68*age);
      }
     }
     // Pockets of aerated water break away from the hindquarters.
     // They keep their position when the swimmer turns or comes to rest.
     for(int i=0;i<4;i++){
      vec4 pool=eddies[i];
      vec2 trail=(p-pool.xy)/hippo.z;
      float age=pool.z;
      float curl=length(trail)-.19-.56*age+.15*(seaD.b-.5)+.2*(seaC.g-.5);
      float boil=pool.w*(1.-smoothstep(.028,.49,abs(curl)));
      slope+=boil*(.09*trail*sin(curl*16.)+.087*(seaD.yx-.5));
      churn+=boil*.37;
     }
     slope+=cutoff*(side*slope2.x+stern*slope2.y);
     churn*=cutoff;
    }
`
const foamCode=`
    if(hippo.w>0. && radius<13.){
     // The same wind-driven cells feed both the breaking surf and the
     // lace at the trailing edges. Patchy holes open as a crest recedes.
     vec4 bits=field(p*.93+seaD.yx*.033+t*vec2(.07,.057));
     float air=.11+.44*laceTex.b+.55*seaD.b+.16*seaC.b+.34*laceTex.a+.22*seaD.a+.67*bits.b+.23*bits.a;
     float white=churn*(.053+smoothstep(.41,1.21,air+.16*churn-.126)*1.41);
     froth+=white;
     col*=1.-pocket;
    }
`
export function makeHippoWater(scene,day,ocean,low){
 const hippo=new T.Vector4(0,0,1,0),drive=new T.Vector3(),prints=Array.from({length:4},()=>new T.Vector4(0,0,0,0))
 const eddies=prints.map(()=>new T.Vector4(0,0,0,0))
 const m=ocean.surface.material
 Object.assign(m.uniforms,{hippo:{value:hippo},drive:{value:drive},prints:{value:prints},eddies:{value:eddies}})
 m.fragmentShader='uniform vec4 hippo,prints[4],eddies[4]; uniform vec3 drive;\n'+m.fragmentShader
  .replace('wash*=1.-wading.x;', 'wash*=(hippo.w>0.?0.:1.-wading.x);')
  .replace('float wake=wading.x*wading.y*rings;','float wake=wading.x*wading.y*rings*(hippo.w>0.?0.:1.);')
  .replace('vec3 norm=normalize(vec3(-slope.x,1.,-slope.y));',waterCode+'vec3 norm=normalize(vec3(-slope.x,1.,-slope.y));')
  .replace('col=mix(col,foam,clamp(froth+',foamCode+'col=mix(col,foam,clamp(froth+')
 // Rain-like flecks above water, reflective pockets of air below it.
 // Motion is integrated in world coordinates, independent of the camera.
 const count=low?252:438,geo=new T.BufferGeometry()
 const coordinates=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const size=new T.BufferAttribute(new Float32Array(count*2),2).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',coordinates); geo.setAttribute('particle',size)
 const diving={value:0},pixels={value:600}
 const points=new T.Points(geo,new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{pixels,diving},
  vertexShader:`
   attribute vec2 particle;
   uniform float pixels;
   varying float strength;
   void main(){
    vec4 at=viewMatrix*vec4(position,1.);
    float diameter=particle.x*pixels/max(.2,-at.z);
    gl_Position=projectionMatrix*at;
    gl_PointSize=clamp(diameter,1.,34.);
    strength=particle.y*smoothstep(.15,1.4,-at.z)*min(1.,diameter);
   }`,
  fragmentShader:`
   varying float strength;
   uniform float diving;
   void main(){
    vec2 uv=gl_PointCoord*2.-1.;
    float r=dot(uv,uv);
    float edge=1.-smoothstep(.54,1.,r);
    float glint=1.-smoothstep(.003,.13,dot(uv+.36,uv+.36));
    if(diving>.5){
     float rim=smoothstep(.056,.81,r);
     gl_FragColor=vec4(mix(vec3(.026,.264,.316),vec3(.48,.921,.982),rim)+glint,edge*strength*(.07+rim+.92*glint));
    }else{
     vec3 tint=${day?'vec3(.82,.956,.986)':'vec3(.098,.231,.36)'};
     gl_FragColor=vec4(tint*(.72+.45*r+.96*glint),strength*edge*(1.-.54*r));
    }
   }`
 }))
 points.frustumCulled=false;points.renderOrder=5;points.userData.noReflection=true
 points.visible=false;scene.add(points)
 const view=new T.Vector2()
 points.onBeforeRender=(renderer,scene,camera)=>{
  pixels.value=renderer.getDrawingBufferSize(view).y*.5*camera.projectionMatrix.elements[5]
 }
 const lastFoot=new Float32Array(4),footTime=new Float64Array(4),impact=new Float32Array(4)
 const eddyTime=new Float64Array(4),strength=new Float32Array(4)
 let sideIndex=0,stamp=-10
 const pool=Array.from({length:count},()=>({born:-10,life:0}))
 let owner,last=-99,index=0,tally=0,seed=19117
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 return (t,cam,s)=>{
  const a=s.mode==='animal'&&s.vehicle?.kind===0?s.vehicle:null
  hippo.w=0;points.visible=false
  if(!a||!(a.wet>.003)){
   owner=null;return
  }
  const under=s.underwater?1:0
  let dt=t-last
  const reset=owner!==a||dt<0||dt>.34||diving.value!==under
  if(reset){
   for(const p of pool)p.life=0
   stamp=-10;eddyTime.fill(-10);strength.fill(0)
   footTime.fill(-10);impact.fill(0);tally=0;dt=.035
  }
  owner=a;last=t;diving.value=under
  const {x,z,yaw,scale,wet}=a,c=cos(yaw),q=sin(yaw),speed=a.speed||0
  const power=sat(abs(speed)/(2.95*scale)+.14*abs(a.turn||0)),phase=a.cycle
  const dive=sat(((sea-a.y)/scale-1.72)*1.36)
  hippo.set(c,-q,scale,under?0:wet*(1-dive))
  drive.set((speed<0?-1:1)*power,sin(t*1.7+a.seed),cos(phase)*power)
  const rate=low?.72:1
  const emit=(ux,uy,uz,vx,vy,vz,dia,alpha,life)=>{
   const p=pool[index]
   index=(index+1)%count
   p.x=x+(c*ux+q*uz)*scale;p.y=(under?a.y:sea)+uy*scale;p.z=z+(-q*ux+c*uz)*scale
   p.vx=c*vx+q*vz;p.vz=-q*vx+c*vz;p.vy=vy
   p.r=dia*scale;p.alpha=alpha;p.life=life;p.born=t-dt*rnd()
  }
  if(under){
   tally+=dt*(12+26*power+52*smooth((sin(1.73*t+a.seed)-.56)*2.3))
   for(;tally>=1;tally--){
    const side=rnd()<.5?-1:1,puff=rnd()<.66
    emit(side*(puff?.234+.13*rnd():.9+.1*rnd()),puff?1.857+.115*rnd():.96+.21*rnd(),
      puff?-2.692+.048*rnd():-.84+2.21*rnd(),(rnd()-.5)*.58,1.02+1.49*rnd(),.34-speed*.21,
      .018+.041*rnd()**2,.43+.56*rnd(),1.35+.83*rnd())
   }
  }else{
   // Match the stance timing of the hind and front feet, also in reverse.
   const run=a.run||0,stance=.648-.235*run
   for(let i=0;i<4;i++){
    const fore=i<2,side=i%2?-1:1
    const f=fract(phase/(2*PI)-(side<0?.5:0)-(fore?.43+.061*run:0))
    const touched=speed<0?(lastFoot[i]>stance&&f<=stance):(f+.5<lastFoot[i])
    if(!reset&&touched&&power>.057&&wet<.8){
     const u=side*.475,v=fore?-.925:1.1,arc=(speed<0?1:-1)*stance*.5
     const dx=u-arc*(a.spin||0)*v,dz=v+arc*((a.step||0)+(a.spin||0)*u)
     prints[i].set(x+(c*dx+q*dz)*scale,z+(-q*dx+c*dz)*scale,0,0)
     footTime[i]=t;impact[i]=power*smooth(wet*17)*(1-smooth((wet-.27)/.51))
     for(let j=0;j<impact[i]*69*rate;j++){
      const angle=rnd()*6.283185,cs=cos(angle),sn=sin(angle),r=.17+.17*rnd()
      const push=(.32+1.51*rnd())*power,vy=.45+(1.2+1.86*rnd())*power
      emit(dx+r*cs,.034,dz+r*sn,cs*push,vy,sn*push-speed*.086,.011+.059*rnd()**3,.48+.49*rnd(),vy/4.8)
     }
    }
    lastFoot[i]=f
    const age=sat((t-footTime[i])*1.08)
    prints[i].z=age;prints[i].w=impact[i]*(1-smooth((age-.12)/.88))
   }
   if(t-stamp>.172&&wet>.58&&power>.16&&dive<.5){
    const i=sideIndex,dx=(i%2?-1:1)*(.51+.23*rnd()),dz=speed<0?-2.48:1.46
    eddies[i].set(x+(c*dx+q*dz)*scale,z+(-q*dx+c*dz)*scale,0,0)
    eddyTime[i]=stamp=t;strength[i]=power*smooth((wet-.58)/.26)
    sideIndex=(i+1)%4
   }
   for(let i=0;i<4;i++){
    const age=sat((t-eddyTime[i])*1.37)
    eddies[i].z=age;eddies[i].w=strength[i]*smooth(age*5)*(1-smooth((age-.13)/.83))
   }
   // The bow sheds small glistening droplets; their arc shortens at lower
   // speeds. The quiet band just behind the head stays clear.
   const spray=rate*smooth((wet-.22)/.53)*power*(1-dive)
   tally+=spray*dt*(277+119*power)
   for(;tally>=1;tally--){
    const side=rnd()<.5?-1:1,fore=rnd()<.61
    const dx=side*(fore?.526+.28*rnd():.78+.24*rnd())
    const dz=fore?(speed<0?1.56:-2.59)+.39*(rnd()-.5):-.94+1.96*rnd()
    const v=(.92+1.93*rnd())*power
    emit(dx,.065,dz,side*(.36+1.58*rnd())*power,v,-speed*.16+.69*(rnd()-.5),
     .009+.042*rnd()**3,.29+.59*rnd(),.089+v/4.7)
   }
  }
  let n=0
  for(const p of pool){
   const age=t-p.born
   if(age<0||age>=p.life)continue
   const u=age/p.life,y=p.y+age*(p.vy-(under?0:4.905*age))
   if(under?y>sea-.05:y<sea-.036)continue
   const sw=under?.048*sin(7.3*t+13.1*p.born):0
   coordinates.setXYZ(n,p.x+p.vx*age+sw,y,p.z+p.vz*age+sw*.47)
   size.setXY(n++,p.r*(under?.82+.46*u:1.-.37*u),p.alpha*(1-smooth((u-.52)/.48)))
  }
  if(n){
   coordinates.needsUpdate=size.needsUpdate=true
   geo.setDrawRange(0,n);points.visible=true
  }
 }
}
