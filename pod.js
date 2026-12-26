// Shore garden footprints, whale surfacing schedules and tap positions are
// shared by simulation, 3D geometry and the reduced detail display.
import {sea,coast,eastShore,shoreStructures} from './geography.js'
import {waterline} from './spectrum.js'
const {sin,cos,PI,hypot,min,max,abs}=Math,tau=PI*2
export const gardens=[
 [eastShore(255)+48,255,50],[1910,785,46],[1306,226,50],[1379,361,45]
]
const smooth=(a,b,v)=>{v=min(1,max(0,(v-a)/(b-a)));return v*v*(3-2*v)}
export function reefFloor(x,z){
 let height=-64
 for(const [a,b,r] of gardens){
  const d=hypot(x-a,z-b)/r
  if(d<1.64){
   const rise=1-smooth(.87,1.64,d)
   const ripples=sin(.31*x+.12*z)*.47+sin(.23*z)*cos(.21*x)*.89
   height=max(height,-64+rise*(44.8+ripples+1.11*sin(.14*x+.27*z)))
  }
 }
 return height
}
export function breachPath(t){
 const a=tau*(t-6.36)/24
 return [1302.7+14.4*sin(a),208-14*cos(a),Math.atan2(-14.4*cos(a),-14*sin(a))]
}
const wrap=(x,ref,span)=>x+Math.round((ref-x)/span)*span
export function whales(s){
 const {x,y,z,mode,t}=s,under=s.underwater
 if(!under&&y>=195)return []
 const hull=mode==='boat'?s.vehicle.radius:mode==='sub'?3.2:mode==='dolphin'||mode==='zenji'&&s.swimming?1.2:0
 const out=[],observer={position:{x,z}}
 function add(id,px,pz,turn,h,tilt=0,roll=0,blow=0,size=16.7){
  if((mode==='whale'&&id===s.vehicle?.id)||hypot(x-px,z-pz)>222||coast(px,pz)>-12||
    shoreStructures.some(o=>abs(px-o.x)<o.w*.5+11&&abs(pz-o.z)<o.d*.5+11))return
  if(hull&&y>sea-4){
   const f=1-smooth(hull+7,hull+21,hypot(px-x,pz-z))
   h+=min(0,sea-10-h)*f;tilt*=1-f
   if(f>.12)blow=0
  }
  if(!under&&h+2.65+abs(sin(tilt))*6<sea)return
  const floor=reefFloor(px,pz)
  if(h<floor+2.9)return
  out.push({id,x:px,y:h,z:pz,yaw:turn,name:'Whale',pitch:tilt,roll,blow,size})
 }
 // A local pair stays in the harbour and the shallow sanctuary. They
 // swim broadside past the launch route. Breaths are offset, so a dorsal
 // ridge is always visible from the boat while the other whale dives.
 function escort(id,cx,cz,rx,rz,rate,shift,size){
  const a=t*rate+shift,u=(t+shift*5.11)%18
  const px=cx+rx*sin(a),pz=cz-rz*cos(a)
  const turn=Math.atan2(-rx*cos(a),-rz*sin(a))
  const swell=waterline(px,pz,t%12000,observer)
  const dip=smooth(9.1,11.5,u)*(1-smooth(14.6,17.8,u))
  const tilt=.035*cos(a*3)-.25*smooth(8.5,10.2,u)*(1-smooth(10.2,12.7,u))+.24*smooth(14.2,15.9,u)*(1-smooth(15.9,17.9,u))
  add(id,px,pz,turn,sea-.57+.17*sin(2.8*a)+swell*.66-6.8*dip,tilt,.052*sin(a*2.15),u-.24,size)
 }
 escort('harbor',1382,367,22,15,.134,.66,16.7)
 escort('swell',1381,321,25,17,.135,2.24,14.6)
 escort('lagoon',1906,804,31,12,.131,.32,16.7)
 escort('palm',1235,265,14,26,.105,1.56,15.1)
 escort('blue',1300,242,20,14,.136,.12,16.7)
 // A humpback rolls into a travelling broadside breach.
 const u=(t+1.2)%24,[px,pz,turn]=breachPath(u)
 const surf=smooth(0,1.2,u)*(1-smooth(2.1,3.7,u))
 const leap=smooth(3.9,5.88,u)*(1-smooth(5.88,7.96,u))
 const arc=smooth(4.42,5.32,u)*(1-smooth(5.74,6.95,u))
 const glide=smooth(10.1,14.8,u)*(1-smooth(17.68,22.82,u))
 let h=sea-6.31+surf*5.79+leap*11.12+glide*5.27
 h+=waterline(px,pz,t%12000,observer)*max(surf,glide)
 const roll=.076*surf+1.015*arc+.09*sin(u*1.65)
 let tilt=.11*surf+1.17*smooth(3.38,4.94,u)*(1-smooth(5.34,6.64,u))
 tilt-=.5*smooth(6.25,7.08,u)*(1-smooth(7.08,9.2,u))
 tilt+=.28*smooth(11.3,13.4,u)*(1-smooth(13.4,16.3,u))
 tilt-=.79*smooth(17.1,19.3,u)*(1-smooth(19.3,22.2,u))
 add('breach',px,pz,turn,h,tilt,roll,u<4?u-1.03:u-14.42)
 // Independent travellers make the wider sea rideable as well.
 if(!out.length||under){
  const a=t*.104
  const px=wrap(1330+29*sin(a),x,197),pz=wrap(182-29*cos(a),z,206)
  add('traveller',px,pz,-PI/2-a,sea-.82+sin(a*3.81)*.65,.09*cos(a*3.81),.061*sin(a),t%15-.35)
 }
 if(under)for(let i=0;i<2;i++){
  const a=t*.125+i*2.8
  const px=wrap(1318+21*sin(a),x,111),pz=wrap(234+i*27-24*cos(a),z,105)
  const h=max(reefFloor(px,pz)+6.3,(i?-33:-18.6)+4.33*sin(a*2.3))
  add(i?'deep':'shoal',px,pz,-PI*.5-a,h,.21*cos(a*2.3),.112*sin(a*1.9+.38))
 }
 return out
}
