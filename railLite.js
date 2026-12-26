import {rail,loop,spacing,supports,stations,tunnels,tunnelAt,cabActive} from './rail.js'
const {abs,sin,cos,min,max,atan2,PI}=Math
const express='#096084',glass='#163349',ice='#edf7f4',teal='#62f2e4',sides=[-1,1]
export function railView(s,W,H){
 const v=s.vehicle,dir=v.direction===-1?-1:1,mid=v.distance+spacing
 const cab=cabActive(v),F=min(H*.86,W*1.04)
 const a=mid+dir*(cab?spacing+7.5:-spacing)
 const p=rail(a),yaw=p.yaw+(dir<0?PI:0)
 if(cab){
  const q=rail(a+dir*10),bore=tunnelAt(a,62),inside=tunnelAt(a)
  const deep=inside&&(dir>0?inside.end-a:a-inside.start)>140
  return {cab:true,inside:!!inside,bore,deep,x:p.x,y:p.y+2.54,z:p.z,F,Y:H*.47+F*(q.y-p.y)/10,yaw:atan2(p.x-q.x,p.z-q.z)}
 }
 const orbit=s.orbit||0,h=yaw+orbit+.24,back=21+abs(sin(orbit))*12
 const x=p.x+back*sin(h),z=p.z+back*cos(h),target=rail(a+dir*(7+7*abs(sin(orbit))))
 const y=p.y+2.2+back*(.4+(s.look||0)*.13)
 return {x,y,z,F,Y:H*.59-(y-p.y-1.85)*F/back,yaw:atan2(x-target.x,z-target.z)}
}

