// Skyrail. Chainage increases north from Central. Every part of the railway
// uses the same metre positions, including the train, tunnel lights and map.
import {ground} from './geography.js'
const {PI,abs,min,max,hypot,atan2,sin,cos,sqrt}=Math
const corners=[
 // x, z, curve radius. Within Nova the line follows the street grid.
 [84,-168,27],[848,-168,88],[974,-196,91],[1973,-196,95],
 [1973,635,84],[931,635,104],[931,3160,104],[1420,3160,138],
 [1420,2270,90],[1900,2270,300],[2750,2495,440],
 [4160,2495,380],[4620,2130,350],[4620,575,235],
 [960,575,133],[845,588,135],[-588,588,27],[-588,-588,27],
 [-336,-588,27],[-336,420,27],[84,420,27]
]
function unit(a,b){
 const x=b[0]-a[0],z=b[1]-a[1],d=hypot(x,z)
 return [x/d,z/d]
}
const curves=corners.map((p,i,a)=>{
 const [u,v]=unit(a[(i+a.length-1)%a.length],p),[U,V]=unit(p,a[(i+1)%a.length])
 const turn=atan2(u*V-v*U,u*U+v*V),r=p[2]*Math.sign(turn),cut=r*Math.tan(turn*.5)
 const x=p[0]-cut*u,z=p[1]-cut*v
 return {x,z,X:p[0]+cut*U,Z:p[1]+cut*V,u,v,r,len:r*turn}
})
let length=0
const pieces=[]
function add(p){p.start=length;pieces.push(p);length+=p.len}
curves.forEach((p,i)=>{
 const {X:x,Z:z}=curves[(i+curves.length-1)%curves.length]
 add({x,z,u:p.u,v:p.v,r:0,len:hypot(p.x-x,p.z-z)})
 add(p)
})
export const loop=length,spacing=15.543
const wrap=d=>((d%loop)+loop)%loop
const delta=(a,b)=>wrap(a-b+loop/2)-loop/2
function segment(d){
 let i=0,j=pieces.length
 while(i+1<j){const m=(i+j)>>1;if(d>=pieces[m].start)i=m;else j=m}
 return pieces[i]
}
function position(d){
 const {x,z,u,v,r,start}=segment(d),s=d-start,a=r?s/r:0,c=cos(a),b=sin(a)
 const f=r?b*r:s,h=r?(1-c)*r:0
 return {x:x+u*f-v*h,z:z+v*f+u*h,yaw:atan2(-u*c+v*b,-v*c-u*b)}
}
// Project waypoints onto a straight. Ambiguous crossings have no waypoints.
function at(x,z){
 let error=Infinity,d
 for(const p of pieces)if(!p.r){
  const f=max(0,min(p.len,(x-p.x)*p.u+(z-p.z)*p.v)),e=hypot(x-p.x-f*p.u,z-p.z-f*p.v)
  if(e<error){error=e;d=p.start+f}
 }
 return d
}
const levels=[
 [84,251,15],[650,-168,15],[1070,-196,19],[1230,-196,31],[1475,-196,31],[1680,-196,28],[1860,-196,28],
 [1973,28,16],[1973,123,16],[1973,260,23],[1973,375,23],[1973,530,21],
 [1875,635,21],[1760,635,21],[1550,635,34],[1235,635,34],[1050,635,19],
 [931,875,18],[931,1087,29],[931,1288,29],[931,1410,18],[931,1525,18],[931,1740,35],[931,1900,35],
 [931,2150,16],[931,3050,16],[1420,2420,35],[1800,2270,35],[2800,2495,23],[3980,2495,23],[4620,1550,28],
 [4310,575,22],[2990,575,22],[2680,575,46],[2330,575,46],[2000,575,43],[1230,575,36],[900,575,23],[675,588,15]
].map(([x,z,y])=>[at(x,z),y]).sort((a,b)=>a[0]-b[0])
export function rail(distance){
 const d=wrap(distance),point=position(d)
 let y=15,pitch=0
 for(let i=1;i<levels.length;i++)if(d<=levels[i][0]){
  const [a,h]=levels[i-1],[b,H]=levels[i],f=max(0,(d-a)/(b-a))
  y=h+(H-h)*f*f*(3-2*f)
  pitch=Math.atan((H-h)*6*f*(1-f)/(b-a))
  break
 }
 return {...point,y,pitch}
}
export const stations=[
 ['Zenix Central',84,251,'🏙️'],['Plover Cay',1770,-196,'🌴'],['Starfall Cay',1973,80,'🚀'],
 ['Hippo Lagoon',1814,635,'🦛'],['Sunbird Island',931,1470,'⚓'],['Southhaven',931,2998,'⛰️'],
 ['Tern Rock',1600,2270,'🐚'],['South Cape',3900,2495,'⛱️'],['East Cape',4204,575,'🌅'],['Dragon Island',3060,575,'🐉'],['West Gate',-588,8,'🏛️']
].map(([name,x,z,icon],i)=>{const distance=at(x,z);return {name,icon,distance,...rail(distance),i}})
// Match the steps, handrails and physics irrespective of the approach side.
export function stairSide(p){return cos(p.yaw)>0?-1:1}
export function stairAt(x,z){
 for(const p of stations){
  const dx=x-p.x,dz=z-p.z
  if(abs(dx)>46||abs(dz)>46)continue
  const c=cos(p.yaw),s=sin(p.yaw),a=abs(dx*c-dz*s),f=-(dx*s+dz*c)*stairSide(p)
  if(abs(a-4.43)<1.97&&f>27&&f<45)return true
 }
 return false
}
export const tunnels=[
 {name:'Southhaven Tunnel',start:at(931,2188),end:at(931,2946)},
 {name:'Dragon Tunnel',start:at(4160,575),end:at(3242,575)}
]
export const tunnelAt=(d,pad=0)=>{d=wrap(d);return tunnels.find(t=>d>=t.start-pad&&d<=t.end+pad)}
export const stationAt=(d,pad=20)=>stations.find(p=>abs(delta(d,p.distance))<=pad)
export const supports=[]
const clearance=new Map(),key=(x,z)=>Math.floor(x/32)*1000+Math.floor(z/32)
for(let i=0;i<loop;i+=4){
 const p=rail(i)
 if(tunnelAt(i,-35)&&ground(p.x,p.z)>p.y+13)continue
 const k=key(p.x,p.z)
 if(!clearance.has(k))clearance.set(k,[])
 clearance.get(k).push(p)
}
export function nearRail(x,z,height=0){
 for(const X of [-32,0,32])for(const Z of [-32,0,32]){
  const list=clearance.get(key(x+X,z+Z))
  if(list&&list.some(p=>abs(p.y-height)<35&&(p.x-x)**2+(p.z-z)**2<400))return true
 }
 return false
}
for(let i=0;i<loop;i+=30){
 const p=rail(i),{x,z}=p
 if(tunnelAt(i,13))continue
 if(x<740&&z<690&&abs(x-Math.round(x/84)*84)<13&&abs(z-Math.round(z/84)*84)<13)continue
 // Leave the ship channels and junctions free of piers.
 if(x>1220&&x<1565&&z<670||x>2315&&x<2695&&z<650||
    abs(x-931)<16&&(z>1075&&z<1300||z>1725&&z<1990)||
    abs(x-1973)<12&&z>245&&z<390||abs(x-960)<13||abs(x-2000)<13||
    abs(z-605)<13||abs(z+170)<14&&x>895||abs(z-575)<8&&abs(x-1973)<15)continue
 supports.push({...p,distance:i,base:ground(x,z)})
}

