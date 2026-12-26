// Hippo Lagoon • a continuous Blender sculpt, deformed in bind space.
// The colour and light cameras use the same vertex program and stride data.
import * as T from './three.js'
import {close,far} from './hippoArt.js'
import {skinMap} from './hippoSkin.js'
import {wildlifeShadow} from './shadows.js'
function hide(fine){
 const b=Uint8Array.from(atob(fine?close:far),c=>c.charCodeAt(0)),d=new DataView(b.buffer)
 const n=d.getUint32(0,true),mesh=new T.BufferGeometry(),points=new Float32Array(3*n)
 const rgb=new Float32Array(3*n),zone=new Uint8Array(n),c=new T.Color()
 for(let i=0,j=4;i<n;i++,j+=10){
  for(let k=0;k<3;k++)points[i*3+k]=d.getInt16(j+2*k,true)*.0001
  c.setRGB(b[j+6]/255,b[j+7]/255,b[j+8]/255,T.SRGBColorSpace).toArray(rgb,i*3)
  zone[i]=b[j+9]
 }
 mesh.setAttribute('position',new T.BufferAttribute(points,3))
 mesh.setAttribute('pigment',new T.BufferAttribute(rgb,3))
 mesh.setAttribute('zone',new T.BufferAttribute(zone,1))
 mesh.setIndex(new T.BufferAttribute(new Uint16Array(b.buffer,4+10*n),1))
 mesh.computeVertexNormals()
 for(const name of ['plant','gait','pace','voice','action']){
  const size=name==='voice'?1:4
  mesh.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(128*size),size).setUsage(T.DynamicDrawUsage))
 }
 return mesh
}
const vertexShader=`
#include <fog_pars_vertex>
uniform float clock;
attribute vec4 plant,gait,pace,action;
attribute float voice,zone;
attribute vec3 pigment;
varying vec3 tone,bindP,bindN,norm,ray;
varying vec4 state;
mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){
 float p=gait.x,m=gait.y,seed=gait.z,t=clock+seed*2.86,wet=gait.w,r=pace.y;
 float glide=smoothstep(.48,.96,wet);
 vec3 b=position,N=normal;
 float S=sign(b.x),ax=abs(b.x);
 float pulse=sin(t*1.48);
 float sway=m*cos(p)*(.048-.021*r)*(1.-.68*glide);
 float bob=.015*pulse+m*((1.-glide)*(.036+.057*r)*cos(2.*p-1.43)+glide*.032*sin(p-.26));
 float back=1.-smoothstep(.73,1.72,abs(b.z));
 float movement=smoothstep(.216,1.08,b.y);
 b.x*=1.+(.012*pulse+.006*cos(2.*p)*m)*back*movement;
 // The saddle shares the height and lateral wave at z = -.33 with animalSeat.
 float rocking=(.019*sin(p*2.-.27)+glide*.049*cos(p-.42))*m;
 b.y+=movement*(bob-(b.z+.33)*rocking);
 b.x+=movement*(sway+.033*m*sin(p-.55)*(b.z+.33));
 float feeding=abs(action.y);
 if(position.z<-1.12&&zone!=19.){
  float weight=zone<.5?smoothstep(1.271,1.655,-position.z+.142*(position.y-1.21))*smoothstep(.48,.696,position.y):1.;
  float droop=pow(max(0.,sin(t*.59+.62)),5.)*(1.-m);
  float nod=.032*sin(t*1.47)+.045*m*sin(2.*p-.51)+voice*.186;
  nod=mix(nod-.12*droop,.307+.025*sin(t*1.53)-.59*rocking,glide)+glide*voice*.077;
  nod=mix(nod,-.405+.021*sin(t*12.),feeding*(1.-glide));
  float glance=(.072*cos(.727*t)+.101*droop+.037*m*sin(p))*(1.-.87*feeding);
  float closeEye=smoothstep(.993,1.,sin(1.64*t+.42*sin(2.21*t)));
  if(zone==7.||(zone>=10.&&zone<=13.)){
   float cover=zone==7.?1.-smoothstep(.046,.117,length(vec2(ax-.463,position.y-1.698))):1.;
   b.y-=closeEye*cover*(b.y-1.699-bob)*.89;
   if(zone>=10.)b.x-=S*.02*closeEye;
  }
  if(zone==8.){
   float e=smoothstep(1.862,2.062,position.y);
   float twitch=(.78*sin(t*23.+S)+.27*sin(t*36.))*smoothstep(.74,.95,cos(t*2.13+S))+.14*sin(t*5.+S);
   b.x+=S*e*twitch*.078;b.z+=e*twitch*.104;N.xz=R(twitch*.48)*N.xz;
  }
  if(zone==14.||zone==18.)b.x+=S*.0052*sin(3.11*t+S*.25);
  // The lower lids follow the globe as the cheek compresses.
  if(zone==5.)b.y+=.004*sin(2.04*t);
  if(zone==6.||zone==16.||zone==17.){
   float gape=(-.025+.33*voice+.006*m*(.5+.5*sin(p))+.016*droop)*(1.-.82*glide)+(.023+.039*sin(12.*t))*feeding;
   b.yz=R(-gape)*(b.yz-vec2(1.04,-1.76))+vec2(1.04,-1.76);
   N.yz=R(-gape)*N.yz;
  }
  b.yz=R(nod*weight)*(b.yz-vec2(1.276,-1.33))+vec2(1.276,-1.33);
  N.yz=R(nod*weight)*N.yz;
  b.xz=R(glance*weight)*(b.xz-vec2(0.,-1.33))+vec2(0.,-1.33);
  N.xz=R(glance*weight)*N.xz;
 }
 // Sweeping the feet back by the distance travelled keeps them planted.
 if(zone==19.||(zone==0.&&position.y<1.57&&position.z>-1.58)){
  bool fore=position.z<0.;
  float y=position.y,z=position.z,Z=fore?-.925:1.10;
  float influence=smoothstep(.182,.416,y);
  float strength=(1.-smoothstep(.317,1.55,y))*mix(1.,smoothstep(.115,.338,ax)*
    (1.-smoothstep(.246,.627,abs(z-Z)))*(fore?smoothstep(-1.574,-1.22,z):1.),influence);
  if(zone==19.)strength=1.;
  float stance=.648-.235*r;
  float q=fract(p*.1591549431-(S<0.?.5:0.)-(fore?.43+.061*r:0.));
  float fly=clamp((q-stance)/(1.-stance),0.,1.);
  float arc=q-.5*stance-smoothstep(0.,1.,fly);
  float lift=sin(fly*3.141593),flex=lift*lift;
  float stride=arc*(pace.x+pace.z*S*.475);
  float ground=fore?(S>0.?plant.x:plant.y):(S>0.?plant.z:plant.w);
  float Y=ground+flex*(.149+r*.116)*m;
  float X=-arc*pace.z*Z+.026*S*flex*m;
  float wrist=sin(6.283185*fly)*lift*m;
  float curl=(fore?.087:-.086)*flex*m;
  float stroke=p+(fore?-.63:.66)+(S<0.?3.14159:0.);
  float push=sin(stroke),fold=.5+.5*cos(stroke-.87);
  // The stride opens out to a slower tucked glide as the bottom drops.
  stride=mix(stride,.13+.426*m*push+(fore?-.15:.196),glide);
  Y=mix(Y,.063+(.123+.124*m)*fold+.026*sin(t*2.+S),glide);
  X=mix(X,.086*S*fold,glide);
  curl=mix(curl,(fore?.109:-.157)*fold,glide);
  float wristLevel=(1.-smoothstep(.148,.453,y));
  float toeAngle=mix(.327*wrist+.14*flex,.318*fold,glide)*wristLevel;
  vec2 hinge=vec2(.134,Z);
  b.yz=mix(b.yz,R(toeAngle)*(b.yz-hinge)+hinge,strength);
  float lever=1.-smoothstep(.232,1.084,y);
  b.z+=strength*((.842+.158*lever)*stride+.016*flex+curl*max(0.,sin((y-.162)*3.66)));
  b.y+=strength*(Y*lever+.087*stride*stride*smoothstep(.24,.63,y));
  b.x+=strength*X;
  N.yz=R(strength*(toeAngle-1.16*stride*max(0.,sin((y-.19)*3.02))))*N.yz;
  N.xy=R(.48*strength*X)*N.xy;
 }
 if(zone==9.){
  float wag=.199*sin(t*2.26+.7)+.137*sin(p+.84)*m+.32*sin(t*14.)*smoothstep(.85,1.,sin(.89*t));
  float j=1.-smoothstep(1.055,1.578,position.y);
  b.x+=j*wag;b.z+=j*glide*.288;b.y+=j*(.23*abs(wag)+.183*glide);
 }
 vec4 world=instanceMatrix*vec4(b,1.);
 vec4 mvPosition=viewMatrix*world;
 gl_Position=projectionMatrix*mvPosition;
 bindP=position;bindN=normal;
 norm=mat3(instanceMatrix)*N;
 ray=cameraPosition-world.xyz;
 tone=pigment*(.951+.097*cos(seed)+.079*pace.w);
 state=vec4(zone,action.w,seed,wet);
 #include <fog_vertex>
}`
const fragmentShader=`
#include <fog_pars_fragment>
${wildlifeShadow}
uniform sampler2D leather;
uniform float clock;
varying vec3 tone,bindP,bindN,norm,ray;
varying vec4 state;
float hash(vec2 st){
 vec3 p=fract(st.xyx*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
}
float haze(vec2 st){
 vec2 i=floor(st),p=fract(st);p=p*p*(3.-2.*p);
 return mix(mix(hash(i),hash(i+vec2(1,0)),p.x),mix(hash(i+vec2(0,1)),hash(i+1.),p.x),p.y);
}
void main(){
 vec3 V=normalize(ray),N=normalize(norm),P=bindP,world=cameraPosition-ray;
 if(dot(N,V)<0.)N=-N;
 float part=state.x,film=state.y,seed=state.z;
 float eye=step(9.5,part)*(1.-step(13.5,part));
 vec2 uv=vec2(P.z+.54*P.x,P.y-.47*P.x)+vec2(seed,seed*.41);
 float low=haze(uv*3.87)-.5,freckle=haze(uv*47.7)-.5;
 float wet=max(.887*film,1.-smoothstep(-4.12,-3.81,world.y));
 wet=max(wet,eye);
 vec3 coat=tone*vec3(.895,.944,.97);
 float rough=.49-.171*wet,skin=1.-step(9.5,part)+step(13.5,part)*(1.-step(14.5,part));
 #ifndef SIMPLE
 vec3 a=abs(normalize(bindN));a*=a;a*=a;a/=max(.001,a.x+a.y+a.z);
 vec3 q=P*1.81+vec3(seed,.17,seed*.39);
 vec4 r0=texture2D(leather,q.zy),r1=texture2D(leather,q.xz),r2=texture2D(leather,q.xy);
 vec4 bark=r0*a.x+r1*a.y+r2*a.z;
 vec3 dn=(2.*r0.rgr-1.)*vec3(0.,1.,1.)*a.x+(2.*r1.rrg-1.)*vec3(1.,0.,1.)*a.y+(2.*r2.rgg-1.)*vec3(1.,1.,0.)*a.z;
 vec3 u=dFdx(P),v=dFdy(P),U=dFdx(world),W=dFdy(world);
 vec3 bump=dot(dn,u)*cross(W,N)+dot(dn,v)*cross(N,U);
 vec3 relief=bump/max(1e-9,abs(dot(cross(U,W),N)));
 vec2 pores=vec2(P.x*19.+.67*P.z,P.y*22.-P.z*12.);
 float lip=smoothstep(2.43,2.81,-P.z)*(1.-smoothstep(1.06,1.27,P.y))*skin;
 float pore=1.-smoothstep(.049,.217,length(fract(pores)-.5+.47*(vec2(hash(floor(pores)),hash(floor(pores)+24.))-.5)));
 coat*=1.-.435*pore*lip;
 N=normalize(N+relief*(1.37-.49*wet)*skin);
 coat*=1.+skin*(1.47*(bark.b-.5)+.136*low+.143*freckle+.16*(haze(uv*132.)-.5));
 rough+=.47*(bark.a-.5)*skin;
 float spot=haze(uv*95.);
 coat+=skin*.039*smoothstep(.825,.994,spot)*smoothstep(.57,1.28,P.y);
 #endif
 coat*=1.-.226*wet;
 vec3 L=normalize(vec3(.166,.522,-1.)),H=normalize(V+L);
 float shade=occlusion(world,.0016);
 // Rounded folds and a broad band of bounce from the sand at the waterline.
 float throat=P.z+1.183+.194*(P.y-1.258)+.135*(P.y-1.33)*(P.y-1.33);
 coat*=1.-.21*exp(-260.*throat*throat)*skin;
 float light=1.-.89*shade;
 float facing=clamp(dot(V,N),0.,1.);
 float sky=clamp(.53+.49*N.y,0.,1.);
 float fres=pow(1.-facing,4.);
 float lit=max(0.,dot(N,L));
 float noon=pow(max(0.,.5+.5*dot(N,L)),2.);
 float ao=.59+.41*smoothstep(.008,.469,P.y);
 vec3 rgb=coat*(vec3(.478,.405,.375)+sky*vec3(.318,.492,.714)+light*(1.48*lit+.256*noon)*vec3(1.,.832,.739))*ao;
 float nh=max(0.,dot(N,H)),f=.039+.4*pow(1.-max(dot(H,V),0.),5.);
 float a2=pow(clamp(rough,.205,.76),4.);
 float D=a2/(3.141592*pow(1.+(a2-1.)*nh*nh,2.));
 float sheen=(.043+.147*wet)*sky;
 vec3 ref=reflect(-V,N);
 float reflectSky=smoothstep(-.16,.45,ref.y)*(.69+.31*abs(ref.z));
 float spec=D*f*lit*light/(.46+1.72*facing);
 rgb+=vec3(.75,.85,1.)*sheen*(.026+fres*.91+reflectSky*(.29+.45*wet));
 rgb+=vec3(1.,.922,.832)*min(1.34,spec)*(.48+.32*wet);
 rgb+=vec3(.26,.119,.067)*fres*(.32+.5*lit)*skin;
 if(part>12.5&&part<13.5)rgb+=vec3(.59);
 float immersion=1.-smoothstep(-5.,-4.,world.y);
 vec2 causticUV=world.xz*.84+world.y*.53;
 causticUV+=.14*vec2(sin(world.y*4.1+world.z*4.3+.69*clock),cos(world.x*3.619+world.y*3.24-.71*clock));
 float caustic=abs(sin(dot(causticUV,vec2(3.4,1.8))+sin(world.x*2.46)+.94*clock)+sin(dot(causticUV,vec2(1.,5.2))-.87*clock));
 rgb=mix(rgb,rgb*vec3(.49,.896,1.13)+vec3(.001,.025,.046)+(.01+.051*sky)*(1.-smoothstep(0.,.183,caustic))*sky*vec3(.63,1.,1.),immersion);
 rgb*=LIGHTING;
 gl_FragColor=vec4(rgb,1.);
 #include <colorspace_fragment>
 #include <fog_fragment>
}`
export function hippoMesh(day,clock,distant){
 const geometry=hide(!distant)
 const mat=new T.ShaderMaterial({side:T.DoubleSide,fog:true,defines:distant?{SIMPLE:1}:{},
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),clock,leather:{value:skinMap()},sunPower:{value:0},shadeMap:{value:null},sunMatrix:{value:new T.Matrix4()}},
  vertexShader,fragmentShader:fragmentShader.replace('LIGHTING',day?'vec3(1.)':'vec3(.23,.42,.71)')})
 const mesh=new T.InstancedMesh(geometry,mat,128)
 mesh.name=distant?'Lagoon • Distant hippos':'Lagoon • Hippos'
 mesh.userData.caster=!distant
 return mesh
}
