// Paint the two expressive skin materials in centimetres around eye level.
// The pattern is built once per character. It moves with the eyelids and jaw.
export function facePaint(little){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const c=canvas.getContext('2d')
 c.scale(512/20,512/24)
 c.translate(10,12)
 function ellipse(x,y,w,h,paint){
  c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2)
  c.fillStyle=paint;c.fill()
 }
 function fill(path,paint){c.fillStyle=paint;c.fill(new Path2D(path))}
 function line(path,paint,size){
  c.lineCap='round';c.lineJoin='round'
  c.strokeStyle=paint;c.lineWidth=size;c.stroke(new Path2D(path))
 }
 function gradient(g,colors){
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
  return g
 }
 const down=(top,base,...colors)=>gradient(c.createLinearGradient(0,top,0,base),colors)
 function blush(x,y,w,h,tint){
  c.save();c.translate(x,y);c.scale(w,h)
  const g=gradient(c.createRadialGradient(0,0,0,0,0,1),[tint,tint.slice(0,7)+'00'])
  c.fillStyle=g;c.fillRect(-1,-1,2,2)
  c.restore()
 }

 c.fillStyle=down(-5,10,'#a86343','#d98c61','#efac7e','#e8a377','#d08a62')
 c.fillRect(-10,-12,20,24)
 blush(0,1.2,6.8,7.5,'#ffd0a661')
 blush(0,8.9,2.85,1.3,'#ffdbac8b')
 for(const s of [-1,1]){
  c.save();c.scale(s,1)
  blush(4.85,3.54,3.58,3.1,little?'#ea664a90':'#e9755687')
  blush(4.18,2.14,2.32,1.08,'#ffe4b575')
  blush(3.04,-.86,3.6,2.98,'#773921bd')
  blush(3.62,.46,2.8,1.32,'#93351982')
  blush(3.69,-2.45,3.4,.91,'#57272288')
  // Eyebrow tapers into individual hairs at the temple.
  const brow='M1.19 -2.15 C1.98 -3.4 5.28 -3.23 6.5 -1.25 Q5.11 -2.36 2.8 -2.17 Q1.02 -1.8 1.19 -2.15Z'
  fill(brow,down(-3.08,-2,'#733b2288','#351c17e6','#49231595'))
  for(let j=0;j<35;j++){
   const u=j/35,x=1.11+4.93*u,y=-2.69+2.74*(u-.38)**2
   const length=.54-.32*u
   c.beginPath();c.lineWidth=.026
   c.moveTo(x,y+.23);c.quadraticCurveTo(x+.18,y-.01,x+length,y-.35+.79*u)
   c.strokeStyle=j%2?'#2b181682':'#58332494';c.stroke()
  }
  c.scale(little?1.018:1,little?1.22:.98)
  const eye='M2.01 .5 C2.28 -1.32 4.83 -1.35 5.48 .22 C4.66 .61 2.36 .77 2.01 .5Z'
  blush(3.68,.02,2.35,1.24,'#602919aa')
  line('M2 -.14 C2.74 -1.68 4.87 -1.51 5.48 -.14','#75352488',.083)
  fill(eye,down(-.92,.7,'#48231e','#e1c8b5','#fff8e6'))
  c.save();c.clip(new Path2D(eye))
  const iris=gradient(c.createRadialGradient(3.39,.26,.16,3.39,.02,.94),['#bd804b','#7d451e','#372016','#1b0d0b'])
  ellipse(3.39,.015,little?.993:.926,1.05,iris)
  ellipse(3.39,-.02,little?.719:.608,.71,'#180d0c')
  ellipse(3.39,-.15,1.2,.6,down(-.7,.32,'#07050888','#10040200'))
  ellipse(3.39+s*.29,-.33,.12,.138,'#fffdf9')
  ellipse(3.39+s*.12,-.21,.047,.058,'#fff6e2b3')
  ellipse(3.39-s*.46,.29,.066,.042,'#ffe6baa3')
  c.restore()
  fill('M1.99 .51 C2.13 -1.32 4.71 -1.65 5.69 .16 L5.43 .26 C4.79 -1.09 2.4 -1.16 1.99 .51Z','#341711')
  line('M2.13 .61 Q3.32 .92 5.41 .27','#8243299c',.058)
  line('M2.66 .83 Q3.7 1 4.89 .64','#ffddaf97',.06)
  c.restore()
 }
 // Rounded nose and dimples.
 blush(0,3.42,2.22,.96,'#853820a2')
 blush(0,2.61,1.93,1,'#ed9d6bff')
 blush(0,2.78,1.26,.77,'#ffcd96b6')
 blush(.1,2.62,.59,.25,'#ffe9ca87')
 for(const s of [-1,1]){
  c.save();c.scale(s,1)
  blush(.93,3.44,.61,.39,'#722f18ba')
  fill('M.45 3.54 C.77 3.14 1.34 3.22 1.31 3.54 Q1.2 3.72 .45 3.54','#5b2719')
  blush(1.47,3.12,.33,.26,'#ffe3bd98')
  blush(3.45,5.2,.88,.95,'#8d3c23a8')
  line('M3.51 4.72 Q3.94 5.02 3.69 5.69','#9a44292d',.15)
  c.restore()
 }
 blush(0,4.35,.51,.56,'#ad5d3975')
 c.save()
 c.translate(0,5.35);c.scale(little?.92:1,little?1.33:1)
 blush(0,1.37,3.2,1.11,'#98412ac7')
 fill('M-3.64 -.2 Q-2.92 .02 -1.11 -.4 Q-.58 -.52 0 -.38 Q.58 -.52 1.11 -.4 Q2.92 .02 3.64 -.2 Q0 3.73 -3.64 -.2Z',down(-.4,1.91,'#a04232','#ca5442','#f68d72'))
 const mouth=little?'M-3.62 -.13 C-2.45 .32 2.08 .21 3.62 -.13 Q0 3.39 -3.62 -.13Z':'M-3.59 -.13 C-2.15 .25 2.18 .26 3.59 -.13 Q0 2.59 -3.59 -.13Z'
 fill(mouth,down(-.1,1.6,'#692820','#270f10','#78212a'))
 c.save();c.clip(new Path2D(mouth))
 ellipse(0,little?1.81:1.43,1.85,.64,down(.84,1.71,'#9e3433','#ef7865'))
 for(let i=-4;i<4;i++){
  const x=i*.674,h=(little?.483:.659)-Math.abs(i+.5)*.056
  c.beginPath();c.moveTo(x,-.27);c.lineTo(x+.677,-.27)
  c.lineTo(x+.677,h-.155);c.quadraticCurveTo(x+.68,h+.04,x+.37,h+.04)
  c.quadraticCurveTo(x,h+.04,x,h-.155);c.closePath()
  c.fillStyle=down(-.14,.66,'#8e5f4a','#f6d9c9','#fff9ee');c.fill()
 }
 if(!little)ellipse(0,1.43,1.97,.5,'#efd7c7')
 c.restore()
 blush(-.14,little?1.76:1.52,1.36,.146,'#ffd4b9ac')
 c.restore()
 return canvas
}
