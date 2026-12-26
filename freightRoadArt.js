// Truck routes for the two islands. The wheel contacts and bridge deck
// use the same profile, including the rolling hillside at Sunbird.
import * as T from './three.js'
import {ground} from './geography.js'
import {terminals,roadY} from './freightRoad.js'

const ivory='#fff7dc',amber='#ffbb2c',mint='#73ffdf'
const {PI,max}=Math
function paint(w,h,x,z,width,depth){
 const el=document.createElement('canvas')
 el.width=w;el.height=h
 const g=el.getContext('2d')
 g.scale(w/width,h/depth);g.translate(-x,-z)
 g.textAlign='center';g.textBaseline='middle'
 const rect=(x,z,w,d,c)=>{g.fillStyle=c;g.fillRect(x,z,w,d)}
 const line=(x,z,X,Z,size,c)=>{
  g.beginPath();g.moveTo(x,z);g.lineTo(X,Z)
  g.lineWidth=size;g.strokeStyle=c;g.stroke()
 }
 function arrow(x,z,dir=1,c=ivory){
  g.save();g.translate(x,z);g.scale(dir,1)
  g.beginPath();g.moveTo(2.7,0)
  for(const [u,v] of [[.1,-1.16],[.1,-.43],[-2.55,-.43],[-2.55,.43],[.1,.43],[.1,1.16]])g.lineTo(u,v)
  g.closePath();g.fillStyle=c;g.fill();g.restore()
 }
 function text(str,x,z,w,size,c=ivory){
  g.font='900 '+size+'px sans-serif';g.fillStyle=c;g.fillText(str,x,z,w)
 }
 function paving(){
  rect(x,z,width,depth,'#555c5e')
  for(let m=x;m<x+width;m+=6.25){
   rect(m,z,.06,depth,'#272d2e')
   rect(m+.06,z,.08,depth,'#89887c')
  }
  for(let j=-2;j<=4;j++){
   rect(x,3.8*j,width,.09,'#373c3b')
   rect(x,3.8*j+.09,width,.07,'#777a74')
  }
  for(const k of [-1,1])for(const t of [-1,1]){
   const v=k*2.19+t*1.03
   for(let j=0;j<5;j++)rect(x,v-.32+j*.054,width,.69-j*.108,'#181e2210')
  }
 }
 function done(){
  // Fine chips, fading at the edges of the markings and rubber scuffs.
  let seed=w+h
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  g.resetTransform()
  for(let i=0;i<45;i++){
   g.beginPath();g.arc(w*rand(),h*rand(),61+113*rand(),rand()*PI,PI+rand()*PI)
   g.lineWidth=.8+rand()*2.4;g.strokeStyle='#111d251d';g.stroke()
  }
  for(let i=0;i<w*h/11;i++)rect(rand()*w,rand()*h,1+rand()**4*6,1+rand()**3*3,rand()<.53?'#181e2424':'#ead6ad1f')
  const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
 }
 return {rect,line,text,arrow,done,paving}
}
function roadway(){
 const {rect,line,arrow,done,paving}=paint(2048,192,1070,-7.5,170,15)
 paving()
 for(const s of [-1,1]){
  rect(1070,s*6.89-.09,170,.18,ivory)
  rect(1070,s*6.58-.055,170,.11,ivory)
  for(let i=0;i<10;i++){
   const x=1160+i*8
   rect(x,7.31*s-.19,8,.38,'#222c32')
   rect(x,7.35*s-.15,7.98,.28,i%2?'#b7afa1':'#9e9686')
   rect(x,7.07*s-.09,3,.18,amber)
  }
  // Leave two unbroken lanes between the roadside collection points.
  for(const [x,d] of [[1124,1],[1156,-1]]){
   line(x,6.58*s,x+d*11,3.58*s,.17,amber)
   for(let i=0;i<8;i++)line(x+d*(.8+1.45*i),6.56*s,x+d*(.75+1.12*i),(6.47-.30*i)*s,.21,amber)
  }
  line(1135,3.58*s,1145,3.58*s,.17,amber)
  rect(1136,5.3*s-1.52,8,3.04,s<0?'#865932':'#256a56')
  for(const x of [1101,1120,1165,1195,1224])arrow(x+s*2.5,s*2.84,s)
 }
 for(let x=1070;x<1240;x+=5)rect(x,-.096,2.86,.192,amber)
 // Drainage grilles and shadows cast by the guard-rail posts.
 for(let x=1160;x<1240;x+=4){
  rect(x,-6.79,4,.22,'#1019204b')
  rect(x-.18,-7,.22,1.12,'#10192068')
  for(const s of [-1,1]){
   rect(x+2.3,6.21*s-.197,.84,.394,'#212932')
   for(let j=0;j<7;j++)rect(x+2.37+j*.11,6.21*s-.197,.047,.394,'#717575')
  }
 }
 for(let i=0;i<10;i++)rect(1234,-5.71+i*1.18,2.64,.62,ivory)
 return done()
}