// Cache curve samples. Skip whole 100 m blocks outside the view and collapse distant strips.
const blocks=[]
for(let start=0;start<loop;start+=100){
 const end=min(loop,start+100),p=rail((start+end)/2)
 const cuts=[start,end]
 for(let u=start+5;u<end;u+=5)cuts.push(u)
 for(const t of tunnels)for(const u of [t.start,t.end])if(u>start&&u<end)cuts.push(u)
 const steps=[...new Set(cuts)].sort((a,b)=>a-b).map(d=>({...rail(d),d}))
 blocks.push({...p,steps})
}
const arch=[[-3.6,-.4],[-3.6,3.5],[-3.1,4.9],[-1.8,6],[0,6.35],[1.8,6],[3.1,4.9],[3.6,3.5],[3.6,-.4]]
export function drawRail(c,s,project,W,H,scene,view,eye,crew){
 const v=s.rides?.find(v=>v.kind==='train')
 if(!v||s.underwater)return
 function frame(p){
  const a=cos(p.yaw),b=sin(p.yaw),slope=sin(p.pitch||0)
  return (r,y=0,f=0)=>{
   const X=p.x+r*a-f*b,Y=p.y+y+slope*f,Z=p.z-r*b-f*a
   const q=project(X,Y,Z)
   q.X=X;q.Y=Y;q.Z=Z
   return q
  }
 }
 function clip(a,b){
  const k=(.54-a.d)/(b.d-a.d)
  return project(a.X+(b.X-a.X)*k,a.Y+(b.Y-a.Y)*k,a.Z+(b.Z-a.Z)*k)
 }
 function poly(col,...points){
  if(points.every(a=>a.d<.54))return
  c.beginPath()
  let a=points[points.length-1]
  for(const b of points){
   if((a.d<.54)!==(b.d<.54)){const q=clip(a,b);c.lineTo(q.x,q.y)}
   if(b.d>=.54)c.lineTo(b.x,b.y)
   a=b
  }
  c.closePath();c.fillStyle=c.strokeStyle=col;c.lineWidth=.63;c.fill();c.stroke()
 }
 function line(a,b,w,col){
  if(a.d<.54&&b.d<.54)return
  if(a.d<.54)a=clip(a,b)
  if(b.d<.54)b=clip(a,b)
  c.beginPath();c.lineWidth=max(.6,(a.k+b.k)*w/2);c.strokeStyle=col
  c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()
 }
 function label(q,text){
  if(q.d<2||q.k<3)return
  c.save();c.font='bold '+min(23,max(9,q.k*.53))+'px sans-serif'
  c.textAlign='center';c.textBaseline='middle'
  const w=c.measureText(text).width+14,h=min(31,max(16,q.k*.72))
  c.fillStyle='#132f40';c.fillRect(q.x-w*.5,q.y-h*.5,w,h)
  c.fillStyle=teal;c.fillRect(q.x-w*.5,q.y+h*.5,w,2)
  c.fillStyle=ice;c.fillText(text,q.x,q.y);c.restore()
 }
 const draw=(dist,fn)=>scene.push({dist,draw(){
  c.save();c.globalAlpha=min(1,max(.05,(1070-dist)/580));c.lineJoin='round'
  fn();c.restore()
 }})
 function seen(q,pad){
  return q.d>=-pad&&q.d<1060&&q.x+pad*q.k>=0&&q.x-pad*q.k<=W
 }
 function span(a,b,d,tunnel){
  const p=frame(a),q=frame(b)
  const strip=(x,y,u,h,col)=>poly(col,p(x,y),p(u,h),q(u,h),q(x,y))
  if(!tunnel){
   if(eye.y<a.y-.9)strip(-2.46,-1.2,2.46,-1.2,'#415665')
   for(const side of sides)strip(side*2.46,-1.2,side*2.46,-.16,'#426474')
  }
  strip(-2.46,-.16,2.46,-.16,tunnel?'#222e39':'#848a85')
  if(d<350){
   strip(-1.6,-.155,1.6,-.155,tunnel?'#152331':'#515b61')
   if(d<100)for(let i=Math.ceil(a.d/1.25)*1.25;i<b.d;i+=1.25){
    const r=frame(rail(i))
    poly(tunnel?'#465162':'#adaba2',r(-1.31,-.1),r(1.31,-.1),r(1.31,-.1,.31),r(-1.31,-.1,.31))
   }
  }
  for(const side of sides){
   strip(side*.82,0,side*1,0,tunnel?'#a6cbdb':'#f1f5ea')
   if(!tunnel){
    strip(side*2.46,-.15,side*2.46,.21,'#c8d6d5')
    if(d<170){
     const rise=Math.floor(a.d/5)%2===0
     line(p(side*2.44,.22),p(side*2.44,.85),.073,'#647f83')
     line(p(side*2.44,rise?.22:.85),q(side*2.44,rise?.85:.22),.078,'#90a4a8')
     strip(side*2.44,.81,side*2.44,.91,'#4f7277')
     strip(side*2.39,.16,side*2.23,.16,'#ffd788')
    }
   }
  }
  if(!tunnel)return
  for(let j=0;j<arch.length-1;j++){
   const [x,y]=arch[j],[u,h]=arch[j+1]
   strip(x,y,u,h,['#354552','#293747','#1c2d40','#182434','#182434','#1c2d40','#293747','#354552'][j])
   line(p(x,y),p(u,h),.11,'#0e1d29')
  }
  for(const side of sides){
   strip(side*3.56,.7,side*3.56,.86,'#db8e3c')
   strip(side*3.56,1,side*3.56,1.03,'#b7d9de')
   strip(side*3.56,-.19,side*2.46,-.16,'#566475')
   if(Math.floor(a.d/5)%2===0){
    strip(side*3.49,3.46,side*3.37,3.98,'#639aa8')
    strip(side*3.49,3.55,side*3.44,3.77,'#dbffff')
   }
  }
 }
 for(const block of blocks){
  if(abs(eye.x-block.x)>1110||abs(eye.z-block.z)>1110||!seen(project(block.x,block.y,block.z),65))continue
  const {steps}=block
  for(let i=0;i<steps.length-1;){
   const a=steps[i],u=project(a.x,a.y,a.z),step=u.d>470?5:u.d>180?2:1
   i=min(i+step,steps.length-1)
   if(!seen(u,step*5+8))continue
   const b=steps[i],d=(u.d+project(b.x,b.y,b.z).d)/2,underground=tunnelAt((a.d+b.d)/2)
   if(underground&&underground!==view?.bore||view?.deep&&(!underground||d>165))continue
   // Composite the cab's enclosure over surface props along the same sightline.
   draw(underground?-.5+min(.44,max(0,d/2500)):d+1,()=>span(a,b,d,underground))
  }
 }
 if(view?.deep)return
 for(const p of supports){
  const q=project(p.x,p.y,p.z)
  if(!seen(q,6)||q.d<.5)continue
  draw(q.d+2,()=>{
   const pt=frame(p)
   line(pt(0,p.base-p.y),pt(0,-1),2.18,'#829496')
   line(pt(-2,-1.45),pt(2,-1.45),1,'#a3b0af')
  })
 }
 for(const st of stations){
  const a=rail(st.distance),p=frame(a),u=p(0)
  if(!seen(u,39))continue
  for(let i=-6;i<6;i++){
   const r=frame(rail(st.distance+i*5)),q=frame(rail(st.distance+(i+1)*5))
   if(r(0).d< -7)continue
   draw(r(0).d,()=>{
    poly('#63757c',r(-7,-1),r(-7,1),q(-7,1),q(-7,-1))
    poly('#beb8a5',r(-7,1),r(-2.54,1),q(-2.54,1),q(-7,1))
    poly('#ffe9a3',r(-3.1,1),r(-2.89,1),q(-2.89,1),q(-3.1,1))
    if(i>=-4&&i<5){
     line(r(-6,1),r(-6,5.4),.16,'#324e57')
     line(r(-6,3.72),r(-3.63,5.2),.12,'#364950')
     if(abs(i)%2){
      line(r(-4.93,1),r(-4.93,1.53),.12,'#324e57')
      line(r(-4.93,1.53),q(-4.93,1.53),.18,'#bf6947')
      line(r(-4.99,1.91),q(-4.99,1.91),.31,'#ec9d58')
     }
     poly('#156d75',r(-7.42,5.52),r(-2.53,5.2),q(-2.53,5.2),q(-7.42,5.52))
     line(r(-2.53,5.13),q(-2.53,5.13),.18,teal)
    }
   })
  }
  for(const f of [-20,0,25]){
   if(f!==0&&abs(u.d-p(0,10,10).d)<5)continue
   const sign=p(f===0?-3.48:-4.67,4.73,f)
   draw(sign.d-5,()=>label(sign,st.name))
  }
 }
 for(const t of tunnels)for(const e of [t.start,t.end]){
  const a=rail(e),p=frame(a),u=p(0)
  if(!seen(u,14)||u.d<.54)continue
  const front=((eye.x-a.x)*sin(a.yaw)+(eye.z-a.z)*cos(a.yaw))*(e===t.start?1:-1)>0
  if(!front)continue
  draw(u.d-.1,()=>{
   const f=e===t.start?-1:1
   for(const side of sides){
    const edge=side*5.42,wall=side*9
    poly('#708083',p(edge,-1),p(edge,4.9),p(wall,2.3,6*f),p(wall,-1,6*f))
    line(p(edge,4.93),p(wall,2.3,6*f),.19,'#afc0bb')
    for(let j=0;j<5;j++)line(p(side*4.67,.2+.61*j),p(side*4.67,.5+.61*j),.28,'#ffbd54')
   }
   if(t!==view?.bore)poly('#0b1821',...arch.map(([x,y])=>p(x,y)))
   for(let i=1;i<arch.length;i++){
    const [x,y]=arch[i-1],[r,h]=arch[i]
    poly('#71848a',p(x,y),p(r,h),p(r*1.52,h*1.34),p(x*1.52,y*1.34))
    line(p(x,y),p(r,h),.24,'#1a454e')
    line(p(x,y),p(r,h),.086,teal)
   }
   label(p(0,7.17),t.name)
  })
 }
 if(view?.cab)return
 for(const [index,car] of v.cars.entries()){
  if(tunnelAt(v.distance+spacing*index))continue
  const p=frame(car),u=p(0)
  if(!seen(u,9))continue
  const x=eye.x-car.x,z=eye.z-car.z,side=Math.sign(x*cos(car.yaw)-z*sin(car.yaw))||1
  const front=Math.sign(-x*sin(car.yaw)-z*cos(car.yaw))||1
  draw(u.d-8.4,()=>{
   const panel=(y,h,f,g,col,r=1.76)=>poly(col,p(side*r,y,f),p(side*r,h,f),p(side*r,h,g),p(side*r,y,g))
   panel(.3,3.62,-6.52,6.52,ice)
   panel(.36,1.04,-6.52,6.52,express)
   panel(.87,.99,-6.52,6.52,teal)
   panel(1.04,1.11,-6.52,6.52,'#ffba42')
   panel(1.44,3.08,-6.48,6.48,glass)
   panel(2.33,2.95,-6.48,6.48,'#23607e')
   for(let j=-3;j<=3;j++){
    const f=j*1.63
    panel(1.44,3.08,f-.085,f+.085,ice)
    if(abs(j)===2){
     panel(.4,3.2,f-.62,f+.62,'#155776')
     panel(1.45,2.92,f-.52,f+.52,'#193747')
    }
   }
   // The central coach joins the two end cabs with rubber bellows.
   const cab=index-1
   for(const end of sides)if(cab!==end){
    const a=end*6.46,b=end*7.26
    panel(.3,3.82,a,b,ice)
    panel(.36,1.04,a,b,express)
    panel(.87,.99,a,b,teal)
    panel(1.04,1.11,a,b,'#ffba42')
    panel(.48,3.62,b,end*7.96,'#263940',1.53)
    if(eye.y>car.y+3.7){
     poly('#d8e6ec',p(-1.76,3.82,a),p(1.76,3.82,a),p(1.76,3.82,b),p(-1.76,3.82,b))
     poly('#415566',p(-1.5,3.61,b),p(1.5,3.61,b),p(1.5,3.61,end*8),p(-1.5,3.61,end*8))
    }
   }
   const f=front*7.41,g=front*6.52
   if(front===cab)poly('#bbd3d8',p(side*1.76,.3,g),p(side*1.76,3.82,g),p(side*1.46,3.82,g),p(side*1.51,2.84,f),p(side*1.41,.3,f))
   if(eye.y>car.y+3.7){
    const roof=(r,a,b,col)=>poly(col,p(-r,3.82,a),p(r,3.82,a),p(r,3.82,b),p(-r,3.82,b))
    roof(1.76,-6.52,6.52,'#d8e6ec')
    panel(3.61,3.82,-6.52,6.52,'#bbd3d8')
    for(const end of sides){
     roof(1.12,end*1,end*5,'#9baeb2')
     if(u.d<150)for(let j=0;j<9;j++)roof(.91,end*(1.4+j*.4),end*(1.56+j*.4),'#526671')
    }
   }
   if(front!==cab){
    const n=front*7.27
    poly('#263940',p(-1.5,.42,n),p(1.5,.42,n),p(1.5,3.61,n),p(-1.5,3.61,n))
    return
   }
   // Sweep the tapered cab cheek into its panoramic glass and running lights.
   const nose=(r,y)=>p(r,y,front*(7.43-.31*r*r-.32*max(0,y-1.6)**1.42))
   function band(w,y,h,col,r=w){
    poly(col,nose(-w,y),nose(-w*.52,y),nose(0,y),nose(w*.52,y),nose(w,y),nose(r,h),nose(r*.52,h),nose(0,h),nose(-r*.52,h),nose(-r,h))
   }
   band(1.3,.3,.59,'#142731',1.52)
   band(1.52,.59,.95,express,1.69)
   band(1.69,.95,1.09,teal)
   band(1.69,1.09,1.16,'#ffba42')
   band(1.69,1.16,3.81,ice,1.46)
   band(1.44,1.68,3.47,'#102638',1.22)
   band(1.35,2.34,3.23,'#23607e',1.18)
   band(1.33,2.22,2.32,'#4b8caa')
   if(view&&crew){
    const q=nose(0,2.64),span=Math.abs(nose(1,2.64).x-nose(-1,2.64).x)
    if(q.d>1&&span>q.k*1.21)crew(q.x,q.y,span*.8,q.k*.99,front===v.direction)
   }
   band(.5,1.17,1.59,'#142731')
   if(u.d<29){
    const q=nose(0,1.4)
    if(q.d>2){
     c.fillStyle=ice;c.font='bold '+(.3*q.k)+'px sans-serif';c.textBaseline='middle';c.textAlign='center'
     c.fillText('ZENIX',q.x,q.y,q.k*.89)
    }
   }
   for(const j of sides){
    line(nose(j*.66,1.38),nose(j*1.36,1.56),.27,'#142731')
    line(nose(j*.69,1.38),nose(j*1.33,1.56),.13,front<0?'#ff5254':'#fff6b9')
   }
  })
 }
}