// Each long unsupported span straddles a navigable channel.
export const spans=[]
for(let i=1;i<supports.length;i++){
 const a=supports[i-1],b=supports[i]
 if(b.distance-a.distance>=150&&!tunnels.some(t=>a.distance<t.end&&b.distance>t.start))spans.push([a,b])
}
export const trainCenter=v=>wrap(v.distance+spacing)
export function placeTrain(v,distance=stations[0].distance-spacing){
 v.distance=wrap(distance)
 v.cars=[0,1,2].map(i=>rail(v.distance+i*spacing))
 const p=v.cars[1]
 v.x=p.x;v.y=p.y;v.z=p.z;v.yaw=p.yaw+(v.direction===-1?PI:0)
}
export function stopTrain(v){
 v.destination=null;v.remaining=0;v.speed=0;v.arrived=false
}
export function travelTo(v,i){
 const tour=i===stations.length
 const d=tour?loop:delta(stations[i].distance,trainCenter(v))
 const direction=tour?v.direction||1:d<0?-1:1
 if(v.direction!==direction)v.speed=0
 v.direction=direction;v.remaining=abs(d);v.arrived=false
 v.destination=i
 placeTrain(v,v.distance)
}
// Enforce the approach speed for every curve ahead, in either direction.
// A brake envelope lets the train stop at the exact middle of a platform.
function speedLimit(d,dir){
 let speed=112
 for(const p of curves){
  const distance=wrap(dir>0?p.start-d:d-p.start-p.len)
  const approach=distance>=loop-p.len?0:distance
  const limit=sqrt(11*abs(p.r)+2*23*max(0,approach-22))
  speed=min(speed,limit)
 }
 return speed
}
export function driveTrain(v,dt,input){
 const f=max(-1,min(1,input.f||0)),drive=abs(f)>.045
 if(drive&&v.destination!=null){v.destination=null;v.remaining=0}
 const auto=v.destination!=null,sign=auto?v.direction:drive?Math.sign(f):v.direction
 const reverse=sign!==v.direction
 if(reverse&&abs(v.speed)<.04)v.direction=sign
 const limit=speedLimit(trainCenter(v),v.direction)
 const requested=auto?min(input.boost?112:78,sqrt(2*18*v.remaining)):drive?(input.boost?102:58)*abs(f):0
 const target=reverse?0:min(requested,limit),speed=abs(v.speed)
 const next=max(speed-26*dt,min(target,speed+16*dt))
 let travel=dt*(speed+next)*.5
 v.speed=next*v.direction;v.arrived=false
 if(auto){
  if(travel>=v.remaining-.02){
   travel=v.remaining;stopTrain(v);v.arrived=true
  }else v.remaining-=travel
 }
 if(travel||reverse)placeTrain(v,v.distance+v.direction*travel)
}
export function railArea(v){
 const d=trainCenter(v),station=stationAt(d,47),tunnel=tunnelAt(d,17)
 if(station)return station.name
 if(tunnel)return tunnel.name
 const {x,z}=v
 if(x<910&&z<660)return 'Nova City'
 if(z<0&&x<1900)return 'Plover Bridge'
 if(abs(x-1973)<30&&z<550)return 'Starfall Bridge'
 if(abs(z-605)<41&&x>1090&&x<1930)return 'Lagoon Bridge'
 if(abs(x-931)<100&&z>670&&z<2170)return z<1470?'Sunbird Bridge':'Southhaven Bridge'
 if(abs(z-575)<35&&x>2000&&x<3025)return 'Dragon Bridge'
 if(z>1900&&x<1750)return 'Southhaven Line'
 if(x>2500)return 'Dragon Coast'
 return 'Island Express'
}
export const tunnelView=v=>!!tunnelAt(trainCenter(v)-5*v.direction,42)
export const cabActive=v=>v.cab||tunnelView(v)
export function trainCamera(v,portrait=0){
 const d=trainCenter(v),dir=v.direction||1,cab=cabActive(v)
 if(cab){
  const eye=rail(d+dir*23.64),aim=rail(d+dir*40)
  eye.y+=2.92;aim.y+=2.11
  return {eye,aim}
 }
 const a=d-dir*(38+portrait*5),eye=rail(a),aim=rail(d-dir*6)
 // Step out over the water for a three-quarter view. Draw back gently
 // into the street envelope on the approaches to Nova.
 const away=max(0,min(1,(eye.x-838)/161))
 // Centre up between cable towers before passing beneath their stays.
 let room=1
 for(const span of spans)for(const p of span){
  const u=max(0,min(1,(abs(d-dir*25-p.distance)-25)/64))
  room=min(room,u*u*(3-2*u))
 }
 const offset=dir*(5.95+away*4.95)*(1-portrait*.36)*room
 eye.x+=cos(eye.yaw)*offset;eye.z-=sin(eye.yaw)*offset
 eye.y+=10.7+away*2.56+portrait*2.7;aim.y+=2.99
 return {eye,aim}
}

// Distances in the timetable follow the actual direction of travel.
export function trip(v,p){
 const d=trainCenter(v),length=delta(p.distance,d),direction=length<0?-1:1
 const underground=tunnels.some(t=>tunnelAt(d)===t||wrap(direction>0?t.start-d:d-t.end)<abs(length))
 return {distance:abs(length),underground}
}
