import {trainCamera} from './rail.js'
import {volcanicAir} from './volcanicAir.js'
import {makeHippoWater} from './hippoWater.js'
import {makeCarpet} from './carpetArt.js'
import {makeSkylands} from './skylandArt.js'
import {makeCanopyArt} from './canopyArt.js'
import {makeBridges} from './bridgeArt.js'
import {makeRoads} from './freightRoadArt.js'
import {makeTrucks} from './trucks.js'
import {carryTruck} from './freight.js'
import {gardens} from './pod.js'
import {makeLaunch} from './launch.js'
import {makeBirds} from './birds.js'
import {makeAir} from './air.js'
import {obstacle,machinery} from './field.js'
import {makeGrass} from './grass.js'
import {lightField} from './shadows.js'
import {makeSpace} from './space.js'
import {makeRides} from './groundrides.js'
import {makeCreations} from './creations.js'
import * as T from './three.js'
import {makeCity} from './city.js'
import {makeRuins} from './ruins.js'
import {makeDrone} from './drone.js'
import {craneView,makeDock} from './dock.js'
import {makeZenji} from './zenji.js'
import {makeWings} from './wings.js'
import {makeMarine} from './marine.js'
import {makeHerds} from './herds.js'
import {clamp,boostSpeed} from './shift.js'
import {ground} from './geography.js'
import {oceanReflection} from './reflections.js'
import {makeSeascape} from './seascape.js'
import {makeGroves} from './groves.js'
import {makeMarina} from './marina.js'
const {cos,sin,PI,min,max,exp,hypot}=Math, V=T.Vector3
const ease=t=>{t=clamp(t);return t*t*(3-2*t)}
function lens(renderer,low,day){
 const main=new T.WebGLRenderTarget(4,4,{samples:!low&&renderer.capabilities.isWebGL2?2:0})
 const small=new T.WebGLRenderTarget(4,4,{depthBuffer:false}),blur=small.clone()
 const ortho=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const vert='varying vec2 tc;void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}'
 const pass=(data,frag)=>new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:data,vertexShader:vert,fragmentShader:'varying vec2 tc;'+frag})
 const sun={value:new T.Vector3()},solar=new T.Vector3()
 const soften=pass({sun,source:{value:null},dir:{value:new T.Vector2()},first:{value:1}},`
 uniform sampler2D source;
 uniform vec2 dir;uniform float first;uniform vec3 sun;
 vec3 readSample(vec2 p){
  vec3 a=texture2D(source,p).rgb;
  return a*mix(1.,smoothstep(.22,.82,max(a.r,max(a.g,a.b))),first);
 }
 void main(){
  vec3 col=.226*readSample(tc);
  col+=.24*(readSample(tc+dir*1.35)+readSample(tc-dir*1.35));
  col+=.11*(readSample(tc+dir*3.15)+readSample(tc-dir*3.15));
  col+=.037*(readSample(tc+dir*5.1)+readSample(tc-dir*5.1));
  float scatter=0.;
  ${day&&!low?`// Integrate shafts in the reduced-size buffer. Branches crossing the
  // light attenuate the shaft, as does a turn away from the sun.
  if(sun.z>0.&&first<.5){
   vec2 delta=sun.xy-tc;
   float falloff=length(delta*vec2(sun.z,1.));
   vec2 stepUV=delta*.059;
   vec2 probe=tc+stepUV*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
   for(int i=0;i<13;i++){
    vec3 lit=texture2D(source,probe).rgb;
    scatter+=smoothstep(.36,.91,lit.r*.68+lit.g*.32);
    probe+=stepUV;
   }
   scatter*=.07692*exp(-3.7*falloff);
  }`:''}
  gl_FragColor=vec4(col,scatter);
 }`)
 const finish=pass({source:{value:main.texture},glow:{value:blur.texture},thrust:{value:0}},`
 uniform sampler2D source,glow;
 uniform float thrust;
 void main(){
  vec2 offset=tc-.5;
  vec3 base=texture2D(source,tc).rgb;
  if(thrust>.005){
   base=mix(base,texture2D(source,tc-.019*offset).rgb,.15*thrust);
   base.b=mix(base.b,texture2D(source,tc+.008*offset).b,.65*thrust);
  }
  vec4 bloom=texture2D(glow,tc);
  vec3 shine=bloom.rgb;
  // Subtle film response and cooler shaded surfaces in the afternoon.
  vec3 col=base+${day?".070":".28"}*shine;
  ${day?`col*=vec3(.953,.956,.991);
  col*=.736+.29*smoothstep(.01,.42,col);
  col+=vec3(.003,.007,.011)*(1.-smoothstep(.0,.15,col.g));
  col+=bloom.a*vec3(.169,.123,.061);
  col=mix(col,1.-.2*exp((.8-col)*5.),step(.8,col));`:''}
  col*=1.04-.48*dot(offset,offset);
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),soften)
 quad.frustumCulled=false
 return {
  dispose(){main.dispose();small.dispose();blur.dispose();soften.dispose();finish.dispose();quad.geometry.dispose()},
  size(w,h){
   main.setSize(w,h)
   small.setSize(Math.ceil(w/4),Math.ceil(h/4));blur.setSize(small.width,small.height)
  },
  draw(scene,camera,amount){
   renderer.setRenderTarget(main);renderer.render(scene,camera)
   if(day&&!low){
    solar.set(.166,.242,-1).transformDirection(camera.matrixWorldInverse)
    const front=solar.z<-.14
    solar.applyMatrix4(camera.projectionMatrix)
    sun.value.set(.5+.5*solar.x,.5+.5*solar.y,front&&Math.abs(solar.x)<1.4&&Math.abs(solar.y)<1.6?camera.aspect:0)
   }
   quad.material=soften
   const m=soften.uniforms;m.dir.value.set(1/small.width,0);m.source.value=main.texture;m.first.value=1
   renderer.setRenderTarget(small);renderer.render(quad,ortho)
   m.dir.value.set(0,1/small.height);m.source.value=small.texture;m.first.value=0
   renderer.setRenderTarget(blur);renderer.render(quad,ortho)
   quad.material=finish;finish.uniforms.thrust.value=amount
   renderer.setRenderTarget(null);renderer.render(quad,ortho)
  }
 }
}
export function graphics(canvas,buildings,biome="neon"){
 const day=biome==="ruins"
 const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false,antialias:false})
 const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
 const low=info&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.11,5500)
 const city=(day?makeRuins:makeCity)(scene,buildings),drone=makeDrone(T)
 scene.add(drone.group)
 const fog=scene.fog.color.clone(),sky=scene.background.clone()
 let submerged=null
 const pilot=new V(),eye=new V(),aim=new V(),tmp=new V(),target=new V()
 let aspect=1,w=1,h=1,fast=0,resolution=low?.65:1,frames=0,elapsed=0
 const fx=lens(renderer,low,day)
 const ocean=makeSeascape(scene,day,renderer.capabilities.isWebGL2),groves=makeGroves(scene,day),port=makeMarina(scene,day,ocean)
 const vents=volcanicAir(scene,day,low)
 const waterHerd=makeHippoWater(scene,day,ocean,low)
 const carpet=makeCarpet(scene,day,low),skylands=makeSkylands(scene,day,low)
 const orchard=makeCanopyArt(scene,day),bridges=makeBridges(scene,day),trucks=makeTrucks(scene,day),roads=makeRoads(scene,day)
 // Reuse both seated rigs for the little window in enclosed vehicles.
 // The map and controls stay available even in first-person train view.
 const crew=document.getElementById('crew'),cab=crew?.getContext('2d')
 const cabin=new T.Scene(),lensCab=new T.PerspectiveCamera(30,168/116,.1,10)
 const lamp=new T.DirectionalLight(0xffebd4,2.35)
 lamp.position.set(1,.9,-1)
 cabin.add(lamp,new T.HemisphereLight(0xd8f3ff,0xe6b99c,1.87))
 cabin.background=new T.Color(day?0x468c9f:0x20497a)
 let lastCab=-1,cabParty=null
 function showCabin(t,players){
   if(!cab)return
   const occupied=!!cabin.getObjectByName('Zenji')
   if(crew.hidden===occupied)crew.hidden=!occupied
   if(!occupied){lastCab=-1;return}
   if(cabParty!==players){
    cabParty=players;lastCab=-1
    const little=players==='phoenix',big=players==='zenji'
    lensCab.position.set(0,little?1.69:big?1.78:1.77,little?-1.45:big?-1.54:-1.74)
    lensCab.lookAt(0,little?1.54:big?1.63:1.58,0)
   }
   if(t>=lastCab&&t-lastCab<.18)return
   lastCab=t
   const w=canvas.width,h=canvas.height
   const scale=min(1,w/crew.width,h/crew.height)
   const cw=Math.floor(crew.width*scale),ch=Math.floor(crew.height*scale)
   if(!cw||!ch)return
   // Render into a corner before the main pass. No second WebGL context.
   renderer.setScissorTest(true)
   renderer.setViewport(0,0,cw,ch);renderer.setScissor(0,0,cw,ch)
   renderer.render(cabin,lensCab)
   cab.drawImage(canvas,0,h-ch,cw,ch,0,0,crew.width,crew.height)
   renderer.setScissorTest(false);renderer.setViewport(0,0,w,h)
 }
 const dock=makeDock(scene,day),zenji=makeZenji(scene,day,drone.group,cabin),wings=makeWings(scene,day)
 const launch=makeLaunch(scene,day),birds=makeBirds(scene,day)
 const herds=makeHerds(scene,day),marine=makeMarine(scene,day)
 const space=makeSpace(scene,day),rides=makeRides(scene,day),creations=makeCreations(scene,day)
 let detail=0,showcase=0,priorMode,priorRide
 const lastCentre=new V()
 const grass=makeGrass(scene,day),air=makeAir(scene,day)
 const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
 let arm=Infinity,reefTilt=0
 const field=lightField(renderer,scene,low,day)
 const mirror=oceanReflection(renderer,scene,ocean,[drone.group],low)
 function resize(){
   w=canvas.clientWidth||innerWidth;h=canvas.clientHeight||innerHeight;aspect=w/h
   cam.aspect=aspect
   const pixel=min(devicePixelRatio||1,1.7,Math.sqrt((low?860000:2350000)/(w*h)))*resolution
   let a=Math.floor(w*pixel),b=Math.floor(h*pixel)
   renderer.setSize(a,b,false);fx.size(a,b);cam.updateProjectionMatrix()
 }
 resize()
 function render(s,dt=.016){
   const {x,y,z,t,yaw,bank,pitch,boost,speed}=s
   if(!detail&&dt>0&&dt<.25){
    frames++;elapsed+=dt
    if(frames>=65){
     if(elapsed>2.15&&resolution>.58){resolution=max(.55,resolution*.8);resize()}
     else if(elapsed<1.05&&resolution<1&&!low){resolution=min(1,resolution+.08);resize()}
     frames=elapsed=0
    }
   }
   fast+=((boost?1:0)-fast)*(1-exp(-dt*4.5))
   const solo=s.players==='zenji'||s.players==='phoenix'
   const {mode,vehicle:v}=s,portrait=clamp((1.39-aspect)*1.1)
   const pad=mode==='pad'||mode==='rocket'
   const under=s.underwater,player=mode==='drone'
   const offshore=ease((max(Math.abs(x),Math.abs(z))-420)/640)
   const haze=(day?.00268:.00255)/hypot(1,max(0,y-110)/260)
   const oceanHaze=(day?.00065:.00076)/hypot(1,max(0,y-140)/1020)
   if(mode==='orbit'){
    const radius=31+portrait*13
    cam.position.set(x+sin(yaw+s.orbit)*radius,y+8,z+cos(yaw+s.orbit)*radius)
    aim.set(x,y+1.7,z);cam.fov=67;cam.lookAt(aim);cam.updateProjectionMatrix();cam.updateMatrixWorld()
    zenji(t,cam,s);showCabin(t,s.players)
    space.tick(t,cam,s);fx.draw(space.orbital,cam,fast)
    return {x:0,y:0,behind:true}
   }
   scene.fog.density=under?.012:haze*(1-offshore)+oceanHaze*offshore
   if(under){scene.fog.color.setHex(0x075567);scene.background.setHex(0x09516a)}
   else{scene.fog.color.copy(fog);scene.background.copy(sky)}
   // The aircraft stays close to the active character. It does not move the pilot.
   const mount=mode==='animal',showable=mount||player||['dragon','dolphin','eagle','whale'].includes(mode)
   const want=showable&&(s.orbit||s.portrait)?1:0
   if(priorMode!==mode||priorRide!==v||!dt||want||player&&y>120)showcase=want
   else showcase=Math.max(0,showcase-dt*1.58)
   target.set(x,y,z)
   if(priorMode!==mode||priorRide!==v||!dt||want||lastCentre.distanceToSquared(target)>190**2)arm=Infinity
   lastCentre.copy(target)
   priorMode=mode;priorRide=v
   const front=ease(showcase)
   const helm=mode==='boat'&&s.orbit&&v.helmSeat
   const freighter=mode==='boat'&&v.atlas
   const q=sin(yaw),c=cos(yaw),a=yaw+(v?.truck===true?(s.area.includes('Bridge')?.16:.27):freighter?(s.orbit?2.48:.52):helm?(v.kind===4?2.54:v.kind===2?2.31:-2.47):showable?player?front*2.77:mount?.54+front*1.58:.39+front*1.86:s.orbit),dq=sin(a),dc=cos(a)
   const cameraMode={whale:[17.5-(3.5-2.25*portrait)*front,6.5-front,.8+front*.7],zenji:[4.3,2.11,.95],sub:[12,3.3,1.1],dolphin:[7,2.38,.62],
    dragon:[26,8.5,2.2],jet:[29,9,2.3],eagle:[10.5,4.2,1.05]}
   if(mount){
    const h=v.seatY
    const target=v.kind===5?2.82*v.scale+.15:h*.59+.57+v.wet*.55
    const zoom=1-.35*front
    cameraMode.animal=[max(3.77,v.back*zoom),h+.84+v.back*(.12-.16*front)+v.wet*.1,target+front*.17]
   }
   if(player&&front>0)reefTilt=0
   if(player&&front>0)cameraMode.drone=[10.5-4.97*front,4.2-1.98*front,2.42-1.66*front]
   if(mode==='dragon')cameraMode.dragon=[22-13*front,8.7-4.2*front,1.74]
   if(mode==='dolphin')cameraMode.dolphin=[6.9-2.59*front,2.7-1.29*front,.49]
   if(mode==='eagle')cameraMode.eagle=[8.6-4.5*front,3.7-2*front,.66]
   if(freighter)cameraMode.boat=[49+9*portrait,32+portrait*5,6.2]
   if(helm)cameraMode.boat=[(v.kind===4?3.82:4.38)*v.scale,(v.kind===4?3.28:4.42)*v.scale,v.helmSeat[1]+.49*v.scale]
   const follow=cameraMode[mode]||(v&&v.back?[v.back,v.raise,v.aim]:null)
   drone.group.visible=!under&&!helm&&!pad&&mode!=='carpet'&&v?.kind!=='train'
   drone.group.scale.setScalar(player?1:mode==='zenji'?.105:mode==='animal'?.164:mode==='ride'?.175:.39)
   const travel=mode==='zenji'?1:mode==='boat'?v.radius*.66:mode==='animal'?(2.4+v.scale*.4):mode==='ride'?2.55:5.7
   if(player||mode==='crane')pilot.set(x,y+.097*sin(t*2.1),z)
   else if(mode==='zenji')pilot.set(x+dc*travel,y+1.33+.078*sin(2.15*t),z-dq*travel)
   else pilot.set(x+c*travel,y+(mode==='boat'?v.aim+3.4:mode==='animal'?v.aim+1.28:mode==='zenji'?1.34:1.9)+.09*sin(2.15*t),z-q*travel)
   if(!player&&mode!=='carpet'&&mode!=='crane'&&!under){
    // Give the companion a clear hover location above large swimmers.
    if(mode==='animal'&&v.kind<=1)pilot.y=max(pilot.y,v.y+(v.kind?4.2:2.69)*v.scale)
    const r=drone.group.scale.x*2.98
    if(obstacle(pilot.x,pilot.z,pilot.y-r*.45,pilot.y+r*.76,r,true)){
     pilot.set(x-(mode==='zenji'?dc:c)*travel,pilot.y,z+(mode==='zenji'?dq:q)*travel)
     if(obstacle(pilot.x,pilot.z,pilot.y-r*.45,pilot.y+r*.76,r,true))pilot.set(x,pilot.y+2*r,z)
    }
   }
   drone.group.position.copy(pilot)
   drone.group.rotation.set(pitch+.012*sin(2.3*t),yaw,bank+.009*cos(2*t),'YXZ')
   if(player&&s.bump&&!still){
    const b=s.bump,u=t-b.time
    const kick=Math.sin(19*u)*Math.exp(-8*u)*b.force
    drone.group.position.x+=b.nx*kick*.63;drone.group.position.z+=b.nz*kick*.63
    drone.group.rotation.z+=kick*(c*b.nx-q*b.nz)*.22
    drone.group.rotation.x+=kick*(q*b.nx+c*b.nz)*.21
   }
   if(drone.group.visible)drone.update(t,dt,boost&&player,clamp(speed/boostSpeed(s)),solo)
   if(pad)launch.camera(s,eye,aim)
   else if(v?.kind==='train'){
    const view=trainCamera(v,portrait)
    eye.copy(view.eye);aim.copy(view.aim)
   }
   else if(mode==='carpet'){
    // Pitch about the rider. Leave a little of the turn ahead in view.
    const angle=a+(s.orbit?.14:-.15)-bank*(still?.04:.18)
    const q=sin(angle),c=cos(angle),rise=sin(pitch)*(s.orbit?-1:1)
    const tilt=.405-.74*rise,span=(s.orbit?3.74:4.64)+portrait*1.02+fast*.43
    const back=cos(tilt)*span,dy=sin(tilt)*span
    let reach=1
    for(let i=1;i<=14;i++){
     const f=i/14,X=x+q*back*f,Z=z+c*back*f,Y=y+.46+dy*f
     if(ground(X,Z)>Y-.24||obstacle(X,Z,Y-.22,Y+.22,.26,true)||machinery(s,X,Z,Y-.18,Y+.18,.2,v)){
      reach=max(.14,f-.095);break
     }
    }
    arm=min(reach,arm>=1?1:arm+(1-arm)*(1-exp(-dt*8)))
    eye.set(x+q*back*arm,y+.46+dy*arm,z+c*back*arm)
    aim.set(x-q*1.25,y+.58+rise*1.16,z-c*1.25)
   }
   else if(mode==='crane'){
    craneView(v,eye,aim)
    if(s.orbit){
     const docked=v.ship?.port===v.port&&(v.ship?.docked||v.ship?.docking)
     if(docked){
      eye.set(v.x+71+portrait*25,46+portrait*17,v.z+28+portrait*11)
      aim.set(v.x+22,12,v.z)
     }else{eye.set(v.x+26+portrait*8,v.y+14+portrait*6,v.z+30);aim.set(v.x,v.y*.55,v.z)}
    }
   }
   else{
    let back=10.5+fast*.85+portrait*2.9,raise=4.2+clamp(-s.vy*.036,-.6,.7),offset=0
    if(follow){
     back=follow[0]*(1+portrait*(.46+front*(mount&&v.kind<2?.14:player?.20:0)));raise=follow[1]*(1+portrait*.34);offset=follow[2]
     if(helm){back=follow[0]*(1+portrait*.21);raise=follow[1]*(1+portrait*.13)}
     else if(mode==='zenji'||mode==='animal'||mode==='boat'){
      raise=clamp(raise-back*s.look*.43,.6,back*1.2)
      if(mode==='zenji'){
       const close=.5-.5*cos(a-(s.facing??yaw))
       back*=1-.435*close;raise*=1-.48*close;offset-=.37*close
       // Keep the follow view wide. Frame both explorers from head to
       // shoes when they turn towards the camera, even on a tall phone.
       if(!s.tree&&!s.swimming){
        const little=s.players==='phoenix',focus=ease(close)
        const fit=solo?(little?1.57:1.91):max(1.99,.91/aspect)
        back+=(fit*(1-(solo?.115:.035)*portrait)-back)*focus
        raise+=((little?.87:1.08)-clamp(s.look,-.54,.54)*.67-raise)*focus
        offset+=((little?.49:.623)-offset)*focus
       }
      }else if(s.orbit&&!mount&&!freighter){back*=.77;raise*=.79}
      if(mode==='zenji'&&s.swimming){raise=max(1.45,raise);offset=1.14}
     }
    }else{
     const high=ease((y-135)/380)*(1-.31*offshore)*(s.area==='Volcano Island'?.19+.81*ease((y-392)/300):1),radius=hypot(back,raise)
     const reef=player?ease((y-10)/18)*(1-ease((y-82)/55))*ease((70-min(...gardens.map(([a,b])=>hypot(x-a,z-b))))/45):0
     reefTilt=arm===Infinity?reef:reefTilt+(reef-reefTilt)*(1-exp(-dt*4.2))
     const tilt=(Math.atan2(raise,back)*(1-high)+1.415*high)*(1-reefTilt)+1.26*reefTilt
     back=radius*cos(tilt);raise=radius*sin(tilt)
    }
    const center=mode==='zenji'&&!solo&&!s.tree?.273:0
    const heading=s.facing??yaw
    const helmX=helm?v.helmSeat[0]-(solo?0:v.kind===4?.87:.675)*v.scale:0
    const cx=helm?x+c*helmX+q*v.helmSeat[2]:x-center*cos(heading)
    const cz=helm?z-q*helmX+c*v.helmSeat[2]:z+center*sin(heading)
    const cy=y+(helm?(v.floatY??y)-y:0)
    // Retract the camera along its line of sight. Raising the far end after
    // a hit can move it through a ceiling, particularly under the Skyrail.
    if(!under&&!freighter&&!(v?.truck===true&&(v.auto||v.aboard||v.airborne||v.wading))){
     let reach=back
     const step=back>30?.64:.29
     for(let d=.31;d<=back+step;d+=step){
      const f=min(d,back),xx=cx+dq*f,zz=cz+dc*f
      const sampleY=cy+offset+(raise-offset)*f/back
      if(ground(xx,zz)>-4&&ground(xx,zz)>sampleY-.16||
       obstacle(xx,zz,sampleY-.21,sampleY+.21,.24,true)||
       (mode!=='ride'||v.kind!=='train')&&machinery(s,xx,zz,sampleY-.15,sampleY+.15,.18,v)){
       reach=max(.29,f-.32);break
      }
     }
     arm=min(reach,arm>back?back:arm+(back-arm)*(1-exp(-dt*9)))
     if(arm<back-.002){
      raise=offset+(raise-offset)*arm/back
      back=arm
      // A close chase camera climbs above the propellers when backing
      // against a wall. A short probe keeps this rise clear of beams.
      const lift=player?5.48:mount?2.98:mode==='zenji'?1.36:mode==='ride'?3.55:mode==='boat'?v.aim+4.03:mode==='dragon'||mode==='jet'?8.2:1.9
      const rise=lift*(1-ease((back-.31)/(player?5.7:3.26)))
      const X=cx+dq*back,Z=cz+dc*back
      if(rise>0&&!obstacle(X,Z,cy+raise,cy+raise+rise+.21,.21,true))raise+=rise
     }
    }
    const camY=under?min(-4.45,cy+raise):max(cy+raise,ground(cx+dq*back,cz+dc*back)+.26)
    eye.set(cx+dq*back,camY,cz+dc*back)
    if(follow){
      aim.set(cx,cy+offset,cz)
      if(mount&&front>0){
       const trim=front*v.scale*(v.kind===1?.83:v.kind===0?.58:.14)
       aim.x-=q*trim;aim.z-=c*trim
      }
    }
    else{
     const angle=Math.atan2(camY-y,back)-min(.21,back*.05)
     aim.set(x-dq*8,eye.y-(back+8)*Math.tan(angle),z-dc*8)
    }
   }
   cam.userData.canopyFocus=mode==='carpet'?aim:null
   if(s.tree){
    const a=s.tree.camera,k=mode==='animal'?1.3:1
    const distance=(s.tree.mode==='swing'?6.4:4.55)*(1+.27*portrait)*k
    eye.set(x+sin(a)*distance,y+1.95*k,z+cos(a)*distance)
    aim.set(x,y+.77*k,z);drone.group.visible=false
    cam.userData.canopyFocus=aim
   }
   cam.position.copy(eye);cam.fov=(mode==='crane'?70:58)+fast*5+portrait*9
   cam.updateProjectionMatrix();cam.lookAt(aim)
   cam.rotateZ(mode==='carpet'?bank*(s.orbit?-1:1)*(still?.055:.30):bank*.066);cam.updateMatrixWorld()
   city(t,cam,yaw)
   if(under){
     if(!submerged){
      submerged=scene.children.filter(o=>!o.isLight&&!['Marine','Rider socket','Zenji','Phoenix'].includes(o.name)).map(o=>[o,o.visible])
     }
     for(const [o] of submerged)o.visible=false
     if(mode==='animal')herds(t,cam,s)
     if(mode==='ride')rides(t,cam,s)
     marine(t,cam,s);zenji(t,cam,s)
   }else{
     if(submerged){for(const [o,vis] of submerged)o.visible=vis;submerged=null;drone.group.visible=!helm&&!pad&&mode!=='carpet'&&v?.kind!=='train'}
     space.tick(t,cam,s);rides(t,cam,s);creations(t,cam,s)
     vents(t,cam,s);skylands(t,cam,s);carpet(t,cam,s)
     ocean(t,cam,s);grass(t,cam,s);groves(t,cam);port(t,cam,s);carryTruck(s.cranes[1].ship,true);roads(t,cam,s);bridges(t,cam,s);trucks(t,cam,s);dock(t,cam,s)
     herds(t,cam,s);wings(t,cam,s);marine(t,cam,s);zenji(t,cam,s);orchard(t,cam,s)
     launch.tick(s,cam,dt);birds(t,cam,s)
     air(s,renderer.domElement.height)
     field.draw(t,s,resolution)
     mirror.draw(cam,t,resolution)
   }
   waterHerd(t,cam,s)
   showCabin(t,s.players)
   fx.draw(scene,cam,fast)
   // Keep touch targets anchored to their 3D objects. The HUD handles overlaps.
   for(const item of s.near){
     const o=item.focus||item.obj
     tmp.set(o.x,item.y,o.z).project(cam)
     item.px=(tmp.x*.5+.5)*w;item.py=(.5-tmp.y*.5)*h
     item.on=tmp.z<1&&tmp.z>0
     if(item.kind==='nature'||s.vehicle?.truck===true&&(item.obj?.truck===true||item.kind==='crane')){
      const low=item.action==='grass',tree=item.kind==='nature'&&!low,crane=item.kind==='crane'
      const lift=low?.21:tree?(item.focus?0:min(2.6,item.obj.level*.5)):crane?4.6:1.6
      const scale=h*.5*cam.projectionMatrix.elements[5]/max(1,cam.position.distanceTo(tmp.set(o.x,o.y+lift,o.z)))
      tmp.project(cam)
      item.hitX=(tmp.x*.5+.5)*w;item.hitY=(.5-tmp.y*.5)*h
      item.hitRadius=clamp(scale*(low?.44:tree?.65:3.18),22,min(w,h)*.17)
      item.hitHeight=clamp(scale*(low?.36:tree?item.focus?1.1:lift:crane?5:1.9),22,h*.24)
     }
     if(item.kind==='whale'||item.kind==='pad'){
      const o=item.obj,whale=item.kind==='whale'
      tmp.set(o.x,o.y+(whale?.52:0),o.z).project(cam)
      item.hitX=(tmp.x*.5+.5)*w;item.hitY=(.5-tmp.y*.5)*h
      const scale=h*.5*cam.projectionMatrix.elements[5]/max(1,cam.position.distanceTo(tmp.set(o.x,o.y,o.z)))
      item.hitRadius=clamp(scale*(whale?o.size*.45:6),25,Math.min(w,h)*.27)
      item.hitHeight=whale?max(22,item.hitRadius*.58):clamp(29*scale,35,h*.45)
     }
   }
   if(s.pin){
    tmp.set(s.pin.x,ground(s.pin.x,s.pin.z)+15,s.pin.z).project(cam)
    return {x:(tmp.x*.5+.5)*w,y:(.5-tmp.y*.5)*h,behind:tmp.z>1||tmp.z<0}
   }
   return {x:0,y:0,behind:false}
 }
 function dispose(){
   space.dispose();mirror.dispose();field.dispose()
   if(crew)crew.hidden=true
   scene.add(cabin)
   const discard=new Set()
   scene.traverse(o=>{
    if(o.geometry)discard.add(o.geometry)
    for(const mat of [o.material].flat().filter(Boolean)){
     discard.add(mat)
     for(const v of Object.values(mat))if(v?.isTexture)discard.add(v)
     for(const u of Object.values(mat.uniforms||{}))if(u.value?.isTexture)discard.add(u.value)
    }
    if(o.isInstancedMesh)discard.add(o)
   })
   for(const item of discard)item.dispose()
   fx.dispose();renderer.dispose()
 }
 function quality(n){detail=n;resolution=n===2?1:n===1?.59:low?.65:1;resize()}
 return {render,resize,dispose,quality}
}
