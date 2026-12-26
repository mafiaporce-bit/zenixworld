// The Sky Gardens. Stone silhouettes, beaches and traversable terraces all
// use the same indexed mesh as the flight collision sampler in skylands.js.
import * as T from './three.js'
import {skyIslands,skyProfile,skyBands,skyPoint} from './skylands.js'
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
    vec3 vapor=mix(vec3(.407,.521,.635),vec3(.925,.671,.468),.58*f);
    a*=1.16-.29*smoothstep(-.1,.25,ray.y/max(d,.01));
    float falloff=1.-exp(-a*(a+.147));
    surface=mix(surface,vapor,falloff);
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
   attribute vec3 bed;
   varying vec3 wp,norm,stone;
   void main(){
    wp=position;norm=normal;stone=bed;
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
  fragmentShader:mist+`
   varying vec3 norm,stone;
   void main(){
    vec3 N=normalize(norm+vec3(0.,.0001,0.));
    vec3 face=normalize(cross(dFdx(wp),dFdy(wp)));
    if(dot(face,N)<0.)face=-face;
    N=normalize(mix(N,face,.39));
    float h=stone.x,foot=stone.y,ao=stone.z;
    vec2 p=wp.xz; float y=wp.y;
    // Project fractures down the cliff, with horizontal beds cutting across.
    vec4 warp=texture2D(noiseField,p*.0043+y*.00078);
    vec2 grain=p*.022+vec2(warp.x,warp.z)*.069+y*vec2(.00091,.00026);
    vec4 rock=texture2D(noiseField,grain);
    vec4 vein=texture2D(noiseField,p*.088+rock.rg*.13+y*vec2(.007,-.009));
    vec2 wall=vec2((p.x*.602+p.y*.791)*.014,y*.009);
    vec4 salt=texture2D(noiseField,wall*4.71+warp.ba*.13);
    vec4 pits=texture2D(noiseField,vec2(p.x*.83-p.y*.53,y)*.213+vein.br*.21);
    float shelf=sin(y*1.93+warp.b*12.+rock.b*6.+.33*sin(y*4.5));
    float flutes=.59*rock.g+.27*warp.b+.14*vein.r;
    float crack=smoothstep(.497,.687,flutes);
    vec2 lines=vec2(wp.z+wp.x*.838,wp.y*.08)*.113;
    vec3 cut=texture2D(noiseField,lines+warp.rg*.18).rgb;
    float flake=pow(smoothstep(.37,.71,cut.g*.48+cut.r*.23+rock.g*.31),2.);
    float chalk=texture2D(noiseField,vec2(p.x*.41+p.y*.28,y*.069)).g;
    float line=smoothstep(.70,.932,chalk)*.59;
    
    float fissure=smoothstep(.717,.885,vein.g*.67+rock.b*.33);
    float moss=smoothstep(.61,.75,.35*rock.b+.28*warp.r+.23*vein.r+.14*salt.r+.158*N.y);
    float crown=smoothstep(.782,.892,h+.071*(warp.r-.5)+.057*(vein.b-.5));
    moss=max(moss,crown);
    float dry=smoothstep(.25,.65,warp.r*.29+.24*rock.r+.28*vein.r+.19*salt.b);
    vec3 mineral=mix(vec3(.174,.159,.128),vec3(.944,.76,.469),dry);
    mineral=mix(mineral,vec3(.918,.839,.665),smoothstep(.33,.75,salt.b*.45+rock.b*.55)*.65);
    mineral*=(1.-.455*flake)*(1.-.79*crack)*(1.-line)*(1.-.52*fissure)*(.86+.47*(vein.g-.35)+.43*(salt.g-.4)+.35*(pits.b-.5)+shelf*.034);
    vec3 leaf=mix(vec3(.012,.036,.023),vec3(.129,.254,.043),clamp(.08+.49*warp.r+.79*vein.b-.56*salt.r,0.,1.));
    leaf*=.76+.61*salt.b+.27*(pits.g-.44);
    vec3 surface=mix(mineral,leaf,moss);
    // Surface staining and the coarse shell sand beneath the palms.
    float sand=foot*(1.-smoothstep(.076,.095,h+.012*(vein.r-.5)));
    surface*=1.-.43*(1.-smoothstep(-3.,3.,y));
    surface=mix(surface,vec3(.875,.683,.411)*(.94+.26*salt.b+.072*pits.r)*(.61+.39*smoothstep(-4.2,-3.,y)),sand);
    float exposure=max(0.,dot(N,normalize(vec3(-.682,.63,.42))));
    float direct=max(0.,dot(N,normalize(vec3(.166,.43,-1.))));
    // Warm light on the shoulders and cool skylight below the ledges.
    vec3 illumination=vec3(.501,.621,.748)+exposure*vec3(.66,.504,.288)+direct*vec3(1.05,.672,.29);
    illumination*=.67+.33*smoothstep(-.42,.31,N.y);
    illumination*=.726+.274*ao;
    illumination*=.347+.653*smoothstep(.052,.59,h+foot);
    illumination*=.82+.21*smoothstep(.16,.82,norm.y+warp.b*.72);
    illumination*=.81+.32*smoothstep(.07,.72,.56*rock.g+.44*salt.r);
    illumination*=1.-.375*(1.-smoothstep(.067,.161,h))*foot*(1.-sand);
    float shadow=texture2D(noiseField,p*.0015+vec2(clock*.00081,.0)).r;
    illumination*=.87+.21*shadow;
    surface*=illumination;
    gl_FragColor=vec4(air(max(surface,vec3(.006))),1.);
    #include <colorspace_fragment>
   }`
 })
}
function cliffs(b,mat){
 const {n,xs,ys,zs,id,rs}=skyProfile(b),pos=[],data=[]
 const geom=new T.BufferGeometry()
 for(let j=0,k=0;j<skyBands.length;j++){
  for(let i=0;i<n;i++,k++){
   const l=j*n+(n+i-1)%n,r=j*n+(i+1)%n
   const occlusion=.6+5*(2*rs[k]-rs[l]-rs[r])
   pos.push(xs[k],ys[k],zs[k]);data.push(skyBands[j],b.grounded?1:0,min(1,max(0,occlusion)))
  }
 }
 geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geom.setAttribute('bed',new T.Float32BufferAttribute(data,3))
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
// Sprays of pinnate leaves are drawn once. The atlas also contains a bent
// palm frond and a pendant festoon, both built from individual leaflets.
function sprays(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024
 const c=canvas.getContext('2d'),r=random(143)
 const ink=v=>'rgb('+v+','+v+','+v+')'
 function stroke(x,y,X,Y,w,h){
  c.strokeStyle=ink(h);c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
 }
 function leaf(x,y,w,h,a,hue){
  c.fillStyle=ink(hue);c.beginPath();c.ellipse(x,y,w,h,a,0,turn);c.fill()
 }
 // Broadleaf crowns with a golden face and a dense, shadowed heart.
 for(let j=0;j<690;j++){
  const a=j*2.39996,d=186*sqrt(r())*(1+.043*sin(a*8)+.126*cos(a*5))
  const x=256+d*cos(a),y=269+d*.96*sin(a)
  const lum=max(45,min(230,174-y*.271+(r()-.48)*74+61*d/205))
  leaf(x,y,18+r()*19,13+r()*17,a,lum*.72)
  for(let i=0;i<17;i++){
   const b=r()*turn,reach=r()*36
   leaf(x+reach*cos(b),y+reach*.84*sin(b),3+r()*9,2+r()*5,b+1.7*r(),min(255,lum*(.79+r()*.45)))
  }
 }
 for(let h of [-1,1])for(let j=0;j<58;j++){
  const q=j/58,x=522+q*436,d=(.4+.6*sin(PI*q)**.4)*(.7+r()*.41),w=(3+r()*4)*d
  const y=250+h*(120+86*q)*d,L=23+(38+52*q)*d
  c.fillStyle=ink(147+r()*102)
  c.beginPath();c.moveTo(x-w,250)
  c.quadraticCurveTo(x+L*.08-w,250+(y-250)*.53,x+L,y)
  c.quadraticCurveTo(x+L*.24+w,250+(y-250)*.54,x+w,250);c.fill()
 }
 stroke(516,250,960,250,7,202)
 stroke(519,248,958,248,2,243)
 for(let j=0;j<36;j++){
  let x=64+384*r(),y=524,phase=r()*turn,length=(415-abs(256-x)*1.56)*(.37+r()*.83)
  for(let i=0;i<length;i+=6){
   const X=x+sin(i*.061+phase)*1.96,Y=y+5.16
   stroke(x,y,X,Y,1.76+r()*3,112)
   for(const h of [-1,1]){
    const ax=x+r()*9*h,ay=y+4
    leaf(ax,ay,4+r()*6,5+r()*9,h*.77,115+r()*133)
   }
   x=X;y=Y
  }
 }
 c.fillStyle='#fff';c.fillRect(680,680,180,180)
 const map=new T.CanvasTexture(canvas)
 map.minFilter=T.LinearMipMapLinearFilter;map.magFilter=T.LinearFilter
 return map
}
function greenery(uniforms,day){
 return new T.ShaderMaterial({defines:{DAY:+day},uniforms:{...uniforms,leafMap:{value:sprays()}},side:T.DoubleSide,
 vertexShader:`
  uniform float clock;
  attribute vec3 ink;
  attribute float type;
  varying vec2 st;varying vec3 pigment,wp;
  void main(){
   wp=(instanceMatrix*vec4(position,1.)).xyz;
   vec2 tile=vec2(mod(type,2.),floor(type*.5));
   st=(vec2(0.,2.)+tile*vec2(1.,-1.))*.5+(uv*.98+.01)*vec2(.5,-.5);
   if(type==3.)st=vec2(.75,.25);
   pigment=ink*instanceColor;
   float breeze=sin(clock*1.6+wp.z*1.44+wp.y*.31+cos(wp.x*.41));
   if(type<2.5)wp.x+=breeze*(type==2.?uv.y*uv.y*.37:.068);
   gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
  }`,
 fragmentShader:mist+`
  uniform sampler2D leafMap;
  varying vec2 st;varying vec3 pigment;
  void main(){
   vec4 pick=texture2D(leafMap,st);
   if(pick.a<.39)discard;
   float val=pick.r/max(.52,pick.a);
   gl_FragColor=vec4(air(pigment*val*(.44+val*.85)),1.);
   #include <colorspace_fragment>
  }`
 })
}
function plantGeometry(kind,seed){
 const v=[],c=[],uv=[],type=[],id=[],r=random(seed)
 function pt(x,y,z,u,w,t,R,G,B){v.push(x,y,z);uv.push(u,w);type.push(t);c.push(R,G,B);return type.length-1}
 function quad(i){id.push(i,i+1,i+2,i+1,i+3,i+2)}
 if(kind==='crown'){
  for(let j=0;j<4;j++){
   const a=j*PI*.333,k=.93+r()*.06
   for(const u of [-1,1])for(const h of [-1,1]){
    const shade=h<0?1.09:.69
    const x=j===3?u:u*cos(a)+h*.076*sin(a)
    const z=j===3?h:u*sin(a)-h*.076*cos(a)
    pt(x*k,j===3?.47+.24*u:.6-h*.79,z*k,(u+1)*.5,(h+1)*.5,0,.24*shade,.469*shade,.101*shade)
   }
   quad(type.length-4)
  }
 }else if(kind==='vine'){
  for(let j=0;j<2;j++){
   for(let i=0;i<=4;i++){
    const f=i/4
    for(let h of [-1,1]){
     pt(j===0?h*.5:0,.036-f,j===0?0:h*.5,(h+1)*.5,f,2,.137,.326,.06)
    }
    if(i)quad(type.length-4)
   }
  }
 }else{
  const lean=1.2+r()*2.15
  for(let j=0;j<=7;j++){
   let f=j/7,H=10.9*f-.72,R=.168+.137*(1-f)
   for(let i=0;i<6;i++){
    const a=i*turn/6,v=.32+.18*cos(a)
    let n=pt(f*lean+.57*sin(f*PI)+R*cos(a),H,R*sin(a),0,0,3,v,v*.67,v*.39)
    if(j){let u=i===0?n+5:n-1;id.push(n-6,n,u-6,n,u,u-6)}
   }
  }
  for(let j=0;j<19;j++){
   const f=j/19,a=j*2.39996+r()*.3,dx=cos(a),dz=sin(a)
   const len=3.34+1.81*sin(f*PI)+r()*1.2-.84*f**4,up=1.15+f*2.45,down=4.3-3.2*f+r()*1.17
   for(let i=0;i<=5;i++){
    const u=i/5,k=u*len
    for(const h of [-1,1]){
     const side=h*1.28,val=(.46+.64*f)*(.83+r()*.21)
     pt(lean+dx*k+dz*side,10.12+up*u*(2-u)-down*u*u, dz*k-dx*side,u,(h+1)*.5,1,.256*val,.465*val,.084*val)
    }
    if(i)quad(type.length-4)
   }
  }
 }
 const geo=new T.BufferGeometry()
 for(const [key,size,arr] of [['position',3,v],['ink',3,c],['uv',2,uv],['type',1,type]])geo.setAttribute(key,new T.Float32BufferAttribute(arr,size))
 geo.setIndex(id)
 return geo
}
function jungle(scene,uniforms,day,low){
 const foliage=greenery(uniforms,day),points=[],m=new T.Matrix4(),tint=new T.Color()
 const plant=(kind,count,id)=>{const b=new T.InstancedMesh(plantGeometry(kind,id),foliage,count);b.frustumCulled=false;b.name='Garden '+kind;b.count=0;b.visible=false;scene.add(b);return b}
 const crowns=plant('crown',low?8600:13500,74),vines=plant('vine',low?1480:2960,186),palms=plant('palm',low?185:350,486)
 const meshes=[crowns,vines,palms],view=new T.Frustum(),pr=new T.Matrix4(),ball=new T.Sphere()
 const r=random(1717)
 for(const b of skyIslands){
  const list=[],span=b.span,dim=min(1,span/29)
  function grow(model,a,v,R,height,depth,offset=0){
   const p=skyPoint(b,a,v),angle=r()*turn,pigment=r()
   p.x+=cos(a)*offset;p.y+=model===crowns?-.36*height:model===palms?-.21:0;p.z+=sin(a)*offset
   const light=.47+.81*r()
   list.push({x:p.x,y:p.y,z:p.z,R,H:height,D:depth,u:cos(angle),v:sin(angle),red:(.34+.73*pigment)*light,green:(.66+.42*pigment)*light,blue:(.85-.26*pigment)*light,model})
  }
  const area=turn*sqrt(b.rx*b.rz)
  // A layered crown line. Small vegetation occurs on the damp ledges.
  for(let i=0;i<area*.59;i++){
   let a=turn*r(),v=.831+.157*r()
   const radius=(3.8+r()*7)*(.41+.86*dim)
   grow(crowns,a,v,radius,radius*(.67+.63*r()),radius*.9)
  }
  for(let i=0;i<area*.36;i++){
   let a=turn*r(),v=.806+r()*.076
   const size=(2.7+r()*5)*(.44+.62*dim)
   grow(crowns,a,v,size,size*1.06,size*.92,1)
   if(i%2===0)grow(vines,a,v,size*2.15,size*(3+r()*6),size*1.44,2.16)
   if(i%5===0&&b.span>=12)grow(palms,a,.877+r()*.086,1,1+r()*.55,1)
  }
  for(let i=0;i<area*.38;i++){
   const a=r()*turn,v=.19+.61*r(),size=(2.15+4.43*r())*(.61+.39*dim)
   if(sin(a*6+b.seed+v*9)<.28)continue
   grow(crowns,a,v,size,size*.89,size*.89)
   grow(vines,a,v,size*2.24,size*(2.3+4*r()),size*1.62,1.86)
  }
  if(b.grounded){
   for(let i=0;i<area*.48;i++){
    const a=turn*r(),s=.75+r()*.69
    if(i%2===0)grow(palms,a,.046+r()*.022,s,s*(.91+r()*.35),s)
    grow(crowns,a,.064+r()*.01,s*3.56,s*3.15,s*3.56)
   }
  }
  points.push({list,b})
 }
 const lastEye=new T.Vector3(50000,0,0),dir=new T.Vector3(),lastDir=new T.Vector3()
 return (cam,visible)=>{
  if(!visible){lastEye.set(50000,0,0);for(const m of meshes)m.visible=false;return}
  cam.getWorldDirection(dir)
  if(lastEye.distanceToSquared(cam.position)<7.1&&lastDir.dot(dir)>.999)return
  lastDir.copy(dir);lastEye.copy(cam.position)
  view.setFromProjectionMatrix(pr.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  for(const m of meshes)m.count=0
  const eye=cam.position
  for(let i=0;i<points.length;i++){
   const p=points[i],b=p.b
   p.d=(eye.x-b.x)**2+(eye.y-b.y)**2+(eye.z-b.z)**2
  }
  points.sort((a,b)=>a.d-b.d)
  for(let i=0;i<points.length;i++){
   const {b,list,d}=points[i]
   if(d>2300**2)break
   ball.center.set(b.x,b.y,b.z)
   ball.radius=.5*(b.top-b.bottom)+1.6*max(b.rx,b.rz)+55
   if(!view.intersectsSphere(ball))continue
   for(const p of list){
    const M=p.model
    if(M.count>=M.instanceMatrix.count)continue
    const dist=(eye.x-p.x)**2+(eye.y-p.y)**2+(eye.z-p.z)**2
    if(dist>(M===palms?(low?410:570)**2:M===vines?860**2:(p.R*177+133)**2))continue
    ball.center.set(p.x,p.y,p.z);ball.radius=2*p.R+1.1*p.H+13
    if(!view.intersectsSphere(ball))continue
    m.set(p.u*p.R,0,-p.v*p.D,p.x,0,p.H,0,p.y,p.v*p.R,0,p.u*p.D,p.z,0,0,0,1)
    M.setMatrixAt(M.count,m)
    M.setColorAt(M.count++,tint.setRGB(p.red,p.green,p.blue))
   }
  }
  for(const b of meshes){
   b.visible=b.count>0
   for(const a of [b.instanceMatrix,b.instanceColor])if(a&&b.count>0){
    a.clearUpdateRanges();a.addUpdateRange(0,b.count*a.itemSize);a.needsUpdate=true
   }
  }
 }
}
export function makeSkylands(scene,day,low){
 const uniforms={clock:{value:0},noiseField:{value:patina()},haze:{value:.00074}}
 const stone=cliffMaterial(uniforms,day)
 const range=skyIslands.map(b=>{const m=cliffs(b,stone);scene.add(m);return m})
 const mobile=low||globalThis.matchMedia?.("(pointer:coarse)")?.matches
 const green=jungle(scene,uniforms,day,mobile)
 const falls=cascades(scene,uniforms,day)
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
// Gravitational fall time is the ribbon coordinate. Horizontal flow persists
// after the lip and the stream pulls apart as it accelerates toward the bay.
function cascades(scene,uniforms,day){
 const falls=new T.BufferGeometry(),mistGeo=new T.BufferGeometry()
 const points=[],attr=[],id=[],vapor=[],kind=[],midx=[],r=random(32794)
 const billow=(x,y,z,size,opacity,ratio=1)=>{
  const b=vapor.length/3,phase=41*r()
  for(let Y of [-1,1])for(let X of [-1,1]){
   vapor.push(x,y,z);kind.push(X*size,Y*size*ratio,opacity,phase)
  }
  midx.push(b,b+1,b+2,b+2,b+1,b+3)
 }
 for(const b of skyIslands){
  if(b.fall==null)continue
  const a=b.fall,p=skyPoint(b,a,.86),n=43
  const dx=p.x-b.x,dz=p.z-b.z,L=hypot(dx,dz),ux=dx/L,uz=dz/L
  const height=p.y+4,secs=sqrt(2*height/9.81)
  const width=min(5.8,b.span*.076),drift=b.grounded?L*.72:min(21,L*.34)
  for(let strand=0;strand<3;strand++){
   const sign=strand===1?1:-1
   const reach=drift*(.8+r()*.44)
   const fwidth=strand?width*(.16+r()*.13):width
   const bias=strand?width*(1+r()*.85)*sign:0
   const angle=38*r()
   for(let i=0;i<=n;i++){
    const f=i/n,u=f*f
    const w=reach*f+min(1.6,drift*.12)*sin(PI*f)-.88
    const y=p.y-height*u+.25
    const curve=bias+sin(f*6+angle)*u*2.32+u*1.8
    const half=fwidth*(1+.21*sin(PI*f)+u*2.37)+.41*u
    const j=points.length/3
    for(let k of [-1,1]){
     const m=k*half+curve
     points.push(p.x+w*ux+m*uz,y,p.z+w*uz-m*ux)
     attr.push(k,f,secs,angle)
    }
    if(i)id.push(j-2,j-1,j,j-1,j+1,j)
   }
  }
  for(let i=0;i<21;i++){
   const f=.34+.6*r(),w=f*drift,R=(.09+.92*f)*(11+r()*22)
   billow(p.x+w*ux+(r()-.5)*R,p.y-f*f*height,p.z+w*uz+(r()-.5)*R,R,.15+.28*f,.91)
  }
  for(let i=0;i<8;i++){
   const R=14+25*r()
   billow(p.x+drift*ux+(r()-.5)*R,3+r()*16,p.z+drift*uz+(r()-.5)*R,R,.33,.67)
  }
 }
 // Long sheets of mist pool around the lower treeline, separated from
 // the high cirrus to preserve parallax as the pilot passes through.
 for(let i=0;i<101;i++){
  const x=1450+(r()-.5)*2010,z=-1920-r()*1530
  const y=(i%4===0?326:148)+37*sin(.008*x)+61*(r()-.5)
  const size=97+179*r()
  billow(x,y,z,size,.098+.135*r(),.103+.16*r())
 }
 falls.setAttribute('position',new T.Float32BufferAttribute(points,3))
 falls.setAttribute('flow',new T.Float32BufferAttribute(attr,4))
 falls.setIndex(id)
 const ribbons=new T.Mesh(falls,new T.ShaderMaterial({uniforms,defines:{DAY:+day},transparent:true,side:T.DoubleSide,depthWrite:false,
  vertexShader:`
   uniform float clock;
   attribute vec4 flow;varying vec4 stream;varying vec3 wp;
   void main(){
    wp=position;stream=flow;
    float t=clock-flow.z*flow.y;
    wp.xz+=flow.y*vec2(.74*sin(3.8*t+flow.w),.56*cos(2.31*t+flow.w));
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
  fragmentShader:mist+`
   varying vec4 stream;
   void main(){
    float x=stream.x,t=stream.y,a=stream.w;
    float sec=t*stream.z-clock;
    vec3 comb=texture2D(noiseField,vec2(x*.241+a,sec*.136)).rgb;
    vec3 spray=texture2D(noiseField,vec2(x*.81+a*.23,sec*.671)+.14*comb.rg).rgb;
    float foam=comb.g*.32+spray.r*.29+comb.r*.31+spray.g*.21;
    float amount=smoothstep(.08+.46*t,.51+.27*t,foam);
    amount*=1.-smoothstep(.54+.21*spray.r,1.,abs(x)+(.31*comb.b-.13)*t);
    amount*=1.-smoothstep(.68,.99,t);
    amount*=.76+.22*comb.g;
    float thread=sin(42.*x+comb.r*6.+spray.g*2.);
    vec3 c=mix(vec3(.223,.489,.58),vec3(.982,1.,1.),smoothstep(.16,.73,foam+.085*thread));
    gl_FragColor=vec4(air(c),amount);
    #include <colorspace_fragment>
    gl_FragColor.a=amount;
   }`
 }))
 ribbons.name='Veil falls';ribbons.renderOrder=1
 scene.add(ribbons)
 mistGeo.setAttribute('position',new T.Float32BufferAttribute(vapor,3))
 mistGeo.setAttribute('veil',new T.Float32BufferAttribute(kind,4))
 mistGeo.setIndex(midx)
 const clouds=new T.Mesh(mistGeo,new T.ShaderMaterial({uniforms,defines:{DAY:+day},transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`
   uniform float clock;
   attribute vec4 veil;
   varying vec3 wp;
   varying vec4 st;
   void main(){
    st=vec4(sign(veil.xy),veil.zw);
    wp=position;
    wp.x+=.034*abs(veil.x)*sin(clock*.32+veil.w);
    vec4 pt=viewMatrix*vec4(wp,1.);
    st.z*=smoothstep(.0,abs(veil.x)*.91,-pt.z);
    pt.xy+=veil.xy;
    gl_Position=projectionMatrix*pt;
   }`,
  fragmentShader:mist+`
   varying vec4 st;
   void main(){
    float d=dot(st.xy,st.xy);
    if(d>1.)discard;
    vec2 q=st.xy*.24+vec2(-.007*clock+st.w,.004*clock);
    vec3 n=texture2D(noiseField,q).rgb;
    vec3 m=texture2D(noiseField,2.87*q+.146*n.rb).rgb;
    float h=.68*n.r+.31*m.r+.18*m.g;
    float v=(1.-d)*(1.-d)*smoothstep(.16,.78,h);
    vec3 c=mix(vec3(.492,.598,.657),vec3(1.,.942,.794),.37+.21*st.y+.32*n.g);
    gl_FragColor=vec4(air(c),v*st.z);
    #include <colorspace_fragment>
    gl_FragColor.a=v*st.z;
   }`
 }))
 clouds.userData.noReflection=true;clouds.name='Strait mist';clouds.renderOrder=2;scene.add(clouds)
 return (cam,visible)=>{ribbons.visible=clouds.visible=visible}
}
