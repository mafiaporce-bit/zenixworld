// Orthographic truck body with shaded extrusions. Measurements and pivots
// match trucks.js. Pitch 1 is the overhead crane view and 0 is the side.
const {PI,cos,sin,min,max,abs}=Math
const color=n=>'#'+n.toString(16).padStart(6,'0')
const ivory='#fff5df',black='#142432',grey='#637184',silver='#bdcbd3',amber='#ffbf36',red='#dd4828'
function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function poly(c,col,...points){
 c.fillStyle=col;c.beginPath()
 points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
 c.closePath();c.fill()
}
function disc(c,x,y,rx,ry,col){
 c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*PI);c.fill()
}
export function cargoTruckLite(c,v,t,angle=0,pitch=1,crew){
 const q=sin(angle),w=cos(angle),h=Math.sqrt(max(0,1-pitch*pitch))
 const p=(x,y,z)=>[x*w-z*q,(x*q+z*w)*pitch-y*h]
 const box=(x,y,z,W,H,D,col)=>{
  const a=x-W/2,b=x+W/2,u=z-D/2,f=z+D/2,Y=y+H
  const X=q>=0?b:a,Z=w>=0?f:u
  const side=[p(X,y,u),p(X,Y,u),p(X,Y,f),p(X,y,f)]
  const end=[p(a,y,Z),p(b,y,Z),p(b,Y,Z),p(a,Y,Z)]
  poly(c,col,...side);poly(c,'#12203338',...side)
  poly(c,col,...end);poly(c,'#07172759',...end)
  poly(c,col,p(a,Y,u),p(b,Y,u),p(b,Y,f),p(a,Y,f))
 }
 const paint=color(v.paint),accent=color(v.accent)
 const live=!v.stock.length&&!v.loading,age=t-v.cycle
 const tip=live&&v.job==='dump'&&age>0&&age<4.9?min(1,age/2.04,(4.9-age)/2.04):0
 const recycle=live&&v.job==='garbage'&&age>0&&age<4.15?min(1,age/1.45,(4.15-age)/1.72):0
 c.save()
 c.save();c.scale(1,max(.16,pitch));c.rotate(angle)
 disc(c,0,.29,2.3,5.64,'#0d131c5b')
 c.restore()
 box(0,.42,0,2.32,.78,9.8,black)
 for(const z of [-3.34,2.25,3.63])for(const s of [-1,1]){
  const [x,y]=p(1.18*s,.57,z)
  disc(c,x,y,.42+.15*abs(q),.58,black)
  if(q*s>0){
   disc(c,x,y,.32*abs(q),.32,silver)
   disc(c,x,y,.18*abs(q),.18,grey)
  }
 }
 function cab(){
  box(0,1.16,-3.62,2.67,1,2.78,paint)
  box(0,2.16,-3.62,2.64,1.2,2.68,'#215172')
  if(crew){
   // Fit between the cab pillars, on the nearer face of the glass.
   const end=abs(w)>=abs(q),s=end?Math.sign(w):Math.sign(q)
   const [x,y]=end?p(0,2.76,-3.62+s*1.34):p(1.32*s,2.76,-3.62)
   c.save();c.translate(x,y)
   c.transform(1,pitch*(end?q/w:-w/q),0,1,0,0)
   crew(0,0,1.99*max(abs(w),abs(q)),1.1*h,w<=0)
   c.restore()
  }
  box(0,3.36,-3.54,2.62,.44,2.47,paint)
  box(0,3.8,-3.41,1.93,.11,1.35,accent)
  for(const k of [-1,1]){
   box(.843*k,3.83,-3.03,.26,.22,.28,t-v.cycle<2.1&&sin(14*age)>0?ivory:amber)
   box(1.4*k,2.5,-4.56,.22,.5,.31,black)
  }
 }
 function bed(){
  box(0,1.2,1.37,2.97,.32,7.23,paint)
  for(let j=-4;j<=4;j++)box(j*.296,1.52,1.37,.281,.01,7.09,j%2?'#d29754':'#be8343')
  if(v.stock.length){
   const k=color(v.stock[0])
   box(0,1.53,1.37,2.69,2.71,6.59,k)
   for(let i=-5;i<=5;i++)box(i*.219,4.24,1.37,.045,.015,6.41,'#1022355d')
  }else if(v.kind==='dump'&&live){
   const high=tip*4.23
   const side=x=>[p(x,1.56,4.7),p(x,1.56+high,-1.84+1.42*tip),p(x,3.37+high,-1.84+2.34*tip),p(x,3.37,4.85+.68*tip)]
   const near=side(q>=0?1.42:-1.42),far=side(q>=0?-1.42:1.42)
   poly(c,paint,...far)
   poly(c,tip||v.gravel===false?grey:'#987055',near[2],far[2],far[3],near[3])
   poly(c,paint,...near)
   poly(c,amber,near[0],near[3],far[3],far[0])
   if(!tip&&v.gravel!==false)for(let i=0;i<35;i++){
    const [x,y]=p(.944*sin(i*13),3.39+.14*cos(i),-1.43+i*.17)
    disc(c,x,y,.298,.187,i%2?'#ddae74':'#b08a56')
   }
  }else if(v.kind==='garbage'&&live){
   box(0,1.52,.68,2.79,2.45,5.11,ivory)
   box(0,1.67,.68,2.82,.58,5.13,paint)
   box(0,3.965,.69,2.13,.08,4.57,accent)
   box(0,1.58,4,2.58,1.45,1.74,black)
   for(const s of [-1,1])box(s*1.23,1.58,3.98,.37,2.01,1.94,paint)
   box(0,1+recycle*1.45,4.83,.97,.82,.64,'#35aef2')
  }
  for(const s of [-1,1])box(s,1,5.05,.51,.181,.138,red)
 }
 if(w>=0){cab();bed()}else{bed();cab()}
 c.restore()
}
export function truckStopLite(c,stop,t){
 c.save();disc(c,0,0,2.8,.58,'#0f1a2a70')
 if(stop.kind==='dump'){
  for(let i=0;i<68;i++){
   const x=2.23*sin(i*181),y=-abs(cos(4*i))*(1.7-.66*abs(x))
   disc(c,x,y,.32,.23,i%2?'#b78454':'#dfaf76')
  }
 }else for(let i=0;i<3;i++){
  const x=-2+i*1.36
  rect(c,x,-1.42,1.18,1.32,['#008468','#1883bd','#e6a737'][i])
  rect(c,x-.04,-1.59,1.26,.18,black)
  rect(c,x+.32,-1.19,.61,.49,ivory)
  for(const u of [.14,1])disc(c,x+u,-.12,.137,.137,black)
 }
 c.restore()
}
