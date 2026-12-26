// Canvas flight fallback for graphics drivers without accelerated WebGL.
// The countdown, ignition, booster separation and orbit handoff are synced
// with the 3D launcher. Distances below use a 100-unit viewport height.
const {sin,cos,min,max,PI,sqrt,abs}=Math,TAU=PI*2
const clip=v=>max(0,min(v,1))
const ramp=(u,a,b)=>{const t=clip((u-a)/(b-a));return t*t*(3-2*t)}
function random(n){return ()=>((n=n*16807%2147483647)/2147483647)}
let steam,earth
function buildMaps(){
 const surface=n=>{const e=document.createElement('canvas');e.width=e.height=n;return e}
 steam=surface(160);earth=surface(1024)
 const a=steam.getContext('2d'),b=earth.getContext('2d'),r=random(17321)
 for(let i=0;i<125;i++){
  const u=r()*TAU,d=r()*49,x=80+cos(u)*d,y=80+sin(u)*d,z=13+18*r()
  const f=a.createRadialGradient(x,y,0,x,y,z)
  f.addColorStop(0,y<72?'#ffffff59':y<101?'#d8dae045':'#9d9da33f')
  f.addColorStop(1,'#93979700');a.fillStyle=f;a.fillRect(x-z,y-z,z*2,z*2)
 }
 // A high-altitude view of the coast, bright cumulus bands, atmospheric rim.
 const g=b.createRadialGradient(512,512,0,512,512,512)
 for(const [x,c] of [[0,'#081836'],[.72,'#0a4072'],[.93,'#136bad'],[.989,'#45cdff'],[1,'#e9fbff']])g.addColorStop(x,c)
 b.beginPath();b.arc(512,512,512,0,TAU);b.fillStyle=g;b.fill();b.clip()
 for(let i=0;i<935;i++){
  const x=r()*1024,y=r()*518
  if(sin(x*.021)+cos(y*.048)+sin(.017*(y+x))<1.1)continue
  b.fillStyle='#7d96552f'
  b.beginPath();b.ellipse(x,y,15+r()*51,5+r()*12,.4*cos(.033*y),0,TAU);b.fill()
 }
 for(let i=0;i<1600;i++){
  const x=r()*1024,y=r()*640,l=19+r()*66
  if(sin(x*.018+y*.032)+cos(y*.052-x*.004)<r()*.92)continue
  b.save();b.translate(x,y);b.rotate(.13+.54*sin(x*.012+y*.003))
  b.globalAlpha=.22+r()*.52;b.drawImage(steam,-l/2,-l*.19,l,l*.38);b.restore()
 }
}
export function launchLite(c,W,H,s,crew){
 if(!steam)buildMaps()
 const u=s.mode==='rocket'?s.launch:0,t=s.t||0,power=ramp(u,2.26,3.09)
 const climb=max(0,u-3),rise=3.5*climb*climb+.49*climb**3
 const high=ramp(u,5,13),vacuum=ramp(u,8.4,14.91),alt=!!s.orbit
 const a=H*.01,b=W/a/2,r=random(116)
 const night='#132840',steel='#576b7a',silver='#a5b6c0',red='#ec4f24',gold='#efb53c'
 c.save();c.translate(W*.5,0);c.scale(a,a)
 function rect(x,y,w,h,k){c.fillStyle=k;c.fillRect(x,y,w,h)}
 function line(x,y,X,Y,w,k){c.strokeStyle=k;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
 function oval(x,y,w,h,k){c.fillStyle=k;c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill()}
 function grad(x,y,X,Y,...colors){
  const g=c.createLinearGradient(x,y,X,Y)
  colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));return g
 }
 function glow(x,y,r,k){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,k);g.addColorStop(1,'#ff922000');rect(x-r,y-r,r*2,r*2,g)
 }
 const hull=(x,y,w,h)=>rect(x-w/2,y,w,h,grad(x-w/2,y,x+w/2,y,'#9fadb7','#f9fdfb','#edf2f4','#b6c3ce','#657784'))
 rect(-b,0,b*2,100,grad(0,0,0,91,'#2474ac','#71bee4','#ffe3bc'))
 c.globalAlpha=high;rect(-b,0,2*b,100,grad(0,0,0,92,'#010416','#04132f','#185585'))
 c.globalAlpha=vacuum;rect(-b,0,2*b,100,'#02071a')
 for(let i=0;i<320;i++){
  c.globalAlpha=high*(.23+r()*.77)
  const z=.09+r()*.19
  rect(-b+2*b*r(),(100*r()+u*1.4)%100,z,z,'#d4f5ff')
 }
 c.globalAlpha=1
 if(high>.015){
  const radius=166-high*86,top=(alt?9:54)+ramp(u,11.7,19)*11
  c.globalAlpha=high;c.save();c.translate(0,top+radius)
  c.rotate(.036*u);const k=radius
  c.drawImage(earth,-k,-k,k*2,k*2);c.restore()
 }
 const y=81+rise
 if(y<144){
  const horizon=65+rise*.47
  c.globalAlpha=1
  for(let j=0;j<2;j++){
   c.beginPath();c.moveTo(-b,horizon+1)
   for(let x=-b;x<=b+1;x++)c.lineTo(x,horizon-(j?3:5)-.83*sin(x*.26)-1.8*cos(x*.12+j)-1.2*sin(x*.14))
   c.lineTo(b+1,horizon+1);c.fillStyle=j?'#60949f':'#a6bec5';c.fill()
  }
  rect(-b,horizon,b*2,60,grad(0,horizon,0,horizon+17,'#73b4c1','#1397aa','#075d7b'))
  for(let i=0;i<130;i++)rect((r()*2-1)*b,horizon+r()*27,1+r()*6,.107,'#ebf7f97d')
  oval(0,y+15,b*.91,22,'#769258')
  rect(-b*.83,y-5,b*1.66,45,'#64747c')
  for(let i=-7;i<=7;i++)line(i*b*.047,y-5,i*b*.109,y+23,.094,'#b4c1c4')
  for(let i=1;i<=4;i++)rect(-b*.82,y-6+i*i*2,b*1.64,.15,silver)
  oval(0,y+3,34,4.3,gold);oval(0,y+3,33.5,3.9,'#334754')
  for(let j=0;j<3;j++){
   const x=16+j*6.32;oval(x,y-11,2.61,1.22,'#d8e7ea');hull(x,y-11,5.22,10)
   rect(x-2.66,y-5,5.27,.54,night)
  }
 }
 for(let i=0;i<28;i++){
  const y=(110*r()+rise*.34)%133-16
  c.globalAlpha=(1-high)*(.21+.76*r())*(1-ramp(y-rise*.82,29,47));c.drawImage(steam,(r()-.5)*b*2-20,y,51*r()+26,6+12*r())
 }
 c.globalAlpha=1
 if(y<159){
  rect(-14,y-3.61,28,5.6,night)
  rect(-14,y-3.77,28,.6,gold)
  for(let j=0;j<9;j++){
   const z=y-j*7-6
   line(-16,z,-10,z+7,.31,silver);line(-10,z,-16,z+7,.31,silver)
   rect(-17,z,8,.7,steel);rect(-17,z-.15,8,.22,gold)
   if(j%3===2)rect(-9,z,7-6*ramp(u,.5,2.4),1.16,steel)
  }
  for(const x of [-16.3,-10.19])rect(x,y-62,.62,62,night)
  rect(-16.44,y-63,6.72,1.52,red)
  rect(-13.64,y-69,.21,7,silver);glow(-13.54,y-69,1.6,'#ff6335')
 }
 if(s.mode==='rocket'&&u>1&&u<9){
  for(let i=0;i<70;i++){
   const p=(t*.39+i*.618)%1,side=i%2?-1:1,d=10+p*27
   c.globalAlpha=ramp(u,1+p*2,3.21+p)*(1-ramp(u,6,9))*(1-p*.63)
   const h=81+rise-side*cos(i*21)*p*10
   if(c.globalAlpha>.004)c.drawImage(steam,side*(5+p*47)-d/2,h-d/2,d,d*.85)
  }
  c.globalAlpha=1
 }
 c.save()
 const k=(1-.22*ramp(u,5,11))*(alt?1.14:1),Y=79-3*high
 if(alt){c.translate(-min(21,b*.37),9);c.rotate(-.14)}
 c.translate(0,Y);c.scale(k,k)
 function bell(x,y,size,p){
  c.save();c.translate(x,y);c.scale(size,size)
  rect(-.5,-2.3,1,2,night);rect(-.83,-1,1.66,1.22,night)
  if(p>0){
   const h=(21+sin(49*t))*p
   c.globalCompositeOperation='lighter'
   glow(0,2,9*p,'#ff973f6f')
   oval(0,h*.46,1.52*p,h*.56,grad(0,0,0,h,'#ffffe4','#ffc348ac','#ff4d0400'))
   oval(0,h*.21,.95*p,h*.23,grad(0,0,0,h*.43,'#ffffff','#fffde4','#ff990400'))
  }
  c.restore()
 }
 for(const h of [-1,1]){
  const split=max(0,u-10.2),x=h*(4.63+split*7.7)
  c.save();c.translate(x,split*split*14.2);c.rotate(h*split*.114)
  bell(0,0,1.21,power*(1-ramp(u,9.74,10.41)))
  hull(0,-34,3.25,33.21)
  for(let j=0;j<10;j++)rect(-1.64,-30+j*3.09,3.28,j%3?.11:.49,j%3?steel:night)
  c.fillStyle='#f4f5ec';c.beginPath();c.moveTo(-1.62,-34);c.quadraticCurveTo(-1.6,-37.5,0,-40.4);c.quadraticCurveTo(1.61,-37.5,1.62,-34);c.fill()
  rect(-1.65,-34,3.3,1.04,red);c.restore()
 }
 hull(0,-56,5.73,54)
 for(let j=0;j<8;j++)rect(-2.9,-51+j*6.33,5.8,.11,steel)
 rect(-2.86,-39,5.72,3.59,night);rect(-2.86,-7,5.72,4.84,night)
 rect(-2.94,-55,5.85,1.38,night)
 c.beginPath();c.moveTo(-2.89,-55);c.quadraticCurveTo(-3.27,-61,0,-64.7);c.quadraticCurveTo(3.16,-61,2.88,-55)
 c.fillStyle=grad(-3,-61,3,-61,'#d3dfe5','#ffffff','#52626e');c.fill()
 if(crew)crew(0,-58.24,4.41,3.08)
 else for(let i=-1;i<=1;i++)rect(i*1.78-.52,-60,1.03,1.43,night)
 rect(-.91,-52,1.82,.86,red)
 c.save();c.rotate(PI*.5);c.fillStyle=night;c.font='bold italic 2.52px sans-serif';c.fillText('ZENIX',-50.04,.85,9.2);c.restore()
 for(let h of [-1,0,1])bell(1.71*h,0,h?1:1.14,power)
 c.restore();c.restore()
}
