import {bridgeRoutes,bridgePiers} from './bridges.js'
const {max,min,abs,hypot}=Math
// The canvas renderer clips each strip at the camera, so looking down
// at an edge or passing beneath a span never flips it across the frame.
export function drawBridges(c,s,project,W,H,scene){
 if(s.underwater||s.x< -300||s.x>4300||s.z< -1440||s.z>3430)return
 const visible=[]
 const projectPoint=(x,y,z)=>({...project(x,y,z),X:x,Y:y,Z:z})
 const crossing=(a,b)=>{
  const t=(1-a.d)/(b.d-a.d)
  return project(a.X+(b.X-a.X)*t,a.Y+(b.Y-a.Y)*t,a.Z+(b.Z-a.Z)*t)
 }
 function patch(points,color,bias=0){
  if(points.every(p=>p.d<1))return
  const verts=[]
  let d=0
  for(let j=0;j<4;j++){
   const a=points[j],b=points[(j+1)%4]
   if(a.d>=1)verts.push(a)
   if((a.d>=1)!==(b.d>=1))verts.push(crossing(a,b))
   d+=a.d
  }
  if(!verts.length||verts.every(p=>p.x<0)||verts.every(p=>p.x>W)||verts.every(p=>p.y<0)||verts.every(p=>p.y>H))return
  visible.push({d:d*.25+bias,verts,color})
 }
 function line(a,b,w,color,bias=0){
  if(a.d<1&&b.d<1)return
  if(a.d<1)a=crossing(a,b)
  else if(b.d<1)b=crossing(a,b)
  const width=max(.49,w*(a.k+b.k)*.5)
  if(max(a.x,b.x)+width<0||min(a.x,b.x)>W+width||max(a.y,b.y)+width<0||min(a.y,b.y)>H+width)return
  visible.push({a,b,w:width,color,d:(a.d+b.d)/2+bias})
 }
 for(const r of bridgeRoutes){
  const {a,b,start,end,style,lift,axis,width}=r
  const q=min(end,max(start,s[axis])),edge=width/2
  if(hypot(r.x(q)-s.x,r.z(q)-s.z)>1240)continue
  const p=(u,y,o=0)=>projectPoint(r.x(u)+(axis==='z'?o:0),y,r.z(u)+(axis==='x'?o:0))
  const tint='#'+r.color.toString(16).padStart(6,'0')
  let d=start,j=0
  while(d<end){
   const delta=abs(q-d),step=delta<100?5:delta<230?10:delta<480?20:42
   const x=d,X=min(d+step,end),y=r.y(x),Y=r.y(X)
   d=X;j++
   const m=p(x,y)
   if(m.d< -step-15||m.d>1210||m.x+m.k*(step+12)<0||m.x-m.k*(step+12)>W)continue
   const L=p(x,y,-edge),R=p(x,y,edge),l=p(X,Y,-edge),rr=p(X,Y,edge)
   patch([L,R,rr,l],j%2?'#495563':'#4d5761')
   if(delta<260&&j%2===0)line(m,p(X,Y),.21,'#ffce69',-.95)
   for(const side of [-1,1]){
    const a=side<0?L:R,b=side<0?l:rr
    patch([a,b,p(X,Y-1.38,side*edge),p(x,y-1.38,side*edge)],r.spur?'#264357':tint,1.12)
    line(a,b,.46,j%2?'#ffe49b':'#283d47',-.88)
    if(delta<260)line(p(x,y,side*(edge-1)),p(X,Y,side*(edge-1)),.17,'#f5f3d6',-.9)
   }
  }
  for(const pier of bridgePiers){
   if(pier.route!==r)continue
   const {u,y,side,tower}=pier,o=side*(tower?11.8:width*.31)
   line(p(u,-4,o),p(u,y-.92,o),tower?3.72:2.3,'#9eaaaf',1.4)
  }
  if(!style)continue
  const beam=(u,y,o,v,h,t,w,col=tint)=>line(p(u,y,o),p(v,h,t),w,col)
  if(style!=='arch')for(const u of [a,b]){
   const y=r.y(u)
   for(const side of [-1,1]){
    const l=side*11.3
    beam(u,y-1,l,u,y+lift,l,3.15)
    beam(u,y+lift,l,u,y+lift+.68,l,1.99,'#f2ead2')
    if(style==='cable')for(const dir of [-1,1])for(let i=1;i<8;i++){
     const q=u+dir*i*(b-a)/15
     beam(u,y+lift-19+i*2,l,q,r.y(q),side*9,.2,'#e1decf')
    }
   }
   for(const h of [.4,.85])beam(u,y+lift*h,-11,u,y+lift*h,11,2.52)
  }
  if(style==='arch'||style==='suspension'){
   const arch=style==='arch',f=t=>a+(b-a)*t,h=t=>r.y(f(t))+lift*(arch?4*t*(1-t):1-3.12*t*(1-t))
   for(let j=0;j<24;j++){
    const t=j/24,u=f(t),v=f(t+1/24)
    for(const sign of [-1,1]){
     beam(u,h(t),sign*11,v,h(t+1/24),sign*11,arch?1.94:.71)
     if(j%2===1)beam(u,h(t),sign*11,u,r.y(u),sign*9,.14,'#f5ebd1')
    }
    if(arch&&t>.17&&t<.83&&j%3===0)beam(u,h(t),-11,u,h(t),11,1.07)
   }
  }
 }
 // Keep the deck in the same depth order as the grove and traffic.
 // Group nearby faces to avoid issuing one draw callback per stripe.
 visible.sort((a,b)=>b.d-a.d)
 function paint(i,end){
  c.save()
  for(;i<end;i++){
   const q=visible[i]
   c.globalAlpha=min(1,max(.024,(1260-q.d)/735))
   c.beginPath();c.strokeStyle=q.color
   if(q.verts){
    c.fillStyle=q.color
    for(const a of q.verts)c.lineTo(a.x,a.y)
    c.closePath();c.fill();c.lineWidth=.77;c.stroke()
   }else{
    c.lineWidth=q.w;c.moveTo(q.a.x,q.a.y);c.lineTo(q.b.x,q.b.y);c.stroke()
   }
  }
  c.restore()
 }
 if(!scene)return paint(0,visible.length)
 for(let i=0;i<visible.length;){
  const start=i,dist=visible[i].d
  while(i<visible.length&&visible[i].d>=dist-max(3,dist*.044))i++
  const end=i
  scene.push({dist,draw:()=>paint(start,end)})
 }
}
