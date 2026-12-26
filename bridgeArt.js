import * as T from './three.js'
import {bridgeRoutes,bridgePiers} from './bridges.js'
import {ground} from './geography.js'
const {abs,sin,cos,max,min,hypot,PI}=Math
const teal=0x155166,ivory=0xf5ead2,silver=0xb1c0c2,navy=0x213950,concrete=0xc5bdac,gold=0xffb42a,white=0xfffcea

function surface(day){
 // Long-wearing aggregate, tyre wear in each lane, a reflective safety
 // stripe and small recessed drains on the outside of each shoulder.
 const c=document.createElement('canvas');c.width=512;c.height=1024
 const g=c.getContext('2d')
 let seed=1319
 const rand=()=>((seed=seed*48271%2147483647)/2147483647)
 function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
 rect(0,0,512,1024,'#535c62')
 for(let i=0;i<320;i++)rect(rand()*512,0,rand()*6,1024,rand()<.5?'#bfcfd50b':'#1f21260d')
 for(let n=0;n<4;n++){
  const y=256*n
  rect(0,y,512,2,'#303a3e');rect(0,y+2,512,2,'#858d8d')
  rect(253,y+2,6,138,'#f4b534')
  for(const x of [241,268])rect(x,y+121,3,6,'#fbefaa')
 }
 for(const dir of [-1,1]){
  g.save();g.translate(256,0);g.scale(dir,1)
  for(const s of [77,152]){
   for(let j=-45;j<=45;j++)rect(s+j,0,1.35,1024,'rgba(13,22,29,'+(.17*max(0,1-abs(j)/41))+')')
  }
  rect(202,0,5,1024,'#f3ead5');rect(213,0,2,1024,'#d7e3db')
  rect(218,0,38,1024,'#958e81');rect(218,0,3,1024,'#16191e')
  for(let y=0;y<1024;y+=128){
   rect(220,y,36,2,'#514f49');rect(227,y+3,29,62,'#dfaf44')
   rect(227,y+65,29,63,'#273136');rect(200,y+9,5,6,'#fff2c7')
   rect(223,y+26,12,29,'#273136')
   for(let i=0;i<6;i++)rect(224,y+28+i*5,10,2,'#777774')
  }
  for(let i=0;i<85;i++)rect(10+rand()*191,0,.31+rand()*.88,1024,'#181b2318')
  g.restore()
 }
 for(let i=0;i<49000;i++)rect(rand()*512,rand()*1024,.65+rand()*1.94,1+rand()*2.3,rand()<.5?'#e7ede327':'#04152240')
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.wrapT=T.RepeatWrapping;map.anisotropy=4
 return new T.MeshBasicMaterial({map,color:day?0xffffff:0x8397c4,side:T.DoubleSide})
}

// Beams and cable stays are batched by route rather than by fastener.
function beams(r){
 const vertices=[],colors=[],idx=[],tint=new T.Color()
 const V=(u,h,o)=>r.axis==='x'?[u,h,r.fixed+o]:[r.fixed+o,h,u]
 function face(a,b,c,d,col,shade){
  const i=vertices.length/3;tint.set(col).multiplyScalar(shade)
  for(const p of [a,b,c,d]){vertices.push(...p);colors.push(tint.r,tint.g,tint.b)}
  idx.push(i,i+1,i+2,i,i+2,i+3)
 }
 function link(a,b,w,h,col,endW=w,endH=h){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=hypot(dx,dy,dz)
  if(!len)return
  const across=hypot(dx,dz),x=across?dz/across:1,z=across?-dx/across:0
  const tx=z*dy/len,ty=across/len,tz=-x*dy/len
  function section(p,u,v){
   const pt=(k,l)=>[p[0]+(k*u*x+l*v*tx)*.5,p[1]+l*v*ty*.5,p[2]+(k*u*z+l*v*tz)*.5]
   return [pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1)]
  }
  const [A,B,C,D]=section(a,w,h),[E,F,G,H]=section(b,endW,endH)
  face(D,C,G,H,col,.96);face(A,E,F,B,col,.31)
  face(A,D,H,E,col,.64);face(B,F,G,C,col,.83)
  if(w>.4){face(A,B,C,D,col,.72);face(E,F,G,H,col,.54)}
 }
 const beam=(u,y,o,U,Y,O,w,h,col,W,H)=>link(V(u,y,o),V(U,Y,O),w,h,col,W,H)
 const box=(u,y,o,w,h,d,col)=>beam(u-w/2,y,o,u+w/2,y,o,d,h,col)
 function done(mat){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(idx)
  return new T.Mesh(geo,mat)
 }
 return {beam,box,face,done,V}
}

