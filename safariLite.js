// Low graphics mode keeps the distinct profiles and markings of the same
// mounts. Coordinates here use the side-on riding frame of the Canvas scene.
export function drawSafari(c,v,t,rider,seated){
 const {sin,cos,PI,max}=Math
 const n=v.kind,giraffe=n===5,cat=n===6,pink=n===8,bird=n===7||pink,horn=n===9,heavy=n===10
 const [light,body,shade,leg]=[
  ['#ffe1a0','#eeb674','#95572d','#d3a570'],['#fec373','#d28c38','#724429','#bb783b'],
  ['#584942','#362d2e','#1c1a20','#dbb699'],['#ffdfd8','#ff9b99','#d05b62','#de6b78'],
  ['#edbd77','#b56c3f','#6f3423','#8d5b30'],['#a49e8e','#706c66','#453e3b','#65605a']
 ][n-5]
 const ink='#241b1a',ivory='#fff2da'
 function oval(x,y,w,h,col,a=0){
  c.beginPath();c.ellipse(x,y,w,h,a,0,PI*2);c.fillStyle=col;c.fill()
 }
 function line(col,w,...coords){
  c.beginPath();c.moveTo(coords[0],coords[1]);for(let j=2;j<coords.length;j+=2)c.lineTo(coords[j],coords[j+1])
  c.strokeStyle=col;c.lineWidth=w;c.stroke()
 }
 function spike(col,x,y,X,Y,u,w){
  c.fillStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineTo(u,w);c.fill()
 }
 const back=giraffe?-75:heavy?-61:bird?-61:-52,h=giraffe?18:heavy?24:bird?15:16
 const w=giraffe?34:heavy?44:bird?28:39,y=back+h
 const pace=v.motion||0,q=v.cycle||0,up=1.7*sin(q*2)*pace+.58*sin(1.87*t+v.seed)
 const wet=v.wet*(-back)*(heavy?.61:.56)
 const fur=c.createLinearGradient(0,back,0,back+2*h);fur.addColorStop(0,light);fur.addColorStop(.53,body);fur.addColorStop(1,shade)
 c.save();c.scale(giraffe?.89:1,giraffe?.89:1);c.lineCap='round';c.lineJoin='round'
 oval(0,-wet,45,6,'#0b112838')
 if(wet){c.beginPath();c.rect(-108,-172,216,172-wet);c.clip()}
 for(let j=0;j<(bird?2:4);j++){
  const s=j%2===0?-1:1,x=bird?s*5:(j<2?-1:1)*(w*.63+4*s)
  const phase=q+(s<0?PI:0)+(j>=2?1.37:0),toe=x+sin(phase)*pace*12,a=-3-9*pace*max(0,cos(phase))
  const X=x+(toe-x)*.39+(bird?-6:j<2?-2:2),Y=.49*y
  const k=s>0?leg:shade
  line(k,heavy?15:bird?4:6.5,x,y+up,X,Y)
  line(k,heavy?13:bird?2.75:4.1,X,Y,toe,a)
  if(bird)line(k,2.4,toe,a,toe+7,a+1)
  else oval(toe+1,a,heavy?7:4,3,heavy?shade:ink)
 }
 c.save();c.translate(0,up)
 if(!bird){
  const tail=-w-5+4*sin(t*2+v.seed)
  line(shade,3.4,-w*.88,y-5,tail,y+5,tail+2,y+21)
  if(cat)line(ink,3,tail+2,y+21,tail-9,y+21,tail-13,y+13)
  else oval(tail+2,y+22,2.4,5,ink)
 }
 oval(0,y,w,h,fur)
 if(horn)oval(0,y+11,25,4,ivory)
 if(giraffe||cat)for(let j=0;j<3;j++)for(let i=-3;i<=3;i++){
  const X=i*8+(j%2)*4-2,Y=y+(j-1)*8+sin(i*2)*1.55
  oval(X,Y,3.1,3.62,giraffe?shade:ink,i*.75)
  if(cat)oval(X,Y,1.81,2.1,body)
 }
 if(bird){
  for(let j=0;j<9;j++)oval(-18+j*3,y+sin(j)*3,18,5.3,j<3?ivory:pink?'#f37175':ink,-.28+j*.065)
  for(let j=0;j<6;j++)oval(-8+j*3,y-4+sin(j)*1.4,14,4,pink?'#ffafa7':'#554748',-.3)
 }
 const x=bird?33:heavy?50:giraffe?49:43,Y=(giraffe?-127:bird?-99:horn?-73:cat?-47:-32)+1.94*sin(t*1.62+v.seed)
 if(bird){
  line(pink?light:'#d3af8b',7.3,18,y,24,-67,17,-82,x-6,Y)
  oval(x,Y,9,7.66,pink?light:'#d5b899')
  if(pink){
   line('#ef926f',5,x+5,Y+2,x+15,Y+3)
   line(ink,4,x+14,Y+3,x+16,Y+10,x+13,Y+12)
  }else spike('#dd9765',x+5,Y-1,x+17,Y+3,x+6,Y+4)
 }else{
  line(shade,giraffe?17:horn?14:25,w*.56,y,x-3,Y)
  line(body,giraffe?13:horn?12:24,w*.58+1,y,x,Y)
  if(giraffe){
   for(let i=1;i<=6;i++)oval(21+i*3.61,y-i*9.5,4,4.42,shade)
   for(const side of [-1,1]){
    const xx=x-3+side*4;line(shade,3,xx,Y-7,xx,Y-16);oval(xx,Y-16,2.6,3,shade)
   }
  }
  if(horn)for(const off of [-4,3])line(ink,3.7,x+off,Y-8,x+off-7,Y-19,x+off-19,Y-26,x+off-25,Y-38)
  oval(x,Y,heavy?18:13,heavy?15:11,body)
  oval(x+10,Y+6,heavy?11:9,6.7,cat?ivory:shade)
  if(!heavy)oval(x+16,Y+4,2.65,1.66,ink)
  if(heavy){
   spike(ivory,x+7,Y-5,x+19,Y-26,x+17,Y-3)
   spike(ivory,x+1,Y-10,x+8,Y-21,x+9,Y-8)
   for(let i=0;i<3;i++)line('#3b302c66',1.25,-25+i*24,back+6,-19+i*21,y,-23+i*23,y+13)
  }
  oval(x-9,Y-10,cat?5:4,cat?5:8.22,shade,-.86)
  if(cat)for(let i=0;i<5;i++)oval(x-8+i*.92,Y+2-i*2.7,1.26,1.37,ink)
 }
 oval(x+2.5,Y-2.42,2.23,2.41,ink);oval(x+3.1,Y-3.21,.69,.69,ivory)
 if(rider)seated(rider,-3,back+1,giraffe?.61:bird?.69:.73,true)
 c.restore();c.restore()
 if(wet)for(let i=0;i<3;i++){c.beginPath();c.ellipse(0,1.3*i-wet*(giraffe?.89:1),40+2*i+sin(t*4),2,0,0,PI*2);c.strokeStyle='#caf4f9a6';c.lineWidth=1.2;c.stroke()}
}
