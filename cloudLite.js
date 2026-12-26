// The same cliff sections as the flight model, projected into the coastal
// renderer's depth surface. A summit can cross the horizon, shade a shore
// or leave room below for the rider to fly through.
import {jungleLayout} from './groveLayout.js'
import {registerSkyTrees} from './field.js'
import {skyIslands,skyBands,skyPoint,skyProfile} from './skylands.js'
import {carpetCanvas} from './carpetArt.js'
const {min,max,cos,sin,PI,abs,ceil,floor,hypot,sqrt}=Math
const sat=x=>min(1,max(0,x)),mix=(a,b,f)=>a+(b-a)*f,turn=2*PI
const rocks=new WeakMap()
const coin=n=>{const v=sin(n*56.76)*1361.2134;return v-floor(v)}
const groves=new WeakMap()
export function prepareCanopy(){
 if(groves.has(skyIslands[0]))return
 const forest=jungleLayout()
 registerSkyTrees(forest)
 for(const {b,list} of forest){
  const m=[]
  for(const p of list){
   if(p.key==='kapok'||p.key==='raintree'||p.key==='palm'||p.key==='shrub'){
    const palm=p.key==='palm',shrub=p.key==='shrub'
    m.push({x:p.x+(palm?3.7*p.u*p.sx:0),y:p.y+(palm?10.7:shrub?1.9:8.4)*p.sy,z:p.z+(palm?3.7*p.v*p.sx:0),
     size:p.sx*(shrub?3.3:palm?3.9:6.1),shade:p.green*(shrub?.78:1.10)})
   }
  }
  groves.set(b,m)
 }
}
function model(b,lod){
 if(!rocks.has(b))rocks.set(b,[])
 const levels=rocks.get(b)
 if(levels[lod])return levels[lod]
 const stride=[1,2,4,7][lod],n=b.sides
 const verts=[],faces=[],sprays=[],vines=[],baked=skyProfile(b).bake
 const rings=[...skyBands.keys()].filter(j=>j%stride===0||j===3||skyBands[j]===.86||j===skyBands.length-1)
 const sides=min(n,max(9,Math.round(n/stride)))
 const points=[]
 for(const j of rings)for(let i=0;i<sides;i++)points.push(skyPoint(b,turn*i/sides,skyBands[j]))
 for(const j of rings){
  for(let a=0;a<sides;a++){
   const k=verts.length,i=a*n/sides,v=skyBands[j]
   const {x,y,z}=points[k]
   const lo=points[k-sides]||points[k],hi=points[k+sides]||points[k]
   const l=points[a===0?k+sides-1:k-1],r=points[a===sides-1?k-sides+1:k+1]
   const dx=r.x-l.x,dy=r.y-l.y,dz=r.z-l.z
   const ux=hi.x-lo.x,uy=hi.y-lo.y,uz=hi.z-lo.z
   const nx=uy*dz-uz*dy,ny=uz*dx-ux*dz,nz=ux*dy-uy*dx
   const d=max(.00001,hypot(nx,ny,nz))
   const breakage=sin(i*4.73+b.seed*.17+.41*sin(v*16))+sin(i*2.41+b.seed)*.61
   const dose=baked[j*n+floor(i)]
   const light=sat(.34+.30*(nx*.7+ny*.71-nz*.24)/d+.088*breakage+.04*sin(6.7*i+j*.69)+.31*(dose&15)/15-.23*(1-(dose>>4)/15))
   const fissure=sat(-breakage*.7+.18*cos(j*.82))*.8
   const crag=max(.23,1-fissure)
   const foliage=max(sat((v-.8)*18+sin(i*5.1)*.35),v>.19?sat(ny/d*1.6-.6)*.9:0)
   const sand=b.grounded?sat((.12-v)*25):0
   const f=crag*(.34+light*.88)
   const red=mix(mix(195*f+19,25+light*93,foliage),246,sand)
   const green=mix(mix(157*f+35,64+light*112,foliage),222,sand)
   const blue=mix(mix(109*f+43,45+light*21,foliage),162,sand)
   verts.push({x,y,z,red,green,blue,d:0,k:0,X:0,Y:0,raw:0,ey:0,step:0,sy:0})
   if(j===0)continue
   const p=verts.length-1,q=a===sides-1?p-sides+1:p+1
   faces.push(p-sides,p,q-sides,p,q,q-sides)
  }
 }
 // Crown clusters and vines are seeded independently of mesh resolution.
 const placed=groves.get(b)
 if(placed){for(let i=0;i<placed.length;i+=lod===0?1:lod===1?2:5)sprays.push(placed[i])}
 else for(let i=0;i<min(290,b.span*3.1);i+=lod+1){
  const k=b.seed+i*4.684,v=.841+.15*coin(11*k)
  const p=skyPoint(b,k,v)
  p.size=min(b.span*.18,6.4)*(.67+coin(3*k)*1.3)
  p.shade=.64+.38*coin(k*4)
  p.y+=p.size*.23
  sprays.push(p)
 }
 for(let i=0;i<min(76,b.span*.81);i+=lod+1){
  const a=i*2.44+b.seed,p=skyPoint(b,a,.84)
  vines.push({...p,len:min(b.span*.88,64)*(.15+coin(i+12.52*b.seed)),seed:a})
 }
 const fall=b.fall==null?null:skyPoint(b,b.fall,.86)
 return levels[lod]={verts,faces,sprays,vines,fall}
}
// Incremental screen-space edge functions. Surface colour is interpolated
// independently of depth to maintain soft light even on a distant LOD.
function triangle(img,depth,w,h,p,q,r,haze,day,grain){
 const l=max(0,ceil(min(p.X,q.X,r.X))),right=min(w-1,floor(max(p.X,q.X,r.X)))
 const top=max(0,ceil(min(p.Y,q.Y,r.Y))),bot=min(h-1,floor(max(p.Y,q.Y,r.Y)))
 if(l>right||top>bot)return
 const x=q.X-p.X,y=q.Y-p.Y,u=r.X-p.X,v=r.Y-p.Y,area=x*v-y*u
 if(area>-.00001)return
 const a=v/area,b=-u/area,c=-y/area,d=x/area
 const fa=day?1:.43,fb=day?1:.53,fc=day?1:.72
 const mr=day?179:72,mg=day?211:57,mb=day?211:126
 const dq=q.k-p.k,dr=r.k-p.k
 const qr=q.red-p.red,qg=q.green-p.green,qb=q.blue-p.blue
 const rr=r.red-p.red,rg=r.green-p.green,rb=r.blue-p.blue
 for(let j=top;j<=bot;j++){
  let A=a*(l-p.X)+b*(j-p.Y),B=c*(l-p.X)+d*(j-p.Y)
  for(let i=l,id=j*w+i;i<=right;i++,A+=a,B+=c,id++){
   if(A<-.0001||B<-.0001||A+B>1.0001)continue
   const dt=1/(p.k+A*dq+B*dr)
   if(dt>depth[id]||dt<.4)continue
   depth[id]=dt
   const n=4*id,x=(p.raw+dt*(i-w*.5)*p.step),y=dt*(j-p.ey)*p.sy
   const crag=grain(x*1.71+y*.087,y*.28),dust=grain(x*3.19,y*3.33)
   const br=(1+.32*crag+.2*dust+.17*grain(x*.27,y*.49))*(1-haze)
   img[n]=(p.red+A*qr+B*rr)*fa*br+mr*haze
   img[n+1]=(p.green+A*qg+B*rg)*fb*br+mg*haze
   img[n+2]=(p.blue+A*qb+B*rb)*fc*br+mb*haze
   img[n+3]=255
  }
 }
}
function leafTuft(buf,depth,w,h,px,py,dist,span,green,haze,day,grain){
 const rx=min(span,84),ry=rx*.69
 const t=max(0,ceil(py-ry)),b=min(h-1,floor(py+ry)),l=max(0,ceil(px-rx)),r=min(w-1,floor(px+rx))
 for(let j=t;j<=b;j++)for(let i=l,id=j*w+l;i<=r;i++,id++){
  const xx=(i-px)/rx,yy=(j-py)/ry,g=grain(xx*14+px*.1,yy*16)
  if(xx*xx+yy*yy>1+g*.53||depth[id]<dist)continue
  const code=id*4,lum=(.47+.23*xx-.37*yy+g*.45+grain(xx*6,yy*6)*.35)*green
  const tint=(day?1:.48)*(1-haze)
  buf[code]=(14+lum*99)*tint+(day?180:59)*haze
  buf[code+1]=(55+lum*98)*tint+(day?214:61)*haze
  buf[code+2]=(42+lum*28)*tint+(day?206:125)*haze
  buf[code+3]=255
  depth[id]=dist
 }
}
function waterVeil(buf,depth,w,h,x0,y0,d,fx,fy,b,t,day,grain){
 const len=min(315,b.top+4),height=len*fy/d
 const width=b.span*.104*fx/d
 const lower=min(h,ceil(y0+height)),alpha=sat((2150-d)/1200)
 const ray=cos(b.fall),rise=fy/d
 for(let y=max(0,floor(y0));y<lower;y++){
  const v=(y-y0)/height,fade=(b.grounded?1-v*.32:1-v*v)
  const center=x0+width*(.38*ray*sqrt(max(0,v))+.03*sin(v*15+t))
  const edge=width*(.71+v*.52+.27*sin(v*6.25))+.71
  const tick=20*t-(y-y0)/rise
  for(let i=max(0,floor(center-edge));i<min(w,ceil(center+edge));i++){
   const idx=y*w+i,dx=(i-center)/edge
   if(depth[idx]<d-5.5||abs(dx)>1)continue
   const streak=.36+grain(dx*14,tick*.11)*.23+grain(dx*37,tick*.58)*.25+.41*(1-abs(dx))
   const a=sat(streak*fade*alpha+.23*grain(dx*65,tick*.91)*fade*alpha)
   const n=4*idx,bg=buf[n+3]?1:0
   buf[n]=mix(bg?buf[n]:170,day?235:112,a);buf[n+1]=mix(bg?buf[n+1]:215,247,a)
   buf[n+2]=mix(bg?buf[n+2]:238,255,a);buf[n+3]=max(buf[n+3],a*256)
  }
 }
}
export function paintSkylands(frame,depth,w,h,X,Z,eye,A,B,fx,fy,y0,time,day,grain){
 const jobs=[]
 function cut(a,b){
  const f=(.35-a.d)/(b.d-a.d),q={...a}
  for(const attr of ['x','y','z','red','green','blue'])q[attr]=mix(a[attr],b[attr],f)
  q.d=.35;q.k=1/.35;q.X=w*.5+((q.x-X)*A-(q.z-Z)*B)*fx*q.k
  q.Y=y0+(eye-q.y)*fy*q.k
  return q
 }
 for(const b of skyIslands){
  const x=b.x-X,z=b.z-Z,d=-x*B-z*A,u=x*A-z*B
  const radius=max(b.rx,b.rz)*1.75
  if(d< -radius||d>2540+radius||abs(u)>radius+(d+radius)*w*.5/fx)continue
  const span=fx*b.span/max(1,d)
  if(span<1.85)continue
  const haze=sat(d/2600)
  if(d>radius&&b.fall==null&&(y0+(eye-b.top-14)*fy/(d+radius)>h||y0+(eye-b.bottom)*fy/(d+radius)<0))continue
  const size=model(b,span>84?0:span>22?1:span>8?2:3)
  jobs.push({b,size,d,haze:haze*(1.8-.8*haze),span})
 }
 jobs.sort((a,b)=>a.d-b.d)
 for(const {b,size,haze} of jobs){
  const {verts,faces}=size
  for(const p of verts){
   const x=p.x-X,z=p.z-Z
   p.d=-x*B-z*A;p.k=1/max(.27,p.d)
   p.X=w*.5+(x*A-z*B)*fx*p.k;p.Y=y0+(eye-p.y)*fy*p.k
   p.raw=X*A-Z*B;p.ey=y0;p.sy=1/fy;p.step=1/fx
  }
  for(let i=0;i<faces.length;i+=3){
   const p=verts[faces[i]],q=verts[faces[i+1]],r=verts[faces[i+2]]
   if(p.d<=.35||q.d<=.35||r.d<=.35){
    if(p.d<=.35&&q.d<=.35&&r.d<=.35)continue
    const clipped=[],corners=[p,q,r]
    for(let j=0;j<3;j++){
     const a=corners[j],b=corners[(j+1)%3]
     if(a.d>.35)clipped.push(a)
     if((a.d>.35)!==(b.d>.35))clipped.push(cut(a,b))
    }
    for(let j=2;j<clipped.length;j++)triangle(frame,depth,w,h,clipped[0],clipped[j-1],clipped[j],haze,day,grain)
   }else triangle(frame,depth,w,h,p,q,r,haze,day,grain)
  }
 }
 for(const {b,size,haze,span} of jobs){
  const {sprays,vines}=size
  function project(p){
   const x=p.x-X,z=p.z-Z,d=-x*B-z*A
   return {d,x:w*.5+(x*A-z*B)*fx/d,y:y0+(eye-p.y)*fy/d}
  }
  if(span>16)for(const v of vines){
   const {x,y,d}=project(v)
   if(d<1||x< -10||x>w+10)continue
   const l=min(h,y+v.len*fy/d)
   for(let j=max(0,floor(y));j<l;j++){
    const i=floor(x+min(4,fx/d*.78)*(sin(v.seed+time*.96+(j-y)*.087)+grain(v.seed,j)*.7))
    if(i<0||i>=w)continue
    const id=j*w+i
    if(depth[id]<d-1.5)continue
    const k=id*4,L=grain(i,j)*16
    frame[k]=mix(49+L,169,haze);frame[k+1]=mix(79+L,213,haze);frame[k+2]=mix(36+L,202,haze)
    depth[id]=d;frame[k+3]=225
   }
  }
  for(let i=0;i<sprays.length;i+=span<9?3:1){
   const p=sprays[i],{x,y,d}=project(p)
   if(d<.3)continue
   const r=p.size*fx/d
   if(x< -r||x>w+r||y< -r||y>h+r||r<.46)continue
   leafTuft(frame,depth,w,h,x,y,max(.28,d-p.size*.53),r,p.shade,haze,day,grain)
  }
 }
 for(const {b,size} of jobs){
  if(!size.fall)continue
  const p=size.fall,x=p.x-X,z=p.z-Z,d=-x*B-z*A
  if(d<1)continue
  waterVeil(frame,depth,w,h,w*.5+(x*A-z*B)*fx/d,y0+(eye-p.y)*fy/d,d,fx,fy,b,time,day,grain)
 }
}

