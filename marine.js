import * as T from './three.js'
import {whales,breachPath,reefFloor} from './pod.js'
import {makeGardens} from './reef.js'
import {sea,shoreStructures,coast as distanceInland} from './geography.js'
import {waveTexture,swellGLSL,waterline} from './spectrum.js'

export function makeMarine(scene,day){
 const {PI,sin,cos,abs,max,min,pow}=Math, tau=PI*2
 let seed=913
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
 function group(parent,name){
  const g=new T.Group();parent.add(g);g.name=name;return g
 }
 const world=group(scene,'Marine'),deep=group(world,'Reef'),coast=group(world,'Surface pods')
 const clock={value:0}
 deep.userData.noReflection=true
 // Accumulate the coloured surfaces into one draw per species or vehicle.
 let P=[],I=[],C=[],R=[],rigID=0
 function surface(n,m,fn){
  const start=P.length/3
  for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
   const [x,y,z,k,shade=1]=fn(tau*i/n,j)
   const c=k.isColor?k:new T.Color(k)
   R.push(rigID);P.push(x,y,z);C.push(c.r*shade,c.g*shade,c.b*shade)
   if(j<m){
    const l=start+j*n+i,r=start+j*n+(i+1)%n
    I.push(l,r,l+n,r,r+n,l+n)
   }
  }
 }
 function add(g,k,x,y,z,rx=0,ry=0,rz=0){
  g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z)
  const off=P.length/3,c=new T.Color(k)
  P.push(...g.attributes.position.array)
  for(let j=0;j<g.attributes.position.count;j++){C.push(c.r,c.g,c.b);R.push(rigID)}
  if(g.index)for(const i of g.index.array)I.push(off+i)
  else for(let j=0;j<g.attributes.position.count;j++)I.push(off+j)
  g.dispose()
 }
 function egg(k,x,y,z,w,h,d,rx=0,ry=0,rz=0,n=12){
  add(new T.SphereGeometry(1,n,max(4,n*.66|0)).scale(w,h,d),k,x,y,z,rx,ry,rz)
 }
 function bar(k,p,q,r,s=r,n=6){
  const a=vec(...p),b=vec(...q),v=b.clone().sub(a),mid=a.lerp(b,.5)
  const g=new T.CylinderGeometry(s,r,v.length(),n)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0,1),v.normalize()))
  add(g,k,mid.x,mid.y,mid.z)
 }
 function geometry(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(P,3))
  g.setAttribute('color',new T.Float32BufferAttribute(C,3))
  g.setAttribute('finID',new T.Float32BufferAttribute(R,1))
  g.setIndex(I);g.computeVertexNormals()
  P=[];I=[];C=[];R=[]
  return g
 }
 const paint=new T.MeshStandardMaterial({roughness:.48,vertexColors:true,side:T.DoubleSide})
 const dark=0x102636,white=0xf4ffff,aqua=0x59ecf8,gold=0xffb329
 function model(g,k=paint){
  const mesh=new T.Mesh(geometry(),k);g.add(mesh);return mesh
 }
 // Aquarium capsule with a forward pressure dome, paired shrouded
 // thrusters, handrails, running lamps and stern hydroplanes.
 const sub=group(world,'Zenix • Surveyor')
 egg(gold,0,0,0,1.16,1.03,2.17,0,0,0,32)
 egg(dark,0,.08,-1.33,1.07,.96,1.15,0,0,0,28)
 egg(0x175476,0,.12,-1.42,1.036,.91,1.14,0,0,0,28)
 egg(white,0,-.56,.08,1.04,.58,1.88,0,0,0,24)
 egg(dark,0,.24,1.93,.76,.58,.358)
 egg(white,0,.24,2.05,.68,.51,.319)
 egg(dark,0,.24,2.14,.62,.44,.293)
 egg(dark,0,1,0,.56,.16,.74)
 egg(white,0,1.12,0,.48,.08,.61)
 bar(dark,[0,1.13,.13],[0,1.51,.13],.17,.135)
 egg(gold,0,1.52,.13,.18,.099,.18)
 bar(dark,[0,1.49,.13],[0,1.97,.13],.043,.022)
 egg(aqua,0,1.97,.13,.061,.061,.061)
 for(const h of [-1,1]){
  egg(dark,h*1.17,-.12,.27,.56,.43,1.85,0,0,0,24)
  egg(gold,h*1.32,-.06,.32,.44,.42,1.83,0,0,0,24)
  egg(white,h*1.33,-.1,-1.12,.35,.34,.49)
  egg(aqua,h*1.33,-.1,-1.54,.22,.19,.12)
  bar(white,[h*1.31,-.06,1.35],[h*1.31,-.06,2.03],.49,.53,24)
  bar(dark,[h*1.31,-.06,1.88],[h*1.31,-.06,2.14],.54,.49,24)
  add(new T.TorusGeometry(.413,.042,8,32),aqua,h*1.31,-.06,2.15)
  for(let j=0;j<8;j++){
   const a=tau*j/8
   bar(0x48758a,[h*1.31,-.06,2.15],[h*1.31+.39*cos(a),-.06+.39*sin(a),2.15],.058,.028)
  }
  egg(white,h*1.31,-.06,2.17,.141,.141,.12)
  egg(gold,h*1.84,.02,1.32,.63,.074,.38,0,-h*.42)
  egg(h>0?0x67fadc:0xff574c,h*2.35,.04,1.55,.094,.074,.103)
  for(const j of [-1,1])bar(dark,[h*.66,-.63,j*.96],[h*.89,-1.18,j*.96],.084)
  bar(0x446472,[h*.89,-1.17,-1.57],[h*.89,-1.17,1.58],.104)
  bar(white,[h*.73,.89,-.42],[h*.73,.89,.91],.043)
  for(const z of [-.4,.9])bar(white,[h*.73,.89,z],[h*.79,.59,z],.043)
  for(let j=0;j<5;j++)bar(dark,[h*.76,.53,.13+j*.151],[h*.47,.79,.13+j*.151],.045)
 }
 for(let j=0;j<6;j++)bar(dark,[-.37,.49-j*.1,2.45],[.37,.49-j*.1,2.45],.024)
 model(sub)
 const lamp=new T.MeshBasicMaterial({color:0x99faff})
 for(const side of [-1,1]){
  const ring=new T.Mesh(new T.TorusGeometry(.374,.023,6,32),lamp)
  ring.position.set(side*1.31,-.06,2.179);sub.add(ring)
 }
 // Body and fin sections run along the spine from nose to tail.
 // Horizontal flukes belong to the cetaceans. Fish have vertical tails.
 // Cross sections are in fractions of total length. Subdivide each
 // adjacent pair with a monotone Hermite spline to preserve the beak,
 // the shoulder and the thin peduncle before the flukes.
 function stations(rows,n){
  const out=[]
  for(let i=1;i<rows.length;i++){
   const p=rows[i-1],q=rows[i],a=rows[i-2]||p,b=rows[i+1]||q
   for(let s=0;s<n;s++){
    const t=s/n,h=t*t*(3-2*t)
    out.push(p.map((v,j)=>{
     const d=q[j]-v,l=v-a[j],r=b[j]-q[j]
     const u=l*d>0?2*l*d/(l+d):0,w=r*d>0?2*r*d/(r+d):0
     return v+d*h+t*(1-t)*(u*(1-t)-w*t)
    }))
   }
  }
  out.push(rows[rows.length-1]);return out
 }
 function swimmer(type){
  const whale=type==='whale',shark=type==='shark',fish=type==='fish',dolphin=type==='dolphin'
  const back=whale?0x354957:shark?0x5b7380:dolphin?0x648491:0xff9023
  const belly=whale?0xa6babf:0xf4f1df
  const profile=stations(whale?[
   [-.515,.001,.002,.009],[-.51,.034,.016,.006],[-.489,.062,.037,-.003],[-.448,.089,.071,-.009],
   [-.386,.108,.101,-.012],[-.323,.12,.115,-.006],[-.248,.123,.122,-.003],[-.183,.122,.128,-.005],
   [-.09,.113,.126,-.009],[0,.101,.113,-.008],[.118,.081,.09,-.004],[.201,.058,.07,.002],
   [.292,.032,.051,.001],[.392,.015,.029,.001],[.445,.017,.016,0],[.477,.001,.001,0]]:
   dolphin?[[-.52,.001,.001,-.018],[-.511,.014,.012,-.018],[-.468,.019,.016,-.019],[-.421,.023,.021,-.018],
   [-.41,.034,.032,-.009],[-.39,.052,.062,.009],[-.353,.071,.082,.017],[-.281,.086,.096,.021],
   [-.15,.093,.111,.02],[0,.085,.095,.01],[.17,.052,.067,.002],[.34,.022,.043,.001],[.44,.011,.018,0],[.47,.002,.002,0]]:
   [[-.52,.003,.002,-.018],[-.46,.06,.05,0],[-.342,.087,.082,0],[-.19,.095,.103,.01],[-.03,.084,.096,.009],[.13,.058,.074,0],[.29,.031,.048,0],[.41,.018,.036,0]],fish?1:3)
  surface(fish?10:whale?64:36,profile.length-1,(a,j)=>{
   const [z,w,h,y]=profile[j],v=sin(a),ch=cos(a)
   let mix=T.MathUtils.smoothstep(-v+.1*sin(11*z),.12,.54)
   const gills=whale&&v<0&&z<.016?T.MathUtils.smoothstep(-v,.45,.88)*T.MathUtils.smoothstep(-z,.005,.17):0
   if(whale)mix=T.MathUtils.smoothstep(-v+.077*sin(16*z+ch*3),.32,.79)
   if(dolphin)mix=T.MathUtils.smoothstep(-v+.2*cos(z*9+1),.14,.5)
   const colour=new T.Color(back).lerp(new T.Color(belly),mix)
   if(fish){if(j===2||j===5)colour.set(white);if(j===1||j===4)colour.set(0x172032)}
   if(dolphin)colour.multiplyScalar(1-.45*T.MathUtils.smoothstep(v-.38*cos(z*13),.2,.65))
   return [w*ch,v*h+y+gills*.0014*cos(ch*54),z,colour,1-.17*gills*pow(abs(cos(ch*27)),6)]
  })
  // Find the skin at a given angle for the tapered mouth seam and
  // follicle bumps. The lower jaw projects slightly under the rostrum.
  function skin(z,a,side){
   let j=1;while(j<profile.length-1&&profile[j][0]<z)j++
   const p=profile[j-1],q=profile[j],t=(z-p[0])/(q[0]-p[0])
   const f=k=>p[k]+(q[k]-p[k])*t
   return [side*f(1)*cos(a),f(3)+sin(a)*f(2),z]
  }
  for(const side of [-1,1]){
   const z=whale?-.26:dolphin?-.335:-.346
   const [x,y]=skin(z,whale?-.045:.014,side)
   const r=whale?.0064:dolphin?.011:.013
   egg(back,x*.993,y,z,r*1.22,r*1.54,r*1.76,0,0,0,10)
   egg(0x13181c,x+side*r*.67,y,z,r*.64,r,r*1.23,0,0,0,10)
   egg(white,x+side*r*1.18,y+r*.36,z-r*.33,r*.177,r*.18,r*.18,0,0,0,6)
   if(whale||dolphin){
    let prev
    for(let n=0;n<=22;n++){
     const t=n/22,pt=skin((whale?-.514:-.518)+t*(whale?.242:.174),whale?.37-.65*t+.144*t*t:-.17-.28*sin(t*PI)-.018*t,side)
     if(prev)bar(0x1a2529,prev,pt,whale?.00172:.00214)
     prev=pt
    }
   }
   if(whale){
    for(let i=0;i<15;i++){
     const v=skin(-.505+.0148*i,i%2?.61:.92,side)
     egg(0x59737b,...v,.0038,.0044,.0042,0,0,0,7)
    }
    egg(0x192a32,side*.008,.118,-.257,.0045,.004,.011,-.055,side*.36)
   }
   if(shark)for(let j=0;j<5;j++){
    const z=-.264+j*.014
    bar(0x243038,skin(z,.36,side),skin(z+.009,-.35,side),.002)
   }
   // Swept flippers taper to rounded tips, with leading-edge
   // tubercles on the white pectorals of the humpback.
   rigID=side
   surface(fish?7:14,fish?4:30,(a,i)=>{
    const k=i/(fish?4:30),edge=sin(a)
    const width=(whale?.065:dolphin?.058:.071)*(.79+.27*sin(PI*k))*Math.sqrt(1-k*k)*(.96-.45*k)
    const scallop=whale?.0046*min(edge,0)*sin(17*k*PI)*sin(k*PI):0
    const span=whale?.251:dolphin?.132:.191
    const py=whale?-.036-.095*sin(k*1.81):-.032-.07*sin(k*1.46)
    const pz=whale?-.19+k*.21+.022*sin(k*PI):-.2+k*.174+.011*sin(k*PI*2)
    return [side*((whale?.083:.059)+span*k),py+cos(a)*width*.262,pz+width*edge+scallop,whale?0xc9d6d4:back,.78+.16*cos(a)+.11*k]
   })
   rigID=2
   surface(fish?8:14,fish?5:19,(a,i)=>{
    const k=i/(fish?5:19),span=side*(whale?.179:fish?.113:.145)*k
    let lead=.404-.021*sin(PI*k)+.111*k*k
    let tail=.474+.019*sin(k*PI)-.0026*cos(k*30)+.041*k*k*k
    if(shark||fish){lead=.324+.202*k;tail=.49-.045*sin(k*PI)+.036*k}
    const b=cos(a)*(.015+sin(k*PI)*.001)*Math.sqrt(1-k)*(1-.4*k)
    return [shark||fish?b:span,shark||fish?span*(side>0&&shark?1.45:.9):b+.019*k*k,(lead+tail)*.5+(tail-lead)*.5*sin(a),whale&&cos(a)<0&&k>.12&&k<.93?0xaac1cb:back]
   })
   rigID=0
  }
  surface(fish?8:14,fish?5:12,(a,j)=>{
   const k=j/(fish?5:12),d=(whale?.047:.082)*pow(1-k,.91)*(1-.4*k)
   return [cos(a)*d*.255,(whale?.074:.082)+(whale?.04:dolphin?.111:.146)*k,(whale?.157:.011)+.103*k+.015*sin(k*PI*2)+sin(a)*d,back]
  })
  return geometry()
 }
 const species={}
 for(const name of ['whale','dolphin','fish','shark'])species[name]=swimmer(name)
 // Turtle scutes. A warm rim of pale keratin shows at each seam.
 egg(0x66502e,0,0,0,.329,.18,.446,0,0,0,28)
 egg(0xe6c785,0,-.049,0,.339,.135,.453,0,0,0,24)
 for(let j=-2;j<=2;j++){
  const z=.156*j
  for(let row=-1;row<=1;row++){
   const x=row*(.187-.012*j*j)
   const radius=row?.106:.102
   for(const rim of [true,false]){
    surface(6,4,(a,k)=>{
     const v=k*PI/8,u=cos(v)*(rim?1:.93),px=x+radius*u*cos(a),pz=z+.102*u*sin(a)
     const py=.184*Math.sqrt(max(.01,1-(px/.343)**2-(pz/.456)**2))
     return [px,py+.016*sin(v)+(rim?0:.0025),pz,rim?0xcca969:row?0x846134:0x876432,.68+.28*rand()+.24*(1-u)]
    })
   }
  }
 }
 egg(0x84904d,0,-.003,-.43,.099,.084,.14)
 egg(0x879151,0,.031,-.548,.096,.098,.123,0,0,0,18)
 egg(0xe4c383,0,-.025,-.581,.086,.053,.098)
 for(const h of [-1,1]){
  egg(0x151721,h*.073,.066,-.601,.019,.022,.021)
  egg(white,h*.085,.074,-.612,.005,.005,.005)
  rigID=h
  surface(12,11,(a,i)=>{
   const k=i/11,q=.108*(1-.32*k)*Math.sqrt(1-k*k)
   return [h*(.22+.43*k),-.044-.079*k+.379*q*cos(a),-.241+.28*k-.08*sin(k*PI)+q*sin(a),0x849553,.78+rand()*.35]
  })
  rigID=0
  egg(0x879f4c,h*.21,-.084,.36,.123,.046,.087,0,-h*.65)
 }
 species.turtle=geometry()
 egg(0xae5c3b,0,.202,.06,.28,.327,.324,.54,0,0,24)
 egg(0xb95435,0,-.023,-.127,.245,.198,.207)
 for(let n=0;n<8;n++){
  const a=n*PI/4
  function tentacle(u){
   const l=.105+.626*u,b=a+.27*sin(u*8+n*1.7)
   return [l*cos(b),-.075-.35*u+.142*sin(7*u+n*.31),l*sin(b)]
  }
  surface(10,24,(b,j)=>{
   const u=j/24,r=.103*(1-u*.96),[x,y,z]=tentacle(u)
   return [x+r*cos(b)*sin(a),y+r*sin(b),z-r*cos(b)*cos(a),sin(b)<-.68?0xe39069:0xb45536,.74+rand()*.42]
  })
  for(let j=0;j<12;j++){
   const u=.18+j*.062,[x,y,z]=tentacle(u),r=.038*(1-u*.84)
   egg(0xf1b498,x,y-.098*(1-u*.96),z,r,.013,r,0,0,0,6)
  }
 }
 for(const h of [-1,1]){
  egg(0xe9aa68,h*.184,.065,-.232,.078,.078,.086)
  egg(dark,h*.197,.068,-.302,.048,.024,.029)
 }
 species.octopus=geometry()
 // A spotted eagle ray. Cambered wings roll down from the leading edge
 // to the trailing tip, with a whip tail streaming behind.
 surface(20,38,(a,j)=>{
  const x=(j-19)/38,u=abs(x)*2,r=pow(max(0,1-u),.65)
  const z=.036+.109*u*u+sin(a)*r*(.178+.066*(1-u))
  const y=cos(a)*r*(.029+.03*pow(1-u,5))+.016*u
  return [x,y,z,cos(a)<0?0xb8e3d7:0x25485c,.76+.2*cos(a)+.19*u]
 })
 for(const sign of [-1,1]){
  egg(0x243d4f,sign*.047,.021,-.157,.022,.018,.044)
  egg(0x0c1619,sign*.063,.03,-.17,.009,.009,.012)
  for(let j=1;j<8;j++)for(let i=-2;i<=2;i++){
   const u=j*.11,x=u*.5,r=pow(1-u,.65)
   const z=.036+.109*u*u+i*.056*r+.01*cos(j*17)
   const y=.016*u+r*(.029+.03*pow(1-u,5))*Math.sqrt(1-(i*.26)**2)
   egg(0xabbfc5,x*sign,y,z,.008,.003,.007,0,0,0,5)
  }
 }
 egg(0x284358,0,-.002,-.183,.062,.029,.066)
 bar(0x2b465a,[0,0,.17],[0,-.011,.754],.012,.001)
 species.ray=geometry()
 const animals=[]
 const ripples=waveTexture(),immersed={value:0}
 function animate(mat,name,phase){
  const mammal=name==='whale'||name==='dolphin'
  const bend=mammal?`
    float z=max(0.,position.z+.082);
    float roll=stroke-z*4.65;
    float flex=.344*z*z*sin(roll);
    float dy=.344*z*(2.*sin(roll)-4.65*z*cos(roll));
    if(finID>1.5){
      float u=.507;
      flex=.344*u*u*sin(stroke-u*4.65);
      dy=.59*sin(stroke-u*4.65-1.65);
      flex+=dy*(position.z-.425);
    }
    if(abs(finID)==1.){
      float k=max(0.,abs(position.x)-.105);
      float flap=.223*sin(stroke*.65+finID*.37);
      transformed.y+=k*flap;
      objectNormal.x-=finID*flap*objectNormal.y;
    }else{
      transformed.y+=flex;
      transformed.z-=position.y*dy*.9+abs(flex)*.086;
      objectNormal.z-=objectNormal.y*dy;
    }
   `:name==='ray'?`
    float span=abs(position.x);
    float phase=stroke-span*3.2-position.z*2.4;
    transformed.y+=span*span*.67*sin(phase);
    objectNormal.x-=sign(position.x)*span*(1.34*sin(phase)-2.144*span*cos(phase))*objectNormal.y;
    transformed.x+=sin(stroke-4.*position.z)*max(0.,position.z-.23)*.09;
   `:name==='turtle'?`
    float wing=sin(stroke-.81*abs(position.x)+finID*.07);
    if(abs(finID)>.5){
     transformed.y+=max(abs(position.x)-.26,0.)*.69*wing;
     transformed.z+=max(abs(position.x)-.26,0.)*.21*cos(stroke);
     objectNormal.x-=objectNormal.y*finID*.69*wing;
    }`:name==='octopus'?`
    float r=max(length(position.xz)-.23,0.);
    transformed.y+=sin(stroke+position.z*6.+2.*position.x)*r*.32;
    transformed.xz*=1.+sin(stroke*.8+r*6.)*.06;
    transformed.y*=1.-.051*sin(stroke*.8);`:`
    float z=max(0.,position.z+.14);
    float beat=stroke;
    #ifdef USE_INSTANCING
      beat+=dot(instanceMatrix[3].xyz,vec3(.47,.13,.39));
    #endif
    transformed.x+=sin(beat-position.z*5.)*z*z*.33;
    objectNormal.z-=objectNormal.x*sin(beat-position.z*5.)*z*.64;`
  mat.onBeforeCompile=shader=>{
   shader.uniforms.stroke=phase;shader.uniforms.tide=clock
   shader.uniforms.oceanTex={value:ripples};shader.uniforms.immersed=immersed
   // Transform normals alongside positions, including the fluke hinge.
   shader.vertexShader='uniform float stroke; attribute float finID; varying vec3 uvSkin,swPos;\n'+shader.vertexShader
     .replace('#include <begin_vertex>','')
     .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n#include <begin_vertex>\n'+bend+`
       uvSkin=position;
       #ifdef USE_INSTANCING
        swPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
       #else
        swPos=(modelMatrix*vec4(transformed,1.)).xyz;
       #endif
     `)
   shader.fragmentShader='varying vec3 uvSkin,swPos; uniform sampler2D oceanTex; uniform float tide,immersed;\n'+shader.fragmentShader
     .replace('#include <color_fragment>',`#include <color_fragment>
       vec2 skin=vec2(uvSkin.z,uvSkin.y+.43*abs(uvSkin.x));
       vec4 fleck=texture2D(oceanTex,skin*vec2(1.72,2.1));
       vec4 fine=texture2D(oceanTex,skin*vec2(6.2,12.3));
       diffuseColor.rgb*=.84+.23*fleck.g+.105*fine.r;
       ${name==='whale'?`
       float scar=smoothstep(.64,.93,fine.a)*smoothstep(.43,.85,fleck.r);
       diffuseColor.rgb+=vec3(.14,.153,.159)*scar;
       float throat=smoothstep(.0,.07,-uvSkin.z)*smoothstep(.06,.09,-uvSkin.y)
                   *(1.-smoothstep(.086,.119,abs(uvSkin.x)));
       float groove=cos(uvSkin.x*813./(1.+(uvSkin.z+.22)*.26));
       diffuseColor.rgb*=1.-.34*throat*smoothstep(.11,.94,groove);
       `:name==='turtle'?`
       diffuseColor.rgb*=1.-.42*fine.b+.12*fleck.r;
       `:name==='octopus'?`
       diffuseColor.rgb*=.81+.36*fine.r+.31*fleck.b;
       `:''}
       if(immersed>.5){
        if(swPos.y> -4.)discard;
        vec2 q=(swPos.xz-swPos.y*vec2(.42,-.51))*.084;
        vec4 flow=texture2D(oceanTex,q*.61+tide*vec2(.014,.026));
        vec4 caustic=texture2D(oceanTex,q+.075*flow.xy-tide*vec2(.033,.016));
        float l=(caustic.b+flow.b*.56)*smoothstep(-54.,-4.,swPos.y);
        diffuseColor.rgb*=vec3(.64,.98,1.12)+l*vec3(.68,1.18,1.41);
       }
      `)
     .replace('#include <opaque_fragment>',`
      float edgeGlint=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      outgoingLight+=mix(vec3(.111,.157,.195),vec3(.009,.066,.097),immersed)*edgeGlint;
      if(immersed>.5){
       outgoingLight+=vec3(.002,.024,.041)*smoothstep(0.,24.,length(vViewPosition));
      }
      #include <opaque_fragment>`)
  }
  mat.customProgramCacheKey=()=>name+'-ripples'
  mat.roughness=mammal?.305:.54
 }
 function animal(parent,name,size){
  const mat=paint.clone(),phase={value:0}
  animate(mat,name,phase)
  const m=new T.Mesh(species[name],mat);m.scale.setScalar(size)
  m.name=name
  parent.add(m);animals.push({m,phase,name,offset:rand()*tau})
  return m
 }
 const companion=animal(world,'dolphin',3.5)
 companion.name='DolphinMount'
 const great=animal(world,'whale',16.7)
 great.name='HumpbackMount'
 const visitors=Array.from({length:8},()=>animal(coast,'whale',16.7))
 const garden=makeGardens(world,clock,ripples,day)
 const rays=Array.from({length:4},(_,j)=>animal(deep,'ray',3.74+.66*cos(j)))
 const pod=[]
 for(const [name,n,size] of [['dolphin',7,3.38],['turtle',5,1.72],['shark',3,4.1],['octopus',4,1.76]]){
  for(let i=0;i<n;i++)pod.push({m:animal(name==='shark'||name==='octopus'?deep:coast,name,size*(i===0?1:.64+.37*rand())),name,i})
 }
 const proxy=new T.Object3D()
 function copies(g,geo,mat,count){
  const m=new T.InstancedMesh(geo,mat,count);m.frustumCulled=false;g.add(m);return m
 }
 function locate(m,j,x,y,z,w,h,d,a,tilt=0){
  proxy.position.set(x,y,z);proxy.scale.set(w,h,d);proxy.rotation.set(tilt,a,0,'YXZ')
  proxy.updateMatrix();m.setMatrixAt(j,proxy.matrix)
 }
 const schools=[]
 for(let i=0;i<5;i++){
  const mat=paint.clone()
  mat.color.set([0xffd59a,0xffb373,0x80e5ff,0xfff5af,0xff734b][i])
  const stroke={value:0}
  animate(mat,'fish',stroke)
  const flock=copies(deep,species.fish,mat,33)
  schools.push({flock,stroke,points:Array.from({length:33},()=>[rand()*9-4.5,rand()*4-2,rand()*7-3.5,.35+.62*rand()])})
 }
 // Translucent bells with long luminous tendrils.
 surface(18,8,(a,j)=>{
  const v=j/8*1.69
  return [sin(v)*.49*cos(a),.53*cos(v),sin(v)*.49*sin(a),0x65ecff]
 })
 for(let j=0;j<9;j++){
  const a=tau*j/9
  surface(5,10,(b,n)=>{
   const p=n*.1,r=.027*(1.03-p)
   return [.31*cos(a)+r*cos(b)+sin(7*p+a)*.07,-p*(.86+.44*cos(a)),.31*sin(a)+r*sin(b),0xbfabff]
  })
 }
 const bell=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.49,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})
 const veil=bell.clone()
 veil.onBeforeCompile=shader=>{
  shader.uniforms.tide=clock
  shader.vertexShader="uniform float tide;\n"+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float p=tide*2.71+instanceMatrix[3].x*.14;
    float pulse=sin(p-max(-position.y,0.)*3.4);
    transformed.xz*=1.+.135*pulse;
    transformed.y-=.125*position.y*pulse;
    transformed.x+=max(0.,-position.y)*.12*cos(p+position.y*1.8);
  `)
 }
 const jellies=copies(deep,geometry(),veil,23)
 // Fading water column, top-light ripples and moving shafts of sunlight.
 const sky=new T.Mesh(new T.SphereGeometry(285,32,18),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{clock,ripples:{value:ripples}},
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d; uniform float clock; uniform sampler2D ripples;
  void main(){
   vec3 r=normalize(d);
   vec3 light=normalize(vec3(.39,.68,-.69));
   float s=max(0.,dot(r,light)),h=smoothstep(-.34,.9,r.y);
   vec2 p=r.xz/max(.2,.97+r.y);
   float t=clock*.016;
   vec4 broad=texture2D(ripples,p*.53+vec2(.28*t,-t*.43));
   vec4 small=texture2D(ripples,p*vec2(1.64,1.8)+.084*broad.xy+t);
   vec2 uv=vec2(p.x-.42*p.y,p.y*.29);
   vec4 rays=texture2D(ripples,uv*vec2(1.61,.91)+t*.62+.083*broad.zw);
   vec3 col=mix(vec3(.001,.022,.061),vec3(.012,.349,.439),h);
   float beam=s*pow(.27+.74*rays.r,2.)+.09*small.r;
   col+=vec3(.026,.167,.205)*beam*smoothstep(-.39,.37,r.y);
   col+=vec3(.106,.359,.389)*pow(s,8.)*(.43+small.r*.39);
   float dist=max(.27,-4.-cameraPosition.y);
   vec2 seaP=(r.xz*dist/max(.04,r.y)+cameraPosition.xz)*.029;
   vec4 swell=texture2D(ripples,seaP*.51+t*.63);
   vec4 foam=texture2D(ripples,seaP+vec2(-.6*t,t)+swell.xy*.13);
   float facets=.47*swell.r+.32*foam.b+.21*foam.r;
   float window=smoothstep(.22,.76,r.y+.11*swell.r);
   col+=window*vec3(.11,.29,.31)*(facets-.31);
   col+=vec3(.43,.596,.613)*pow(s,114.)*(.45+1.06*facets);
   col=mix(vec3(.002,.046,.105),col,smoothstep(-.02,.23,r.y));
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`
 }))
 sky.renderOrder=-100;deep.add(sky)
 const bedMat=new T.ShaderMaterial({uniforms:{clock},vertexShader:`
 varying vec3 point;
 void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  p.y+=.34*sin(p.x*.19)*cos(p.z*.27)+.062*sin(p.x*.9+p.z*.85);
  point=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;
 }`,fragmentShader:`
 varying vec3 point;uniform float clock;
 void main(){
  vec2 p=point.xz;
  float t=clock*.57;
  vec2 w=p*.88+sin(p.yx*1.46+t)*.56+cos(p*1.76-t)*.36;
  float a=abs(sin(w.x+t)+cos(w.y-t)+.61*cos(1.85*w.x+.88*w.y+t));
  float b=abs(cos(w.x+t*.46)+sin(w.y+.25*t)+.45*sin(1.48*w.x-.9*w.y+t));
  float caustics=pow(.08/(.08+min(a,b)),1.68);
  float grain=fract(sin(dot(floor(p*25.),vec2(27.412,55.343)))*3791.);
  float bed=.52+.18*sin(p.x*.26)*cos(p.y*.23)+.16*grain+.07*cos(p.y*5.+sin(p.x*.96));
  vec3 col=vec3(.26,.50,.45)*bed+caustics*vec3(.085,.34,.31);
  float d=distance(cameraPosition,point);
  gl_FragColor=vec4(mix(col,vec3(.002,.046,.105),smoothstep(6.,98.,d)),1.);
  #include <colorspace_fragment>
 }`})
 const floor=new T.Mesh(new T.PlaneGeometry(300,300,132,132),bedMat)
 floor.rotation.x=-PI/2;deep.add(floor)
 // A repeating bank of independently scattered reef outcrops. Wrap the
 // individual sites beyond the fog instead of shifting the whole seabed.
 const rock=paint.clone()
 rock.onBeforeCompile=shader=>{
  shader.uniforms.reefTex={value:ripples}
  shader.uniforms.tide=clock
  shader.vertexShader='varying vec3 reefPos; uniform float tide;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   if(color.g>color.r*1.94&&color.g>color.b*1.59)
     transformed.x+=max(position.y,0.)*.093*sin(position.y+tide+position.z);
   reefPos=(instanceMatrix*vec4(transformed,1.)).xyz;`)
  shader.fragmentShader='varying vec3 reefPos; uniform sampler2D reefTex; uniform float tide;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 uv=reefPos.xz+reefPos.y*vec2(.27,.8);
   vec4 broad=texture2D(reefTex,uv*.15);
   vec4 pores=texture2D(reefTex,uv*.68);
   vec4 shafts=texture2D(reefTex,uv*.06+tide*.017+.056*broad.rg);
   float grain=.36+.44*pores.r+.29*broad.r+.275*shafts.b;
   diffuseColor.rgb*=grain*vec3(.63,.85,.98)*(.36+.64*smoothstep(-64.6,-61.8,reefPos.y));`)
 }
 const reef=[]
 for(let variant=0;variant<6;variant++){
  for(let i=0;i<6;i++){
   const x=rand()*6-3,z=rand()*6-3,h=rand()*2.3+.75
   add(new T.DodecahedronGeometry(1,0).scale(1.5,h,1.8),[0x276369,0x376e71,0x404e5c,0x337971][i%4],x,0,z,rand()*.29,rand()*6)
  }
  const colour=[0xee4653,0xf58c37,0xcb5088,0xff9b58,0xc44273,0xe37036][variant]
  for(let k=0;k<12;k++){
   const x=rand()*6-3,z=rand()*6-3
   if(variant%3===0){
    const y=1.68+rand()*1.52
    bar(0x955a47,[x,0,z],[x+.23,y*.98,z],.24,.139)
    for(let n=0;n<4;n++){
     const phase=rand()*tau,dx=.27*cos(phase),dz=.27*sin(phase)
     surface(15,3,(a,j)=>{
      const r=[.079,.88,1,.034][j]*(1.17-.16*n)*(1+.093*sin(7*a+phase)+.057*sin(3*a+phase))
      const v=y*(.32+.22*n)+[0,.107,.183,.131][j]+r*(.047*sin(3*a+phase)+.119*sin(a))
      return [x+.07*n+dx+r*cos(a),v,z+dz+r*sin(a),j===2?0xf0b57c:colour,j===0?.48:j===1?.76:1]
     })
    }
   }else if(variant%3===1){
    const y=1.43+rand()*2.1
    bar(colour,[x,0,z],[x+.48,y,z+.29],.129,.083)
    for(let i=0;i<5;i++){
     const u=.27+.13*i,b=[x+.48*u,u*y,z+.29*u],v=[b[0]+sin(i*2.42)*.81,b[1]+.66,b[2]+cos(i*2.42)*.81]
     bar(colour,b,v,.098,.048,5)
     for(const dir of [-1,1]){
      const skew=.071*rand()
      bar(0xffb578,v,[v[0]+dir*(.14+skew),v[1]+.14+rand()*.38,v[2]+skew],.054,.019,5)
     }
    }
   }else{
    const y=1+rand()*2.92
    const phase=rand()*tau
    surface(11,7,(a,k)=>{
     const v=[0,.31,.59,.84,.98,1,.95,.54][k]
     const radius=[.18,.211,.342,.452,.385,.328,.256,.127][k]*(1+.099*sin(3*a+phase))
     const l=v*v*.64
     return [x+cos(a)*radius+l*cos(phase),y*v+.099*sin(3*a+phase)*v,z+sin(a)*radius+l*sin(phase),
      k>5?0x321d46:k===5?0xe6a0ea:0xab688d,.64+.36*v]
    })
   }
  }
  for(let j=0;j<14;j++){
   const x=rand()*9-4.5,z=rand()*9-4.5,h=1+rand()*3
   surface(4,6,(a,i)=>{
    const u=i/6
    return [x+.23*(1-u)*cos(a)+.56*sin(6*u),h*u,z+.13*(1-u)*sin(a)+u*.24,0x32ae82,.4+.7*u]
   })
  }
  const m=copies(deep,geometry(),rock,19)
  const spots=Array.from({length:19},()=>[rand()*144,rand()*144,.47+rand()*1.64,rand()*tau])
  reef.push({m,spots})
 }
 const frustum=new T.Frustum(),clipMatrix=new T.Matrix4(),bounds=new T.Sphere()
 const motes=copies(deep,new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:0xb8f7ff,transparent:true,opacity:.39,depthWrite:false}),540)
 const dust=Array.from({length:540},()=>[rand()*44,rand()*44,rand()*44,.009+.019*rand()])
 const bubbles=copies(world,new T.SphereGeometry(1,7,5),bell.clone(),40)
 bubbles.material.vertexColors=false;bubbles.material.color.set(0x9aecff)
 function loop(x,ref,span){
  return x+Math.round((ref-x)/span)*span
 }
 // A single pool for the breath plumes, breaking wakes and suspended
 // spray. Impacts deposit foam at a fixed point even as the pod moves on.
 const washGeo=new T.PlaneGeometry(2,2,10,10).rotateX(-PI/2)
 const froth=new T.InstancedBufferAttribute(new Float32Array(32*2),2)
 washGeo.setAttribute('froth',froth)
 const wash=copies(coast,washGeo,new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{clock,ripples:{value:ripples}},
  vertexShader:`
    attribute vec2 froth; uniform float clock;
    varying vec2 local,foamy,xw;
    void wave(vec2 p,vec2 k,float h,float w,inout vec3 d,inout vec3 s){
     d.y+=h*sin(dot(p,k)+clock*w);
    }
    void main(){
     vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
     local=position.xz; xw=p.xz; foamy=froth;
     vec2 xz=xw; vec3 delta=vec3(0.),swell=vec3(0.);
     ${swellGLSL}
     p.y+=delta.y*(1.-smoothstep(57.,290.,distance(cameraPosition.xz,p.xz)))+.093;
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
  fragmentShader:`
    uniform sampler2D ripples; uniform float clock;
    varying vec2 local,foamy,xw;
    void main(){
     vec4 base=texture2D(ripples,xw*.103+vec2(.043,.024)*clock);
     vec4 fleck=texture2D(ripples,xw*.227+base.rg*.16-vec2(.072,.16)*clock);
     float r=length(local)+.21*(base.r-.5)+.15*(fleck.g-.5);
     float ring=1.-smoothstep(.013,.26,abs(r-foamy.y));
     float foam=(ring*.85+.36*(1.-smoothstep(.11,.9,r)))*(.28+.82*base.b+.91*fleck.b+.53*fleck.a);
     vec3 col=${day?'vec3(.83,.98,1.)':'vec3(.094,.217,.31)'};
     gl_FragColor=vec4(col,foamy.x*clamp(foam,0.,.94)*(1.-smoothstep(.79,1.,r)));
    }`
 }),32)
 wash.renderOrder=4
 function foam(x,z,angle,w,d,amount,ring=.49){
  if(wash.count===32||amount<.002)return
  froth.setXY(wash.count,amount,ring)
  locate(wash,wash.count++,x,sea,z,w,1,d,angle)
 }
 // Irregular curtains rise where the flank pushes the water outwards.
 // Their crests tear open before the ballistic droplets fall back.
 const wallGeo=new T.PlaneGeometry(1,1,76,12)
 const impact=new T.InstancedBufferAttribute(new Float32Array(12),1)
 wallGeo.setAttribute('impact',impact)
 const fans=copies(coast,wallGeo,new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  uniforms:{ripples:{value:ripples}},
  vertexShader:`
   attribute float impact; varying vec2 coords; varying float age;
   void main(){
    float a=uv.x*6.283185;
    age=impact;
    float f=age*1.38;
    float h=(.76+.18*sin(a*8.))*(.71+.25*sin(17.*a+.51)+.19*sin(29.*a));
    float jet=max(0.,9.1-6.72*f)*f;
    float flare=uv.y*(.7+f*2.)+1.27*f;
    vec3 p=vec3(cos(a)*(1.1+flare),jet*h*uv.y-.19,sin(a)*(3.61+flare)-f*.74);
    coords=vec2(uv.x,uv.y-f*.23);
    gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying vec2 coords; varying float age; uniform sampler2D ripples;
   void main(){
    vec4 u=texture2D(ripples,vec2(4.*coords.x,coords.y*.5-age*.22));
    vec4 v=texture2D(ripples,vec2(8.*coords.x,coords.y*.78)+.073*u.xy);
    float d=coords.y+.31*age;
    float sheet=.4*u.g+.43*v.r+.35*v.b;
    float a=(1.-smoothstep(.36,.92,d))*smoothstep(.043,.45,sheet-d*.56);
    a*=smoothstep(0.,.11,age)*(1.-smoothstep(.51,1.,age));
    gl_FragColor=vec4(${day?'vec3(.89,.98,1.)':'vec3(.086,.247,.32)'},.84*a);
   }`
 }),12)
 fans.renderOrder=5
 function fan(x,z,angle,strength,age){
  const f=age/(1.02*Math.sqrt(strength))
  if(f>1||fans.count===12)return
  impact.setX(fans.count,f)
  locate(fans,fans.count++,x,sea,z,strength,strength,strength,angle)
 }
 const maxDrops=1590
 const points=new T.BufferGeometry()
 const dropPos=new T.Float32BufferAttribute(new Float32Array(maxDrops*3),3)
 const dropData=new T.Float32BufferAttribute(new Float32Array(maxDrops*2),2)
 points.setAttribute('position',dropPos);points.setAttribute('spray',dropData)
 const mist=new T.Points(points,new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`
    attribute vec2 spray; varying float opacity;
    void main(){
     vec4 p=viewMatrix*vec4(position,1.);
     gl_Position=projectionMatrix*p; opacity=spray.y;
     gl_PointSize=clamp(760.*spray.x/max(.1,-p.z),1.,85.);
    }`,
  fragmentShader:`
    varying float opacity;
    void main(){
     float d=length(gl_PointCoord-.5)*2.;
     float fleck=fract(sin(dot(gl_PointCoord,vec2(17.42,36.88)))*426.9);
   gl_FragColor=vec4(${day?'vec3(.936,.985,1.)':'vec3(.224,.36,.53)'},opacity*(1.-smoothstep(.05,.98,d))*(.73+.53*fleck));
    }`
 }))
 mist.frustumCulled=false;mist.renderOrder=5;coast.add(mist)
 let drops=0
 function dot(x,y,z,r,a){
  if(drops>=maxDrops||a<=.001)return
  dropPos.setXYZ(drops,x,y,z)
  dropData.setXY(drops++,r,a)
 }
 const specs=Array.from({length:570},()=>[rand(),rand(),rand(),rand()*tau])
 const spout=vec()
 function blow(m,t){
  if(t<=0||t>2.15)return
  spout.set(0,.117,-.257).multiplyScalar(m.scale.x).applyQuaternion(m.quaternion).add(m.position)
  for(const [a,b,c,az] of specs){
   const u=t-a*.87
   if(u<0||u>1.6)continue
   const w=u*(1.57*c+.25),h=(9.5+4.2*b)*u-6.02*u*u
   const y=spout.y+h*.81
   const size=.057+u*(a>.37?.57:.19)
   if(y>sea)dot(spout.x+w*cos(az)-u*1.03,y,spout.z+w*sin(az),size,(1-u/1.6)*.33)
  }
 }
 function crash(x,z,angle,strength,age){
  if(age<0||age>3.4*strength+.4)return
  fan(x,z,angle,strength,age)
  const u=age/(3.4*strength+.4)
  foam(x,z,angle,(4+9*u)*strength,(7+7*u)*strength,1-u,.29+u*.56)
  const q=cos(angle),c=sin(angle)
  for(let k=0;k<(strength>.69?570:84);k++){
   const [a,b,d,az]=specs[k],v=age/Math.sqrt(strength)-a*.32
   if(v<0||v>2.04)continue
   const outward=v*(2.8+d*4.2),h=v*(2+b*8.36)-5.31*v*v
   if(h<0)continue
   const dx=(1.55+outward)*cos(az),dz=(4.6+outward)*sin(az)-v*1.4
   const size=strength*(k%3===0?.093:k%5===0?.48:.175)*(1.16-v*.33)
   dot(x+strength*(dx*q+dz*c),sea+h*strength,z+strength*(dz*q-dx*c),size,k%5===0?.28-v*.12:.68-v*.32)
  }
 }
 let lastMode='',arrival=0,wasNear=false,reefStart=0,leapTime=-10,leapX=0,leapZ=0,leapYaw=0
 const soften=(a,b,t)=>T.MathUtils.smoothstep(t,a,b)
 const inSea=(x,z,r)=>distanceInland(x,z)<-r&&!shoreStructures.some(o=>abs(x-o.x)<o.w*.5+r&&abs(z-o.z)<o.d*.5+r)
 return function marine(t,cam,s){
  const {x,y,z,mode,yaw}=s
  const under=!!s.underwater
  immersed.value=under?1:0
  deep.visible=under;sub.visible=mode==='sub';companion.visible=mode==='dolphin'
  world.visible=true;coast.visible=under||y<195
  great.visible=mode==='whale'
  bubbles.visible=under&&(sub.visible||companion.visible||great.visible)
  garden(cam,s)
  let near=Math.hypot(x-1306,z-226)<65
  if(near&&!wasNear)reefStart=t
  wasNear=near
  if(lastMode!==mode){arrival=t;lastMode=mode}
  if(!coast.visible)return
  const time=t-arrival,show=t-reefStart
  clock.value=t%12000
  wash.count=0;fans.count=0;drops=0
  if(companion.visible||sub.visible||great.visible){
   const craft=sub.visible?sub:great.visible?great:companion
   craft.position.set(x,y+.07*sin(t*2.7),z)
   const slope=s.vyJump?Math.atan2(s.vyJump,8.6):s.pitch||0
   craft.rotation.set(slope+(companion.visible?.041*cos(t*4.7):0),yaw,s.bank||0,'YXZ')
   if(great.visible){
    const f=t*1.58
    craft.rotation.x+=.028*sin(f);craft.rotation.z+=.024*cos(f*.65)
    if(!under){
     foam(x,z,yaw,5.92,12.7,.85)
     blow(great,t%10-.29)
    }
   }
   bubbles.position.set(x,y,z);bubbles.rotation.y=yaw
   bubbles.scale.setScalar(great.visible?2.2:1)
   for(let i=0;i<40;i++){
    const u=(t*.82+i*.618)%1,r=(.014+.054*u)*(1-u*u)
    locate(bubbles,i,(i%2?1:-1)*(sub.visible?1.31:.18)+u*.47*cos(i*7),u*u*1.53+.17*sin(i*13),1.93+u*6.1,r,r,r,0)
   }
   bubbles.instanceMatrix.needsUpdate=true
   if(companion.visible&&s.vyJump>8.5&&t-leapTime>.3){
    leapTime=t;leapX=x;leapZ=z;leapYaw=yaw
   }
   if(companion.visible&&!under)crash(leapX,leapZ,leapYaw,.41,t-leapTime)
  }
  for(const {phase,name,offset} of animals){
   const rate=name==='whale'?1.58:name==='dolphin'?4.7:name==='shark'?2.9:name==='turtle'?1.96:2.18
   phase.value=t*rate+offset+.26*sin(t*.82+offset)
  }
  if(mode==='zenji'&&s.swimming&&!under){
   const a=s.facing??yaw,k=soften(.1,3.4,s.speed)
   foam(x,z,a,.78,1.1,.27+.12*k)
   foam(x+.76*sin(a),z+.76*cos(a),a,1.16,1.67,.39*k)
  }
  // Surface wildlife ducks under an approaching hull or swimmer. The
  // clearance blends over the approach so a breaching pod stays continuous.
  const hull=mode==='boat'?s.vehicle.radius:mode==='sub'?3.2:mode==='dolphin'||mode==='zenji'&&s.swimming?1.2:0
  const clearance=(a,b,r)=>hull?Math.hypot(a-x,b-z)-hull-r:Infinity
  // Reserve a clear view of the rider when surfacing, swimming or
  // turning the camera. Keep nearby swimmers outside the lens path.
  const eye=cam.position,dx=x-eye.x,dy=y+1-eye.y,dz=z-eye.z
  const length2=max(.01,dx*dx+dy*dy+dz*dz)
  function inViewPath(px,py,pz,r){
   if(!under&&!great.visible)return false
   const u=px-eye.x,v=py-eye.y,w=pz-eye.z
   const q=max(0,min(1,(u*dx+v*dy+w*dz)/length2))
   const dist=(u-q*dx)**2+(v-q*dy)**2+(w-q*dz)**2
   return dist<(r+(great.visible?1.64:.5))**2
  }
  const tracks=whales(s)
  visitors.forEach((m,i)=>{
   const a=tracks[i]
   m.visible=!!a&&!inViewPath(a.x,a.y,a.z,.51*a.size)
   if(!m.visible)return
   m.position.set(a.x,a.y,a.z);m.scale.setScalar(a.size)
   m.rotation.set(a.pitch,a.yaw,a.roll,'YXZ')
   if(!under){
    blow(m,a.blow)
    const touch=1-soften(.1,2.19+abs(sin(a.pitch))*6,abs(a.y-sea))
    foam(a.x,a.z,a.yaw,a.size*.325,a.size*.756,.84*touch)
   }
  })
  if(!under&&Math.hypot(x-1306,z-226)<181&&!(great.visible&&s.vehicle?.id==='breach')&&clearance(1303,208,7)>7){
   const u=(t+1.2)%24
   crash(...breachPath(6.56),1.36,u-6.56)
   crash(...breachPath(4.14),.82,u-4.14)
   crash(...breachPath(4.64),.71,u-4.64)
   crash(...breachPath(18.9),.48,u-18.9)
  }
  if(under)rays.forEach((m,i)=>{
   const a=t*.168+i*2.05,px=loop(1300+i*14+16*sin(a),x,76),pz=loop(222+i*8-16*cos(a),z,71)
   const h=max(-15.1+3.4*sin(a*.91),reefFloor(px,pz)+4.1)
   m.visible=inSea(px,pz,3)&&!inViewPath(px,h,pz,2.1)
   m.position.set(px,h,pz);m.rotation.set(.09*cos(a*.91),-PI*.5-a,.116*sin(a*1.4),'YXZ')
  })
  for(const {name,m,i} of pod){
   const dolphin=name==='dolphin',shark=name==='shark',octo=name==='octopus'
   const p=time*(dolphin?.333:shark?.183:octo?.095:.076)+i*(dolphin?.62:1.42)
   const radius=dolphin?14:shark?22:octo?8:19
   const cx=loop(1306+sin(i*4.1)*19,x,111)
   const cz=loop(226+i*9,z,105)
   let px=cx+radius*sin(p),pz=cz-radius*cos(p),turn=-PI*.5-p
   let h=sea-.24,tilt=0,roll=.08*sin(p*3)
   if(dolphin){
    if(i<4){
     const q=show*.282+i*.201+.22
     const r=18+i*1.42
     const path=v=>[loop(1303+r*sin(v),x,112),loop(225-r*cos(v),z,112),-PI*.5-v]
     ;[px,pz,turn]=path(q)
     const wave=waterline(px,pz,clock.value,cam),v=q*4.61
     h=sea-.99+wave+2.49*sin(v)
     tilt=Math.atan2(3.24*cos(v),r*.282)
     if(!under&&inSea(px,pz,4)&&clearance(px,pz,2)>3.5){
      const age=(v+tau-2.724)%tau/1.3
      crash(...path(q-.282*age),.346,age)
     }
    }else{
     h=-18.2+3.55*sin(p*2.41)
     tilt=.37*cos(p*2.41)
    }
   }else if(shark){h=-32-6*i+3*sin(p);tilt=.13*cos(p)}
   else if(octo){h=-57.91+1.23*cos(p*3);tilt=.12-.19*sin(p*3)}
   else{
    h=i<2?sea-.13+waterline(px,pz,clock.value,cam)+.15*sin(p*7):-12-5*i+2.3*sin(p)
    tilt=.113*cos(p*2.7)
   }
   if(hull&&h>sea-18&&y>sea-4){
    const gap=clearance(px,pz,dolphin?2:1)
    const avoid=1-soften(0,7,gap)
    if(avoid>0){
     h+=min(0,sea-4.5-h)*avoid
     tilt*=1-avoid
    }
   }
   const floorY=reefFloor(px,pz)
   if(under)h=max(h,floorY+(octo?2.06:3.85)+.66*sin(p*2.92))
   m.visible=(under||h>sea-2.91)&&inSea(px,pz,4)&&!inViewPath(px,h,pz,m.scale.x*.54)
   m.position.set(px,h,pz)
   m.rotation.set(tilt,turn,roll,'YXZ')
   if(m.visible&&!under){
    const reach=dolphin?1.05:.26
    const touch=1-soften(.1,reach,abs(h-sea))
    foam(px,pz,turn,m.scale.x*.325,m.scale.x*.756,.72*touch)
   }
  }
  fans.visible=fans.count>0
  if(fans.visible){impact.needsUpdate=true;fans.instanceMatrix.needsUpdate=true}
  wash.visible=wash.count>0;mist.visible=drops>0
  if(wash.visible){froth.needsUpdate=true;wash.instanceMatrix.needsUpdate=true}
  if(mist.visible){points.setDrawRange(0,drops);dropPos.needsUpdate=true;dropData.needsUpdate=true}
  if(!under)return
  sky.position.copy(cam.position)
  floor.position.set(x,-64,z)
  cam.updateMatrixWorld()
  frustum.setFromProjectionMatrix(clipMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  for(const {m,spots} of reef){
   let count=0
   for(const [a,b,r,q] of spots){
    bounds.center.set(loop(a,x,144),-64.29,loop(b,z,144))
    bounds.radius=r*6.8
    if(reefFloor(bounds.center.x,bounds.center.z)<-59&&frustum.intersectsSphere(bounds))locate(m,count++,bounds.center.x,-64.29,bounds.center.z,r,r,r,q)
   }
   m.count=count
   m.instanceMatrix.needsUpdate=true
  }
  dust.forEach(([a,b,c,r],j)=>locate(motes,j,loop(a+sin(t*.27+j),x,44),loop(b+t*.29,y,44),loop(c,z,44),r,r,r,0))
  motes.instanceMatrix.needsUpdate=true
  schools.forEach(({flock,points,stroke},i)=>{
   stroke.value=t*(10+i*.66)
   const u=time*.187+i*1.27+1.81
   const x0=loop(1306+17*sin(u),x,68),z0=loop(226-17*cos(u),z,68)
   points.forEach(([a,b,c,r],j)=>{
    const floorY=reefFloor(x0+a,z0+c)
    const swimY=max(-18-i*8.23,floorY+7.8+1.1*sin(2.5*u))
    const fx=x0+a+.61*cos(t+j),fy=swimY+b+.36*sin(t*2+j)
    const size=inViewPath(fx,fy,z0+c,r*.59)?.0001:r
    locate(flock,j,fx,fy,z0+c,size,size*1.73,size,-PI*.5-u+.16*sin(t*8+j),sin(t*3+j)*.14)
   })
   flock.instanceMatrix.needsUpdate=true
  })
  for(let i=0;i<23;i++){
   const r=.59+.33*sin(i*5)+.094*sin(t*3+i)
   locate(jellies,i,loop(1291+17*sin(i*11)+cos(t*.74),x,79),-15-1.61*i+1.36*sin(t*.66+i),loop(212+cos(i*3.1)*18,z,75),r,1.35*r,r,i)
  }
  jellies.instanceMatrix.needsUpdate=true
 }
}