function apron(){
 const {rect,line,text,arrow,done,paving}=paint(1620,288,1240,-4.5,90,16)
 paving()
 for(const s of [-1,1]){
  rect(1240,4.21*s-.086,90,.172,ivory)
  for(const x of [1248,1264,1280,1293,1322])arrow(x,s*2.08,s)
 }
 for(let x=1241;x<1297;x+=5)rect(x,-.09,2.81,.18,amber)
 for(let x=1313;x<1330;x+=5)rect(x,-.09,2.81,.18,amber)
 rect(1240,4.43,90,7.07,'#232d333f')
 // Each parking bay shares its truck's livery.
 for(const [x,c,k] of [[1256,'#44caf5','01'],[1273,amber,'02'],[1298,'#91d854','03']]){
  const a=x-6.19,b=x+6.19
  rect(a,4.95,12.38,4.6,'#374248')
  for(const z of [4.95,9.48])rect(a,z,12.38,.15,c)
  for(const u of [a,b]){
   rect(u-.076,4.95,.152,4.6,c)
   for(const v of [5,9.35])rect(u-.135,v,.27,.27,ivory)
  }
  text(k,x,7.4,4.5,3,c)
  rect(a,9.87,12.38,.46,c)
 }
 // Alignment marks frame the whole truck. The smaller corner brackets
 // identify the actual 6.6 m container drop point just behind the cab.
 rect(1298.1,-3.15,13.18,6.3,'#283943')
 rect(1298.51,-2.75,12.36,5.5,'#2d6768')
 for(const s of [-1,1]){
  const z=2.95*s
  for(let i=0;i<13;i++)line(1298.23+i,z-.192,1298.64+i,z+.192,.35,amber)
  rect(1304.69+6.31*s-.107,-3,.214,6,amber)
  for(const a of [-1,1]){
   const x=1306+3.48*a
   line(x,1.67*s,x-1.12*a,1.67*s,.2,mint)
   line(x,1.67*s,x,.96*s,.2,mint)
  }
 }
 text('LOAD',1306,0,5.35,1.66)
 for(const x of [1299.5,1300.5]){
  line(x,-.75,x+.54,0,.19,mint);line(x,.75,x+.54,0,.19,mint)
 }
 return done()
}

