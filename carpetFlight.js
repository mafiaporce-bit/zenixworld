import {ground,edge} from './geography.js'
import {skyFloor} from './skylands.js'
const {max,min,sin,cos,hypot,exp,abs,sign}=Math
const unit=x=>max(-1,min(1,x))
const bound=x=>max(-edge,min(edge,x))
// Stick and screen drag are continuous deflections. The fabric leans into
// the curve before the full turn rate develops. Flight uses 60 Hz substeps.
export function stepCarpet(s,dt,{r,f,up,turn,boost},conflict,bump,ceiling,tell){
 const side=unit(r-turn),lift=unit(f+up),pressure=min(1,hypot(side,lift))
 const ease=k=>1-exp(-k*dt)
 const floor=max(ground(s.x,s.z),skyFloor(s.x,s.z,s.y-.67))
 const clearance=s.y-floor
 const height=1.37
 const pitch=lift>0?.86*lift*min(1,(ceiling-s.y)/10):.97*lift*max(0,min(1,(clearance-height)/(6+s.glide*.12)))
 s.pitch+=(pitch-s.pitch)*ease(abs(lift)>.02?5.9:8)
 s.bank+=(-side*.64-s.bank)*ease(6.6)
 s.yaw+=(s.bank*1.13-side*.69)*dt*(1-.22*min(1,s.glide/134))
 const easingBack=s.recoil>0
 const speed=easingBack?0:boost?134:s.cruise?41:pressure*19
 const target=speed*(1-.23*sin(s.pitch))
 s.glide+=(target-s.glide)*ease(!speed?8.4:boost?2.35:3.2)
 if(s.glide<.005)s.glide=0
 // Back out a few metres on a square impact. Keep pitch and steering live
 // so the rider can climb past an overhang, even with the stick held up.
 const along=easingBack?-14*min(1,s.recoil*5):s.glide*cos(s.pitch)
 if(easingBack)s.recoil=max(0,s.recoil-dt)
 const dx=-sin(s.yaw)*along*dt,dz=-cos(s.yaw)*along*dt
 const ox=s.x,oz=s.z,oy=s.y
 // Use only summits below us so a suspended island never pulls the rug up.
 const low=.83,high=1.49,radius=1.46
 const solid=(x,y,z)=>conflict(x,z,y-low,y+high,radius,false)
 let y=min(ceiling,max(floor+height,oy+sin(s.pitch)*(easingBack?pressure*14:s.glide)*dt))
 const under=solid(ox,y,oz)
 if(under&&y!==oy){
  const down=y<oy
  bump(under,abs(s.glide*sin(s.pitch)),0,0,down?1:-1,radius)
  if(!down&&under==='cliff'&&!easingBack&&lift>.12){
   s.recoil=.51;s.glide=0;s.cruise=false
   if(s.note!=='Turn left or right to fly clear'||s.until<=s.t)tell('Turn left or right to fly clear')
  }
  y=oy;s.pitch*=.35
 }
 s.y=y
 const travel=(x,z)=>{
  const n=max(ground(x,z),skyFloor(x,z,s.y-low))
  const rise=max(0,n+height-s.y)
  if(rise>max(.66,1.18*hypot(dx,dz)))return 'cliff'
  const hit=solid(x,s.y+rise,z)
  if(hit)return hit
  s.x=x;s.z=z;s.y+=rise
 }
 const x=bound(ox+dx),z=bound(oz+dz)
 if(dx||dz){
  const hit=travel(x,z)
  if(hit){
   // Slide along walls. A head-on collision takes the throttle off, while
   // leaving the stick free to climb or turn away from the cliff.
   if(dx)travel(x,oz)
   if(dz)travel(s.x,z)
   const nx=s.x===ox?-sign(dx):0,nz=s.z===oz?-sign(dz):0
   const normal=hypot(nx,nz)||1
   bump(hit,along,nx/normal,nz/normal,0,radius)
   if(hypot(s.x-ox,s.z-oz)<.23*hypot(dx,dz)){
    if(!easingBack){
     if(s.cruise||s.until<=s.t)tell('Turn left or right to fly clear')
     s.recoil=.48;s.glide=0;s.cruise=false
    }
   }
  }
 }
 s.vx=(s.x-ox)/dt;s.vz=(s.z-oz)/dt;s.vy=(s.y-oy)/dt
 s.speed=hypot(s.vx,s.vy,s.vz)
 if(s.y<=floor+height+.01&&s.pitch<0||s.y===ceiling&&s.pitch>0)s.pitch*=exp(-dt*14)
}
