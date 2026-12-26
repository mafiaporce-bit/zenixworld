import * as T from './three.js'
import {skyIslands,skyProfile,skyBands} from './skylands.js'
import {swellGLSL} from './spectrum.js'
const {max,min,sqrt,hypot,sin,cos,PI,round}=Math

// Find the nearest overhanging rim in the same mesh used by the camera
// and the collision sampler. Avoid launching water from a hollow in a cliff.
function outlet(b){
 const {n,xs,ys,zs}=skyProfile(b)
 const lip=skyBands.findIndex(f=>f>=.86)
 const center=round(b.fall*n/(2*PI))
 let best=-Infinity,site
 for(let q=-2;q<=2;q++){
  const i=(n+center+q)%n
  for(let j=lip-2;j<=lip+1;j++){
   const k=i+j*n
   const x=xs[k],y=ys[k],z=zs[k]
   const length=hypot(x-b.x,z-b.z)
   const score=length-.098*(b.top-y)-7.2*q*q
   if(score<=best)continue
   best=score
   let reach=b.grounded?length*.55:min(21,length*.35)
   for(let h=i;h<k;h+=n){
    const f=sqrt(max(.03,(y-ys[h])/(y+4)))
    reach=max(reach,(hypot(xs[h]-b.x,zs[h]-b.z)+6-length)/f)
   }
   if(b.grounded)reach=max(reach,hypot(xs[n+i]-b.x,zs[n+i]-b.z)+14-length)
   site={x,y,z,reach:min(reach,1.44*b.span),ux:(x-b.x)/length,uz:(z-b.z)/length}
  }
 }
 return site
}

