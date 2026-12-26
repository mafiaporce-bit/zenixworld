// The Sky Gardens. Stone silhouettes, beaches and traversable terraces all
// use the same indexed mesh as the flight collision sampler in skylands.js.
import {rockRelief} from './rockRelief.js'
import {makeJungle} from './jungleArt.js'
import {makeCascades} from './cascadeArt.js'
import * as T from './three.js'
import {skyIslands,skyProfile,skyBands} from './skylands.js'
const {cos,sin,PI,abs,min,max,exp,floor,ceil,hypot,sqrt}=Math,turn=2*PI
function random(seed){
 let x=seed|0
 return ()=>{x=(Math.imul(x,1664525)+1013904223)|0;return (x>>>0)/4294967296}
}
// Two independent seamless height fields, ridged noise and granules.
function patina(){
 const r=random(419),n=256,rgba=new Uint8Array(n*n*4),height=new Float32Array(n*n*3)
 for(let j=0;j<7;j++){
  const L=4<<j,M=L-1,step=L/n,A=.57**j
  const tile=Float32Array.from({length:L*L},()=>r()-.5)
  for(let z=0;z<n;z++){
   const Z=z*step,v=Z-floor(Z),t=v*v*(3-2*v)
   const b0=(floor(Z)&M)*L,b1=((floor(Z)+1)&M)*L
   for(let x=0;x<n;x++){
    const X=x*step,u=X-floor(X),s=u*u*(3-2*u),i=floor(X)&M,k=(i+1)&M
    const h=(tile[b0+i]*(1-s)+tile[b0+k]*s)*(1-t)+(tile[b1+i]*(1-s)+tile[b1+k]*s)*t
    height[(z*n+x)*3]+=A*h
    height[(z*n+x)*3+1]+=A*abs(h)
    height[(x*n+z)*3+2]+=(j===0?0:A*1.5)*h
   }
  }
 }
 for(let i=0;i<n*n;i++){
  rgba[4*i]=min(255,max(0,128+151*height[i*3]))
  rgba[4*i+1]=min(255,max(0,255-334*height[i*3+1]))
  rgba[4*i+2]=min(255,max(0,128+193*height[i*3+2]))
  rgba[4*i+3]=floor(r()*255)
 }
 const tex=new T.DataTexture(rgba,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter
 tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}
const mist=`
 uniform sampler2D noiseField;
 uniform float haze,clock;
 varying vec3 wp;
 vec3 air(vec3 surface){
  vec3 ray=wp-cameraPosition;
  float d=length(ray),a=haze*d;
  #if DAY
    float r=clamp(dot(normalize(ray),normalize(vec3(.166,.242,-1.))),0.,1.);
    float f=pow(r,9.);
    vec3 vapor=mix(vec3(.312,.482,.595),vec3(.975,.69,.409),.56*f);
    a*=1.16-.29*smoothstep(-.1,.25,ray.y/max(d,.01));
    float falloff=1.-exp(-a*(a+.147));
    float heightFog=exp(-abs(wp.y-128.)*.010)*.27+.07;
    float humid=1.-exp(-a*heightFog*(.83+.33*f));
    surface=mix(surface,vapor,1.-(1.-falloff)*(1.-humid));
    surface+=pow(r,35.)*vec3(.115,.076,.038)*min(.9,a)*.61;
  #else
    surface*=vec3(.14,.204,.44);
    surface=mix(surface,vec3(.028,.035,.139),1.-exp(-a*a));
  #endif
  return surface;
 }`
function cliffMaterial(uniforms,day){
 return new T.ShaderMaterial({side:T.DoubleSide,uniforms,defines:{DAY:+day},
  vertexShader:`
   attribute vec4 bed;
   varying vec3 wp,norm; varying vec4 stone;
   void main(){
    wp=position;norm=normal;stone=bed;
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
  fragmentShader:mist+`
   varying vec3 norm; varying vec4 stone;
   uniform sampler2D relief;
   void main(){
    vec3 N=normalize(norm+vec3(0.,.0001,0.));
    vec3 face=normalize(cross(dFdx(wp),dFdy(wp)));
    if(dot(face,N)<0.)face=-face;
    N=normalize(mix(N,face,.23));
    float h=stone.x,foot=stone.y,ao=stone.z;
    vec2 p=wp.xz; float y=wp.y;
    // Strata are projected on all three planes so there is no polar seam.
    vec4 warp=texture2D(noiseField,p*.0051+y*.0022);
    vec3 P=wp+vec3(warp.r,warp.g*.47,warp.b)*4.6;
    P.y+=dot(P.xz,vec2(.062,-.075));
    vec3 w=N*N;
    w*=w;w/=(w.x+w.y+w.z);
    vec4 layerA=texture2D(relief,P.zy*.039);
    vec4 layerB=texture2D(relief,P.xy*.039);
    vec4 layerC=texture2D(relief,P.xz*.039);
    vec4 slab=layerA*w.x+layerB*w.z+layerC*w.y;
    vec3 groove=vec3(0.,layerA.g-.5,layerA.r-.5)*w.x+
      vec3(layerB.r-.5,layerB.g-.5,0.)*w.z+
      vec3(layerC.r-.5,0.,layerC.g-.5)*w.y;
    vec4 small=texture2D(relief,vec2(.74*P.x+.65*P.z,P.y-.36*P.x+.21*P.z)*.164);
    vec3 bump=normalize(N+groove*1.35+vec3(small.r-.5,small.g-.5,small.r-.5)*.34);
    vec4 flow=texture2D(noiseField,vec2(P.x*.042+P.z*.017,P.y*.006)+warp.rb*.037);
    vec4 lode=texture2D(noiseField,vec2(P.z*.03+P.x*.012,P.y*.014)+warp.br*.062);
    vec4 vein=texture2D(noiseField,p*.054+y*.0028);
    float crack=smoothstep(.566,.848,vein.g*.67+flow.r*.33);
    float fleck=texture2D(noiseField,vec2(.54*wp.z-.32*wp.x,y*.315)).b;
    float sediment=clamp(.41*warp.r+.35*flow.r+.24*lode.b+.27*(slab.b-.55),0.,1.);
    float lightStone=smoothstep(.27,.70,sediment);
    vec3 mineral=mix(vec3(.068,.068,.062),vec3(.842,.693,.483),lightStone);
    mineral=mix(mineral,vec3(.39,.281,.169),smoothstep(.46,.883,lode.g)*.55);
    float salt=smoothstep(.50,.83,.67*lode.r+.33*flow.g);
    mineral+=salt*vec3(.157,.143,.111);
    mineral*=(.47+.99*slab.b)*(.76+.44*small.b)*(.85+.31*fleck);
    mineral*=(.23+.77*slab.a)*(.65+.35*small.a)*(1.-.59*crack);
    // Damp streaks & moss establish a transition from stone to jungle.
    float runoff=smoothstep(.49,.77,flow.g*.71+vein.r*.29);
    mineral*=1.-.53*runoff;
    float slope=.64*N.y+.36*bump.y;
    float beds=.42*warp.b+.33*vein.r+.25*flow.b;
    float crown=smoothstep(.705,.917,h+.13*(beds-.41)+.071*slope);
    float moss=smoothstep(.538,.736,beds+.29*slope+.09*runoff-.13);
    moss=max(moss,crown)*smoothstep(.084,.206,h);
    vec3 leaf=mix(vec3(.009,.024,.012),vec3(.129,.201,.029),clamp(.66*flow.b+.8*slab.b+.39*fleck-.48,0.,1.));
    leaf*=.34+.84*slab.a;
    vec3 surface=mix(mineral,leaf,moss);
    float sand=foot*(1.-smoothstep(.075,.093,h+.012*(vein.r-.5)));
    surface*=1.-.43*(1.-smoothstep(-3.,3.,y));
    surface=mix(surface,vec3(.869,.661,.393)*(.94+.23*flow.b+.092*fleck)*(.61+.39*smoothstep(-4.2,-3.,y)),sand);
    vec3 L=normalize(vec3(-.55,.655,-.64));
    float incident=clamp(.41+dot(L,bump),0.,1.);
    float rim=smoothstep(.09,.88,dot(normalize(vec3(.17,.31,-1.)),bump));
    float sun=incident*(.05+.95*smoothstep(.08,.69,stone.w));
    vec3 sky=vec3(.455,.562,.635)*(.65+.42*smoothstep(-.4,.65,slope));
    vec3 bounce=vec3(.073,.117,.121)*max(0.,-bump.y);
    vec3 illum=(sky+bounce)*(.23+.77*ao);
    illum+=vec3(1.25,.858,.429)*(sun*.98+rim*.52);
    illum+=vec3(.31,.215,.113)*max(0.,dot(bump,normalize(vec3(-.61,.33,.45))))*ao;
    // Damp runnels glint toward the light on exposed, wind-facing strata.
    vec3 reflected=reflect(-L,bump);
    surface+=pow(max(dot(normalize(cameraPosition-wp),reflected),0.),13.)*
      vec3(.126,.109,.085)*runoff*sun*(1.-moss);
    illum*=.60+.4*smoothstep(.02,.56,h+foot);
    float cloud=texture2D(noiseField,p*.0018+vec2(clock*.00078,.0)).r;
    surface*=illum*(.81+.32*cloud);
    gl_FragColor=vec4(air(max(surface,vec3(.006))),1.);
    #include <colorspace_fragment>
   }`
 })
}
function cliffs(b,mat){
 const {n,xs,ys,zs,id,rs,bake}=skyProfile(b),pos=[],data=[]
 const geom=new T.BufferGeometry()
 for(let j=0,k=0;j<skyBands.length;j++){
  for(let i=0;i<n;i++,k++){
   const l=j*n+(n+i-1)%n,r=j*n+(i+1)%n
   const occlusion=.6+5*(2*rs[k]-rs[l]-rs[r])
   pos.push(xs[k],ys[k],zs[k]);data.push(skyBands[j],b.grounded?1:0,(bake[k]>>4)/15*(.66+.34*min(1,max(0,occlusion))),(bake[k]&15)/15)
  }
 }
 geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geom.setAttribute('bed',new T.Float32BufferAttribute(data,4))
 geom.setIndex(new T.BufferAttribute(id,1))
 geom.computeVertexNormals()
 // Keep the silhouette and shoreline at distance without resampling the mesh.
 const rings=[0,1,3,6,8,11,14,18,21,24,27,28,31,34,36]
 const coarse=(rings.length-1)*3*n,both=new Uint16Array(id.length+coarse)
 both.set(id)
 let w=id.length
 for(let j=1;j<rings.length;j++){
  const a=rings[j-1]*n,d=rings[j]*n
  for(let i=0;i<n;i+=2){
   const k=(i+2)%n
   both[w++]=a+i;both[w++]=d+i;both[w++]=a+k
   both[w++]=d+i;both[w++]=d+k;both[w++]=a+k
  }
 }
 geom.setIndex(new T.BufferAttribute(both,1))
 geom.userData.near=id.length;geom.userData.far=coarse
 const mesh=new T.Mesh(geom,mat)
 mesh.name='Limestone · '+b.index
 return mesh
}
export function makeSkylands(scene,day,low){
 const uniforms={relief:{value:rockRelief(T)},clock:{value:0},noiseField:{value:patina()},haze:{value:.00074}}
 const stone=cliffMaterial(uniforms,day)
 const range=skyIslands.map(b=>{const m=cliffs(b,stone);scene.add(m);return m})
 const mobile=low||globalThis.matchMedia?.("(pointer:coarse)")?.matches
 const green=makeJungle(scene,day,mobile,uniforms,mist)
 const falls=makeCascades(scene,day,mobile,uniforms,mist)
 return (t,cam,s)=>{
  const eye=cam.position
  uniforms.clock.value=t%3600
  uniforms.haze.value=scene.fog?.density||.00072
  const X=eye.x-1450,Z=eye.z+2180
  const visible=X*X+Z*Z<3650**2&&!s.underwater
  const far=min(3150,2.34/uniforms.haze.value)
  for(let i=0;i<range.length;i++){
   const b=skyIslands[i]
   const m=range[i],d=(b.x-eye.x)**2+(b.z-eye.z)**2
   m.visible=visible&&d<(far+max(b.rx,b.rz))**2&&(b.span>=10||d<1140**2)
   if(!m.visible)continue
   const geo=m.geometry,{near,far:coarse}=geo.userData
   if(d>((mobile?445:690)+b.span*2.15)**2)geo.setDrawRange(near,coarse)
   else geo.setDrawRange(0,near)
  }
  green(cam,visible);falls(cam,visible)
 }
}
