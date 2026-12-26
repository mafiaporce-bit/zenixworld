import {porticos,stoneGrain} from './portico.js'
import * as T from './three.js'
import {randomizer,clamp} from './shift.js'
const pi=Math.PI,rand=randomizer(39211),pick=a=>a[Math.floor(rand()*a.length)]
const accents=['#18d3ff','#59eeff','#ff1c93','#835bff','#cf4cff','#267bff','#00f8ce','#fb356b','#448ffc','#ffd876','#4792ff','#ff3664']
const tints=['#66c7ff','#afdaff','#b3c6ff','#879bff','#89c8ff','#ffe0b9','#70dcff','#ffcb9f','#c3e9ff','#728aff','#e598ff','#ffd8a6']
function canvas(w,h,fn){
 const el=document.createElement('canvas');el.width=w;el.height=h;const c=el.getContext('2d')
 fn(c,w,h)
 const map=new T.CanvasTexture(el)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
function halo(c,x,y,r,col,strength=1){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,col);g.addColorStop(1,col+'00')
 c.save();c.globalAlpha=strength;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
}
function strip(c,x,y,w,h,color,strength=1){
 c.save();c.shadowBlur=17;c.shadowColor=color;c.fillStyle=color;c.globalAlpha=strength;c.fillRect(x,y,w,h);c.fillRect(x,y,w,h);c.shadowBlur=2;c.fillStyle='#ffffffbb';c.fillRect(x,y,Math.max(1,w-2),Math.max(1,h-2));c.restore()
}
function facade(n){
 const details=randomizer(15593+n*443)
 const map=canvas(512,1024,(c,w,h)=>{
  const accent=accents[n],col=tints[n],cols=[15,19,10,13,17,15,16,8,10,12,9,24][n],rows=[26,32,24,25,35,28,32,23,31,30,26,32][n]
  c.fillStyle=pick(['#0d162f','#0b1630','#141933','#111934','#141530']);c.fillRect(0,0,w,h)
  const dx=w/cols,dy=h/rows
  for(let j=0;j<rows;j++){
   const light=rand()**2*.62,y=j*dy
   c.fillStyle='#040b21';c.fillRect(0,y+1,w,dy*.73)
   c.fillStyle='#223052';c.fillRect(0,y,w,1)
   let enabled=false,shade=1
   for(let i=0;i<cols;i++){
    let x=i*dx+1
    if(rand()<.65){enabled=rand()<light+.085;shade=.25+.72*rand()}
    c.fillStyle=enabled?(rand()<.15?'#ffe1bb':col):pick(['#242e4a','#1b335a','#25355b','#193163'])
    c.globalAlpha=enabled?shade:.25+rand()*.31
    c.fillRect(x+2,y+3,dx-(n%4===0?9:5),dy*.55)
    c.fillStyle=enabled?'#d1f8ff':'#264066';c.fillRect(x+2,y+3,dx-5,2)
    if(enabled){
     c.fillStyle='#081431';c.globalAlpha=.4;c.fillRect(x+2,y+dy*.37,dx-4,dy*.23)
     if(rand()<.42)c.fillRect(x+dx*.51,y+3,2,dy*.56)
     if(rand()<.25)c.fillRect(x+4,y+dy*.18,dx*.35,dy*.44)
    }
    // Glazing, partial blinds and occlusion at the ceiling and sill.
    c.globalAlpha=1
    c.save();c.globalCompositeOperation='destination-out'
    c.fillStyle=enabled?'rgba(0,0,0,.19)':'rgba(0,0,0,.56)'
    c.fillRect(x+2,y+4,dx-(n%4===0?9:5),dy*.5);c.restore()
    c.fillStyle='#070d207a';c.fillRect(x+2,y+4,1.3,dy*.54)
    if(enabled&&details()<.36){
     const slats=2+Math.floor(details()*4)
     c.fillStyle='#06193361'
     for(let k=0;k<slats;k++)c.fillRect(x+3,y+6+2.28*k,dx-7,.95)
    }
    if(enabled&&details()<.29){
     c.fillStyle='#101c33ad';c.fillRect(x+3,y+dy*.43,dx*.48,dy*.16)
     c.fillRect(x+5,y+dy*.26,dx*.22,dy*.18)
     c.fillStyle='#daf6ffb0';c.fillRect(x+5,y+dy*.26,dx*.21,.9)
    }
   }
   if(j%6===0&&n%3===0){c.fillStyle='#0c1529';c.fillRect(0,y-4,w,8);strip(c,2,y-7,w-4,2,accent,.74)}
  }
  for(let i=0;i<7;i++){c.fillStyle='#060b1c69';c.fillRect(rand()*w,0,2+rand()*8,h)}
  if(n%3===1)for(let x of [8,19,490,502])strip(c,x,0,4,h,accent,.9)
  if(n%3===2)for(let x of [20,460]){c.fillStyle='#061024';c.fillRect(x,0,32,h);strip(c,x+4,0,5,h,accent,.85);strip(c,x+14,0,3,h,accent,.5)}
  if(n===2||n===7)for(let j=0;j<5;j++)strip(c,0,j*205,w,5,accent,.8)
  const g=c.createLinearGradient(0,0,w,0)
  for(let i=0;i<=8;i++)g.addColorStop(i/8,pick(['#57bcff0c','#0005150e','#0e073023','#00328412','#06031d27']))
  c.fillStyle=g;c.fillRect(0,0,w,h)
  halo(c,rand()*w,rand()*h,390,accent,.13)
 })
 map.userData.glass=true
 return map
}
function road(){
 return canvas(1024,1024,(c,w,h)=>{
  c.fillStyle='#11152b';c.fillRect(0,0,w,h)
  for(let i=0;i<35000;i++){
   c.fillStyle=pick(['#68b2ee09','#01041c30','#a3defa12']);c.fillRect(rand()*w,rand()*h,2+rand()*14,1+rand()*3)
  }
  for(let a=0;a<4;a++){
   c.translate(512,512);c.rotate(pi/2);c.translate(-512,-512)
   c.fillStyle='#212642';c.fillRect(0,0,360,360)
   for(let i=0;i<14;i++){c.fillStyle='#09122e';c.fillRect(i*28,0,2,360);c.fillRect(0,i*28,360,2)}
   for(let x of [365,659]){strip(c,x,0,3,360,'#7aa5ff',.78);c.fillStyle='#9fb1c7';c.fillRect(x>512?x-10:x+10,0,2,363)}
   for(let x of [437,586])for(let y=0;y<345;y+=42){c.fillStyle='#94b0cf';c.fillRect(x,y,3,21)}
   for(let x of [506,517])strip(c,x,0,2,351,'#ffac5b',.8)
   c.fillStyle='#acb5d4';c.fillRect(382,352,263,4)
   for(let x=382;x<640;x+=16){c.fillStyle='#8394b6';c.fillRect(x,369,8,31)}
   for(let x of [364,656])for(let j=0;j<4;j++){
    let y=62+j*91,col=pick(['#ff3688','#65d3ff','#4b7dff','#ffd480'])
    halo(c,x,y,105,col,.34);halo(c,x,y,29,col,.7)
    for(let i=0;i<60;i++){c.fillStyle=col+'44';c.fillRect(x+rand()*40-20,rand()*120+y-60,rand()*3,rand()*11)}
   }
  }
  halo(c,510,520,178,'#8586ff',.14)
 })
}
function roof(){
 return canvas(512,512,(c,w,h)=>{
  c.fillStyle='#121d37';c.fillRect(0,0,w,h)
  for(let x=0;x<w;x+=64)for(let y=0;y<h;y+=64){c.fillStyle=pick(['#21304c','#192840','#1e2941','#1d2b46']);c.fillRect(x+1,y+1,62,62);c.fillStyle='#364064';c.fillRect(x+2,y+2,60,1)}
  for(let x=0;x<5000;x++){c.fillStyle='#779fff10';c.fillRect(rand()*w,rand()*h,rand()*16,1)}
  c.lineWidth=1.4;c.strokeStyle='#7983ad';c.strokeRect(12,12,w-24,h-24)
  halo(c,w*.7,10,320,'#0bbaff',.19);halo(c,5,h*.7,240,'#fe30b1',.15)
 })
}
function billboard(label,neon,vertical){
 const w=vertical?256:1024,h=vertical?1024:256
 return canvas(w,h,c=>{
  let grad=c.createLinearGradient(0,0,w,h);grad.addColorStop(0,'#080e28');grad.addColorStop(1,'#121943');c.fillStyle=grad;c.fillRect(0,0,w,h)
  halo(c,w/2,h/2,w*.7,neon,.26)
  c.lineWidth=6;c.strokeStyle=neon;c.shadowColor=neon;c.shadowBlur=22;c.strokeRect(7,7,w-14,h-14)
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='white'
  if(vertical){
   c.font='130px Race, Arial'
   for(let i=0;i<label.length;i++)c.fillText(label[i],w/2,(i+.57)*(h-134)/label.length+67,190)
  }else{
   c.save();c.transform(1,0,-.15,1,20,7);c.font='184px Race, Arial';c.fillText(label,w/2,h*.48,900);c.restore()
   c.fillStyle=neon;c.fillRect(25,h-21,w-50,5)
  }
  for(let y=0;y<h;y+=5){c.fillStyle='#10123433';c.fillRect(0,y,w,1.4)}
 })
}
// Combine thousands of static architectural details into texture batches.
function batch(scene,map=null,add=false){
 const pos=[],uv=[],col=[],ids=[]
 function quad(a,b,c,d,tint,u=1,v=1){
  const n=pos.length/3,t=new T.Color(tint)
  pos.push(...a,...b,...c,...d)
  for(let i=0;i<4;i++)col.push(t.r,t.g,t.b)
  uv.push(0,0,u,0,u,v,0,v)
  ids.push(n,n+1,n+2,n,n+2,n+3)
 }
 function box(x,y,z,w,h,d,tint,top=true){
  let a=x-w*.5,b=x+w*.5,l=z-d*.5,r=z+d*.5,k=y+h
  quad([a,y,r],[b,y,r],[b,k,r],[a,k,r],tint)
  quad([b,y,l],[a,y,l],[a,k,l],[b,k,l],tint)
  quad([b,y,r],[b,y,l],[b,k,l],[b,k,r],tint)
  quad([a,y,l],[a,y,r],[a,k,r],[a,k,l],tint)
  if(top)quad([a,k,r],[b,k,r],[b,k,l],[a,k,l],tint)
 }
 function finish(){
  if(!pos.length)return
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  if(map)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ids)
  const mat=new T.MeshBasicMaterial({map,vertexColors:true,transparent:add,depthWrite:!add,blending:add?T.AdditiveBlending:T.NormalBlending})
  if(map?.userData.glass){
   g.computeVertexNormals()
   mat.customProgramCacheKey=()=>'skyline-glass'
   mat.onBeforeCompile=s=>{
    const vars='varying vec3 facadeRay;varying vec3 facadeNormal;\n'
    s.vertexShader=vars+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     facadeRay=position-cameraPosition;facadeNormal=normal;
    `)
    s.fragmentShader=vars+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 dir=normalize(facadeRay);
     vec3 reflected=reflect(dir,facadeNormal);
     float pane=clamp((1.-diffuseColor.a)*2.,0.,1.);
     float grazing=pow(1.-min(1.,abs(dot(dir,facadeNormal))),3.);
     float streak=pow(abs(sin(reflected.x*8.1+reflected.z*12.7)),19.);
     vec3 glint=mix(vec3(.013,.023,.066),vec3(.081,.16,.34),smoothstep(-.26,.53,reflected.y));
     glint+=streak*mix(vec3(.027,.093,.201),vec3(.19,.026,.119),.5+.5*reflected.z);
     diffuseColor.rgb+=pane*glint*(.31+.82*grazing);
    `)
   }
  }
  const m=new T.Mesh(g,mat);scene.add(m)
  return m
 }
 return {quad,box,finish}
}
function skyline(scene,buildings){
 const facades=accents.map((_,i)=>batch(scene,facade(i))),roofs=batch(scene,roof()),parts=batch(scene),brands=new Map(),beacons=[],haze=[]
 const arcade=porticos(scene,false,stoneGrain())
 const dark='#131e38', edge='#364266'
 for(const bld of buildings){
  arcade.add(bld,bld.h)
  const {x,z,w,d,h,style,site,sign,platform}=bld
  const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2
  const accent=accents[style],walls=facades[style]
  const u=w/45,v=h/96
  walls.quad([a,0,r],[b,0,r],[b,h,r],[a,h,r],'#ffffff',u,v)
  walls.quad([b,0,l],[a,0,l],[a,h,l],[b,h,l],'#ccccfd',u,v)
  walls.quad([b,0,r],[b,0,l],[b,h,l],[b,h,r],'#d5dcfe',d/45,v)
  walls.quad([a,0,l],[a,0,r],[a,h,r],[a,h,l],'#bcd2ff',d/45,v)
  roofs.quad([a,h,r],[b,h,r],[b,h,l],[a,h,l],'#ffffff',1,1)
  parts.box(x,h-.83,z,w+.42,.68,d+.42,dark)
  parts.box(x,h-.20,z,w+.31,.16,d+.31,accent,false)
  if(platform&&h>10)parts.box(x,h-2,z,w+.4,.48,d+.4,'#ffd477')
  const main=sign||(!site&&h>60&&rand()<.26?pick(['KAI','LUMA','ION','ORBIT','NOX','AURA','OSAKA','AXIS']):null)
  if(main){
   const neon=main==='ZENIX'?'#09e8ff':pick(['#ff1888','#ff469d','#22acff','#7d5aff','#11eeed'])
   const vertical=!sign&&rand()<.55
   const id=main+neon+vertical
   if(!brands.has(id))brands.set(id,batch(scene,billboard(main,neon,vertical)))
   const bw=vertical?Math.min(16,h*.17):w*.92,bh=vertical?bw*4:bw*.25,beam=brands.get(id)
   const k=h-(vertical?5:4)-bh,mid=vertical?a+bw*.7:x
   beam.quad([mid-bw/2,k,r+.38],[mid+bw/2,k,r+.38],[mid+bw/2,k+bh,r+.38],[mid-bw/2,k+bh,r+.38],'#ffffff')
   const tt=vertical?bw:Math.min(bw,d*.92),zz=vertical?r-bw*.8:z
   if(x>0)beam.quad([a-.4,k,zz-tt/2],[a-.4,k,zz+tt/2],[a-.4,k+bh,zz+tt/2],[a-.4,k+bh,zz-tt/2],'#ffffff')
   else beam.quad([b+.4,k,zz+tt/2],[b+.4,k,zz-tt/2],[b+.4,k+bh,zz-tt/2],[b+.4,k+bh,zz+tt/2],'#ffffff')
   if(sign)beam.quad([b-.5,k,l-.4],[a+.5,k,l-.4],[a+.5,k+bh,l-.4],[b-.5,k+bh,l-.4],'#ffffff')
   haze.push([mid,k+bh*.5,r+1,neon,vertical?26:60])
  }
  if(site)continue
  if(rand()<.45){
   for(let xx of [a,b])for(let zz of [l,r])parts.box(xx,4,zz,.47,h-4,.47,accent)
  }
  if(h>73&&rand()<.44){
   const n=rand()<.55?2:4
   for(let i=0;i<n;i++)parts.box(x,h-17-i*1.85,z,w+.2,.42,d+.2,accent)
  }
  // Roof machinery, crown and antenna silhouette.
  if(rand()<.84){
   let tx=x-w*.18,tz=z-d*.1
   const level=h>104?6+rand()*12:3
   parts.box(tx,h,tz,w*.39,level,d*.39,dark)
   parts.box(tx,h+level,tz,w*.39+.08,.22,d*.39+.08,edge)
   if(h>100){
    parts.box(tx,h+level-.8,tz,w*.4,.38,d*.4,accent)
    parts.box(tx,h+level,tz,w*.27,3,d*.27,dark)
    const ht=h+level+3,len=6+rand()*21
    parts.box(tx,ht,tz,.72,len,.72,edge)
    parts.box(tx,ht+len,tz,.4,4,.4,'#8392a4')
    parts.box(tx,ht+len+4,tz,.78,.69,.78,'#ff365e')
    beacons.push(tx,ht+len+4,tz)
   }
   for(let j=0;j<3;j++){
    parts.box(x+w*.27,h,z+j*4-6,5,1.7,3.2,edge)
    parts.box(x+w*.27,h+1.7,z+j*4-6,4,.1,2.9,dark)
    if(Math.abs(x)<375&&Math.abs(z)<375){
     for(let k=-1;k<=1;k++)parts.box(x+w*.27,h+1.81,z+j*4-6+k*.69,3.56,.09,.19,'#415273')
     parts.box(x+w*.27-2.52,h+.85,z+j*4-6,.12,.23,2.68,'#5d78a0')
    }
   }
  }
 }
 for(const b of [...facades,roofs,parts,...brands.values()])b.finish()
 const haloTex=canvas(128,128,c=>{halo(c,64,64,64,'#ffffff',.24);halo(c,64,64,22,'#ffffff',.58);halo(c,64,64,9,'#ffffff')})
 const points=new T.BufferGeometry();points.setAttribute('position',new T.Float32BufferAttribute(beacons,3))
 const pins=new T.Points(points,new T.PointsMaterial({map:haloTex,size:8,color:0xff1848,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
 scene.add(pins)
 const bloomMap=canvas(128,128,c=>halo(c,64,64,64,'#ffffff',.53)),sprites=[]
 for(const [x,y,z,color,size] of haze){
  const m=new T.Sprite(new T.SpriteMaterial({map:bloomMap,transparent:true,opacity:.46,blending:T.AdditiveBlending,depthWrite:false,color}))
  m.position.set(x,y,z);m.scale.set(size,size*.68,1);scene.add(m);sprites.push(m)
 }
 const streets=road();streets.repeat.set(22,22)
 const ground=new T.Mesh(new T.PlaneGeometry(1848,1848),new T.MeshBasicMaterial({map:streets}))
 ground.rotation.x=-pi/2;ground.position.y=-.015;scene.add(ground)
 // Center the cross-streets on multiples of 84.
 streets.offset.set(.5,.5)
 return function(t,camera){
  arcade.update(camera)
  pins.material.opacity=.65+.32*Math.sin(t*4)
  for(const m of sprites)m.visible=m.position.distanceToSquared(camera.position)<280*280
 }
}

function atmosphere(scene){
 const noise=canvas(256,256,(c,w,h)=>{
  let im=c.createImageData(w,h)
  for(let j=0;j<im.data.length;j+=4){let k=rand()*255;im.data.set([k,k,k,255],j)}
  c.putImageData(im,0,0)
 })
 noise.colorSpace=T.NoColorSpace;noise.minFilter=T.LinearFilter
 const sky=new T.Mesh(new T.SphereGeometry(4900,48,32),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{noiseMap:{value:noise},clock:{value:0}},
  vertexShader:`varying vec3 v;
   void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 v; uniform sampler2D noiseMap; uniform float clock;
   float noise(vec2 p){return texture2D(noiseMap,p/256.).x;}
   void main(){
    vec3 d=normalize(v);
    float h=max(.0,d.y);
    vec3 base=mix(vec3(.39,.22,.49),vec3(.038,.068,.184),smoothstep(.0,.49,h));
    base+=vec3(.02,.13,.22)*exp(-h*6.3);
    base+=vec3(.16,.0,.15)*pow(max(0.,d.x),3.)*exp(-h*5.);
    vec2 q=(d.xz/(h+.12))*vec2(2.,3.)+clock*.018;
    float a=noise(q)*.43+noise(q*2.24)*.23+noise(q*4.81)*.14+noise(q*9.47)*.1+noise(q*21.23)*.06+noise(q*47.23)*.04;
    base=mix(base,vec3(.038,.045,.17),smoothstep(.38,.76,a)*.84);
    float r=length(d-normalize(vec3(.024,.196,-1.0)));
    base+=vec3(.22,.4,.65)*exp(-r*5.7)*(1.-a*.82);
    base+=vec3(.42,.55,.8)*exp(-r*18.)*(1.1-a*.71);
    base=mix(base,vec3(.92,.96,1.)*(1.16-.35*a),1.-smoothstep(.052,.054,r));
    base+=vec3(.08,.13,.28)*smoothstep(.44,.63,a)*exp(-r*4.);
    gl_FragColor=vec4(pow(mix(vec3(.205,.21,.44),base,smoothstep(-.02,.125,d.y)),vec3(2.2)),1.);
   }`
 }))
 sky.renderOrder=-10;scene.add(sky)
 // Soft rain streaks are camera-relative to avoid spawning particles for the entire city.
 const pts=[],tails=[]
 for(let i=0;i<980;i++){
  let x=rand()*70-35,y=rand()*42-21,z=rand()*70-35
  pts.push(x,y,z,x,y,z);tails.push(0,.66+rand()*.38)
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('tail',new T.Float32BufferAttribute(tails,1))
 const rain=new T.LineSegments(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{clock:{value:0},speed:{value:0}},
   vertexShader:`uniform float clock; attribute float tail; varying float a;
   void main(){
    vec3 pos=position-vec3(2.,28.,0.)*clock;
    vec3 v=mod(pos-cameraPosition+vec3(35.,21.,35.),vec3(70.,42.,70.))-vec3(35.,21.,35.);
    vec4 mv=viewMatrix*vec4(v+tail*vec3(.06,1.,.04)+cameraPosition,1.);
    a=.12*smoothstep(2.,9.,-mv.z)*(1.-smoothstep(19.,34.,length(v)));
    gl_Position=projectionMatrix*mv;
   }`,
   fragmentShader:`varying float a;void main(){gl_FragColor=vec4(.56,.78,1.,a);}`
 }))
 rain.frustumCulled=false;scene.add(rain)
 return function(t,camera){
   sky.position.copy(camera.position);sky.material.uniforms.clock.value=t
   rain.material.uniforms.clock.value=t%210
 }
}
function traffic(scene){
 const vehicles=[],count=660
 for(let i=0;i<count;i++){
   const fly=i<55
   vehicles.push({along:i%2,road:(Math.floor(rand()*17)-8)*84,dir:rand()<.5?-1:1,offset:rand()*1420,v:fly?27+rand()*12:10+rand()*10,lane:(rand()>.55?2.7:8.2),y:fly?55+rand()*83:.64,fly})
 }
 const uniform={value:0}
 const geo=new T.BoxGeometry(1,1,1)
 const batch=new T.InstancedMesh(geo,new T.MeshBasicMaterial(),count*3)
 const m=new T.Matrix4(),color=new T.Color()
 batch.frustumCulled=false;scene.add(batch)
 function update(t,cam){
   let n=0
   for(const v of vehicles){
    let y=v.y,dist=(v.offset+t*v.v)%1420-710
    let f=dist*v.dir,o=v.road+v.lane*v.dir
    let x=v.along?o:f,z=v.along?f:-o
    if((cam.position.x-x)**2+(cam.position.z-z)**2>360*360)continue
    if(!v.fly&&(Math.abs(x)<19&&Math.abs(z-42)<17||Math.abs(x-252)<15&&Math.abs(z)<14||Math.abs(x)<18&&Math.abs(z+336)<18||Math.abs(x)<16&&Math.abs(z-252)<16))continue
    function cube(w,h,d,off,tint){
      m.makeScale(v.along?w:d,h,v.along?d:w);m.setPosition(x+(v.along?0:off*v.dir),y,z+(v.along?off*v.dir:0))
      batch.setMatrixAt(n,m);batch.setColorAt(n++,color.set(tint))
    }
    cube(1.84,.91,4.18,0,v.fly?'#474064':'#26324f')
    cube(1.65,.39,.66,2.18,v.fly?'#71faff':'#ffffda')
    cube(1.76,.32,v.fly?6:2.4,v.fly?-5:-3.15,v.fly?'#4295ff':'#ff2057')
   }
   batch.count=n;batch.instanceMatrix.needsUpdate=true
   if(batch.instanceColor)batch.instanceColor.needsUpdate=true
 }
 return update
}
export function makeCity(scene,buildings){
 scene.background=new T.Color('#343670');scene.fog=new T.FogExp2(0x343670,.00255)
 const sky=atmosphere(scene),city=skyline(scene,buildings),cars=traffic(scene)
 const hemi=new T.HemisphereLight(0xdce8ff,0x7462b5,1.56)
 const key=new T.DirectionalLight(0xfffaff,1.23)
 const rim=new T.DirectionalLight(0x23bfff,1.98)
 const side=new T.DirectionalLight(0xff2585,1.46)
 scene.add(hemi,key,rim,side)
 return (t,camera,yaw)=>{
  key.position.set(Math.sin(yaw-.7),1.55,Math.cos(yaw-.7))
  rim.position.set(Math.sin(yaw+2.3),.26,Math.cos(yaw+2.3))
  side.position.set(Math.sin(yaw-1.89),.09,Math.cos(yaw-1.89))
  sky(t,camera);city(t,camera);cars(t,camera)
 }
}
