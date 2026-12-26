import * as T from './three.js'

// Each kit is a single indexed mesh. Glass and lanterns share a second,
// self-lit batch, so night lighting has no per-building light overhead.
export function makeCreations(scene,day){
 const {cos,sin,PI}=Math,group=new T.Group()
 scene.add(group);group.name='Island creations'
 const solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.67,side:T.DoubleSide})
 const light=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const frame=0x543d31,post=0x865734,cedar=0xb67e4d,teak=0xcd965b,trim=0xffefd0,brass=0xe7aa49
 const roof=day?0x246972:0x3c4678
 let pos=[],idx=[],rgb=[]
 const groups=[]
 function add(geo,tint,x,y,z,rx=0,ry=0,rz=0){
  const p=geo.attributes.position,k=new T.Color(tint),offset=pos.length/3
  geo.rotateX(rx);geo.rotateY(ry);geo.rotateZ(rz);geo.translate(x,y,z)
  for(let j=0;j<p.count;j++){
   pos.push(p.getX(j),p.getY(j),p.getZ(j));rgb.push(k.r,k.g,k.b)
  }
  if(geo.index)for(const i of geo.index.array)idx.push(i+offset)
  else for(let j=0;j<p.count;j++)idx.push(j+offset)
  geo.dispose()
 }
 function box(tint,x,y,z,w,h,d,rz=0,r=0){
  const n=r?3:1,g=new T.BoxGeometry(w,h,d,n,n,n)
  if(r){
   const p=g.attributes.position,a=new T.Vector3(),q=new T.Vector3()
   const high=new T.Vector3(w/2-r,h/2-r,d/2-r),low=high.clone().negate()
   for(let j=0;j<p.count;j++){
    a.fromBufferAttribute(p,j);q.copy(a).clamp(low,high)
    a.sub(q).normalize().multiplyScalar(r).add(q)
    p.setXYZ(j,a.x,a.y,a.z)
   }
  }
  add(g,tint,x,y,z,0,0,rz)
 }
 function beam(k,start,end,r,r2=r){
  const p=new T.Vector3(...start),d=new T.Vector3(...end).sub(p)
  const geo=new T.CylinderGeometry(r2,r,d.length(),7)
  geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()))
  p.addScaledVector(d,.5);add(geo,k,p.x,p.y,p.z)
 }
 function finish(kind,mat=solid){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(idx);g.computeVertexNormals()
  const mesh=new T.InstancedMesh(g,mat,200)
  mesh.name=kind;mesh.count=0;mesh.visible=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  groups.push(mesh);group.add(mesh)
  pos=[];idx=[];rgb=[]
 }
 // Open porch, diagonal braces and a standing-seam roof.
 for(const side of [-1,1]){
  for(const z of [-2.79,0,2.79]){
   box(frame,side*2.55,.6,z,.23,1.55,.23)
   box(brass,side*2.55,1.01,z,.26,.11,.26)
   box(post,side*2.13,.85,z,1.25,.14,.14,-.69*side)
  }
  box(post,side*2.56,1.24,0,.27,.24,6.4)
  box(trim,side*2.58,2.93,2.71,.17,2.99,.17)
  box(cedar,side*2.58,2.42,2.46,.95,.14,.14,side*.61)
  box(trim,side*2.6,2.38,1.92,.12,.12,2.23)
  box(frame,side*2.52,2.92,-.87,.115,2.07,2.84)
  for(let j=-2;j<=2;j++)box(trim,side*2.61,2.91,-.87+j*.69,.079,2.09,.075)
  for(const y of [1.89,3.95])box(trim,side*2.6,y,-.87,.15,.11,3.01)
  const slope=-side*.616
  box(roof,side*1.57,5.48,0,3.88,.18,6.52,slope)
  for(let j=-6;j<=6;j++)box(day?0x498481:0x6877ae,side*1.61,5.55,j*.51,3.87,.05,.052,slope)
  for(const z of [-3.28,3.28])box(trim,side*1.57,5.45,z,3.99,.18,.12,slope)
  box(frame,side*1.74,2.9,1.12,1.08,1.86,.11)
  for(const y of [2,2.95,3.8])box(trim,side*1.74,y,1.21,1.1,.08,.079)
  box(trim,side*1.74,2.89,1.19,.072,1.82,.086)
 }
 box(frame,0,1.28,0,5.64,.19,6.31)
 for(let j=-9;j<=9;j++)box(j%2?teak:cedar,0,1.4,j*.331,5.8,.1,.318)
 box(frame,0,2.9,-.87,4.97,2.86,3.89)
 for(let j=0;j<13;j++)box(j%2?0xf1cd95:0xf8dca9,0,1.566+j*.222,-.87,5,.218,3.94)
 for(let j=0;j<10;j++)box(cedar,0,4.4+j*.21,-.87,5.39-j*.517,.208,4.09)
 box(brass,0,6.64,0,.23,.16,6.78)
 box(roof,0,2.68,1.14,1.34,2.45,.145)
 box(frame,0,2.53,1.22,1.04,1.83,.064)
 box(brass,-.45,2.43,1.29,.11,.11,.11)
 for(let j=0;j<5;j++)box(cedar,0,1.32-j*.283,3.24+j*.276,2.08,.18,.37)
 for(let i=-4;i<=4;i++)box(frame,i*.56,4.55+i*i*.028,3.04,.026,.34,.026)
 finish('home')
 const sun=day?0xffdb88:0xffb844
 for(let i=-4;i<=4;i++)add(new T.SphereGeometry(.095,8,6),0xffe69e,i*.56,4.32+i*i*.028,3.04)
 for(const side of [-1,1]){
  box(sun,side*2.59,2.93,-.87,.022,1.95,2.66)
  box(sun,side*1.74,2.91,1.19,.91,1.72,.022)
 }
 box(sun,0,3.04,1.261,.78,.53,.01)
 finish('home',light)
 // A seamless deck when multiple spans meet end to end.
 for(let j=0;j<24;j++)box([teak,cedar,0xd6a06a][j%3],0,.326,-4.3125+j*.375,3,.148,.361)
 for(const side of [-1,1]){
  box(frame,side*1.22,.13,0,.27,.26,9)
  for(let j=-2;j<=2;j++){
   const z=j*2.14
   beam(post,[side*1.43,-.86,z],[side*1.43,1.22,z],.098,.078)
   box(brass,side*1.43,1.22,z,.17,.092,.17)
  }
  box(cedar,side*1.43,1.13,0,.104,.111,9)
  box(trim,side*1.43,.78,0,.046,.046,9)
 }
 finish('bridge')
 for(const h of [-1,1])for(const j of [-2,0,2])box(sun,1.43*h,1.32,j*2.14,.12,.13,.12)
 finish('bridge',light)
 box(0xffffff,0,1.4,0,3,2.8,3,0,.16)
 box(0xb8ceda,0,.11,0,2.91,.18,2.91,0,.065)
 box(0xf4fbff,0,2.67,0,2.96,.17,2.96,0,.064)
 finish('block')
 // Curved ringed trunk and feathered fronds.
 const stem=u=>[1.38*u*u,8*u,.33*sin(u*PI)]
 for(let j=0;j<16;j++)beam(j%2?0x965534:post,stem(j/16),stem((j+1)/16),.325-j*.009,.289-j*.009)
 for(let j=0;j<12;j++){
  const a=j*2.4,h=.51+(j%4)*.59
  const point=(u,v=0,d=0)=>[1.38+cos(a)*u*3.98-sin(a)*v,8+h*sin(u*2.63)-1.9*u*u+d,sin(a)*u*3.98+cos(a)*v]
  const k=[0x367d42,0x60963a,0x87b949,0x9cc74d][j%4]
  const p=[]
  for(let l=0;l<9;l++){
   const u=l/9,b=u+.118,r=.68*sin((u+.048)*PI)
   for(const side of [-1,1]){
    const e=point(u+.105,r*side,-r*.55),f=point(u+.18,r*side*.89,-r*.69)
    p.push(...point(u),...point(b),...e,...point(b),...f,...e)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));add(g,k,0,0,0)
 }
 for(let j=0;j<5;j++)add(new T.SphereGeometry(.295,8,6),brass,1.38+.44*cos(j*1.257),7.79,.44*sin(j*1.257))
 finish('tree')
 const matrix=new T.Matrix4(),shade=new T.Color()
 const palette=[0xff6848,0x66c7df,0xffbb3c,0x8c81dc,0x27b99a]
 const previous=[]
 return function creations(t,cam,s){
  const list=s.builds||[]
  let dirty=previous.length!==list.length
  for(let i=0;i<list.length;i++){
   const a=list[i],b=previous[i]
   if(!b||b.kind!==a.kind||b.x!==a.x||b.y!==a.y||b.z!==a.z||b.yaw!==a.yaw){
    previous[i]={kind:a.kind,x:a.x,y:a.y,z:a.z,yaw:a.yaw}
    dirty=true
   }
  }
  if(!dirty)return
  previous.length=list.length
  for(const mesh of groups){
   let n=0
   for(const v of list){
    if(v.kind!==mesh.name||n===200)continue
    matrix.makeRotationY(v.yaw||0).setPosition(v.x,v.y,v.z)
    mesh.setMatrixAt(n,matrix)
    if(v.kind==='block')mesh.setColorAt(n,shade.set(palette[n%palette.length]))
    n++
   }
   mesh.count=n;mesh.visible=n>0
   mesh.instanceMatrix.needsUpdate=true
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
   if(n)mesh.computeBoundingSphere()
  }
 }
}
