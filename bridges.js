// All crossings use the same sampled longitudinal profile for drawing,
// truck suspension, walking, headroom tests and placement on the map.
import {ground} from './geography.js'
const {abs,max,min,PI,ceil,floor}=Math
const west=960,east=2000,north=-170,south=605
export const bridgeRoutes=[]
export const bridgeStarts=[]
const span=(name,color,axis,fixed,start,end,grade,a,b,lift,style,destination,reverse=false)=>{
 const spur=!style, width=spur?15:18
 const x=axis==='x'?q=>q:()=>fixed,z=axis==='x'?()=>fixed:q=>q
 // Match a fixed pier-to-pier datum at intersections. Away from a
 // junction, the camber clears even the highest side of the terrain.
 const n=ceil((end-start)/4),step=(end-start)/n
 const nodes=[]
 const land=(v)=>{let h=-100;for(let k=-width/2;k<width*.5+.5;k+=1.5)h=max(h,ground(x(v)+(axis==='z'?k:0),z(v)+(axis==='x'?k:0)));return h}
 for(let i=0;i<=n;i++){
  const q=start+i*step
  const t=grade.findIndex(([d])=>d>=q-.000001)
  const [u,h]=grade[max(0,t-1)],[v,H]=grade[t]
  const mix=max(0,min(1,(q-u)/(v-u||1)))
  const y=max(h+(H-h)*mix,land(q)+.51)
  nodes.push({x:x(q),y,z:z(q)})
 }
 for(let i=1;i<=n;i++)nodes[i].y=max(nodes[i].y,nodes[i-1].y-step*.128)
 for(let i=n-1;i>=0;i--)nodes[i].y=max(nodes[i].y,nodes[i+1].y-step*.128)
 const copy=nodes.map(p=>p.y)
 for(let i=2;i<n-1;i++)nodes[i].y=max(copy[i],(copy[i-2]+2*copy[i-1]+2*copy[i]+2*copy[i+1]+copy[i+2])/8)
 // Cross-street heights and links to port pavements match exactly.
 for(let i=0;i<=n;i++){
  const p=nodes[i],q=start+i*step
  for(const [v,y,pad] of grade)if(pad!==undefined){
   const f=max(0,min(1,(abs(q-v)-pad)/16))
   if(f<1)p.y=y+(p.y-y)*f
  }
 }
 for(let i=n-1;i>=0;i--)nodes[i].y=min(nodes[i].y,nodes[i+1].y+step*.14)
 for(let i=1;i<=n;i++)nodes[i].y=min(nodes[i].y,nodes[i-1].y+step*.14)
 const route={name,axis,fixed,width,start,end,step,color,nodes,spur,style,a,b,lift,destination,x,z,
  y(q){
   const u=max(0,min(n,(q-start)/step)),i=min(n-1,floor(u))
   return nodes[i].y+(nodes[i+1].y-nodes[i].y)*(u-i)
  }}
 bridgeRoutes.push(route)
 if(!spur){
  const q=reverse?b+31:a-31
  bridgeStarts.push({name,x:x(q),y:route.y(q),z:z(q),yaw:axis==='x'?(reverse?PI/2:-PI/2):(reverse?0:PI),icon:'🌉',destination})
 }
 return route
}
// A 300 m main span over the harbor fairway leaves Atlas and sailing
// vessels room to pass between the piers, beneath the elevated roadway.
span('Lagoon Bridge',0x058f9b,'x',south,west,east,
 [[960,5.94,17],[1070,9],[1235,29],[1550,29],[1730,11],[1815,5],[2000,10.58,17]],
 1235,1550,70,'cable','Hippo Lagoon')
span('Sunbird Bridge',0xe47727,'z',west,south,1492.5,
 [[605,5.94,17],[883,4.6],[1087,24],[1288,24],[1445,7],[1492.5,7.64,17]],
 1087,1288,43,'arch','Sunbird Island')
span('Southhaven Bridge',0x2168c1,'z',west,1492.5,2150,
 [[1492.5,7.64,17],[1740,31],[1980,23.2],[2150,2.65,0]],
 1740,1980,62,'suspension','Southhaven')
