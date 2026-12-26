// Skyrail civil works. The same centreline stations, gradients and tangents
// serve the wheels and the steelwork. Batch spans, never individual ties.
import * as T from './three.js'
import {spans,stairSide,rail,loop,stations,supports,tunnels} from './rail.js'
import {ground,sea} from './geography.js'
const {sin,cos,PI,hypot,abs,ceil,floor}=Math
const concrete=0xb4b3a9,porcelain=0xf7f1da,brass=0xfeb748,glass=0x386b77,graphite=0x243643,iron=0x405166,chrome=0xbbcdd1,teal=0x007f91,lamp=0xffecb9,signal=0x81ffdb
const sides=[-1,1]
function frame(p){
 const c=cos(p.yaw),s=sin(p.yaw)
 return (u,h,f=0)=>[p.x+c*u-s*f,p.y+h,p.z-s*u-c*f]
}
function paint(day){
 // Mipmapped ballast catches the low-angle sun on horizontal surfaces.
 const cn=document.createElement('canvas');cn.width=512;cn.height=384
 const ctx=cn.getContext('2d')
 let seed=38641
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
 rect(0,0,512,384,'#555052')
 for(let i=0;i<35000;i++){
  const x=rnd()*512,y=rnd()*384,k=2+rnd()*5
  rect(x,y+1,k,k*.77,'#180e11a3')
  rect(x,y,k,k*.45,['#827976','#454441','#9c9491','#746558','#625955'][i%5])
 }
 for(let i=0;i<4;i++){
  const y=i*96
  rect(91,y+29,330,45,'#140f0bd9')
  rect(91,y+29,330,34,'#978d7f')
  rect(92,y+29,329,4,'#d8cebe')
  for(const x of [154,358]){
   rect(x-23,y+26,46,42,'#292328')
   rect(x-18,y+30,36,33,'#746057')
   for(const dx of [-14,14]){
    rect(x+dx-3,y+33,7,23,'#3f3730')
    rect(x+dx-2,y+35,5,17,'#aa7745')
   }
  }
 }
 for(const x of [154,358])rect(x-12,0,30,384,'#0f0d0947')
 for(const x of [0,443]){
  rect(x,0,69,384,'#99968d');rect(x,0,69,2,'#504f50')
  rect(x+9,0,2,384,'#c5c4c1');rect(x+57,0,2,384,'#6d6964')
  rect(x+25,10,19,92,'#333a3d')
  for(let j=13;j<102;j+=8)rect(x+26,j,17,4,'#96918b')
 }
 for(let i=0;i<28000;i++)rect(rnd()*512,rnd()*384,.5+4*rnd(),.8+5*rnd(),rnd()<.5?'#ffffff0f':'#04080719')
 const tex=new T.CanvasTexture(cn);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;tex.colorSpace=T.SRGBColorSpace
 return new T.ShaderMaterial({
  uniforms:{bed:{value:tex},...T.UniformsUtils.clone(T.UniformsLib.fog)},
  side:T.DoubleSide,fog:true,defines:{DAY:day?1:0},
  vertexShader:`
   #include <fog_pars_vertex>
   attribute vec4 ink;
   varying vec3 ray;
   varying vec4 hue;
   varying vec2 track;
   void main(){
    vec4 mvPosition=modelViewMatrix*vec4(position,1.);
    ray=cameraPosition-position;hue=ink;track=uv;
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader:`
   #include <fog_pars_fragment>
   uniform sampler2D bed;
   varying vec3 ray;
   varying vec4 hue;
   varying vec2 track;
   void main(){
    vec3 norm=normalize(cross(dFdx(ray),dFdy(ray))),v=normalize(ray);
    vec3 sun=normalize(vec3(.166,.34,-1.));
    vec3 albedo=hue.rgb;
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    if(hue.a<-.5)albedo*=texture2D(bed,track).rgb;
    vec3 film=vec3(.405,.495,.591)*(.94+.33*norm.y)+vec3(.963,.756,.509)*max(0.,dot(sun,norm));
    vec3 R=reflect(-v,norm);
    vec3 rgb=albedo*(film+vec3(.068*(grain-.5)));
    if(hue.a>1.7&&hue.a<2.5){
     rgb+=mix(vec3(.026,.024,.019),vec3(.23,.33,.39),smoothstep(-.4,.51,R.y));
     rgb+=vec3(1.,.76,.54)*pow(max(0.,dot(sun,R)),35.)*.67;
    }
    #if !DAY
     rgb*=vec3(.265,.401,.71);
    #endif
    if(hue.a>.5&&hue.a<1.6)rgb=hue.rgb;
    if(hue.a>2.5){
     float h=track.x;
     float line=fract(h*7.);
     float panel=.8+.2*smoothstep(0.,.05,line);
     float glow=pow(max(0.,1.-h),7.);
     rgb=(hue.rgb*(panel-.47*h)+glow*vec3(.175,.124,.068))*(1.+.084*(grain-.5));
    }
    gl_FragColor=vec4(rgb,1.);
    #include <colorspace_fragment>
    #include <fog_fragment>
   }`
 })
}
function batch(){
 const pos=[],ink=[],uv=[],idx=[],tint=new T.Color()
 function face(a,b,c,d,col,k=1,finish=0,u=0,v=0){
  tint.set(col).multiplyScalar(k)
  const i=pos.length/3
  for(const p of [a,b,c,d]){
   pos.push(...p);ink.push(tint.r,tint.g,tint.b,finish)
  }
  uv.push(0,u,1,u,1,v,0,v)
  idx.push(i,i+1,i+2,i,i+2,i+3)
 }
 // Rectangular steel sections. End taper also serves the concrete bearings.
 function beam(a,b,w,h,col,k=1,finish=0,W=w,H=h){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=hypot(dx,dy,dz)
  if(len<.0001)return
  const r=hypot(dx,dz),x=r?dz/r:1,z=r?-dx/r:0
  const tx=z*dy/len,ty=r/len,tz=-x*dy/len
  function corners(p,w,h){
   function pt(i,j){return [p[0]+(w*i*x+h*j*tx)/2,p[1]+h*j*ty/2,p[2]+(w*i*z+h*j*tz)/2]}
   return [pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1)]
  }
  const [A,B,C,D]=corners(a,w,h),[E,F,G,H1]=corners(b,W,H)
  face(A,B,F,E,col,k,finish);face(B,C,G,F,col,k,finish)
  face(C,D,H1,G,col,k,finish);face(D,A,E,H1,col,k,finish)
  if(w>.115||len<1){
   face(A,B,C,D,col,k,finish);face(E,F,G,H1,col,k,finish)
  }
 }
 function box(p,u,h,f,w,y,d,col,k=1,finish=0){beam(p(u,h,f-d/2),p(u,h,f+d/2),w,y,col,k,finish)}
 function mesh(mat){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('ink',new T.Float32BufferAttribute(ink,4))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx);geo.computeBoundingSphere()
  return new T.Mesh(geo,mat)
 }
 return {beam,face,box,mesh}
}
function guideway(start,end,deck,detail){
 const {face}=deck
 const n=ceil((end-start)/4),step=(end-start)/n
 let p=frame(rail(start))
 for(let i=1;i<=n;i++){
  const d=start+step*i,b=rail(d),q=frame(b)
  const strip=(u,h,v,H,col,k=1,m=0,fn=face)=>fn(p(u,h),p(v,H),q(v,H),q(u,h),col,k,m,(d-step)/3.48,d/3.48)
  strip(-2.32,-.286,2.32,-.286,0xffffff,1,-1)
  strip(-1.58,-1.38,1.58,-1.38,0x676d72)
  for(const side of sides){
   const U=side*.928,X=side*2.32
   strip(U-.085,-.039,U+.085,-.039,0xb8bbc2,1,2,detail.face)
   for(const k of sides)strip(U+k*.067,-.04,U+k*.067,-.29,0x694e41,1,0,detail.face)
   strip(X,-.286,X,-.97,concrete)
   strip(X,-.97,side*1.58,-1.38,0x737e84)
   strip(X*1.002,-.5,X*1.002,-.74,teal,1.08,0,detail.face)
   strip(side*2.128,-.27,side*2.257,-.27,brass,1,0,detail.face)
  }
  p=q
 }
}
function pier(r,deck){
 const {beam,box}=deck,p=frame(r),bottom=r.base-r.y
 if(bottom> -1.47)return
 const wet=r.base<=sea+.55
 beam(p(0,bottom-.15),p(0,-1.37),1.68,1.68,concrete,.88,0,1.37,1.37)
 box(p,0,bottom+.54,0,wet?2.86:2.13,1.31,wet?2.86:2.13,0x676c67)
 if(wet){
  box(p,0,sea-r.y+.5,0,2.27,1.07,2.27,0x778185)
  box(p,0,sea-r.y+1.01,0,2.32,.19,2.32,brass)
 }
 beam(p(0,-2.76),p(0,-1.44),1.67,1.67,concrete,.70,0,3.63,2.25)
 box(p,0,-1.491,0,3.82,.317,2.37,graphite)
 if(bottom< -5)box(p,0,-2.77,0,1.5,.18,1.5,teal)
}
// Side trusses leave the skyline and the chase camera clear on crossings.
function crossing(start,end,detail){
 const {face,box}=detail,n=ceil((end-start)/4)
 for(let i=0;i<n;i++){
  const d=start+(end-start)*i/n,r=rail(d)
  if(ground(r.x,r.z)>sea+.12||stations.some(st=>abs(st.distance-d)<32)||tunnels.some(t=>d>=t.start-8&&d<=t.end+8))continue
  const p=frame(r),q=frame(rail(start+(end-start)*(i+1)/n))
  for(const s of sides){
   const u=s*2.27
   face(p(u,.77),p(u,.94),q(u,.94),q(u,.77),teal)
   face(p(u-.09,.94),p(u+.09,.94),q(u+.09,.94),q(u-.09,.94),teal)
   face(p(u,-.29),p(u,-.08),q(u,-.08),q(u,-.29),graphite)
   face(p(u,-.21,-.07),p(u,.88,-.07),p(u,.88,.07),p(u,-.21,.07),iron)
   const y=i%2?.83:-.15,h=i%2?-.15:.83
   face(p(u,y),p(u,y+.112),q(u,h+.112),q(u,h),chrome)
   if(!(i%4))box(p,u,.92,0,.208,.143,.34,brass,1,1)
  }
 }
}
// Shipping lanes have no piles. Pair pylons outside the channel and fan
// stays above the edge beams, with no cross member at camera height.
function stays(a,b,deck){
 const L=b.distance-a.distance,H=L*.187,{beam,box}=deck
 for(const r of [a,b]){
  const p=frame(r),n=r===a?1:-1
  box(p,0,-2.58,0,9.67,2.31,4.15,concrete)
  box(p,0,-2.05,0,9.79,.31,4.28,teal)
  for(const s of sides){
   const foot=p(s*3.63,-2.61),tip=p(s*5.39,H)
   beam(p(s*3.63,r.base-r.y-.88),foot,2.37,3.31,concrete)
   beam(foot,tip,2.27,3.91,porcelain,.9,0,1.03,2.22)
   box(p,s*5.39,H,0,1.09,1.11,2.28,teal)
   box(p,s*5.39,H+.69,0,.43,.44,.48,0xff6140,1,1)
   for(let i=1;i<=9;i++){
    const f=i/9,k=.34+.66*f
    const u=s*(3.63+1.76*k),y=H*k-1.4
    for(const v of sides){
     if(v<0&&i%2===0)continue
     const q=frame(rail(r.distance+n*v*L*f*(v<0?.23:.496)))
     beam(p(u,y,0),q(s*2.46,-.52),.219,.212,porcelain)
     box(q,s*2.36,-.49,0,.57,.81,1.81,iron)
    }
   }
  }
 }
}
function signs(name,num){
 const cn=document.createElement('canvas');cn.width=512;cn.height=96
 const ctx=cn.getContext('2d')
 ctx.scale(2/3,2/3)
 ctx.fillStyle='#0b2636';ctx.fillRect(0,0,768,144)
 ctx.fillStyle='#1ad0ca';ctx.fillRect(0,0,768,9)
 ctx.fillStyle='#ffc350';ctx.beginPath();ctx.arc(72,76,48,0,PI*2);ctx.fill()
 ctx.fillStyle='#0b2636';ctx.font='bold 54px sans-serif';ctx.textAlign='center';ctx.fillText(num,72,95,86)
 ctx.fillStyle='#f0faf7';ctx.font='bold 78px sans-serif'
 ctx.fillText(name.toUpperCase(),439,103,610)
 const map=new T.CanvasTexture(cn);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const pos=[],uv=[],idx=[]
 return {
  put(p,x,y,z,width,direction,end=true){
   // Direction is the outward local normal. Never mirror lettering.
   const f=(u,h)=>end?p(x-direction*u,y+h,z):p(x,y+h,z+direction*u)
   const w=width/2,H=w*.1875,i=pos.length/3
   pos.push(...f(-w,-H),...f(w,-H),...f(w,H),...f(-w,H))
   uv.push(0,0,1,0,1,1,0,1)
   idx.push(i,i+1,i+2,i,i+2,i+3)
  },
  mesh(){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   geo.setIndex(idx)
   return new T.Mesh(geo,new T.MeshBasicMaterial({map}))
  }
 }
}
function station({distance,name},index,b){
 const r=rail(distance),p=frame(r),{box,beam}=b
 const label=signs(name,String(index+1).padStart(2,'0'))
 for(const s of sides){
  const x=4.43*s
  box(p,x,.08,0,4.31,1.39,56,iron)
  box(p,x,.76,0,4.35,.18,56,concrete)
  box(p,2.59*s,.862,0,.31,.026,56,brass)
  box(p,2.32*s,.857,0,.08,.02,56,porcelain)
  box(p,x,5,0,4.8,.34,48,0x0e394e)
  box(p,x,4.828,0,4.34,.05,47.95,0x996a4d)
  box(p,x-s*2.4,5.058,0,.04,.135,48,brass)
  for(const n of sides){
   box(p,x+1.60*s*n,4.79,0,.13,.065,47.85,lamp,1,1)
   box(p,x,4.66,n*24.1,4.94,1.06,.28,graphite)
   label.put(p,x,4.66,n*24.255,4.86,n)
   box(p,6.21*s,3.13,n*11.71,.16,1.14,5.75,graphite)
   label.put(p,6.10*s,3.13,n*11.71,5.64,-s,false)
   for(const f of [9,14.4])box(p,6.21*s,2.13,n*f,.11,2.6,.11,graphite)
  }
  for(let j=-3;j<=3;j++){
   const f=j*7.81
   box(p,5.42*s,2.86,f,.28,4.12,.31,teal)
   box(p,x,4.70,f,4.44,.16,.31,iron)
   beam(p(5.42*s,3.78,f),p(3.15*s,4.68,f),.14,.17,iron)
   box(p,6.41*s,1.39,f,.123,1.18,.13,chrome)
   if(j!==3){
    box(p,6.41*s,1.99,f+3.905,.133,.09,7.84,chrome)
    box(p,6.41*s,1.26,f+3.905,.081,.81,7.81,glass)
    box(p,4.97*s,1.35,f+3.905,.72,.133,2.77,0xcf8644)
    box(p,5.25*s,1.65,f+3.905,.12,.445,2.77,0xd99e5f)
    for(const n of sides)box(p,4.97*s,1.08,f+3.905+n,.47,.46,.141,graphite)
   }
   if(!(j%2)){
    const [X,,Z]=p(x,0,f),base=ground(X,Z)-r.y-.27
    if(base<-.5)beam(p(x,base,f),p(x,-.5,f),1.06,1.06,concrete)
   }
  }
  const dir=stairSide(r)
  const [X,,Z]=p(x,0,dir*43.1),low=ground(X,Z)-r.y
  const rise=(.85-low)/25
  if(rise>0){
   for(let j=0;j<25;j++)
    box(p,x,low+j*rise,dir*(43.1-j*.612),3.11,rise*2,.635,j%2?concrete:0xaaa89f)
   for(const n of sides){
    const u=x+n*1.47
    beam(p(u,low+1.61,dir*43.1),p(u,2,dir*28),.082,.082,chrome)
    beam(p(u,low-.56,dir*43.1),p(u,.02,dir*28),.155,.85,teal)
    for(let j=0;j<26;j+=5)box(p,u,low+.5+j*rise,dir*(43.1-j*.61),.078,2.12,.078,chrome)
   }
  }
 }
 return label.mesh()
}
// Horseshoe section. Narrow seams, dark crown and two continuous light lines
// give parallax in the tunnel without pulses of light at express speed.
const segments=18
function arc(p,i,r=6,f=0){
 const a=PI*(i/segments-.5)
 return p(sin(a)*r,4+cos(a)*r,f)
}
function bore(t,b){
 const {face}=b,count=ceil((t.end-t.start)/8),step=(t.end-t.start)/count
 let p=frame(rail(t.start))
 for(let j=0;j<count;j++){
  const q=frame(rail(t.start+(j+1)*step)),r=frame(rail(t.start+(j+.031)*step))
  for(let i=0;i<segments;i++){
   const k=.24+.48*abs(cos(PI*(i+.5)/segments))**3
   face(arc(p,i),arc(p,i+1),arc(r,i+1),arc(r,i),0x172334,.76,1)
   face(arc(r,i),arc(r,i+1),arc(q,i+1),arc(q,i),0x506578,k*(j%2?.86:1),1)
  }
  for(const s of sides){
   const strip=(x,y,X,Y,c,k=1)=>face(p(s*x,y),p(s*X,Y),q(s*X,Y),q(s*x,y),c,k,1)
   face(p(s*6,4),p(s*6,-1.49),q(s*6,-1.49),q(s*6,4),0x475961,1,3)
   strip(6,-1.49,0,-1.49,0x17212b)
   strip(5.9,-.41,3,-.41,0x44505a)
   strip(3,-.41,3,-1.49,0x19232b)
   strip(3.14,-.39,3.29,-.39,brass,.59)
   strip(5.98,.243,5.98,1.48,0x123044)
   strip(5.97,1.5,5.97,1.605,0x37c4cf,.74)
   strip(5.73,3.79,5.73,4.26,0x22303d)
   strip(5.716,3.87,5.716,4.013,lamp,.88)
   strip(5.997,2.62,5.997,2.75,0x627889)
   face(p(s*5.945,-.4),p(s*5.945,3.79),r(s*5.945,3.79),r(s*5.945,-.4),0x192838,1,1)
   if(!(j%3))face(p(s*5.89,.55),p(s*5.89,1.07),r(s*5.89,1.07),r(s*5.89,.55),signal,.8,1)
  }
  p=q
 }
}
function portals(t,b){
 const {face,beam,box}=b,sign=signs(t.name||'Tunnel','T')
 for(const n of sides){
  const r=rail(n<0?t.start:t.end),p=frame(r)
  for(let i=0;i<segments;i++){
   const band=(r1,f1,r2,f2,c,k=1,m=0)=>face(arc(p,i,r1,n*f1),arc(p,i+1,r1,n*f1),arc(p,i+1,r2,n*f2),arc(p,i,r2,n*f2),c,k,m)
   band(6,0,6,1.23,graphite)
   band(6,1.23,6.21,1.23,teal)
   band(6.21,1.23,6.27,1.23,signal,.84,1)
   band(6.27,1.23,7.43,1.13,concrete,i%2?.8:.95)
   band(7.43,1.13,7.67,.96,iron)
   band(7.67,.96,7.67,0,iron)
   const a=arc(p,i,7.67),d=arc(p,i+1,7.67)
   face(a,d,[d[0],r.y+13.78,d[2]],[a[0],r.y+13.78,a[2]],0x657077)
  }
  box(p,0,13.8,0,18.22,.61,2.66,iron)
  box(p,0,13.51,n*1.28,18.26,.11,.16,brass)
  box(p,0,12.16,n*1.26,8.3,1.69,.49,graphite)
  sign.put(p,0,12.16,n*1.526,8.19,n)
  box(p,0,-10.66,0,17.9,18.44,3.5,iron)
  // Close the approach section above the natural hillside, so a flight
  // over either mouth never exposes the underside of the tunnel lining.
  box(p,0,11.97,-n*68.35,16.1,2.68,136,0x889593)
  for(const s of sides){
   box(p,s*7.53,1.2,-n*68.35,2,21.73,136,0x657372)
   box(p,s*6.71,-9.9,-n*68.35,3.2,17.39,136,0x657372)
   box(p,s*8.21,12.55,-n*68.35,.78,.91,136,iron)
  }
  for(const s of sides){
   box(p,s*6.844,1.26,0,1.69,5.5,2.25,concrete)
   box(p,s*6.15,1.26,n*1.16,.27,5.5,.13,teal)
   box(p,s*6.24,1.26,n*1.24,.072,5.5,.032,signal,.8,1)
   box(p,s*8.21,6.05,0,1.23,15.12,2.36,0x657077)
   box(p,s*7.65,.37,n*1.32,.38,6.44,.39,graphite)
   for(let j=0;j<5;j++)box(p,s*7.65,j*.65-.77,n*1.32,.395,.31,.408,brass)
   // Battered wing walls and capstones retain the cut on either side.
   const a=p(s*8.70,13.44,0),c=p(s*16,3.8,n*12)
   face(a,c,p(s*16,-20,n*12),p(s*8.70,-20,0),0x717c7b)
   beam(a,c,.81,.57,concrete)
   for(let i=0;i<5;i++){
    const k=i/4,u=s*(8.7+7.3*k)
    beam(p(u,-20,n*12*k),p(u,13.29-9.64*k,n*12*k),1.27,1.27,iron,.83,0,.76,.76)
   }
  }
 }
 return sign.mesh()
}
export function makeRailArt(scene,day){
 const mat=paint(day),parts=[]
 function register(mesh,range,detail=false){
  const g=mesh.geometry
  if(!g.boundingSphere)g.computeBoundingSphere()
  const {center,radius}=g.boundingSphere
  mesh.userData.noReflection=detail
  mesh.visible=false
  scene.add(mesh)
  parts.push({mesh,center,rangeSq:(range+radius)**2})
 }
 const count=ceil(loop/385),step=loop/count
 for(let i=0;i<count;i++){
  const start=i*step,end=(i+1)*step,deck=batch(),detail=batch()
  guideway(start,end,deck,detail)
  crossing(start,end,detail)
  register(deck.mesh(mat),2150)
  register(detail.mesh(mat),375,true)
 }
 const bins=new Map()
 for(const r of supports){
  const key=floor(r.x/630)+','+floor(r.z/630)
  if(!bins.has(key))bins.set(key,batch())
  pier(r,bins.get(key))
 }
 for(const [a,b] of spans){
  const bridge=batch()
  stays(a,b,bridge)
  register(bridge.mesh(mat),2330)
 }
 for(const b of bins.values())register(b.mesh(mat),2040)
 stations.forEach((st,i)=>{
  const b=batch()
  register(station(st,i,b),405,true)
  register(b.mesh(mat),1390)
 })
 for(const t of tunnels){
  const b=batch(),c=batch()
  register(portals(t,b),430,true)
  register(b.mesh(mat),1600)
  bore(t,c)
  register(c.mesh(mat),495,true)
 }
 return (t,camera)=>{
  for(const {mesh,center,rangeSq} of parts)
   mesh.visible=center.distanceToSquared(camera.position)<rangeSq
 }
}