export function makeCascades(scene,day,low,uniforms,mist){
 let seed=313323
 const r=()=>(seed=seed*16807%2147483647)/2147483647
 const P=[],F=[],I=[],V=[],A=[],J=[],M=[],W=[],K=[]
 function tile(index,j){index.push(j,j+1,j+2,j+2,j+1,j+3)}
 function billow(x,y,z,size,a,ratio,plume=0){
  tile(J,V.length/3)
  const phase=47*r()
  for(let v of [-1,1])for(let u of [-1,1]){
   V.push(x,y,z);A.push(u*size,v*size*ratio,a,phase+plume*50)
  }
 }
 for(const b of skyIslands){
  if(b.fall==null)continue
  const {x,y,z,reach,ux,uz}=outlet(b),height=y+4,seconds=sqrt(2*height/9.81)
  const radius=min(5.68,b.span*.081),count=low?4:6
  for(let strand=0;strand<count;strand++){
   const sign=strand%2===0?-1:1,main=strand<2
   const offset=main?.29:strand<4?.97:1.36
   const width=main?.81:strand<4?.39:.21
   const bend=main?sign*.27:sign*.64
   const dist=reach*(.96+(r()-.37)*(main?.14:.24))
   const bias=sign*radius*offset*(.91+.12*r()),a=14*r()
   const n=low?32:53
   // Parabolic flight time is also the texture coordinate. As the sheet
   // accelerates, the same parcel of foam stretches into longer streaks.
   for(let i=0;i<=n;i++){
    const u=i/n,v=u*u
    const along=u*dist+min(3.8,.29*dist)*sin(PI*u)-3.2
    const sideways=bias*(.53+.46*sin(2.8*u)+.63*v)+v*(2.15+2.02*sin(7.1*u+a))
    const span=radius*width*(1.03-.31*sin(3.69*u)+1.61*v)+v*v*3.1
    const j=P.length/3
    for(let edge of [-1,1]){
     const dx=along+edge*span*bend-.21*span,dy=sideways+edge*span
     P.push(x+dx*ux+dy*uz,y+.28-(height+1.2)*v,z+dx*uz-dy*ux)
     F.push(edge,u,seconds,a)
    }
    if(i)tile(I,j-2)
   }
  }
  // Separate puffs, ascending atomised spray and wind-blown sheets.
  for(let i=0;i<(low?12:22);i++){
   const f=.21+r()*.77,w=f*reach,R=(.22+.94*f)*(7+r()*13)
   billow(x+w*ux+(r()-.49)*R,y-f*f*height,z+w*uz+(r()-.49)*R,R,.17+.39*f,1.1+r()*.73)
  }
  const X=x+reach*ux,Z=z+reach*uz,R=radius*3.57+8
  for(let i=0;i<(low?10:16);i++){
   const theta=2*PI*r(),d=.77*r()
   billow(X+R*d*cos(theta),-3.2,Z+R*d*sin(theta),R*(.32+.47*r()),.67,1.42-.6*d,1)
  }
  for(let i=0;i<6;i++)billow(X+R*(r()-.51),4+R*r(),Z+R*(r()-.5),R*(.73+.53*r()),.38,.68)
  const steps=low?11:20
  for(let i=0;i<=steps;i++)for(let h=0;h<=steps;h++){
   const u=2*i/steps-1,v=2*h/steps-1,k=M.length/3
   M.push(X+u*R*1.62,-3.806,Z+v*R*1.62);W.push(u,v)
   if(i&&h){
    const l=k-steps-2
    K.push(l,l+1,k-1,k-1,l+1,k)
   }
  }
 }
 for(let i=0;i<(low?58:107);i++){
  const x=1450+(r()-.5)*2150,z=-1790-r()*1740
  const y=(i%4===0?298:150)+36*sin(.007*x)+77*(r()-.5)
  const size=125+168*r()
  billow(x,y,z,size,.09+.133*r(),.074+.133*r())
 }
 function batch(name,p,a,id,vertexShader,fragmentShader,layer=1){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('info',new T.Float32BufferAttribute(a,a.length*3/p.length))
  geo.setIndex(id)
  const mat=new T.ShaderMaterial({uniforms,defines:{DAY:+day},side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
   vertexShader:'uniform float clock; varying vec3 wp;\n'+vertexShader,
   fragmentShader:mist+fragmentShader})
  const m=new T.Mesh(geo,mat)
  m.name=name;m.renderOrder=layer;m.userData.noReflection=layer!==1
  scene.add(m)
  return m
 }
 const streams=batch('Braided falls',P,F,I,`
  attribute vec4 info;
  varying vec4 sheet;
  void main(){
   wp=position;sheet=info;
   float t=info.y*info.z-clock;
   wp.xz+=info.y*info.y*vec2(1.37*sin(2.42*t+info.w),1.19*cos(2.31*t+info.w));
   wp.xz+=info.y*vec2(.91*sin(4.33*t+info.w),.67*cos(5.03*t-info.w));
   gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
  }`,`
  varying vec4 sheet;
  void main(){
   float x=sheet.x,u=sheet.y,s=sheet.w;
   float t=u*sheet.z-clock;
   vec2 a=vec2(x*.12+s,t*.109);
   vec3 tufts=texture2D(noiseField,a).rgb;
   vec3 ropes=texture2D(noiseField,vec2(x*.41+s,t*.063)+.117*tufts.rb*u).rgb;
   vec3 grain=texture2D(noiseField,vec2(2.62*x+s,.12*t)+.39*ropes.rb+.12*tufts.bg).rgb;
   vec3 fluff=texture2D(noiseField,vec2(.41*x+s,.409*t)+.15*tufts.rb).rgb;
   vec3 tumble=texture2D(noiseField,vec2(.13*x+s,.78*t)+.11*fluff.rb).rgb;
   float plume=.38*tufts.r+.29*fluff.r+.22*ropes.g+.19*tumble.r;
   float edge=abs(x+.16*(tufts.b-.5)+sqrt(u)*.84*(fluff.r-.5)+.25*(tumble.b-.5));
   float fade=smoothstep(0.,.071,u)*(1.-smoothstep(.74,1.,abs(x)));
   float veil=1.-smoothstep(.22+.21*ropes.r-.29*u,.85+.15*fluff.g,edge);
   float foam=smoothstep(.25+.31*u,.655+.13*u,plume+.18*(grain.r-.5));
   float fluid=mix(.08+.82*ropes.r,foam,.34+.51*u);
   float strands=smoothstep(.16,.72,.38*ropes.r+.32*grain.g+.33*grain.b);
   float alpha=veil*fluid*(.45+.66*strands)*(1.-.67*smoothstep(.81,1.,u));
   alpha*=fade*(1.-.37*smoothstep(.46,.89,u));
   alpha*=.65+.66*smoothstep(.15,.8,tumble.g+.22*grain.g);
   vec3 rock=vec3(.038,.127,.134),shadow=vec3(.162,.266,.333);
   vec3 body=mix(rock,shadow,smoothstep(0.,.17,u));
   float specular=smoothstep(.27,.86,.39*ropes.r+.42*grain.b+.14*grain.g+.18*foam);
   body=mix(body,vec3(.794,.918,.973),specular);
   body+=vec3(.21,.184,.183)*foam*smoothstep(.4,.85,plume);
   body*=.63+.71*fluff.r;
   body+=vec3(.103,.135,.116)*smoothstep(.47,.82,ropes.b*.64+tumble.b*.36);
   gl_FragColor=vec4(air(body),alpha);
   #include <colorspace_fragment>
   gl_FragColor.a=alpha;
  }`)
 const spray=batch('Strait vapor',V,A,J,`
  attribute vec4 info;
  varying vec4 st;
  void main(){
   wp=position;
   float t=clock*.19+info.w;
   float spray=step(49.,info.w);
   float f=fract(t);
   float R=abs(info.x);
   wp.x+=R*(.137*sin(t)+spray*f*.6);
   wp.y+=R*1.64*spray*f;
   vec4 pt=viewMatrix*vec4(wp,1.);
   float fade=smoothstep(0.,R*1.1,-pt.z);
   fade*=1.-spray*(1.-4.*f*(1.-f));
   st=vec4(sign(info.xy),info.z*fade,info.w);
   pt.xy+=info.xy*(1.+spray*(f-.6));
   gl_Position=projectionMatrix*pt;
  }`,`
  varying vec4 st;
  void main(){
   float d=dot(st.xy,st.xy);
   if(d>=1.) discard;
   float spray=step(49.,st.w);
   vec2 q=st.xy*.271+vec2(-.013*clock+st.w,-.01*clock-.071*spray*clock);
   vec3 a=texture2D(noiseField,q).rgb;
   vec3 b=texture2D(noiseField,2.97*q+.167*a.rb).rgb;
   float h=.63*a.r+.31*b.r+.18*b.g;
   float alpha=(1.-d)*(1.-d)*smoothstep(.217,.791,h)*st.z;
   float light=.43+.17*st.y+.39*a.g+.21*spray;
   vec3 c=mix(vec3(.435,.537,.644),vec3(1.,.951,.838),light)+spray*vec3(.0,.113,.15);
   gl_FragColor=vec4(air(c),alpha);
   #include <colorspace_fragment>
   gl_FragColor.a=alpha;
  }`,2)
 const foam=batch('Plunge pool',M,W,K,`
  attribute vec2 info;
  varying vec2 site;
  void wave(in vec2 p,in vec2 k,float height,float freq,inout vec3 delta,inout vec3 crest){
   float a=dot(p,k)+clock*freq;
   delta.y+=height*sin(a);
  }
  void main(){
   wp=position;site=info;
   vec3 delta=vec3(0.),swell=vec3(0.);
   vec2 xz=position.xz;
   ${swellGLSL}
   wp.y+=delta.y*(1.-smoothstep(57.,290.,length(xz-cameraPosition.xz)));
   gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
  }`,`
  varying vec2 site;
  void main(){
   float radius=length(site);
   if(radius>=1.) discard;
   vec2 q=site*.52;
   vec3 a=texture2D(noiseField,q-clock*.011).rgb;
   vec3 b=texture2D(noiseField,q*2.73+.194*a.rb-clock*.057).rgb;
   vec3 c=texture2D(noiseField,q*5.4+.17*b.rb-clock*.072).rgb;
   float d=radius+.28*(a.b-.5)+.16*(b.r-.5);
   float ripple=.5+.5*sin(27.*d-2.72*clock+.8*b.g);
   float spread=smoothstep(.23,.75,.89*b.g+.28*c.b+.22*ripple-.15*radius);
   float alpha=(1.-smoothstep(.07,.91,d))*(.28+.62*spread)*(1.-smoothstep(.78,.99,radius));
   vec3 tint=mix(vec3(.037,.388,.315),vec3(.903,.982,.955),spread);
   gl_FragColor=vec4(air(tint),alpha);
   #include <colorspace_fragment>
   gl_FragColor.a=alpha;
  }`,0)
 return (cam,visible)=>{streams.visible=spray.visible=foam.visible=visible}
}