function span(r,road,metal){
 const group=new T.Group(),{beam,box,face,done,V}=beams(r)
 const {a,b,lift,start,end,nodes,step,style,color}=r
 const edge=r.width/2
 const verts=[],uv=[],idx=[]
 const junct=bridgeRoutes.filter(o=>o.axis!==r.axis&&o.fixed>=start&&o.fixed<=end&&r.fixed>=o.start&&r.fixed<=o.end)
 const turn=q=>junct.some(o=>abs(o.fixed-q)<11.6)
 for(let i=0;i<nodes.length;i++){
  const p=nodes[i],q=p[r.axis],j=i*2
  // Consecutive roads are flat across their intersections. The thin
  // overlay at each crossing masks lane lines beneath turning traffic.
  for(const s of [-1,1]){
   const X=p.x+(r.axis==='z'?edge*s:0),Z=p.z+(r.axis==='x'?edge*s:0)
   verts.push(X,max(ground(X,Z)+.055,p.y),Z)
   uv.push((s+1)*.5,(q-start)/36)
  }
  if(i===nodes.length-1)continue
  idx.push(j,j+1,j+2,j+2,j+1,j+3)
  const Y=nodes[i+1].y,Q=nodes[i+1][r.axis],y=p.y
  // Continuous girder under the roadway with a shaded fascia and edge trim.
  face(V(q,y-1.42,-edge),V(q,y-1.42,edge),V(Q,Y-1.42,edge),V(Q,Y-1.42,-edge),navy,.49)
  for(const s of [-1,1]){
   const side=edge*s,cast=s<0?.87:.62
   const lip=(t,h,col,k)=>face(V(q,y-t,side),V(Q,Y-t,side),V(Q,Y-h,side),V(q,y-h,side),col,k*cast)
   lip(0,.4,concrete,1);lip(.4,1.26,style?color:teal,.95);lip(1.26,1.42,navy,.78)
   if(i%4||turn(q)||!style)continue
   const o=(edge-.36)*s
   box(q,y+.066,o,.77,.132,.36,ivory)
   box(q,y+.154,o,.43,.066,.25,gold)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx)
 group.add(new T.Mesh(geo,road))
 for(const pier of bridgePiers){
  if(pier.route!==r)continue
  const {u,y,tower,side:s}=pier,d=s*(tower?11.8:r.width*.31),w=tower?3.85:2.72
  beam(u,-6.4,d,u,y-1.68,d,w,w,concrete,w*.68,w*.68)
  box(u,-3.57,d,w*1.43,1.76,w*1.43,0x556b73)
  box(u,-2.86,d,w*1.5,.38,w*1.5,concrete)
  box(u,y-2.96,d,w*1.03,.48,w*1.03,0x5c7278)
  if(s>0)box(u,y-2.17,0,w+.4,1.56,tower?28:r.width-.75,0x829292)
  if(!tower)continue
  box(u,y-1.3,d,5.4,3.5,5.23,color)
  box(u,y+.74,d,4.85,.61,4.63,ivory)
 }
 if(style==='suspension'||style==='cable'){
  for(const u of [a,b]){
   const y=r.y(u),leg=style==='suspension'?11.85:10.55
   for(const s of [-1,1]){
    const l=s*leg,o=11.8*s
    beam(u,y+.6,o,u,y+lift,l,3.81,3.81,color,2.38,2.38)
    box(u,y+lift,l,2.54,1.06,2.54,ivory)
    box(u,y+lift+.83,l,.8,.65,.8,0xff412a)
    for(let j=0;j<3;j++)box(u,y+lift-4.28+j*1.1,l,2.53,.42,2.53,ivory)
   }
   for(const h of [lift*.4,lift*.85]){
    box(u,y+h,0,2.64,2.81,23.4,color)
    box(u,y+h-1.13,0,2.69,.36,23.4,ivory)
   }
   if(style==='suspension')for(const s of [-1,1]){
    beam(u,y+lift*.4,10.6*s,u,y+lift*.85,-10.6*s,1.1,1.1,color)
   }
   if(style==='cable'){
    for(const s of [-1,1])for(const dir of [-1,1])for(let j=0;j<10;j++){
     const q=u+(22+j*((b-a)/2-26)/9)*dir
     beam(u+dir*.7,y+lift-21+j*1.87,10.65*s,q,r.y(q)-.48,9.22*s,.246,.246,j%3?ivory:silver)
     box(q,r.y(q)-.27,s*9.28,1.16,1.24,.86,navy)
    }
   }
  }
  if(style==='suspension'){
   const run=(b-a)*.49
   for(const s of [-1,1]){
    const o=s*11.1
    for(const [p,q,m] of [[a-run,a,-.12],[a,b,-.78],[b,b+run,-.12]]){
     const h=v=>r.y(v)+(abs(v-a)<.01||abs(v-b)<.01?lift:0)
     const H=h(p),Y=h(q),at=t=>H+(Y-H)*t+4*t*(1-t)*m*lift
     const count=q-p>run+1?36:18
     for(let j=0;j<count;j++){
      const x=p+j*(q-p)/count,X=x+(q-p)/count,y=at(j/count)
      beam(x,y,o,X,at((j+1)/count),o,.63,.63,color)
      if(j&&y>r.y(x)+.5)beam(x,y,o,x,r.y(x)-.36,s*9,.121,.121,silver)
     }
    }
   }
  }
 }
 if(style==='arch'){
  const N=30,point=t=>a+(b-a)*t,height=t=>r.y(point(t))+4*t*(1-t)*lift
  for(let j=0;j<N;j++){
   const t=j/N,u=point(t),U=point(t+1/N),h=height(t),H=height(t+1/N)
   for(const s of [-1,1]){
    const o=s*11.4
    beam(u,h,o,U,H,o,1.52,2.23,color)
    beam(u,h+1,o,U,H+1,o,1.61,.27,ivory)
    if(j%2===1)beam(u,h,o,u,r.y(u)-.3,s*9.05,.18,.18,silver)
   }
   if(t>.13&&t<.87&&j%3===0)box(u,h,0,1.41,1.2,22.9,color)
   if(t>.13&&t<.87&&j%3!==0)beam(u,h,11.1*(j%2?1:-1),U,H,11.1*(j%2?-1:1),.42,.42,color)
  }
 }
 // Slip-free paint and dedicated arrows at each road connection.
 for(const o of junct){
  const q=o.fixed,y=r.y(q)
  if(r.axis==='x'){
   const l=max(r.start-1,q-o.width*.5),u=min(r.end+1,q+o.width*.5)
   const L=max(o.start-r.fixed-1,-edge),U=min(o.end-r.fixed+1,edge)
   face(V(l,y+.042,L),V(l,y+.042,U),V(u,y+.042,U),V(u,y+.042,L),0x525b5e,1)
  }
  for(const d of [-1,1]){
   const u=q+d*23
   if(u<start||u>end)continue
   const pt=(t,v)=>V(u+t*d,r.y(u+t*d)+.063,v*d)
   face(pt(-3,3.5),pt(.3,3.5),pt(.3,4.39),pt(-3,4.39),white,1)
   face(pt(0,2.4),pt(2.9,3.95),pt(2.9,3.95),pt(0,5.5),white,1)
  }
 }
 group.add(done(metal))
 return group
}
export function makeBridges(scene,day){
 const asphalt=surface(day)
 const metal=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,color:day?0xffffff:0x829ed5})
 const network=bridgeRoutes.map(r=>{
  const group=span(r,asphalt,metal)
  group.name=r.name;scene.add(group)
  return {r,group}
 })
 return (t,cam,s)=>{
  const {x,z}=cam.position
  for(const {r,group} of network){
   const q=min(r.end,max(r.start,r.axis==='x'?x:z))
   group.visible=!s.underwater&&hypot(x-r.x(q),z-r.z(q))<(r.spur?1400:2320)
  }
 }
}