// The CPU renderer uses the same woven pattern as WebGL. A small deforming
// grid, projected in the chase camera, lets opposite corners flutter independently.
function textile(){
 const source=carpetCanvas(true)
 const canvas=document.createElement('canvas')
 canvas.width=362;canvas.height=348
 const ctx=canvas.getContext('2d')
 ctx.drawImage(source,0,0,320,320)
 const pattern=ctx.getImageData(0,0,320,320).data
 const out=ctx.createImageData(362,348)
 function face(a,b,d,lum){
  const l=max(0,ceil(min(a.x,b.x,d.x))),r=min(361,floor(max(a.x,b.x,d.x)))
  const t=max(0,ceil(min(a.y,b.y,d.y))),end=min(347,floor(max(a.y,b.y,d.y)))
  const u=b.x-a.x,v=b.y-a.y,s=d.x-a.x,q=d.y-a.y,area=u*q-s*v
  if(abs(area)<.001||t>end||l>r)return
  const wa=q/area,wb=-s/area,wc=-v/area,wd=u/area,frame=out.data
  for(let j=t;j<=end;j++){
   let p=wa*(l-a.x)+wb*(j-a.y),k=wc*(l-a.x)+wd*(j-a.y)
   for(let i=l,idx=(j*362+l)*4;i<=r;i++,p+=wa,k+=wc,idx+=4){
    if(p<-.0001||k<-.0001||p+k>1.0001)continue
    const x=max(0,min(319,(a.u+p*(b.u-a.u)+k*(d.u-a.u))|0))
    const y=max(0,min(319,(a.v+p*(b.v-a.v)+k*(d.v-a.v))|0)),m=(x+y*320)*4
    frame[idx]=pattern[m]*lum;frame[idx+1]=pattern[m+1]*lum;frame[idx+2]=pattern[m+2]*lum;frame[idx+3]=255
   }
  }
 }
 return {canvas,ctx,out,face}
}
let cache
export function flyingRug(c,s,W,H,rider){
 const t=s.t,pace=sat(s.speed/105),boost=!!s.boost
 const front=Boolean(s.orbit||s.portrait),sign=front?-1:1
 const bank=(s.bank||0)*sign,pitch=sign*(s.pitch||0)
 const tilt=.476+pitch*.22,scale=min(W/510,H/434)*(.97+.04*pace)
 const sx=W*.5,sy=H*(W<H?.544:.57)+sin(t*2.16)*1.75*scale
 c.save();c.translate(sx,sy);c.scale(scale,scale);c.rotate(-bank*.8)
 if(!cache)cache=textile()
 const {canvas,ctx,out,face}=cache
 out.data.fill(0)
 function point(u,v){
  const tail=max(0,v*sign),nose=max(0,-v*sign),edge=u*u,corner=edge*v*v
  const a=t*4.25-5.3*v*sign-.41*u*sign
  const w=(.24+.08*pace)*nose**4+.045*tail**4+.058*edge*edge+.108*corner+
   (.92+.42*pace)*((.12*tail*tail+.051*nose*nose+.033*edge)*sin(a)+.032*corner*cos(5.4*t-8*v+3*u))+
   .035*edge*sin(3.32*t+1.88*u)+bank*.065*edge*u
  const x=1.03*u*(1-.04*v*v),z=v*1.57*(1-.074*nose**3-.066*tail**3)
  const d=4.55-z*cos(tilt)-w*sin(tilt),k=477/d
  return {x:181+x*k,y:174+(z*sin(tilt)-w*cos(tilt))*k,u:(1+u*sign)*159.99,v:(1+v*sign)*159.99,k,w}
 }
 const cols=16,rows=21,grid=[]
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const p=point((i/cols)*2-1,(j/rows)*2-1)
  grid.push(p)
  if(i&&j){
   const l=grid.length-1,q=grid[l-1],a=grid[l-cols-2],b=grid[l-cols-1]
   const lum=.98+min(.19,max(-.16,(p.w-b.w)*1.36))
   face(a,b,q,lum);face(q,b,p,lum)
  }
 }
 function line(x,y,a,b,k,w){
  c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=k;c.lineWidth=w;c.stroke()
 }
 function stars(x,y,d){
  c.fillStyle='#fffddd'
  c.beginPath();c.moveTo(x-d,y);c.lineTo(x-d*.22,y-d*.21);c.lineTo(x,y-d*1.6)
  c.lineTo(x+d*.2,y-d*.22);c.lineTo(x+d,y);c.lineTo(x+d*.21,y+d*.22)
  c.lineTo(x,y+d*1.53);c.lineTo(x-d*.18,y+d*.23);c.closePath();c.fill()
 }
 const span=boost?340:65+pace*190
 c.save();c.globalCompositeOperation='lighter'
 for(const h of [-1,1]){
  const end=point(h,sign),x=end.x-181,y=end.y-174
  const trail=(u,n)=>[x+h*(u*36+10*sin(u*7+t*2)+n*4)+s.bank*u*u*span*.7,y+u*span*sign+sin(t*3+u*7+n*.42)*6]
  for(let j=0;j<4;j++){
   const tint=c.createLinearGradient(0,y,0,y+span*sign)
   tint.addColorStop(0,j%2?'#ffdd76bc':'#ffac366d');tint.addColorStop(1,'#e58b1000')
   c.beginPath();c.moveTo(x,y)
   for(let q=1;q<=18;q++)c.lineTo(...trail(q/18,j-2))
   c.strokeStyle=tint;c.lineWidth=j===0?7:.9;c.stroke()
  }
  for(let i=0;i<34;i++){
   const u=(coin(i*2+h)+t*(.35+pace*.37))%1
   const [px,py]=trail(u,0),xx=px+(coin(i+114)-.5)*(47+57*u),yy=py+(coin(i+91)-.35)*33
   c.globalAlpha=(1-u)*(.25+sin(t*6+i*41)**2*.75)
   if(i%9===0)stars(xx,yy,2.5+coin(i)*2.7)
   else {c.fillStyle='#ffd87c';c.beginPath();c.arc(xx,yy,.78+coin(i*63),0,turn);c.fill()}
  }
  c.globalAlpha=1
 }
 c.restore()
 ctx.putImageData(out,0,0)
 c.lineCap='round'
 for(const h of [-1,1])for(let i=0;i<=52;i++){
  const v=point(i/26-1,h),x=v.x-181,y=v.y-174
  const w=sin(t*5+i*.46+h)*2.3,k=(v.k/100),l=(10+4*coin(i))*k
  line(x,y,x*1.023+w,y+l*(h===1?1:.18),i%3===0?'#d3832f':'#ffd765',1.29*k)
  if(i%13===0){
   line(x,y,x+w,y+12*k,'#733620',2.15*k)
   for(let j=-2;j<=2;j++)line(x+w,y+10*k,x+2*w+j*1.23,y+(22-abs(j))*k,j%2===0?'#fdc047':'#e18022',1.8*k)
   line(x+w-2,y+10*k,x+w+2,y+10*k,'#fff7b9',2.4*k)
  }
 }
 c.drawImage(canvas,-181,-174)
 c.beginPath();c.ellipse(1,2,37,13,0,0,turn);c.fillStyle='#180a287d';c.fill()
 rider(front,bank,pitch,pace)
 c.restore()
}
