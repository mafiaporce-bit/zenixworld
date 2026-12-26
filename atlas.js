import {rail,loop,stations} from './rail.js'
import {skyStart,coastStart,skyIslands} from './skylands.js'
import {bridgeRoutes,bridgeStarts} from './bridges.js'
import {ports,islands,region,edge,mainCoast,islandCoast,riverZ} from './geography.js'
const {PI,cos,sin,hypot,max,min,round,abs}=Math, tau=2*PI
const side=1280, scale=side/(edge*2),at=x=>side*.5+x*scale
export const metric=m=>m>=1000?(m/1000).toFixed(1)+' km':round(m)+' m'
const $=id=>document.getElementById(id)
let chart
// Draw from the same angular contours used for the actual flight terrain.
function cartography(){
 if(chart)return chart
 chart=document.createElement('canvas');chart.width=chart.height=side
 const c=chart.getContext('2d')
 const sea=c.createRadialGradient(side*.4,side*.3,20,side*.5,side*.5,900)
 sea.addColorStop(0,'#154457');sea.addColorStop(1,'#06182c')
 c.fillStyle=sea;c.fillRect(0,0,side,side)
 c.lineWidth=1;c.strokeStyle='#88cbdf29'
 for(let i=0;i<=side;i+=80){
  c.beginPath();c.moveTo(0,i);c.lineTo(side,i);c.moveTo(i,0);c.lineTo(i,side);c.stroke()
 }
 for(const b of [null,...islands]){
  const path=(factor)=>{
   c.beginPath()
   for(let k=0;k<160;k++){
    const a=k*tau/160,u=cos(a),v=sin(a)
    const r=b?1+islandCoast(b,b.x+b.rx*u,b.z+b.rz*v)/b.r:
      mainCoast(.00001*u,.00001*v)/Math.pow(u**6+v**6,1/6)
    const x=at((b?.x||0)+r*(b?.rx||1)*factor*u),z=at((b?.z||0)+r*(b?.rz||1)*factor*v)
    if(k===0)c.moveTo(x,z);else c.lineTo(x,z)
   }
   c.closePath()
  }
  path(1)
  c.lineJoin='round'
  for(const [width,color] of [[12,'#0db9c215'],[6,'#32bfc32e'],[3,'#53eae84d'],[1,'#eddeb4']]){
   c.lineWidth=width;c.strokeStyle=color;c.stroke()
  }
  c.fillStyle='#8fb385';c.fill()
  if(b)for(const [u,color] of [[.84,'#598e73'],[.66,'#397760'],[.45,'#296150'],[.22,'#215244']]){
   if(b.h<105&&u<.6)break
   path(u);c.fillStyle=b.name==='Volcano Island'&&u<.67?(u<.25?'#ff8c40':u<.51?'#442f34':'#775045'):color;c.fill()
  }
  else{
   c.fillStyle='#466369';c.fillRect(at(-840),at(-840),1680*scale,1680*scale)
   c.strokeStyle='#aac6ba';c.lineWidth=1.5
   for(let x=-840;x<=840;x+=168){
    c.beginPath();c.moveTo(at(x),at(-840));c.lineTo(at(x),at(840))
    c.moveTo(at(-840),at(x));c.lineTo(at(840),at(x));c.stroke()
   }
  }
 }
 // Resolve the tidal inlet even at the full archipelago scale.
 c.beginPath();c.moveTo(at(921),at(riverZ(921)))
 for(let x=927;x<1191;x+=6)c.lineTo(at(x),at(riverZ(x)))
 c.lineCap='round';c.strokeStyle='#bdeed3';c.lineWidth=1.72;c.stroke()
 c.strokeStyle='#128897';c.lineWidth=1;c.stroke()
 c.lineCap='round';c.lineJoin='round'
 for(const b of skyIslands){
  c.fillStyle=b.grounded?'#a7cf81':'#90ece0'
  c.beginPath();c.ellipse(at(b.x),at(b.z),max(.35,b.rx*scale),max(.35,b.rz*scale),0,0,tau);c.fill()
 }
 for(const r of bridgeRoutes){
  c.beginPath();c.moveTo(at(r.x(r.start)),at(r.z(r.start)))
  c.lineTo(at(r.x(r.end)),at(r.z(r.end)))
  c.strokeStyle='#173b46';c.lineWidth=1.54;c.stroke()
  c.strokeStyle=r.spur?'#e1d4ac':'#ffce70';c.lineWidth=.87;c.stroke()
 }
 c.beginPath()
 for(let i=0;i<loop;i+=26){const p=rail(i);c.lineTo(at(p.x),at(p.z))}
 c.closePath();c.strokeStyle='#08262e';c.lineWidth=1.04;c.stroke()
 c.strokeStyle='#54fff1';c.lineWidth=.52;c.stroke()
 for(const p of stations){
  c.beginPath();c.arc(at(p.x),at(p.z),1.35,0,tau)
  c.fillStyle='#fff4cd';c.fill();c.lineWidth=.53;c.strokeStyle='#103747';c.stroke()
 }
 return chart
}
function craft(ctx,x,y,yaw,k){
 ctx.save();ctx.translate(x,y);ctx.rotate(-yaw);ctx.scale(k,k)
 ctx.strokeStyle='#061823';ctx.lineWidth=5;ctx.fillStyle='#68ffff'
 ctx.beginPath();ctx.moveTo(0,-22);ctx.lineTo(16,17);ctx.lineTo(0,11);ctx.lineTo(-16,17);ctx.closePath();ctx.stroke();ctx.fill()
 ctx.restore()
}
export function navigatorRadar(ctx,s){
 const size=36,angle=s.yaw+(s.mode==='zenji'?s.orbit:0)
 ctx.save();ctx.rotate(angle)
 ctx.fillStyle='#071e31';ctx.fillRect(-260,-260,520,520)
 ctx.drawImage(cartography(),-at(s.x)*360/size,-at(s.z)*360/size,side*360/size,side*360/size)
 ctx.strokeStyle='#dbffff4f';ctx.lineWidth=2
 for(const r of [83,164]){ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.stroke()}
 if(s.pin){
  const dx=s.pin.x-s.x,dz=s.pin.z-s.z,m=min(360/size*scale,145/max(1,hypot(dx,dz)))
  ctx.strokeStyle='#ffda80';ctx.lineWidth=4;ctx.setLineDash([6,7])
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(m*dx,m*dz);ctx.stroke()
  ctx.fillStyle='#ffda80';ctx.beginPath();ctx.arc(m*dx,m*dz,11,0,tau);ctx.fill()
 }
 ctx.restore()
 ctx.save();ctx.textAlign='center';ctx.fillStyle='#fff';ctx.font='bold 28px Telemetry'
 ctx.fillText('N',sin(angle)*145,9-cos(angle)*145);ctx.restore()
 craft(ctx,0,0,s.mode==='zenji'?(s.facing??s.yaw)-angle:0,1.3)
}
export function makeAtlas(game,close){
 const {s}=game,canvas=$('chart'),ctx=canvas.getContext('2d')
 let selected=ports[0],index=0,pointer=null
 const locations=ports.concat(bridgeStarts,[skyStart,coastStart])
 const shortcuts=locations.map((p,i)=>{
  const el=document.createElement('button')
  el.innerHTML='<span>'+(p.icon||['🌴','🏙️','🗼','🏔️','🏜️','🌳','🌊'][i-6]||'📍')+'</span><span>'+p.name+'</span>'
  el.onclick=()=>choose(i);$('destinations').append(el)
  return el
 })
 function choose(i){
  index=i;selected=locations[i];draw()
 }
 function draw(){
  ctx.drawImage(cartography(),0,0)
  ctx.save()
  ctx.fillStyle='#e3f6f6';ctx.font='bold 30px Grotesk, sans-serif';ctx.textAlign='center'
  ctx.lineJoin='round';ctx.lineWidth=9;ctx.strokeStyle='#061f28cb'
  for(const [title,x,z] of [['Nova',-1650,-1310],['Volcano',-8030,-3650],['Snowcrown',-3900,-14100],['Aurora',5820,-25170],['Dune Sea',21500,700],['Cloud Forest',-14230,-6200],['Dragon Island',7120,2220],['Crescent',-14020,13210],['Lotus',2550,25530],['Oasis',25830,12130],['Icefall',-25370,-25440]]){
    ctx.strokeText(title,at(x),at(z));ctx.fillText(title,at(x),at(z))
  }
  ctx.fillText('N',side-50,82)
  ctx.fillStyle='#e3f6f6';ctx.beginPath();ctx.moveTo(side-50,12);ctx.lineTo(side-63,47);ctx.lineTo(side-50,40);ctx.lineTo(side-37,47);ctx.fill()
  const x=at(selected.x),y=at(selected.z)
  ctx.lineWidth=4;ctx.strokeStyle='#ffe09b'
  ctx.setLineDash([10,11]);ctx.beginPath();ctx.moveTo(at(s.x),at(s.z));ctx.lineTo(x,y);ctx.stroke()
  ctx.setLineDash([]);ctx.beginPath();ctx.arc(x,y,28,0,tau);ctx.stroke()
  ctx.fillStyle='#ffcd59';ctx.beginPath();ctx.arc(x,y,10,0,tau);ctx.fill()
  ctx.restore()
  craft(ctx,at(s.x),at(s.z),s.yaw,1.55)
  $('chosen').textContent=selected.name
  $('separation').textContent=metric(hypot(s.x-selected.x,s.z-selected.z))
  for(let i=0;i<shortcuts.length;i++)shortcuts[i].setAttribute('aria-pressed',String(index===i))
 }
 function pick(x,z){
  const limit=n=>round(max(-edge+30,min(edge-30,n)))
  x=limit(x);z=limit(z)
  index=-1;selected={x,z,name:region(x,z)};draw()
 }
 function point(e){
  if(pointer!==e.pointerId)return
  const r=canvas.getBoundingClientRect()
  pick(((e.clientX-r.left)/r.width-.5)*edge*2,((e.clientY-r.top)/r.height-.5)*edge*2)
 }
 canvas.onpointerdown=e=>{
  if(e.button>0)return
  e.preventDefault();pointer=e.pointerId;canvas.setPointerCapture?.(pointer);point(e)
 }
 canvas.onpointermove=point
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{pointer=null}
 function travel(){if(selected===skyStart||selected===coastStart)game.flyCarpet(selected===skyStart?'sky':'coast');else if(bridgeStarts.includes(selected))game.driveBridge(selected);else game.jump(selected);close()}
 function pin(){s.pin={...selected};close()}
 function clear(){s.pin=null;close()}
 $('goto').onclick=travel;$('plot').onclick=pin;$('clearPin').onclick=clear;$('closeAtlas').onclick=close
 function key(k){
  if(['Escape','Space','KeyG','KeyP'].includes(k))close()
  else if(k==='Enter')travel()
  else if(k==='KeyC')pin()
  else if(/^Digit[1-9]$/.test(k))choose(+k.slice(-1)-1)
  else if(k==='Prev'||k==='Next')choose((index+(k==='Prev'?-1:1)+locations.length)%locations.length)
  else if(k.startsWith('Arrow'))pick(selected.x+(k==='ArrowLeft'?-250:k==='ArrowRight'?250:0),selected.z+(k==='ArrowUp'?-250:k==='ArrowDown'?250:0))
 }
 function open(){
  pointer=null
  $('clearPin').hidden=!s.pin
  if(s.pin){
   const i=locations.findIndex(p=>p.name===s.pin.name&&p.x===s.pin.x&&p.z===s.pin.z)
   if(i>=0)choose(i)
   else {selected=s.pin;index=-1;draw()}
  }
  else choose(hypot(s.x-ports[0].x,s.z-ports[0].z)<250?1:0)
 }
 return {open,key}
}