function surface(map,day){
 return new T.MeshBasicMaterial({map,color:day?0xfff8ea:0x8babe1,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-.28,polygonOffsetUnits:-1})
}
function bridge(terminal,day,road,pad){
 const lane=terminal.lane,start=terminal.id?1070:1090
 const group=new T.Group()
 group.position.z=lane
 const pos=[],uv=[],indices=[],h=(x,z)=>max(roadY(x,lane),ground(x,lane+z)+.037)
 // A finer grid at the shore contours the asphalt around island ridges.
 for(let x=start;x<=1240;x++)for(let k=0;k<=10;k++){
  const z=k*1.5-7.5,i=pos.length/3
  pos.push(x,h(x,z),z);uv.push((x-1070)/170,1-k/10)
  if(x<1240&&k<10)indices.push(i,i+1,i+11,i+11,i+1,i+12)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices)
 group.add(new T.Mesh(geo,road))
 const apron=new T.Mesh(new T.PlaneGeometry(90,16).rotateX(-PI/2),pad)
 apron.position.set(1285,1.014,3.5);group.add(apron)

 // A single vertex-coloured structure includes all piles, girders, rail
 // faces, posts and reflecting tabs, independent of the truck count.
 const p=[],rgb=[],ids=[],tint=new T.Color()
 function face(a,b,c,d,color,light=1){
  const v=p.length/3
  tint.set(color).multiplyScalar(light)
  for(const q of [a,b,c,d]){p.push(...q);rgb.push(tint.r,tint.g,tint.b)}
  ids.push(v,v+1,v+2,v,v+2,v+3)
 }
 function beam(x,X,z,w,y,Y,height,col){
  const a=z-w/2,b=z+w/2
  const u=[x,y,a],v=[x,y,b],r=[X,Y,a],s=[X,Y,b]
  const U=[x,y+height,a],V=[x,y+height,b],R=[X,Y+height,a],S=[X,Y+height,b]
  face(U,V,S,R,col);face(u,v,s,r,col,.28)
  face(u,r,R,U,col,1.23);face(v,s,S,V,col,.59)
  face(u,v,V,U,col,.64);face(r,s,S,R,col,.83)
 }
 const concrete=0xb9ad96,steel=0x505c65,iron=0x283340,chrome=0xc5c9c3,yellow=0xffb623
 for(let x=start;x<1240;x+=2){
  const X=x+2,y=roadY(x,lane),Y=roadY(X,lane)
  const base=x<1156?3.12:.69
  beam(x,X,0,14.98,y-base,Y-base,base-.04,concrete)
  for(const s of [-1,1]){
   const a=h(x,7.5*s),b=h(X,7.5*s)
   face([x,a,7.5*s],[X,b,7.5*s],[X,Y-.34,7.5*s],[x,y-.34,7.5*s],steel,s<0?.96:.56)
   if(x<1160)continue
   const z=7.49*s
   beam(x,X,z,.25,y-.08,Y-.08,.29,concrete)
   beam(x,X,z,.12,y+.45,Y+.45,.26,steel)
   beam(x,X,z,.17,y+.68,Y+.68,.069,chrome)
   beam(x,X,z,.17,y+.44,Y+.44,.069,chrome)
   beam(x,X,z,.145,y+.99,Y+.99,.09,chrome)
   if(x%4===0){
    beam(x,x+.2,z,.28,y+.18,y+.18,1.02,steel)
    beam(x-.018,x+.218,z,.296,y+.78,y+.78,.32,yellow)
    beam(x-.018,x+.218,z,.296,y+1.10,y+1.10,.12,0xfff6db)
   }
  }
 }
 for(let x=1158;x<1240;x+=12){
  const y=roadY(x,lane)
  beam(x-.98,x+.98,0,14.34,y-1.21,y-1.21,.69,steel)
  for(const s of [-1,1]){
   const z=5.38*s
   beam(x-.64,x+.64,z,1.44,-5,-5,y+3.95,concrete)
   beam(x-.79,x+.79,z,1.74,-5,-5,2.2,iron)
   for(const d of [-.72,-.31])beam(x-.66,x+.66,z,1.56,y-1.42+d,y-1.42+d,.16,steel)
  }
 }
 // Ribbed expansion joint across the flush exit onto the quay.
 beam(1239.81,1240.28,0,15,.95,.95,.076,iron)
 for(const x of [1239.84,1239.97,1240.1,1240.23])beam(x,x+.04,0,15,1.026,1.026,.008,chrome)
 const support=new T.BufferGeometry()
 support.setAttribute('position',new T.Float32BufferAttribute(p,3))
 support.setAttribute('color',new T.Float32BufferAttribute(rgb,3));support.setIndex(ids)
 group.add(new T.Mesh(support,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,color:day?0xffffff:0x7993be})))
 return group
}

export function makeRoads(scene,day){
 const road=surface(roadway(),day),pad=surface(apron(),day)
 const bridges=terminals.map(terminal=>bridge(terminal,day,road,pad))
 scene.add(...bridges)
 return (t,cam,s)=>{
  for(const group of bridges){
   group.visible=!s.underwater&&Math.hypot(cam.position.x-1200,cam.position.z-group.position.z)<1700
  }
 }
}
