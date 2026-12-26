import {porticos,stoneGrain} from './portico.js'
// Reclamation • a sun-baked district with exposed floor plates and forest succession.
import * as T from './three.js'
import {randomizer} from './shift.js'
import {makeForest} from './forest.js'
const {min,max,sin,cos,PI,round,floor,abs}=Math,TAU=PI*2
let r=randomizer(672913)
const between=(lo,hi)=>lo+r()*(hi-lo),pick=items=>items[floor(r()*items.length)]
function texture(w,h,fn){
 const el=document.createElement('canvas');el.width=w;el.height=h
 fn(el.getContext('2d'),w,h)
 const m=new T.CanvasTexture(el)
 m.colorSpace=T.SRGBColorSpace;m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=4
 return m
}
function rect(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function disc(g,x,y,a,b,c,angle=0){
 g.beginPath();g.ellipse(x,y,a,b,angle,0,TAU);g.fillStyle=c;g.fill()
}
function stroke(g,x,y,X,Y,w,c){
 g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.lineWidth=w;g.strokeStyle=c;g.stroke()
}
function crack(g,x,y,dx,dy,n,w=1.7){
 for(let j=0;j<n;j++){
  let X=x+dx+between(-7,7),Y=y+dy+between(-5,5)
  stroke(g,x+1,y+1,X+1,Y+1,w,'#eee5bc64')
  stroke(g,x,y,X,Y,w,'#211e1dc4')
  if(w>1&&r()<.15)crack(g,x,y,-dy,dx,4,.85)
  x=X;y=Y
 }
}
function weather(g,w,h,n){
 for(let i=0;i<n;i++){
  const x=r()*w,y=r()*h
  rect(g,x,y,r()*9+1,r()*3+1,pick(['#e4e6b72e','#17181327','#56473535','#19221926']))
  if(i%13===0)rect(g,x,y,between(1,8),between(10,89),pick(['#27282418','#dcd4ba12','#76432818']))
 }
 for(let i=0;i<41;i++)crack(g,r()*w,r()*h,between(-4,4),4,5+10*r(),between(.7,2.7))
}
function facade(n){
 const plaster=['#dac7a1','#c2bcaa','#b48765','#aec0b2'][n]
 const map=texture(768,1024,(g,w,h)=>{
  rect(g,0,0,w,h,plaster)
  for(let i=0;i<2300;i++){
   const x=r()*w,y=r()*h
   disc(g,x,y,r()*25,r()*53,pick(['#5b564509','#2d30190e','#ede7d20e']))
  }
  for(let j=0;j<16;j++)for(let i=0;i<12;i++){
   const x=i*64,y=j*64
   const cut=n===1?i%5===0:n===2?i%4===1:i%6===3
   if(cut){
    rect(g,x,y,64,64,n===1?'#bcb4a4':'#14192329')
    if(j%2===0)rect(g,x+2,y,2,128,'#352e2888')
   }
   const deep=(!cut&&n===1)||n===3&&i%4<2
   const a=x+(deep?0:cut?23:10),b=y+(cut?19:10),W=deep?64:cut?17:44,H=deep?47:cut?26:36
   rect(g,a-2,b-2,W+4,H+5,'#d8cdb2')
   rect(g,a,b,W,H,'#49453e')
   rect(g,a+2,b+2,W-3,H-3,pick(['#465356','#373f41','#22262a','#222827','#171d1b','#3e4849','#141816']))
   if(r()<.6){
    rect(g,a+2,b+2,W-4,H-4,'#0b1011c5')
    if(r()<.75){
     g.beginPath();g.moveTo(a+1,b+1)
     for(let k=0;k<=7;k++)g.lineTo(a+1+k*(W-2)/7,b+1+r()**2*H*.61)
     g.lineTo(a+W-1,b+1);g.fillStyle=pick(['#949981','#667573','#343d40']);g.fill()
    }
   }else{
    rect(g,a+2,b+3,W-4,H*.58,'#bccac226')
    // Preserve the intact glass mask in alpha. Plaster, broken-out panes,
    // mullions and later layers of dirt stay matte.
    g.save();g.globalCompositeOperation='destination-out'
    rect(g,a+3,b+4,W-6,H-7,'rgba(0,0,0,.62)');g.restore()
    if((i*7+j*23+n)%5===1)for(let t=0;t<5;t++)rect(g,a+4,b+6+t*2.3,W-8,1,'#c2b5a454')
    rect(g,a+W-4,b+3,1,H-4,'#c9deb369')
    if(r()<.45)rect(g,a+W*.57,b+2,W*.31,H-5,'#e6c7a635')
   }
   if(!cut&&r()<.8){
    rect(g,a+W*.51,b,2,H,'#8e816b')
    if(r()<.55)rect(g,a,b+H*.26,W,2,'#968d7c')
   }
   rect(g,a,b,W,5,'#080e13a8');rect(g,a,b,6,H,'#0f151777')
   rect(g,a-2,b+H,W+5,3,'#d6ccaa');rect(g,a,b+H+3,W+3,3,'#3836279a')
   for(let k=0;k<7;k++)rect(g,a+r()*W,b+H+5,between(.6,4),r()*48,'#41362033')
   if(deep||!cut&&n===0&&j%3===1){
    rect(g,x,y+50,64,6,'#aba38e');rect(g,x,y+55,64,8,'#303029ae')
    for(let k=2;k<64;k+=6)rect(g,x+k,y+36,1.6,15,'#544334')
    rect(g,x,y+35,64,2,'#614336');rect(g,x,y+37,64,1,'#baa782')
   }
   if(!deep&&r()<.12){
    const X=x+33,Y=y+46
    rect(g,X-2,Y,28,16,'#1719198e');rect(g,X,Y,23,11,'#c5b899')
    disc(g,X+8,Y+5,4,4,'#313831')
    for(let k=0;k<5;k++)rect(g,X+15,Y+2+k*1.5,6,1,'#706a54')
   }
  }
  // Fractured render and dark exposed brickwork around large structural cracks.
  for(let i=0;i<25;i++){
   const x=r()*w,y=r()*h
   for(let k=0;k<42;k++){
    const X=round((x+(r()-r())*35)/8)*8,Y=round((y+(r()-r())*32)/5)*5
    rect(g,X,Y,8,5,pick(['#755241','#342d27','#3d3831','#604639']))
   }
   crack(g,x,y,5,5,17,3.4)
  }
  for(let i=0;i<57;i++){
   const x=r()*w,y=r()*h
   for(let k=0;k<38;k++){
    const dx=between(-30,30)
    disc(g,x+dx,y+r()*(62-abs(dx)*1.65),r()*8,r()*12,pick(['#2931194e','#2834146b','#65612570','#4f552476']))
   }
  }
  weather(g,w,h,15000)
 })
 map.userData.glass=true
 return map
}
function paving(street){
 return texture(1024,1024,(g,w,h)=>{
  rect(g,0,0,w,h,street?'#7c806e':'#a6a18a')
  for(let i=0;i<2500;i++)disc(g,r()*w,r()*h,r()*40,r()*32,pick(['#1d25190f','#52361c12','#daccad15']))
  if(street){
   for(let i=0;i<4;i++){
    rect(g,0,0,384,384,'#695e4a');rect(g,0,0,380,380,'#969176')
    for(let k=0;k<381;k+=39){rect(g,k,0,1,380,'#383e303b');rect(g,0,k,380,1,'#383e3044')}
    rect(g,393,0,3,360,'#ddd7b693');rect(g,506,0,3,352,'#ecb462b6')
    rect(g,515,0,3,352,'#ecb462b6');rect(g,627,0,3,360,'#e6e1ba91')
    for(let y=0;y<345;y+=55){rect(g,448,y,3,29,'#f3f0ca72');rect(g,575,y,3,29,'#f3f0ca72')}
    for(let x=394;x<630;x+=19)rect(g,x,361,10,28,'#f5e9c972')
    rect(g,397,347,230,4,'#fff4c177')
    g.translate(w,0);g.rotate(PI/2)
   }
  }else{
   for(let i=0;i<1024;i+=128){rect(g,0,i,w,3,'#40372d52');rect(g,i,0,3,h,'#40372d52')}
  }
  for(let i=0;i<280;i++){
   let x=r()*w,y=r()*h
   if(street&&(abs(x-512)<100||abs(y-512)<100)&&r()<.8)continue
   if(!street&&Math.min(x,y,w-x,h-y)>130&&r()<.83)continue
   for(let j=0;j<50;j++)disc(g,x+(r()-r())*56,y+(r()-r())*45,r()*15,r()*12,pick(['#2833126b','#495820a1','#49522875','#7b852548','#60783999']))
  }
  weather(g,w,h,18000)
 })
}
function zenix(){
 return texture(1024,288,(g,w,h)=>{
  rect(g,0,0,w,h,'#d5bd8d');rect(g,6,6,w-12,h-12,'#154743')
  rect(g,13,13,w-26,4,'#d9b76b');rect(g,13,h-17,w-26,4,'#d9b76b')
  g.fillStyle='#fff1c7';g.textBaseline='middle';g.textAlign='center';g.font='900 213px Race, Arial, sans-serif'
  g.save();g.translate(w/2,h*.51);g.transform(908/g.measureText('ZENIX').width,0,-.127,1,0,0);g.fillText('ZENIX',0,0);g.restore()
  weather(g,w,h,5200)
  for(let x=11;x<w;x+=100){
   disc(g,x,10,3,3,'#322b21');rect(g,x-4,13,r()*7,r()*89,'#6033196a')
  }
 })
}
// Alpha-cut silhouettes retain the small gaps between branches and ragged leaves.
function creepers(){
 return texture(512,512,(g,w,h)=>{
  const greens=['#142222','#193026','#263f29','#395430','#56703d','#728a43','#95a657','#bbbe70']
  const cluster=(x,y,a,b,tone)=>{
   disc(g,x,y,a*.78,b*.76,greens[max(0,tone-1)])
   for(let j=0;j<68;j++){
    const theta=r()*TAU,rho=Math.sqrt(r()),dx=cos(theta)*rho,dy=sin(theta)*rho
    const shade=max(0,min(7,round(tone+dx*.7-dy*1.7+(r()-.5)*2)))
    const px=x+a*dx,py=y+b*dy,w=between(1.8,4.6),h=between(3,7.5)
    const vx=sin(theta)*w,vy=cos(theta)*w,tx=cos(theta)*h,ty=sin(theta)*h
    g.beginPath();g.moveTo(px-tx,py-ty)
    g.quadraticCurveTo(px-2*vx,py+2*vy,px+tx,py+ty)
    g.quadraticCurveTo(px+vx,py-vy,px-tx,py-ty)
    g.fillStyle=greens[shade];g.fill()
   }
  }
  for(let i=0;i<29;i++){
   const x=18+r()*476,L=(.12+.42*r()+.4*(1-abs(x-256)/256))*482
   // Aerial roots often reach below the last leaf.
   g.beginPath();g.moveTo(x,35)
   g.bezierCurveTo(x-28,L*.37,x+35,L*.56,x+13*sin(x),min(509,L*1.21))
   g.lineWidth=1.65;g.strokeStyle='#42392a';g.stroke()
   let p=x
   for(let j=14+20*(1+sin(x*.025));j<L;j+=11){
    const X=p+between(-5,5)
    stroke(g,p,j,X,j+13,2,'#394426');p=X
    if(j<L*.54||r()<.64){
     const s=3+15*(1-j/L)
     cluster(p,j,s,s*.83,j<45?5:j>160?3:2)
    }
   }
  }
  for(let j=0;j<24;j++){
   const x=20+j*20
   cluster(x,36+16*sin(x*.025),21,21,4)
  }
 })
}
// Parallel projection into the sun's coordinate system. Each texel records the
// first slab hit by its ray. No additional scene rendering is needed per frame.
function sunlight(){
 const W=2048,H=1024,zbuf=new Float32Array(W*H).fill(1000)
 function cast(x,y,z,w,h,d){
  const xl=x-w/2,xr=x+w/2,zn=z-d/2,zf=z+d/2,yt=y+h
  const I=max(0,floor((xl+.62*zn+1390)*W/2780)),J=min(W,Math.ceil((xr+.62*zf+1390)*W/2780))
  const K=max(0,floor((y+.73*zn+650)*H/1520)),L=min(H,Math.ceil((yt+.73*zf+650)*H/1520))
  for(let j=K;j<L;j++){
   const v=(j+.5)*1520/H-650,near=max(zn,(v-yt)/.73),far=min(zf,(v-y)/.73)
   for(let i=I;i<J;i++){
    const u=(i+.5)*2780/W-1390,Z=max(near,(u-xr)/.62)
    if(Z<=min(far,(u-xl)/.62)&&Z<zbuf[j*W+i])zbuf[j*W+i]=Z
   }
  }
 }
 function map(){
  const data=new Uint8Array(W*H*4)
  for(let i=0;i<zbuf.length;i++){
   const q=round((zbuf[i]+1024)*31)
   data[i*4]=q>>8;data[i*4+1]=q&255;data[i*4+3]=255
  }
  const t=new T.DataTexture(data,W,H)
  t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true
  return t
 }
 return {cast,map}
}
function batch(scene,tex=null,foliage=false,branded=false,grain){
 const xyz=[],uv=[],col=[],ids=[],C=new T.Color()
 function quad(a,b,c,d,tint=0xffffff,u=1,v=1,ao=1){
  const i=xyz.length/3
  if(foliage===true){
   // Sweep a small folded mesh over the edge of each roof. Roots hang
   // almost vertically, while the upper leaves arch away from the wall.
   const dx=b[0]-a[0],dz=b[2]-a[2],len=max(1,Math.hypot(dx,dz))
   C.set(tint)
   const spans=4
   for(const t of [0,.74,1])for(let k=0;k<=spans;k++){
    const q=k/spans,n=xyz.length/3,bulge=(t===.74?.76:.14)*sin(q*PI)
    const drift=sin((a[2]+a[0])*.26+q*13)*.52
    const bow=bulge*(1+drift)
    for(let axis=0;axis<3;axis++){
     const base=a[axis]+(b[axis]-a[axis])*q,lip=d[axis]+(c[axis]-d[axis])*q
     xyz.push(base+(lip-base)*t+(axis===0?-dz*bow/len:axis===2?dx*bow/len:.41*drift))
    }
    uv.push(q,t)
    const f=(ao+(1-ao)*t)*(.91+.17*drift)
    col.push(C.r*f,C.g*f,C.b*f)
    if(t&&k)ids.push(n-spans-2,n-spans-1,n,n-spans-2,n,n-1)
   }
   return
  }
  xyz.push(...a,...b,...c,...d)
  uv.push(0,0,u,0,u,v,0,v)
  C.set(tint)
  for(const f of [ao,ao,1,1])col.push(C.r*f,C.g*f,C.b*f)
  ids.push(i,i+1,i+2,i,i+2,i+3)
 }
 function block(x,y,z,w,h,d,tint,top=true){
  const a=x-w/2,b=x+w/2,l=z-d/2,e=z+d/2,t=y+h,ww=tex?max(1,round(w/4))/12:1,dd=tex?max(1,round(d/4))/12:1,hh=tex?max(1,round(h/4))/16:1
  const ao=y<1?.36:.88
  quad([a,y,e],[b,y,e],[b,t,e],[a,t,e],tint,ww,hh,ao)
  quad([b,y,l],[a,y,l],[a,t,l],[b,t,l],tint,ww,hh,ao)
  quad([b,y,e],[b,y,l],[b,t,l],[b,t,e],tint,dd,hh,ao)
  quad([a,y,l],[a,y,e],[a,t,e],[a,t,l],tint,dd,hh,ao)
  if(top)quad([a,t,e],[b,t,e],[b,t,l],[a,t,l],tint)
 }
 function flat(x,y,z,w,d,tint=0xffffff,rep=1){
  const a=x-w/2,b=x+w/2,l=z-d/2,e=z+d/2
  quad([a,y,e],[b,y,e],[b,y,l],[a,y,l],tint,rep,rep)
 }
 function finish(shadows,flightPath,wind){
  if(!xyz.length)return
  const g=new T.BufferGeometry()
  for(const [name,values,size] of [['position',xyz,3],['color',col,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(values,size))
  g.setIndex(ids)
  const m=new T.MeshBasicMaterial({map:tex,vertexColors:true,side:foliage?T.DoubleSide:T.FrontSide,alphaTest:foliage?.39:0})
  if(foliage==='contact'){
   m.alphaTest=.005;m.transparent=true;m.depthWrite=false;m.opacity=.87
   m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-1
  }
  const glazed=tex?.userData.glass
  if(glazed)g.computeVertexNormals()
  m.customProgramCacheKey=()=>glazed?'sun-glass':branded?'paint':foliage===true?'vines':foliage?'contact':'district'
  m.onBeforeCompile=s=>{
   s.uniforms.cascade={value:shadows}
   s.vertexShader='varying vec3 projectedSun;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    projectedSun = vec3((position.x+.62*position.z+1390.)/2780.,(position.y+.73*position.z+650.)/1520.,position.z);
   `)
   s.fragmentShader='varying vec3 projectedSun;uniform sampler2D cascade;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float occluder=dot(texture2D(cascade,projectedSun.xy).rg,vec2(256.,1.))*(255./31.)-1024.;
    float sun=1.-smoothstep(1.2,3.6,projectedSun.z-occluder);
    diffuseColor.rgb*=mix(${branded?'vec3(.83,.90,.97)':'vec3(.28,.39,.47)'},vec3(1.25,1.056,.77),sun);
   `)
   if(!foliage&&!branded){
    s.uniforms.cityStone={value:grain}
    s.vertexShader='varying vec3 finishPos;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     finishPos=position;
    `)
    s.fragmentShader='varying vec3 finishPos; uniform sampler2D cityStone;\n'+s.fragmentShader.replace('#include <alphatest_fragment>',`
     vec2 grainPos=${glazed?'vec2(finishPos.x+finishPos.z,finishPos.y)':'finishPos.xz+finishPos.y*vec2(.273,.66)'};
     float plaster=texture2D(cityStone,grainPos*vec2(.43,.72)).r-.5;
     float chips=texture2D(cityStone,grainPos*2.2).r-.5;
     float surfaceVariation=clamp(1.+plaster*.79+chips*.75,.43,1.36);
     ${glazed?`
     float stain=texture2D(cityStone,grainPos*vec2(.112,.04)).r-.5;
     float corner=1.-smoothstep(.0,5.,finishPos.y);
     diffuseColor.rgb*=mix(vec3(.67,.76,.67),vec3(1.),1.-corner);
     surfaceVariation*=1.+.87*stain;
     `:''}
     diffuseColor.rgb*=surfaceVariation;
     #include <alphatest_fragment>
    `)
   }
   if(glazed){
    const vars='varying vec3 facadeRay;varying vec3 facadeNormal;\n'
    s.vertexShader=vars+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     facadeRay=position-cameraPosition;
     facadeNormal=normal;
    `)
    s.fragmentShader=vars+s.fragmentShader.replace('#include <alphatest_fragment>',`
     float pane=clamp((1.-diffuseColor.a)*1.72,0.,1.);
     vec3 dir=normalize(facadeRay),skyRay=reflect(dir,facadeNormal);
     float sky=smoothstep(-.04,.36,skyRay.y);
     float fresnel=pow(1.-min(1.,abs(dot(dir,facadeNormal))),3.);
     float solar=pow(max(0.,dot(skyRay,normalize(vec3(.166,.242,-1.)))),88.);
     vec3 reflection=mix(vec3(.015,.036,.034),vec3(.46,.64,.71),sky);
     diffuseColor.rgb+=pane*(reflection*(.13+.49*fresnel)+solar*vec3(.98,.66,.24));
     #include <alphatest_fragment>
    `)
   }
   if(foliage===true){
    s.uniforms.breeze=wind
    s.vertexShader='uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float swing=breeze*1.28+position.x*.33+position.z*.22;
     transformed.xz+=vec2(.127*sin(swing),.09*cos(.81*swing))*(1.-uv.y);
    `)
    s.uniforms.flightPath=flightPath
    s.vertexShader='varying vec3 relativePoint;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     relativePoint=position-cameraPosition;
    `)
    // Open a small, feathered corridor along the actual camera boom.
    s.fragmentShader='varying vec3 relativePoint;uniform vec3 flightPath;\n'+s.fragmentShader.replace('#include <alphatest_fragment>',`
     #include <alphatest_fragment>
     float closest=clamp(dot(relativePoint,flightPath)/max(.01,dot(flightPath,flightPath)),0.,1.);
     float gap=length(relativePoint-flightPath*closest);
     float clearance=1.65+closest*1.6;
     if(gap<clearance+1.1){
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if(gap<clearance+grain*1.1)discard;
     }
    `)
   }
  }
  scene.add(new T.Mesh(g,m))
  xyz.length=uv.length=col.length=ids.length=0
 }
 return {quad,block,flat,finish}
}
function district(scene,buildings,flightPath){
 const light=sunlight(),grain=stoneGrain(),frontages=[]
 const make=(map,alpha=false,logo=false)=>batch(scene,map,alpha,logo,grain)
 const walls=[0,1,2,3].map(n=>make(facade(n)))
 const concrete=make(),top=make(paving(false)),road=make(paving(true)),logo=make(zenix(),false,true)
 const vine=make(creepers(),true),urban=[],wind={value:0}
 // Keep the district layout seed aligned with pre-existing save locations.
 // Former tree art drew 14 twigs and two sets of 114 clusters of 68 leaves.
 for(let j=0;j<14*4+2*114*(5+68*5);j++)r()
 const dirt=make(texture(128,128,g=>{
  const grad=g.createRadialGradient(64,64,0,64,64,64)
  grad.addColorStop(0,'#131a11');grad.addColorStop(.45,'#1c2919ac');grad.addColorStop(1,'#26301a00')
  rect(g,0,0,128,128,grad)
 }),'contact')
 function shrub(x,y,z,h,sapling=true){
  const w=h*between(.71,1.08),a=r()*PI,tint=r()
  urban.push({x,y,z,a,tint,s:w*.1,tall:h/w,bush:!sapling})
  if(h>5)dirt.flat(x-h*.08,y+.036,z+h*.13,w*1.42,w*1.41)
 }
 function greenery(x,y,z,w,d,high,sign){
  for(let k=0;k<4;k++){
   const nx=round(sin(k*PI/2)),nz=round(cos(k*PI/2)),W=k%2?d:w,D=k%2?w:d
   for(let j=0;j<(high?4:2);j++){
    const bw=between(.18,.59)*W, offset=(j===0?-.34:j===1?.29:between(-.34,.34))*W
    const a=max(-W/2,offset-bw/2),b=min(W/2,offset+bw/2)
    let T=y-(j>=2?floor(r()*min(y*.14,9))*4:0),B=max(0,T-between(7,high?36:18))
    if(sign&&k===0){
     if(j>=2)T=y-25,B=T-between(7,23)
     else B=y-6
    }
    const face=(p,v)=>[x+nx*(D*.5+.35+j*.12)+nz*p,v,z+nz*(D*.5+.35+j*.12)-nx*p]
    const sag=(b-a)*sin(x+y+z+k)*.083,lip=T+min(1.7,(T-B)*.085)
    vine.quad(face(a+sag,B),face(b+sag,B),face(b,lip-sag*.54),face(a,lip+sag*.54),pick([0xffffff,0xdffdbe,0xd8d886]),1,1,.75)
    if(high&&j<2){
     const [xx,,zz]=face((a+b)/2,T)
     shrub(xx-nx*.18,T-1.38,zz-nz*.18,between(4,8),false)
    }
   }
  }
 }
 road.flat(0,-.035,0,1764,1764,0xffffff,21)
 for(const b of buildings){
  const {x,z,w,d,h,site,platform,style,sign}=b
  const detail=abs(x)<570&&abs(z)<570,hero=x===-42&&z===210
  const shell=walls[style%4],brand=sign==='ZENIX'
  const c=pick([0xffffff,0xf7eddb,0xe8e7e0,0xf4fdfe])
  function body(X,Y,Z,W,H,D){
   shell.block(X,Y,Z,W,H,D,c,false)
   top.flat(X,Y+H,Z,W,D)
   light.cast(X,Y,Z,W,H,D)
  }
  if(site){
   if(h>1){
    if(platform){
     for(const i of [-1,1])for(const j of [-1,1])concrete.block(x+i*(w/2-3),0,z+j*(d/2-3),3.5,h-1,3.5,0x938674)
     concrete.block(x,h-2.6,z,w,2.6,d,0x999385,false)
     light.cast(x,h-2.6,z,w,2.6,d)
     top.flat(x,h,z,w,d)
     greenery(x,h,z,w,d,false,false)
    }else body(x,0,z,w,h,d)
   }else top.flat(x,h,z,w,d)
   continue
  }
  const breached=x===42&&z===210
  const floors=breached?5:h>30&&!brand?floor(between(1,min(8,h/7))):0
  let roofZ=z,roofD=d;const base=h-floors*4
  frontages.push([b,base])
  body(x,0,z,w,base,d)
  if(floors){
   // Scoop out a different corner of the upper storeys on each block.
   const sx=breached?-1:r()<.5?-1:1,sz=breached?1:r()<.5?-1:1
   const cw=w*(breached?.49:between(.26,.54)),cd=d*(breached?.43:between(.29,.57))
   const xx=x+sx*(w-cw)/2,zz=z+sz*(d-cd)/2
   body(x,base,z-sz*cd/2,w,h-base,d-cd)
   roofZ=z-sz*cd/2;roofD=d-cd;greenery(x,h,roofZ,w,roofD,false,false)
   body(x-sx*cw/2,base,zz,w-cw,h-base,cd)
   if(detail){
    const count=breached?4:max(1,floors-floor(r()*3))
    for(let j=1;j<=count;j++){
     const t=base+j*4,span=cw*(1-j/count*between(.04,.35))
     const slabX=xx-sx*(cw-span)/2
     concrete.block(slabX,t-.31,zz,span,.31,cd,0x736a57,false)
     top.flat(slabX,t,zz,span,cd,0xd6d0bd)
     light.cast(slabX,t-.31,zz,span,.31,cd)
     if(breached||j===1){
      // Spalled slab edge. Offset teeth and rusty ties catch the sun.
      for(let k=0;k<5;k++){
       const X=xx-sx*cw*.5+sx*span*(k+.5)/5,Z=zz+sz*(cd*.5-.19)
       concrete.block(X,t-.55,Z,span*.18,.46,.72,0x77634d)
       if(breached){
        concrete.block(X,t-.17,Z,.086,.09,2.03+.78*cos(k*j),0x492c1a)
        concrete.block(X+.36,t-.14,Z,.072,.08,1.25+.67*cos(k*j),0x643924)
       }
      }
     }
     if(j>1&&r()<.45)concrete.block(xx,t-3.9,zz,span*.36,2.5,cd*.6,0x524838)
    }
    for(let i=0;i<4;i++){
     const X=xx+sx*(i%2?.22:-.38)*cw,Z=zz+(i>1?1:-1)*cd*.37
     concrete.block(X,base,Z,.59,count*4+.53,.59,0x918b79)
     if(r()<.65)concrete.block(X,base+count*4,Z,.116,between(1,3),.116,0x43322a)
    }
    for(let i=0;i<7;i++){
     const X=xx+(r()-.5)*cw,Z=zz+(r()-.5)*cd
     concrete.block(X,base,Z,between(.4,3.8),between(.32,1.8),between(.7,3.8),pick([0x54453a,0x71614b,0x837b62]))
    }
    if(breached){
     const t=base+count*4
     shrub(xx+2,t-.44,zz-2,10,true)
     shrub(xx-3,t-.92,zz+4,7,false)
     shrub(xx+.52,t-.87,zz+1,6.8,false)
     for(let j=0;j<16;j++){
      const X=xx+2+6.25*sin(j*1.63),Z=zz+6.94*cos(j*2.61)
      concrete.block(X,t,Z,1.48+.72*sin(j),.24+.74*abs(sin(j*2)),1.04+.93*abs(cos(j)),j%2?0x766c54:0x544c41)
     }
     vine.quad([xx-7,t-10,zz+cd*.5+.38],[xx+2,t-10,zz+cd*.5+.38],[xx+2,t+.5,zz+cd*.5+.38],[xx-7,t+.5,zz+cd*.5+.38])
    }
   }
  }
  if(detail){
   const n=brand?3:floor(between(1,5))
   for(let i=0;i<n;i++){
    const y=brand?base-18-i*16:base-i*12
    if(y<3)break
    concrete.block(x,y-.7,z,w+.6,.6,d+.6,0x8f8572)
   }
   if(brand&&(hero||z<0)){
    const l=z+d/2+.88,L=x-w*.437,R=x+w*.437,Y=h-16,H=w*.247
    concrete.block(x,Y-.38,l-.48,w*.902,H+.78,.78,0x665e4f)
    logo.quad([L,Y,l],[R,Y,l],[R,Y+H,l],[L,Y+H,l])
   }
  }
  greenery(x,base,z,w,d,detail,brand)

  // Low weathered plant housings sit on the surviving roof slab.
  if(detail&&!brand&&h>32&&roofD>14&&w>24&&style%3!==0){
   const X=x+w*.31,Z=roofZ-roofD*.25
   concrete.flat(X-.73,h+.024,Z+1.3,7.9,5.16,0x433f34)
   concrete.block(X,h,Z,6.44,1.63,3.07,0x7a7567)
   concrete.block(X,h+1.63,Z,6.67,.14,3.28,0xb6a98d)
   for(const sign of [-1,1])concrete.flat(X+sign*1.48,h+1.78,Z,2.46,2.18,0x323834)
   for(let i=-2;i<=2;i++)concrete.flat(X,h+1.81,Z+.43*i,5.58,.082,0x80786c)
   for(let i=-1;i<=1;i++)concrete.block(X,h+.82+i*.32,Z+1.56,5.27,.12,.06,0x393935)
  }
  // Worn roof seams collect soil in pockets, so saplings grow in colonies.
  const groveCount=detail?3:1
  for(let i=0;i<groveCount;i++){
   const X=x+(detail?(i-1)*.276+between(-.074,.074):between(-.26,.26))*w
   const Z=roofZ+between(-.24,.24)*roofD
   const height=between(11.5,20.5)
   dirt.flat(X-1,h+.053,Z+1,height*1.32,height*1.13)
   shrub(X,h-.38,Z,height,true)
   shrub(X-2.4,h-.62,Z+1.1,height*.52,false)
   if(detail){
    shrub(X+3.9,h-.33,Z-2.7,height*.73,true)
    shrub(X+1.8,h-1.2,Z+3.4,height*.46,false)
    shrub(X-3.5,h-.7,Z-3.6,height*.39,false)
    shrub(X+between(-4,4),h-.58,Z+4.2,height*.37,false)
   }
  }
  if(detail){
   for(let k=0;k<4;k++){
    const nx=round(sin(k*PI/2)),nz=round(cos(k*PI/2)),W=k%2?d:w,D=k%2?w:d
    for(let j=0;j<4;j++){
     const offset=W*(j-1.5+r()*.6)/4,dst=D/2+between(1.7,6.3)
     const X=x+nx*dst+nz*offset,Z=z+nz*dst-nx*offset
     if(buildings.some(o=>o.site&&abs(o.x-X)<o.w/2+6&&abs(o.z-Z)<o.d/2+6))continue
     shrub(X,0,Z,j===1?between(11,23):between(3.2,12),j!==3)
    }
   }
  }
 }
 const map=light.map(),arcade=porticos(scene,true,grain,map)
 for(const [block,base] of frontages)arcade.add(block,base)
 for(const b of [...walls,top,road,logo,concrete,vine,dirt])b.finish(map,flightPath,wind)
 const forest=makeForest(scene,true,map)
 return (t,camera)=>{wind.value=t;arcade.update(camera);forest(t,camera,urban)}
}
// Bake a seamless bank of cloud detail once. The shader animates the weather
// field and erosion at separate speeds, and samples toward the sun for light.
function cloudField(){
 const random=randomizer(94777),N=512
 const data=new Uint8Array(N*N*4),coarse=new Float32Array(N*N),edges=new Float32Array(N*N)
 const f=t=>t*t*(3-2*t)
 for(let j=0;j<8;j++){
  const k=4<<j,step=k/N,mask=k-1
  const tile=Float32Array.from({length:k*k},()=>random()-.5)
  const amp=.53**j
  for(let z=0,m=0;z<N;z++){
   const v=z*step,a=f(v-floor(v)),i=(floor(v)&mask)*k,h=((floor(v)+1)&mask)*k
   for(let x=0;x<N;x++,m++){
    const u=x*step,b=f(u-floor(u)),p=(floor(u)&mask),q=((floor(u)+1)&mask)
    const s=(tile[i+p]*(1-b)+tile[i+q]*b)*(1-a)+(tile[h+p]*(1-b)+tile[h+q]*b)*a
    coarse[m]+=s*amp
    edges[m]+=abs(s)*amp
   }
  }
 }
 for(let i=0;i<N*N;i++){
  data[i*4+1]=min(255,max(0,128+166*coarse[i]))
  data[i*4+2]=min(255,max(0,255-321*edges[i]))
  data[i*4+3]=255
 }
 const map=new T.DataTexture(data,N,N)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.minFilter=T.LinearMipMapLinearFilter;map.magFilter=T.LinearFilter
 map.generateMipmaps=true;map.needsUpdate=true
 return map
}
function heavens(scene){
 // Keep the same planting seed sequence across terrain and flight logic.
 for(let i=0;i<65536;i++)r()
 const map=cloudField()
 const clock={value:0}
 const sky=new T.Mesh(new T.SphereGeometry(4900,40,24),new T.ShaderMaterial({
  uniforms:{noiseTex:{value:map},clock},depthWrite:false,side:T.BackSide,
  vertexShader:'varying vec3 skyDir;void main(){skyDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`
  uniform sampler2D noiseTex;
  uniform float clock;
  varying vec3 skyDir;
  vec2 cloud(vec2 p){return texture2D(noiseTex,p).gb;}
  vec2 turn(vec2 p){return mat2(.80,-.60,.60,.80)*p;}
  float vapor(vec2 p){
   vec2 a=cloud(p);
   return .81*a.x+.19*a.y;
  }
  void main(){
   vec3 d=normalize(skyDir),sun=normalize(vec3(.166,.242,-1.));
   float y=max(0.,d.y),dist=length(d-sun);
   float glow=exp(-dist*3.24),halo=exp(-dist*10.3);
   float sunset=exp(-y*8.7);
   vec3 air=mix(vec3(.028,.237,.45),vec3(.367,.633,.80),exp(-y*3.52));
   air=mix(air,vec3(1.,.816,.637),sunset);
   air+=vec3(.90,.29,.015)*glow+vec3(.66,.45,.19)*halo;
   // A stereographic projection preserves the height of the cloud towers
   // at the horizon. Two winds stretch and erode their edges independently.
   float altitude=clamp(cameraPosition.y,0.,1240.);
   vec2 drift=vec2(clock*.00071,clock*.00016);
   vec2 p=d.xz*(.91-.00008*altitude)/(.70+y)+cameraPosition.xz*.000046-drift;
   vec2 turbulence=cloud(turn(p)*2.13+drift*.6)-.5;
   p+=.057*turbulence;
   float wisps=cloud(turn(p)*6.65+drift).y;
   float core=vapor(p);
   float body=core-.325*turbulence.x+.134*turbulence.y+.117*(wisps-.5);
   float thickness=smoothstep(.46,.612,body)*smoothstep(.009,.135,y);
   vec2 gap=sun.xz*(.70+y)-d.xz*(sun.y+.70)-d.xz*.093;
   vec2 toward=gap/max(length(gap),.112);
   float probe=vapor(p+toward*.019);
   float shade=vapor(p+toward*.064);
   float edge=1.-smoothstep(.445,.651,body);
   float sunlit=clamp((core-probe)*2.75+(core-shade)*1.71+.45*edge+.24,0.,1.);
   vec3 low=mix(vec3(.276,.354,.482),vec3(.813,.413,.276),glow);
   vec3 high=mix(vec3(1.,.961,.858),vec3(1.19,.751,.483),glow);
   vec3 cumulus=mix(low,high,sunlit);
   cumulus+=vec3(.21,.13,.068)*edge+vec3(.98,.49,.19)*halo;
   vec3 base=mix(air,cumulus,thickness*.89);
   // The higher deck thins into irregular wisps between sunlit cumulus.
   vec2 cirrus=cloud(d.xz*vec2(.66,.71)/(.074+y)-1.73*drift);
   float stratus=smoothstep(.522,.91,cirrus.x+.24*cirrus.y)*(1.-thickness);
   base=mix(base,vec3(1.,.889,.755),.38*stratus);
   // Broad rays from the solar disc break the warm marine haze.
   vec2 delta=vec2((d.x-sun.x)*.985,y-sun.y);
   vec2 beam=delta/max(.005,length(delta));
   float shaft=cloud(beam*1.93-drift*.43).x;
   base+=vec3(.29,.22,.153)*(.13+shaft)*exp(-dist*2.70)*smoothstep(.0,.16,sun.y-y);
   base+=vec3(1.,.755,.385)*(.58*exp(-dist*23.)+.85*(1.-smoothstep(.023,.025,dist)));
   vec2 dir=d.xz/max(.025,length(d.xz));
   float coastView=smoothstep(450.,1080.,length(cameraPosition.xz));
   // Two ranges travel by parallax behind the last visible islands.
   vec2 u=dir*1.18+cameraPosition.xz*.000124;
   float valley=1.-.69*exp(-7.*length(dir-sun.xz));
   float ridge=vapor(u)+.141*vapor(turn(u)*4.3)+.052*vapor(u*10.4);
   float peaks=(.020+.185*ridge)*mix(1.,.71,coastView)*valley-altitude*.000103;
   vec2 w=dir*1.98+cameraPosition.xz*.000237;
   float hills=(.012+.155*vapor(w)+.018*vapor(w*6.21))*mix(1.,.55,coastView)*valley-altitude*.000162;
   vec3 haze=mix(vec3(.717,.773,.82),vec3(1.02,.739,.557),glow);
   base=mix(haze,base,smoothstep(-.124,.138,d.y));
   vec3 rock=mix(haze,vec3(.351,.51,.62),smoothstep(.014,.195,y)*.61+.046);
   rock+=vec3(.17,.08,.057)*glow;
   float facet=vapor(u+vec2(.003,.004)+.34*(peaks-y)*vec2(1.,-1.));
   rock+=vec3(.039,.03,.02)*smoothstep(-.081,.083,facet+.09-ridge)*smoothstep(.012,.082,y);
   rock+=vec3(.17,.12,.08)*glow*(shaft-.5);
   base=mix(base,rock,1.-smoothstep(peaks-.005,peaks,d.y));
   vec3 trees=mix(haze,vec3(.28,.399,.485),smoothstep(.0,.16,y)*.35+.062);
   base=mix(base,trees,1.-smoothstep(hills-.002,hills,d.y));
   base=mix(haze,base,smoothstep(-.019,.038,d.y));
   gl_FragColor=vec4(pow(max(base,vec3(.0)),vec3(2.2)),1.);
   #include <colorspace_fragment>
  }`
 }))
 sky.renderOrder=-50;scene.add(sky)
 const pos=[]
 for(let i=0;i<360;i++)pos.push(r()*60,r()*36,r()*60)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 const pollen=new T.Points(geo,new T.ShaderMaterial({
  depthWrite:false,transparent:true,uniforms:{clock},
  vertexShader:`
   uniform float clock;
   varying float opacity;
   void main(){
    vec3 box=vec3(60.,36.,60.);
    vec3 a=position+vec3(clock*.44+sin(clock+position.z)*.36,sin(clock*.53+position.x)*.33-clock*.21,clock*.29);
    vec3 p=mod(a-cameraPosition+.5*box,box)-.5*box;
    vec4 view=viewMatrix*vec4(p+cameraPosition,1.);
    gl_Position=projectionMatrix*view;
    gl_PointSize=clamp(21./max(.7,-view.z),1.,3.8);
    opacity=(1.-smoothstep(12.,26.,length(p)))*smoothstep(1.,5.,-view.z)*.58;
   }`,
  fragmentShader:'varying float opacity;void main(){gl_FragColor=vec4(1.,.86,.46,opacity*(1.-smoothstep(.19,.50,length(gl_PointCoord-.5))));}'
 }))
 pollen.frustumCulled=false;scene.add(pollen)
 return (t,camera)=>{clock.value=t;sky.position.copy(camera.position)}
}
export function makeRuins(scene,buildings){
 r=randomizer(672913)
 scene.background=new T.Color('#aec2d0')
 scene.fog=new T.FogExp2(0xb7c5d1,.00268)
 const sky=heavens(scene)
 const flightPath={value:new T.Vector3()}
 let craft
 const updateForest=district(scene,buildings,flightPath)
 const hemi=new T.HemisphereLight(0xe7efff,0xab9072,1.57)
 const sun=new T.DirectionalLight(0xffd49b,2.63)
 const fill=new T.DirectionalLight(0xe1f3ff,.94)
 sun.position.set(.166,.327,-1)
 scene.add(hemi,sun,fill)
 return (t,camera,yaw=0)=>{
  craft??=scene.getObjectByName('ZENIX / ZX-01')
  if(craft?.visible)flightPath.value.subVectors(craft.position,camera.position)
  else flightPath.value.set(0,0,0)
  fill.position.set(sin(yaw-.67),.95,cos(yaw-.67))
  sky(t,camera)
  updateForest(t,camera)
 }
}
