import {basalt,levelAt,volcano} from './caldera.js'
import {spokes,rings} from './basalt.js'
import {lagoonAtlas} from './lagoonAtlas.js'
import {gardens} from './pod.js'
import {wildlifeShadow} from './shadows.js'
import {waveTexture,swellGLSL} from './spectrum.js'
import * as T from './three.js'
import {islands,sea,mainCoast,riverBank,mainlandHeight,islandCoast,islandHeight} from './geography.js'

const {PI,cos,sin,abs,max,min,ceil}=Math
const tau=PI*2
// A signed bathymetry texture keeps shoals, surf and the physical shoreline
// on the same curves, even when looking down from the flight ceiling.
let halfField,byteField
let depthField
function bathymetry(webgl2){
 if(!depthField){
  const size=2560
  // Reserve the central 2048 texels for the highly detailed original bay.
  // Outer islands have a gentler shelf at 96 m/texel.
  const coord=v=>1280+Math.sign(v)*(min(abs(v),8192)/8+max(0,abs(v)-8192)/96)
  const world=i=>{const q=i+.5-1280;return Math.sign(q)*(min(1024,abs(q))*8+max(0,abs(q)-1024)*96)}
  depthField=new Uint16Array(size*size)
  for(const b of [null,...islands]){
   const {x,z,rx,rz}=b||{x:0,z:0,rx:1120,rz:1120}
   const w=rx*1.235+260,h=rz*1.235+260
   const l=max(0,Math.floor(coord(x-w))),r=min(size,ceil(coord(x+w)))
   const first=max(0,Math.floor(coord(z-h))),last=min(size,ceil(coord(z+h)))
   for(let j=first;j<last;j++){
    const zz=world(j)
    for(let i=l;i<r;i++){
     const xx=world(i)
     const d=b?islandCoast(b,xx,zz):mainCoast(xx,zz)
     const at=i+size*j
     depthField[at]=max(depthField[at],min(65280,Math.round((d+212)*256)))
    }
   }
  }
 }
 // R16F bilinear sampling retains gentle gradients through the swash zone.
 let samples
 if(webgl2){
  if(!halfField){
   const values=Uint16Array.from({length:65281},(_,i)=>T.DataUtils.toHalfFloat(i/65280))
   halfField=depthField.map(h=>values[h])
  }
  samples=halfField
 }else{
  byteField??=Uint8Array.from(depthField,h=>Math.round(h/256))
  samples=byteField
 }
 const m=new T.DataTexture(samples,2560,2560,webgl2?T.RedFormat:T.LuminanceFormat,webgl2?T.HalfFloatType:T.UnsignedByteType)
 m.minFilter=m.magFilter=T.LinearFilter
 m.needsUpdate=true;return m
}
function texture(){
 let k=254139
 const data=new Uint8Array(256*256*4)
 for(let i=0;i<data.length;i++)data[i]=((k=k*16807%2147483647)>>>12)&255
 const m=new T.DataTexture(data,256,256)
 m.wrapS=m.wrapT=T.RepeatWrapping;m.generateMipmaps=true
 m.minFilter=T.LinearMipMapLinearFilter;m.magFilter=T.LinearFilter
 m.needsUpdate=true;return m
}
const chart=`
// The bathymetry map keeps the outer sea coast. Where the channel cuts
// inland the surf fades and a small current replaces the breaking waves.
float riverReach(vec2 p,float inland){
 vec2 w=smoothstep(vec2(890.,398.),vec2(921.,431.),p)
         *(1.-smoothstep(vec2(1176.,529.),vec2(1201.,556.),p));
 return w.x*w.y*smoothstep(-6.,12.,inland);
}
vec2 chartUV(vec2 p){
 vec2 core=clamp(p,vec2(-8192.),vec2(8192.));
 return .5+(core*.125+(p-core)/96.)/2560.;
}
`
const base=chart+`
uniform highp sampler2D noiseMap;
uniform highp sampler2D ripples;
vec2 turn(vec2 p){return mat2(.799,-.601,.601,.799)*p;}

uniform float clock;
uniform float haze;
uniform vec3 air;
uniform vec3 craft;
varying vec3 wp;
float n(vec2 p){return texture2D(noiseMap,p*.00390625).x;}
float fb(vec2 p){
 float h=.49*n(p);p=turn(p)*2.08+4.5;h+=.28*n(p);
 p=turn(p)*2.;return h+.15*n(p)+.08*n(turn(p)*2.04+3.2);
}
float shade(vec3 p){
 vec2 v=(p.xz-craft.xz)/vec2(3.3,2.54);
 return 1.-.43*exp(-dot(v,v))*(1.-smoothstep(4.,37.,craft.y-p.y));
}
#if DAY
float cloudShade(vec2 p){
 vec2 drifter=p*.0054+vec2(18.,8.4)-vec2(.016,.004)*clock;
 return smoothstep(.456,.63,n(drifter)*.68+.32*n(2.1*drifter));
}
#endif
vec3 mist(vec3 c,float d){
 float amount=haze*d;
 #if DAY
  vec3 ray=(wp-cameraPosition)/max(.001,d);
  float facing=clamp(dot(ray,normalize(vec3(.166,.242,-1.))),0.,1.);
  float forward=pow(facing,9.);
  vec3 sky=mix(air,vec3(.923,.494,.247),forward*.506);
  float vertical=1.-smoothstep(-.05,.215,ray.y);
  // Hold detail on exposed summits. Sunlight diffuses in the humid air
  // just above the ocean and separates the layers of nearby islands.
  amount*=.768+.232*vertical;
  vec3 tinted=mix(c,sky,1.-exp(-amount*amount));
  float trail=pow(facing,47.)*min(1.,amount*1.55);
  return tinted+trail*vec3(.157,.088,.029)*vertical;
 #else
  return mix(c,air,1.-exp(-amount*amount));
 #endif
}
`
// Each ring includes the zero-depth contour exactly. More rings at the
// shoreline keep the strand flat enough to skim in either direction.
function landMesh(b,material){
 const peak=b?.name===volcano.name
 const isCity=!b,segments=peak?spokes:isCity?768:b===islands[1]?284:b.r>1400?264:b.r>600?156:b.r>300?108:76
 const R=peak?rings+1:isCity?62:b===islands[1]?86:b.r>1400?57:b.r>600?66:b.r>300?44:32
 // Spend extra triangles along river bends without multiplying the
 // geometry of the city ring or changing the topology of distant islands.
 const rays=[]
 for(let i=0;i<segments;i++){
  const n=isCity&&i>=36&&i<77?6:1
  for(let k=0;k<n;k++)rays.push((i+k/n)*tau/segments)
 }
 const pos=[],dist=[],idx=[],N=rays.length
 for(let i=0;i<N;i++){
  const a=rays[i],X=cos(a),Z=sin(a)
  const rim=b?islandCoast(b,b.x+X*b.rx,b.z+Z*b.rz)+b.r:mainCoast(0.00001*X,0.00001*Z)
  const unit=b?b.r:Math.pow(X**6+Z**6,1/6)
  const start=b?rim:rim-848*unit/max(abs(X),abs(Z))
  for(let j=0;j<=R;j++){
   const d=j===0?-14:start*(j-1)/(R-1)
   const t=(rim-d)/unit
   const x=b?b.x+X*t*b.rx:X*t, z=b?b.z+Z*t*b.rz:Z*t
   const h=peak&&j>0?levelAt(i,j-1):b?islandHeight(b,x,z,d):mainlandHeight(x,z,d)
   pos.push(x,h,z);dist.push(isCity?min(d,riverBank(x,z)):d)
   if(j<R){
    const v=i*(R+1)+j,w=(i+1)%N*(R+1)+j
    idx.push(v,v+1,w,w,v+1,w+1)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('inland',new T.Float32BufferAttribute(dist,1))
 if(peak){
  const data=basalt(),baked=new Uint8Array(pos.length/3*2)
  for(let i=0;i<N;i++)for(let j=0;j<=R;j++){
    const src=(i*R+max(j-1,0))*4,dst=(i*(R+1)+j)*2
    baked[dst]=data[src+2];baked[dst+1]=data[src+3]
  }
  geo.setAttribute('magma',new T.BufferAttribute(baked,2,true))
 }
 geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere()
 if(isCity){geo.userData.rays=rays;geo.userData.stride=R+1}
 return new T.Mesh(geo,material)
}
function terrain(uniforms,day,peak=false){
 return new T.ShaderMaterial({uniforms,side:T.DoubleSide,defines:{DAY:day?1:0,IS_PEAK:peak?1:0},
  vertexShader:`
   #if IS_PEAK
    attribute vec2 magma;varying vec2 vent;
   #endif
   attribute float inland; varying float shore; varying vec3 wp; varying vec3 norm;
   void main(){
    #if IS_PEAK
     vent=magma;
    #endif
    shore=inland;wp=position;norm=normal;
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
   }`,
  fragmentShader:base+`
   #if IS_PEAK
    varying vec2 vent;
   #endif
   varying float shore;varying vec3 norm;
   ${wildlifeShadow}
   void main(){
    // Cut only the interior of each arch through the terrain surface.
    // Mountains, including their walkable summits, remain above the bore.
    if(wp.z>2187. && wp.z<2947. && abs(wp.x-931.)<6.1 &&
       wp.y<20.1+sqrt(max(0.,37.21-pow(abs(wp.x-931.),2.)))) discard;
    if(wp.x>3241. && wp.x<4161. && abs(wp.z-575.)<6.1 &&
       wp.y<26.1+sqrt(max(0.,37.21-pow(abs(wp.z-575.),2.)))) discard;
    float d=distance(cameraPosition,wp);
    vec2 p=wp.xz;
    vec3 normal=normalize(norm+vec3(0.,.0001,0.));
    if(normal.y<0.)normal=-normal;
    float detail=fb(p*.54),spread=fb(p*.046),coarse=fb(p*.018+52.);
    float tideline=shore+(spread-.5)*4.1+(detail-.5)*1.3;
    float wet=1.-smoothstep(3.2,9.4,tideline);
    float glisten=1.-smoothstep(.45,2.9,tideline+.87*sin(clock*1.3+spread*14.));
    float slope=1.-normal.y;
    float grass=smoothstep(32.,66.,shore+(spread-.5)*55.+(detail-.5)*9.);
    grass=max(grass,smoothstep(.6,7.,wp.y));
    vec3 sand=mix(vec3(.364,.219,.108),vec3(.88,.678,.44),.24+spread*.72);
    float groove=sin(shore*7.7+detail*7.+spread*83.);
    float wrack=smoothstep(.625,.83,detail*.46+spread*.22+n(p*4.13)*.32);
    sand*=1.-.62*wrack*exp(-.51*abs(tideline-6.));
    sand*=1.-wet*.44-.048*groove*(1.-smoothstep(16.,60.,d));
    sand=mix(sand,vec3(.58,.665,.63),glisten*(.13+.59*pow(1.-max(.0,dot(normal,normalize(cameraPosition-wp))),2.)));
    float brook=riverReach(p,clamp(1175.-p.x,-23.,26.));
    grass=mix(grass,smoothstep(.55,5.,shore+(spread-.5)*4.6+(detail-.5)*2.56),brook);
    vec3 green=mix(vec3(.017,.050,.031),vec3(.194,.262,.087),coarse);
    green=mix(green,vec3(.046,.148,.071),smoothstep(42.,122.,wp.y));
    vec3 rock=mix(vec3(.092,.099,.085),vec3(.343,.316,.241),detail);
    vec3 surface=mix(sand,green,grass);
    surface=mix(surface,rock,smoothstep(.055,.30,slope+.2*(spread-.5)));
    if(wp.z < -9900.){
     float drift=smoothstep(-1.,12.,wp.y+detail*11.-slope*43.);
     surface=mix(surface,mix(vec3(.43,.59,.71),vec3(.94,.971,.99),spread),drift);
    }else if(wp.x>9000.&&wp.z<8700.){
     surface=mix(vec3(.32,.124,.05),vec3(.94,.642,.283),spread+.1*sin(wp.y*.54));
     surface*=.94+.055*sin(wp.y*1.33+25.*coarse);
    }
    float sun=clamp(dot(normal,normalize(vec3(.62,.83,-.69))),0.,1.);
    surface*=(.74+.38*detail+.20*(n(p*5.)-.5)+.32*(spread-.5))*(.68+.56*sun);
    surface*=`+(day?'vec3(1.,1.,1.)':'vec3(.135,.181,.46)')+`;
    // Fine shell grains near the strand and mottled soil under grass.
    float nearby=1.-smoothstep(13.,57.,d);
    if(nearby>.001){
      vec2 wuv=p*vec2(1.21,.76)+.11*spread;
      float micro=fb(wuv*29.),pebbles=n(p*17.91+3.1);
      float litter=smoothstep(.733,.936,pebbles)*smoothstep(.34,.65,detail);
      float rake=sin(7.8*p.x+p.y*9.2+fb(wuv*1.65)*13.);
      surface*=1.+nearby*((micro-.5)*.54+(grass+.44)*(pebbles-.5)*.27-.34*litter+.048*rake);
    }
    float shadows=occlusion(wp,.0006);
    surface*=mix(vec3(1.),vec3(.418,.526,.657),shadows);
    #if DAY
      // Low sun rakes the ridges and gives damp sand a long glint.
      float ridge=clamp(dot(normal,normalize(vec3(.166,.34,-1.))),0.,1.);
      float steep=smoothstep(.018,.24,slope);
      float exposed=smoothstep(.01,.444,ridge);
      exposed=max(exposed,.84*(1.-steep));
      float ledge=sin(wp.y*.86+coarse*9.4+3.*spread)+.36*sin(wp.y*2.1+detail*3.);
      surface*=mix(vec3(.573,.666,.844),vec3(1.26,1.044,.832),exposed);
      surface*=1.+steep*(ledge*.067+.28*(detail-.5));
      surface*=mix(vec3(1.),vec3(.53,.648,.823),cloudShade(p)*.45);
      vec3 eye=normalize(cameraPosition-wp);
      float gloss=pow(max(.0,dot(reflect(-eye,normal),normalize(vec3(.166,.242,-1.)))),34.);
      surface+=gloss*wet*vec3(.64,.386,.185)*(.46+detail);
    #endif
    #if IS_PEAK
     // Irregular black sand, weathered lava shelves and fresh a'a flows.
     vec2 local=p-vec2(-7550.,-2400.);
     float height=wp.y+(coarse-.5)*60.+(spread-.5)*24.;
     float cap=smoothstep(47.,116.,height);
     float field=max(cap,smoothstep(.05,.56,vent.x));
     vec2 plane=local*.081+vec2(wp.y*.071,wp.y*.042);
     float flake=fb(plane*3.61+vec2(2.,spread));
     vec3 gorge=normalize(vec3(.38,.56,.81));
     float sunlight=max(0.,dot(normal,gorge));
     float strat=sin(wp.y*1.18+coarse*8.+spread*4.+detail*2.);
     float sulphur=smoothstep(.51,.72,coarse*.55+spread*.45)*smoothstep(144.,244.,height);
     vec3 basalt=mix(vec3(.044,.036,.043),vec3(.239,.193,.156),smoothstep(.21,.87,flake));
     basalt=mix(basalt,vec3(.43,.275,.127),sulphur*.69);
     float chips=fb(plane*11.2+vec2(.27,.18)*wp.y);
     float facet=smoothstep(.45,.61,chips);
     float crag=sin(.64*wp.y+2.45*flake+spread*9.);
     basalt*=.53+.22*detail+.37*spread+.089*strat+.35*facet+.07*crag;
     basalt*=mix(1.,.71+.6*fb(plane*37.+vec2(1.7,1.2)*wp.y),1.-smoothstep(35.,165.,d));
     basalt*=.52+.48*smoothstep(.0,.22,slope+detail*.12);
     basalt*=.47+.71*sunlight;
     basalt*=vent.y*.89+.24;
     #if !DAY
      basalt*=vec3(.166,.203,.438);
     #endif
     surface=mix(surface,mix(surface,basalt,.87),1.-smoothstep(.3,21.,shore));
     surface=mix(surface,basalt,field);
     if(vent.x>.001){
      float r=length(local);
      float drift=clock*.071;
      vec2 flow=local/(r+.1);
      vec2 grain=local*.21+vec2(coarse,spread)*1.3;
      float river=fb(grain-flow*mod(drift,256.)+vec2(detail,.57));
      float split=abs(fb(grain*.52+vec2(2.,4.)-flow*drift*.6)-.507);
      float cracks=1.-smoothstep(.012,.055,split);
      float stream=vent.x+.17*(flake-.5)+.34*(river-.5);
      float plate=smoothstep(.34,.72,river);
      float melt=smoothstep(.22,.64,stream)*(.29+.69*plate);
      float hot=smoothstep(.46,.875,stream)*(.21+.58*plate+.24*cracks);
      vec3 liquid=mix(vec3(.62,.024,.002),vec3(3.35,.402,.017),melt);
      liquid+=vec3(1.9,1.38,.237)*hot*hot+vec3(.77,.27,.062)*cracks;
      vec3 rockCrust=basalt*.61+vec3(1.16,.067,.003)*(.28+cracks);
      liquid=mix(rockCrust,liquid,smoothstep(.245,.5,river+cracks*.27));
      surface+=vec3(.31,.045,.001)*smoothstep(.01,.4,vent.x);
      surface=mix(surface,liquid,smoothstep(.155,.433,stream));
     }
    #endif
    // The sun reveals the rippled sand bottom in translucent shallows.
    if(wp.y< -3.96){
      float rays=min(texture2D(ripples,p*.173+clock*.008).b,
        texture2D(ripples,turn(p)*.106+vec2(-.013,.02)*clock).b);
      surface*=1.+smoothstep(-.04,.24,-4.-wp.y)*(.19+rays*.87);
    }
    surface*=shade(wp);
    gl_FragColor=vec4(mist(surface,d),1.);
   }`
 })
}
function water(uniforms,day,webgl2){
 // A camera-centred grid uses most vertices within 100 m of the viewer.
 const N=176,P=[],I=[]
 const spread=k=>{const u=(k-N/2)*2/N;return u*(76+5200*u**5*u)}
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
  P.push(spread(i),0,spread(j))
  if(i<N&&j<N){const k=i+j*(N+1);I.push(k,k+N+1,k+1,k+1,k+N+1,k+N+2)}
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setIndex(I)
 const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:true,
  defines:{DAY:day?1:0,SHOAL: webgl2?1:0},
  vertexShader:chart+`
   varying vec3 wp;uniform float clock;
   varying vec3 swell;
   uniform vec3 craft;
   uniform vec3 wading;
   #if SHOAL
    uniform highp sampler2D depthMap;
   #endif
   uniform mat4 mirrorVP;
   varying vec4 reflected;
   void wave(in vec2 p, in vec2 k, float height,float freq,inout vec3 delta,inout vec3 crest){
    float a=dot(p,k)+clock*freq;
    vec2 slope=height*cos(a)*k;
    delta.y+=height*sin(a);delta.xz+=slope*(.53/length(k));
    crest.xy+=slope;crest.z+=height*length(k)*sin(a);
   }
   void main(){
    vec2 xz=position.xz+floor(cameraPosition.xz*.5)*2.;
    float dist=length(position.xz);
    vec3 delta=vec3(0.);swell=vec3(0.);
    ${swellGLSL}
    float detail=1.-smoothstep(57.,290.,dist);
    swell*=detail;
    wp=vec3(xz.x,-4.,xz.y)+delta*detail;
    #if SHOAL
     float inland=texture2D(depthMap,chartUV(xz)).r*255.-212.;
     float nearBank=smoothstep(-32.,-4.,inland);
     float swash=.072+.094*sin(inland*.29-clock*1.24+2.24*sin(.027*xz.y+.013*xz.x));
     wp.y=mix(wp.y,-4.+swash+.11*delta.y,nearBank*detail);
     float reach=riverReach(xz,inland);
    #else
     float reach=riverReach(xz,1175.-xz.x);
    #endif
    float flow=sin(xz.x*1.41+xz.y*.26-2.24*clock);
    wp.y=mix(wp.y,-3.987+.011*flow+.014*delta.y,reach);
    float calm=wading.x*(1.-smoothstep(1.5,7.5,length(xz-craft.xz)));
    wp.y=mix(wp.y,-4.+.113*delta.y,calm*.92);
    swell*=1.-max(.89*reach,.74*calm);
    reflected=mirrorVP*vec4(wp.x,-4.,wp.z,1.);
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
  fragmentShader:base+wildlifeShadow+`
   uniform highp sampler2D depthMap;
   uniform sampler2D mirrorMap;
   uniform sampler2D groveWater;
   uniform vec3 wading;
   uniform float mirrorAmount;
   varying vec4 reflected;
   varying vec3 swell;
   vec4 field(vec2 q){return texture2D(ripples,q);}
   void main(){
    vec2 p=wp.xz;
    vec3 v=cameraPosition-wp;
    float d=length(v);
    v/=d;
    float t=clock;
    float beach=texture2D(depthMap,chartUV(p)).r*255.-212.;
    vec2 lagoonUV=(vec2(p.x,-p.y)-vec2(426.,1250.))/2048.;
    vec2 strand=texture2D(groveWater,lagoonUV).rg;
    vec2 fade=smoothstep(vec2(0.),vec2(.045),min(lagoonUV,1.-lagoonUV));
    strand*=fade.x*fade.y;
    float reach=riverReach(p,beach);
    float surge=smoothstep(-33.,-2.,beach);
    float roll=1.-smoothstep(110.,950.,d);
    vec2 wind=vec2(.75,.42);
    vec2 q=turn(p);
    // Cross swells, wind waves and capillary waves travel at different speeds.
    vec4 seaA=field((p+vec2(2.11,.87)*t)/122.);
    vec4 seaB=field((q+vec2(1.43,-.44)*t)/58.);
    vec4 seaC=field((p+wind*t)/21.8+.014*seaB.xy);
    vec4 seaD=field((turn(q)+vec2(.27,.42)*t)/6.8+.012*seaC.xy);
    vec2 textureSlope=(seaA.xy-.5)*.206+turn(seaB.yx-.5).yx*.182;
    textureSlope+=(seaC.xy-.5)*.152+turn(turn(seaD.yx-.5)).yx*.117;
    vec2 distant=field((p+vec2(3.5,.8)*t)/577.).rg-.5;
    vec2 slope=(swell.xy*.72+textureSlope*1.29)*(.72+.28*roll)*(1.-.26*surge);
    slope+=distant*(.023+.167*smoothstep(90.,470.,d));
    #if !DAY
     // Transient impact rings under the rain in Neon City.
     vec2 tile=p*2.45;
     vec3 drops=texture2D(noiseMap,(floor(tile)+.5)/256.).rgb;
     vec2 dr=fract(tile)-.5+(drops.rg-.5)*.4;
     float life=fract(t*1.75+drops.b*17.);
     float u=length(dr)-.33*life;
     slope+=dr*sin(u*109.)*exp(-abs(u)*28.)*(1.-life)*.58*(1.-smoothstep(12.,41.,d));
    #endif
    // Low-hover rotor wash sends disturbed capillary rings out from below
    // the drone. This layer fades as the pilot climbs out of ground effect.
    vec2 current=vec2(1.,-.63*cos((p.x-1115.)/25.)-.32*sin((p.x-1075.)/14.));
    vec2 ripple=field((p-current*t*.94)/vec2(12.,20.)).xy-.5;
    slope=mix(slope,.29*slope+.079*ripple,reach);
    vec2 offset=p-craft.xz;
    float radius=length(offset);
    float wash=(1.-smoothstep(1.8,8.4,radius))*(1.-smoothstep(2.,14.,craft.y+4.));
    wash*=1.-wading.x;
    float stride=length(offset)/max(.01,wading.z);
    float rings=sin(23.*stride-t*12.)*exp(-1.6*stride);
    float wake=wading.x*wading.y*rings;
    slope+=offset*(wake*.43/max(.12,stride));
    slope+=wash*((seaD.xy-.5)*.24+.065*offset/max(.01,radius)*sin(radius*6.-11.*t+seaC.x));
    vec3 norm=normalize(vec3(-slope.x,1.,-slope.y));
    vec3 R=reflect(-v,norm);
    float cosV=clamp(dot(norm,v),0.,1.);
    float fres=.028+.95*pow(1.-cosV,4.75);
    vec2 mapPos=.5+.5*reflected.xy/max(.001,reflected.w);
    float strength=smoothstep(.0,.055,min(min(mapPos.x,mapPos.y),1.-max(mapPos.x,mapPos.y)));
    // Reflected silhouettes bend more as the view approaches the horizon.
    vec2 shift=(viewMatrix*vec4(slope.x,0.,slope.y,0.)).xy;
    shift=vec2(shift.x*.19,shift.y*.32);
    shift.y+=dot(slope,v.xz)*.209;
    mapPos+=shift*mix(1.,.45,cosV);
    vec3 reflection=texture2D(mirrorMap,clamp(mapPos,.001,.999)).rgb;
    #if DAY
     vec3 lightDir=normalize(vec3(.166,.242,-1.));
     vec3 light=vec3(1.,.672,.314);
     vec3 foam=vec3(.842,.951,.93);
     vec3 deep=vec3(.0023,.051,.074);
     vec3 reef=vec3(.003,.16,.173);
     vec3 shelf=vec3(.011,.367,.32);
     vec3 sand=vec3(.277,.35,.223);
     vec3 sky=mix(vec3(.594,.678,.694),vec3(.095,.244,.348),smoothstep(.0,.7,R.y));
    #else
     vec3 lightDir=normalize(vec3(.024,.196,-1.));
     vec3 light=vec3(.37,.686,1.);
     vec3 foam=vec3(.123,.232,.294);
     vec3 deep=vec3(.002,.005,.026);
     vec3 reef=vec3(.002,.038,.073);
     vec3 shelf=vec3(.004,.097,.133);
     vec3 sand=vec3(.046,.076,.102);
     vec3 sky=mix(vec3(.081,.052,.173),vec3(.004,.015,.084),smoothstep(.0,.55,R.y));
    #endif
    vec3 reflectedLight=mix(sky,reflection,mirrorAmount*strength);
    // Patchy sandbars and dark submerged reef beds under the surface.
    vec2 bed=p+clamp(-beach*.13,0.,8.)*slope;
    float bank=fb(bed*.021+.6*seaA.rg);
    float clear=smoothstep(.30,.71,fb(bed*.113+bank*3.));
    float shoal=beach+(bank-.5)*92.+(clear-.5)*16.;
    vec3 body=mix(deep,reef,smoothstep(-210.,-50.,shoal));
    body=mix(body,shelf,smoothstep(-91.,-5.,shoal)*(.68+.32*clear));
    #if DAY
     float lagoon=1.-smoothstep(.51,1.,length((p-vec2(1450.,-2230.))/vec2(1090.,1270.))+.14*(bank-.5));
     vec3 shallows=mix(vec3(.001,.137,.17),vec3(.016,.553,.46),smoothstep(.24,.74,bank+.18*(clear-.5)));
     body=mix(body,shallows,lagoon*.94);
    #endif
    body*=.79+.31*bank+.18*clear+.82*swell.z+dot(slope,vec2(.25,-.49));
    body=mix(body,sand,smoothstep(-12.,2.,beach+slope.y*3.));
    float caustic=min(field(bed*.061+seaC.rg*.039+t*.004).b,field(turn(bed)*.093+.017*seaA.xy-t*.01).b);
    body*=1.+(.66*caustic+.07*seaD.b)*surge*roll;
    float luminance=dot(reflectedLight,vec3(.24,.68,.08));
    float shadeFactor=smoothstep(.008,.21,luminance);
    body*=mix(.58+.42*shadeFactor,1.,smoothstep(.28,.78,cosV));
    // Eroded shadows under the crests and sunlight scattered through
    // the taller, thinner parts of the swell.
    float translucence=pow(max(.0,dot(-v,lightDir)),4.)*smoothstep(.0,.17,swell.z+.05);
    body*=.98+clamp(1.81*swell.z,-.24,.24);
    body+=light*vec3(.012,.083,.105)*translucence;
    #if DAY
     body*=1.-.18*cloudShade(p);
    #endif
    vec3 col=mix(body,reflectedLight,.041+fres*.887);
    // Rough water has a narrow specular core and a softer unresolved
    // glint path in the distance. Dark occluders break up the path.
    float facing=clamp(dot(R,lightDir),0.,1.);
    float near=smoothstep(120.,610.,d);
    float lobe=mix(1680.,82.,near);
    float sparkle=pow(facing,lobe)*mix(6.,.43,near)+.124*pow(facing,49.);
    col+=light*(sparkle*(.08+.92*smoothstep(.026,.46,luminance)));
    // Breaking waves travel along the depth contours. The turbulent foam
    // decays into streaks and finally into a thin swash on wet sand.
    float froth=0.;
    vec2 slosh=.048*seaC.xy+.062*seaB.yx+.008*seaD.xy;
    vec4 laceTex=field((p+wind*.43*t)/3.75+slosh+seaD.yx*.049);
    float depth=wp.y+4.-beach*.096;
    if(beach> -55.){
     float curl=beach+3.7*(seaA.r-.5)+1.54*(seaB.g-.5)+.67*(seaC.r-.5);
     float fleck=texture2D(noiseMap,turn(p*.126+seaD.xy*.01)).b;
     float swellNoise=seaA.x*.65+seaA.y*.35;
     float front=curl*.422-t*1.24+6.8*(bank-.5)+.71*sin(curl*.35-.52*t);
     float edge=sin(front);
     float net=seaC.b*.39+seaD.b*.27+laceTex.b*.59+seaC.a*.26+.41*laceTex.a+.26*fleck;
     float crumble=smoothstep(.32,.76,swellNoise+.28*(clear-.5));
     float broken=smoothstep(-30.,-2.,beach+23.*(bank-.5));
     float crest=smoothstep(.49,1.28,edge+.54*(net-.37)+.76*(seaB.r-.5))*broken;
     float lace=smoothstep(.53,1.1,net+.24*edge+.24*seaB.b);
     float swash=smoothstep(-3.4,.45,curl+sin(t*1.34+bank*3.)-3.8*(wp.y+4.));
     froth=(.21+.76*net)*crest*(.24+.96*crumble)+.49*lace*broken;
     froth+=swash*(.25+.67*net+.25*seaC.g);
     froth*=.63+.45*laceTex.g+.28*fleck;
     // A receding film of water thins into dark, saturated sand.
     float film=1.-smoothstep(-.032,.17,depth+.115*(net-.51)+.067*(seaC.g-.5));
     froth*=1.-.93*film;
     vec3 shoreColor=mix(sand,reflectedLight,.16+.29*(1.-cosV));
     #if DAY
      shoreColor*=vec3(1.08,.78,.73);
     #endif
     col=mix(col,shoreColor,film);
    }
    // The limestone is a separate shore. Keep its foam band narrow even
    // where a high cliff meets the sea, without affecting other beaches.
    float washLine=strand.g+.06*(seaC.b-.5)+.043*sin(t*1.73+strand.g*18.+2.*bank);
    float foamLine=smoothstep(.021,.36,washLine)*(1.-smoothstep(.58,.9,washLine));
    froth+=foamLine*clamp(.38+1.31*(laceTex.b-.4)+.63*seaC.b,.0,.91);
    col=mix(col,shelf,smoothstep(.01,.58,strand.g)*.45);
    float caps=smoothstep(.142,.243,swell.z+.13*(seaA.r-.5))*smoothstep(.2,.95,seaB.b+.45*seaD.b);
    vec3 pool=mix(reef,shelf,.74+.19*clear);
    pool=mix(pool,sand,.11*bank+.048*caustic);
    pool*=.74+bank*.53+.39*caustic;
    col=mix(col,mix(pool,reflectedLight,.147+.8*fres)+light*.34*sparkle,reach);
    // Leave a clear window around the walker even in breaking surf.
    float parted=wading.x*(1.-smoothstep(.56,4.,radius));
    froth*=(1.-reach)*(1.-.85*parted);
    col=mix(col,foam,clamp(froth+.62*caps+.07*wash*seaD.b+.36*max(0.,wake),.0,.98));
    #if DAY
     col*=mix(vec3(1.),vec3(.33,.49,.58),strand.r);
    #endif
    float silhouette=occlusion(wp+vec3(slosh.x,.03,slosh.y),.001);
    col*=shade(wp)*mix(vec3(1.),vec3(.53,.64,.72),silhouette);
    // Only reveal solid geometry where a submerged shelf actually exists.
    // At glancing angles the path through water grows opaque again.
    float garden=0.;
    vec2 seabedPoint=p-v.xz*(15./max(.12,v.y));
    ${gardens.map(([x,z,r])=>'garden=max(garden,1.-smoothstep('+(.72*r).toFixed(2)+','+(1.04*r).toFixed(2)+',max(distance(p,vec2('+x.toFixed(2)+','+z.toFixed(2)+')),distance(seabedPoint,vec2('+x.toFixed(2)+','+z.toFixed(2)+')))));').join('\n    ')}
    float window=garden*smoothstep(.17,.83,v.y)*smoothstep(8.,23.,-beach);
    window*=1.-clamp(froth+caps,0.,1.);
    window*=1.-smoothstep(85.,170.,d);
    col=mix(col,vec3(.025,.442,.399),window*.49);
    // Expose feet, pebbles and shadows through a thin layer of water.
    // At low viewing angles reflections dominate again.
    float wade=max(.8*reach,smoothstep(-14.,-6.,beach))
       *smoothstep(.12,.87,cosV)*(1.-smoothstep(48.,155.,d))
       *(1.-clamp(froth+caps,.0,1.));
    gl_FragColor=vec4(mist(col,d),1.-max(.74*window,.58*wade));
   }`
 })
 const m=new T.Mesh(geo,mat);m.frustumCulled=false;m.renderOrder=-1
 return m
}
export function makeSeascape(scene,day,webgl2=true){
 const uniforms={wading:{value:new T.Vector3(0,0,1)},sunPower:{value:0},sunMatrix:{value:new T.Matrix4()},shadeMap:{value:null},ripples:{value:waveTexture()},noiseMap:{value:texture()},depthMap:{value:bathymetry(webgl2)},clock:{value:0},
  haze:{value:.00064},air:{value:new T.Color(day?0xa6bbca:0x343670)},craft:{value:new T.Vector3()}}
 const land=terrain(uniforms,day),meshes=[null,...islands].map(b=>landMesh(b,b?.name===volcano.name?terrain(uniforms,day,true):land))
 const surface=water({...uniforms,groveWater:{value:lagoonAtlas(T)},mirrorVP:{value:new T.Matrix4()},mirrorMap:{value:null},mirrorAmount:{value:0}},day,webgl2)
 scene.add(...meshes,surface)
 const update=(t,cam,s)=>{
   uniforms.clock.value=t%12000;uniforms.haze.value=scene.fog.density
   uniforms.craft.value.set(s.x,s.y,s.z)
   const wet=s.waterDepth>.02&&s.dip==null
   uniforms.wading.value.set(wet?1:0,min(1,abs(s.speed||0)/2.3),s.mode==='animal'?1.4:.68)
   const horizon=min(4800,2.7/scene.fog.density)
   for(const m of meshes){
    const b=m.geometry.boundingSphere
    m.visible=cam.position.distanceToSquared(b.center)<(b.radius+horizon)**2
   }
 }
 update.surface=surface
 return update
}
