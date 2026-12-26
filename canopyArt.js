import * as T from './three.js'
import {stemAt} from './canopy.js'
const {sin,cos,PI,min,max}=Math
// Three batches for the entire nearby orchard, undergrowth and climbing rig.
export function makeCanopyArt(scene,day){
 const group=new T.Group();group.name='Orchard';scene.add(group)
 const material=new T.MeshStandardMaterial({roughness:.8,emissive:day?0x161005:0x302415,side:T.DoubleSide})
 function pool(geo,size){
  const m=new T.InstancedMesh(geo,material,size)
  m.count=0;m.frustumCulled=false;m.receiveShadow=true;group.add(m)
  return m
 }
 const sphere=pool(new T.SphereGeometry(1,10,7),1850),rods=pool(new T.CylinderGeometry(.76,1,1,7),1800)
 const blade=new T.BufferGeometry()
 blade.setAttribute('position',new T.Float32BufferAttribute([-.47,0,0,.47,0,0,.3,.66,.1,-.28,.66,.1,0,1,.36],3))
 blade.setIndex([0,1,2,2,3,0,3,2,4]);blade.computeVertexNormals()
 const leaves=pool(blade,1900)
 const dummy=new T.Object3D(),dir=new T.Vector3(),up=new T.Vector3(0,1,0),col=new T.Color(),hand=new T.Vector3()
 let socket
 function push(m,color){
  if(m.count>=m.instanceMatrix.count)return
  dummy.updateMatrix();m.setMatrixAt(m.count,dummy.matrix);m.setColorAt(m.count++,col.setHex(color))
 }
 function dot(m,x,y,z,w,h,d,c,a=0,b=0){
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(b,a,0,'YXZ');push(m,c)
 }
 function rod(p,q,w,c){
  dir.set(q.x-p.x,q.y-p.y,q.z-p.z)
  const h=dir.length();if(h<.001)return
  dummy.position.copy(dir).multiplyScalar(.5).add(p)
  dummy.scale.set(w,h,w);dummy.quaternion.setFromUnitVectors(up,dir.normalize());push(rods,c)
 }
 function fruit(p,type,a,k,ripe=true){
  const {x,y,z}=p,green=0x91ba36
  if(type==='banana'){
   const point=j=>({x:x+cos(a)*k*(.04+.043*j*j),y:y+k*(.15-.105*j),z:z+sin(a)*k*(.04+.043*j*j)})
   for(let j=0;j<3;j++)rod(point(j),point(j+1),k*(j===2?.067:.088),ripe?j?0xffd02a:0xfbe13a:green)
   const tip=point(3);dot(sphere,tip.x,tip.y,tip.z,k*.043,k*.043,k*.043,0x6d411d)
  }else{
   const mango=type==='mango'
   dot(sphere,x,y,z,.176*k,.22*k,.17*k,!ripe?green:mango?0xff8120:0x9c6230,a,.35)
   dot(sphere,x,y+.154*k,z,.085*k,.073*k,.083*k,mango?0xffbe22:0x75582a)
  }
 }
 return (time,cam,s)=>{
  const r=s.tree,food=s.actionFood
  group.visible=!!s.orchardVisible
  if(!group.visible)return
  sphere.count=rods.count=leaves.count=0
  for(const t of s.forest){
   const p=t.cluster,ban=t.fruit==='banana',n=ban?5:4,k=t.ripe?1:.58
   const stalk={...p,y:p.y+.55}
   rod({...t.crown,y:t.crown.y+.73},stalk,.066,0x465327);rod(stalk,p,.041,0x608027)
   for(let i=0;i<n;i++){
    const a=i*2*PI/n+t.a,sz=k*(1+.09*sin(i*4.3)),radius=(ban?.11:.246)*k
    fruit({x:p.x+cos(a)*radius,y:p.y+sin(a*1.5)*.13*k,z:p.z+sin(a)*radius},t.fruit,a,sz,t.ripe)
   }
   for(let j=0;j<3;j++)dot(leaves,p.x,p.y+.21,p.z,.24,.49,.62,j?0x49912f:0x79ad37,t.a+j*2,1.44)
  }
  if(!r&&(s.mode==='zenji'||s.mode==='animal'))for(const g of s.tufts){
   const n=g.fresh?15:4
   for(let j=0;j<n;j++){
    const a=j*2.4+g.x,k=(.29+.26*sin(j*51)**2)*g.scale*(g.fresh?1:.26),x=g.x+cos(a)*.18,z=g.z+sin(a)*.18
    dot(leaves,x,g.y-.018,z,.14,k,k,[0x6fab2c,0x91c232,0x3d7a27,0x5e982a][j%4],a,.21+.49*cos(j)**2)
   }
   if(g.fresh){
    const tip={x:g.x+.1,y:g.y+.46,z:g.z+.04}
    rod(g,tip,.012,0x55892d)
    dot(sphere,tip.x,tip.y,tip.z,.065,.065,.065,0xffcc21)
   }
  }
  if(r){
   const t=r.to,a=r.angle
   const top=stemAt(t,t.level-.42)
   const end={x:top.x+sin(a)*(t.ledge+.58),y:top.y,z:top.z+cos(a)*(t.ledge+.58)}
   rod(stemAt(t,t.level-1.18),end,.154,0x684021);rod(top,end,.21,0x86562d)
   for(let i=0;i<6;i++)dot(leaves,end.x,end.y,end.z,.26,.58,.67,0x699338,i+1,.58)
   if(r.mode==='swing'&&r.hand){
    rod(r.from.crown,r.anchor,.11,0x66512b);rod(r.anchor,t.crown,.075,0x6d602e)
    rod(r.anchor,r.hand,.046,0x6d8d2f)
    for(let j=1;j<=8;j++){
     const f=j/10,p=r.hand,q=r.anchor
     dot(leaves,p.x+(q.x-p.x)*f,p.y+(q.y-p.y)*f,p.z+(q.z-p.z)*f,.145,.32,.35,0x7db040,j*2.87,1.77)
    }
   }
  }
  if(food&&time<food.until){
   if(s.mode==='zenji'){
    const handName=s.players==='phoenix'?'Phoenix hand':'Zenji hand'
    if(socket?.name!==handName)socket=scene.getObjectByName(handName)
   }
   if(socket&&s.mode==='zenji')socket.getWorldPosition(hand)
   else {
    const v=s.vehicle,head=v?.profile?.[0],low=food.type==='grass'
    const reach=head?-head[0]+head[1]*.45:1.12
    const level=low?.31:v?.kind===5?v.height*.82:v?.aim||.9
    hand.set(s.x-sin(s.yaw)*reach,s.y+level,s.z-cos(s.yaw)*reach)
   }
   const u=min(1,(time-food.start)/.7),p=food.origin,scale=min(1,(food.until-time)*4)
   hand.lerp(p,1-u);hand.y+=.51*sin(PI*u)
   if(food.type==='leaves'||food.type==='grass')for(let j=0;j<5;j++)dot(leaves,hand.x,hand.y,hand.z,.135,.34*scale,.4,0x89ce32,j*2.4,.68)
   else fruit(hand,food.type,s.yaw,.76*scale)
  }
  for(const m of [sphere,rods,leaves]){
   m.instanceMatrix.needsUpdate=true
   if(m.instanceColor)m.instanceColor.needsUpdate=true
  }
 }
}
