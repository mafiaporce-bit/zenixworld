import {Color,Vector2,ShapeUtils} from './three.js'

// The clog shell, instep vents, ankle strap and pivots are already rigged in
// zenjiArt. Add the new rubber details directly to each ankle's vertex batch.
export function dressClog({p,c,i,f},loader){
 const colors=new Map()
 function point(x,y,z,tint,finish=.64){
  if(!colors.has(tint))colors.set(tint,new Color(tint))
  const {r,g,b}=colors.get(tint)
  p.push(x,y,z);c.push(r,g,b);f.push(finish)
  return f.length-1
 }
 function band(a,b,n){
  for(let j=0;j<n;j++){
   const k=(j+1)%n
   i.push(a+j,b+j,a+k,a+k,b+j,b+k)
  }
 }

 // Trace the widest ring of the upper. The sole curls up towards the toes.
 const upper=32*(9+2),n=34,rim=upper+n*2
 const white=0xfbf8ed,red=0xce2445
 let prev
 for(const [h,width,tint] of [
  [-6.65,.89,0x253754],[-6.53,.976,0x253754],[-6.46,.995,0xa8adbb],
  [-6.33,1.012,white],[-5.91,1.022,white],[-5.86,1.023,red],
  [-5.53,1.023,red],[-5.48,1.022,white],[-4.77,1.018,white],
  [-4.68,1.006,0xdce2e8],[-4.66,.96,0x667489]
 ]){
  const start=f.length
  for(let j=0;j<n;j++){
   const l=3*(rim+j),x=p[l],z=p[l+2],bend=z<0?.72*(z/13)**6:.22*(z/6.2)**4
   point(x*width,h+bend,(z+3.45)*(1+(width-1)*.48)-3.45,tint)
  }
  if(prev!==undefined)band(prev,start,n)
  prev=start
 }
 // Cap the tiny opening at the crown of the mould, above the toes.
 const crown=upper+n*17
 for(let j=1;j<n-1;j++)i.push(crown,crown+j+1,crown+j)
 // Keep the ventilation holes dark and matte even in midday sunshine.
 const vents=upper+n*18+8*18+2*(10*8*2+9*7)
 for(let k=vents;k<vents+10*9*4;k++)f[k]=.8
 // Add two small low vents on the toe below the original row, so the
 // badges leave enough visible perforations when viewed from the front.
 for(const side of [-1,1]){
  const start=f.length
  for(let row=0;row<2;row++){
   for(let a=0;a<10;a++){
    const x=Math.sin(a*.2*Math.PI),z=Math.cos(a*.2*Math.PI)
    const u=x*(row?.42:.32),v=z*(row?.43:.32)
    point(side*1.01+u,-.26+.83*v-side*.19*u-.24*v*v,-11.19+v,row?0x263d61:0x020b18,.8)
   }
  }
  band(start,start+10,10)
  for(let j=1;j<9;j++)i.push(start,start+j,start+j+1)
 }

 // A layered miniature badge, measured in hundredths of its width. The
 // outer wall beds into the curved upper. Each colour sits on its own
 // shallow physical layer. No alpha, texture fetches or extra draw calls.
 const dark=0x131c2b,steel=0x516276,silver=0xb6c5d0,glass=0xf7feff
 const paint=loader?0xffc10a:0x1388fe,beam=loader?0xffe64b:0x53c9ff
 const scale=loader?.064:.069
 function vertex(u,v,h,tint){
  const x=(50-u)*scale,z=-4.8-v*scale
  return point(x,1.96+.216*(z+5.25)+h,z,tint,.58)
 }
 function shape(tint,layer,coords){
  const pts=[]
  for(let k=0;k<coords.length;k+=2)pts.push(new Vector2(coords[k],coords[k+1]))
  const start=f.length,h=layer*.02
  for(const pt of pts)vertex(pt.x,pt.y,h,tint)
  for(const [a,b,d] of ShapeUtils.triangulateShape(pts,[]))i.push(start+a,start+d,start+b)
  if(layer===0){
   const top=f.length
   for(const pt of pts)vertex(pt.x,pt.y,h,0x384151)
   for(const pt of pts)vertex(pt.x,pt.y,-.59-.00060*(pt.x-50)**2,0x09101b)
   band(top,top+pts.length,pts.length)
  }
 }
 function rivet(x,y,r,tint,layer){
  const a=[]
  for(let k=0;k<10;k++){
   const angle=Math.PI*k*.2
   a.push(x+Math.cos(angle)*r,y+Math.sin(angle)*r)
  }
  shape(tint,layer,a)
 }
 if(loader){
  // Compact track loader with high side arm, bucket and exposed linkage.
  shape(dark,0,[1,8,4,7,28,12,35,9,38,2,42,0,67,0,71,5,73,26,82,35,83,42,99,55,100,59,96,62,22,62,14,58,12,54,3,48,2,39,9,24])
  shape(steel,1,[77,41,83,44,96,58,75,58])
  shape(silver,2,[78,42,84,45,95,56,90,54])
  shape(paint,1,[5,11,27,16,34,13,39,3,66,3,67,6,41,6,39,14,58,24,76,35,80,45,74,50,66,40,48,32,21,21,12,23])
  shape(silver,2,[43,9,61,9,64,24,42,16])
  shape(steel,3,[46,10,60,10,61,19])
  shape(beam,3,[10,14,33,18,56,27,73,37,64,35,36,23,14,19])
  shape(paint,2,[5,40,13,23,22,23,30,28,23,37,15,51,5,46])
  shape(beam,3,[5,40,13,23,21,23,11,39,9,46,5,46])
  shape(steel,2,[29,30,49,36,60,44,20,44])
  shape(glass,3,[57,35,66,39,72,46,63,44])
  rivet(33,19,3.2,0xb77112,4);rivet(33,19,2,beam,5)
 }else{
  // Slewing excavator with a bent boom and a split white cab window.
  shape(dark,0,[0,3,4,0,18,4,22,2,55,12,67,9,72,12,77,23,92,19,97,23,100,38,96,43,90,44,91,53,86,61,39,61,32,56,31,51,23,54,14,53,9,48])
  shape(paint,1,[3,4,19,8,22,5,50,14,46,25,12,12,23,42,20,47,14,43])
  shape(dark,2,[13,14,43,25,46,36,39,42,33,43,27,23,24,44,22,40])
  shape(beam,3,[5,5,46,15,44,18,8,9,19,35])
  shape(steel,3,[17,44,23,44,28,28,35,41,31,48,19,50])
  shape(silver,4,[18,46,29,49,20,49])
  shape(paint,4,[40,41,73,28,94,22,97,38,91,40,41,44])
  shape(beam,5,[47,42,96,35,96,38,52,43])
  shape(steel,5,[46,17,68,12,75,27,48,40,44,35,44,23])
  shape(glass,6,[48,20,59,17,62,30,57,33,53,29,49,32])
  shape(glass,6,[62,16,68,15,71,26,66,29])
  for(let j=0;j<4;j++)shape(0x185090,6,[77+j*4,33,78+j*4,27,80+j*4,27,79+j*4,33])
 }
 // Caterpillar tracks, coloured hubs and small tread teeth.
 const x=loader?25:41,y=loader?51:52,r=loader?8:7,end=loader?67:81
 const rimColor=loader?beam:silver
 shape(rimColor,7,[x,y-r,end,y-r,end,y+r,x,y+r])
 for(const h of [x,end])rivet(h,y,r,rimColor,8)
 shape(dark,9,[x,y-r+2,end,y-r+2,end,y+r-2,x,y+r-2])
 for(const h of [x,end]){
  rivet(h,y,r-2,dark,10);rivet(h,y,r-3,paint,11);rivet(h,y,2,rimColor,12)
 }
 for(let h=x+8;h<end-5;h+=6)shape(paint,10,[h,y+1,h+4,y+1,h+5,y+5,h+1,y+5])
}