span('Plover Bridge',0xb43f30,'x',north,west,east,
 [[960,4.5,17],[1023,4.8],[1230,27],[1475,27],[1650,7],[1740,15],[1800,16],[1940,11],[2000,6.15,13]],
 1230,1475,55,'suspension','Plover Cay')
span('Starfall Bridge',0x8d56b5,'z',east,north,south,
 [[north,6.15,13],[-133,9],[-71,9],[12,4.6],[80,4.58,17],[131,5],[260,18],[375,18],[478,6],[605,10.58,17]],
 260,375,32,'arch','Starfall Cay',true)
span('Dragon Bridge',0xe0a229,'x',south,east,3020,
 [[2000,10.58,17],[2330,41],[2680,41],[2988,4],[3020,3.9,0]],
 2330,2680,77,'cable','Dragon Island')
// Port and inland connectors share the exact same strip geometry.
span('Coast Road',0xd6ba77,'z',west,north,south,
 [[north,4.5,17],[389.5,5.89,17],[455,6.21],[515,6.21],[south,5.94,17]])
span('Harbor Road',0xd6ba77,'x',389.5,west,1090,
 [[960,5.89,17],[1020,3.9],[1070,4.43],[1090,3.67,0]])
span('Port Road',0xd6ba77,'x',1492.5,west,1070,
 [[960,7.64,13],[1020,11.9],[1055,11.42],[1070,10.12,0]])
span('Launch Road',0xd6ba77,'x',80,east,2070,
 [[2000,4.58,17],[2060,4.57],[2070,4.14,0]])
const active=(r,x,z,pad=0)=>{
 const u=r.axis==='x'?x:z,v=r.axis==='x'?z:x
 return u>=r.start-pad&&u<=r.end+pad&&abs(v-r.fixed)<=r.width/2+pad
}
export function bridgeAt(x,z,pad=0){
 if(x<950-pad||x>3030+pad||z< -215-pad||z>2160+pad)return
 for(const r of bridgeRoutes)if(active(r,x,z,pad))return r
}
export function bridgeY(x,z){
 const r=bridgeAt(x,z)
 return r?r.y(r.axis==='x'?x:z):-Infinity
}
export function bridgeName(x,z){return bridgeAt(x,z)?.name||''}
export const bridgePiers=[]
for(const r of bridgeRoutes){
 const points=[]
 if(!r.spur){
  points.push(r.a,r.b)
  for(let u=r.a-53;u>r.start+20;u-=53)points.push(u)
  for(let u=r.b+53;u<r.end-18;u+=53)points.push(u)
 }else for(let u=r.start+20;u<r.end-18;u+=38)points.push(u)
 for(const u of points){
  const x=r.x(u),z=r.z(u),y=r.y(u)
  const tower=u===r.a||u===r.b
  if(!tower&&y-ground(x,z)<2.1)continue
  for(const side of [-1,1]){
   const off=side*(tower?11.8:r.width*.31)
   const h=tower?1.93:1.43
   bridgePiers.push({type:'bridge',x:x+(r.axis==='z'?off:0),z:z+(r.axis==='x'?off:0),w:h,d:h,lo:-10,hi:tower?y+(r.style==='arch'?2:r.lift):y-1.42,route:r,tower,side,u,y})
  }
 }
}
// Collision checks respect the space below the span. A truck may run off
// either shoulder and there is no invisible wall along the parapet.
export function bridgeHit(x,z,lo,hi,r=0){
 if(x<941-r||x>3040+r||z< -224-r||z>2166+r)return
 for(const route of bridgeRoutes){
  if(!active(route,x,z,r+6))continue
  const y=route.y(route.axis==='x'?x:z)
  if(lo<y-.16&&hi>y-1.48&&active(route,x,z,r))
   return {type:'bridge',x,z,lo:y-1.48,hi:y-.16,w:1,d:1}
  if(lo<y-1.46||!route.spur&&lo<y+route.lift&&hi>y)
   for(const p of bridgePiers)if(p.route===route&&p.lo<hi&&p.hi>lo&&abs(p.x-x)<p.w+r&&abs(p.z-z)<p.d+r)return p
 }
}
