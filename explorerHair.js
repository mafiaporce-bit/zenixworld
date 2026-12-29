// Hair in the rig's head-local centimetres. The swept sections are built in
// skull space and travel with the head through every pose. +X is screen left.
export function explorerHair(little=false){
 const {PI,sin,cos,acos,exp,hypot,min,max}=Math, tau=2*PI
 const p=[],c=[],i=[]
 const unit=([x,y,z])=>{const r=hypot(x,y,z)||1;return [x/r,y/r,z/r]}
 const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d]
 const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
 const bell=x=>exp(-x*x)
 const mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t)
 const bezier=(a,b,d,e,t)=>mix(mix(mix(a,b,t),mix(b,d,t),t),mix(mix(b,d,t),mix(d,e,t),t),t)
 const rx=little?9.24:9.12,ry=little?10.05:10.76,rz=little?10.17:10.55,cy=little?1.46:1.62,cz=.69
 const base=little?[.035,.024,.023]:[.024,.021,.023]
 function vertex(x,y,z,l){
  p.push(x,y,z)
  c.push(base[0]*l,base[1]*l,base[2]*l)
 }
 function row(start,n,r,k){
  if(!r)return
  const a=start+(r-1)*n+k,b=start+(r-1)*n+(k+1)%n
  i.push(a,b,a+n,b,b+n,a+n)
 }
 function fromAngle(a,y){
  const angle=acos(min(1,max(-1,(y-cy)/ry)))
  return [sin(a)*sin(angle),cos(angle),-cos(a)*sin(angle)]
 }
 const direction=(x,y,z)=>unit([x/rx,(y-cy)/ry,(z-cz)/rz])
 function skull([x,y,z],raise,light){
  const wave=.055*sin(7*x+z*4)*sin(6*y-3*z)
  const volume=raise+wave+.51*y*y*max(y,0)+.17*x
      -0.52*smooth((-y-.52)/.31)*smooth(z/.32)
  vertex(x*(rx+volume),cy+y*(ry+volume),cz+z*(rz+volume),light)
 }
 // Keep the edge tucked under the locks, shaped around both ears.
 function hairline(a){
  const side=acos(cos(a))
  return 5.31+.49*cos(3*a-.03)+1.29*bell((side-.29)/.4)
    -4.93*smooth((side-.59)/.57)-.49*bell((side-1.13)/.23)
    -(little?7.22:6.56)*smooth((side-1.52)/.87)
 }
 const around=44
 for(let j=0;j<10;j++){
  for(let k=0;k<around;k++){
   const a=-k*tau/around,t=j/10
   const side=acos(cos(a))
   const hem=hairline(a)-1.57*bell((side-1.28)/.27)-.73*bell((side-1.89)/.41)
   const angle=acos((hem-cy)/ry)*(1-t)
   const path=a+.054*sin(PI*t)*sin(3*a)
   skull([sin(path)*sin(angle),cos(angle),-cos(path)*sin(angle)],
     -.26+.2*sin(PI*t),.27+.13*t+.038*cos(17*a))
   row(0,around,j,k)
  }
 }

 // A single pole closes the crown.
 const pole=p.length/3
 skull([0,1,0],-.26,.4)
 for(let k=0;k<around;k++){
  i.push(pole-around+k,pole-around+(k+1)%around,pole)
 }
 // A section has an elliptical cross-section with a raised, off-centre ridge.
 // Its lateral axis follows the curve, even over the back of the crown.
 function lock(A,B,D,E,width,height,tint,seed,layer=0){
  const steps=layer===2?9:12,n=layer===2?6:layer?9:11,start=p.length/3
  const split=n-(layer===2?2:3)
  const path=t=>unit(bezier(A,B,D,E,t))
  const phase=sin(seed*151),kink=.11*phase
  for(let j=0;j<=steps;j++){
   // Middle samples follow a longer arc across the back.
   const frac=j/steps,t=layer?frac+.028*sin(2*PI*frac):frac
   const axis=path(t),before=path(t-.01),after=path(t+.01)
   const side=unit(cross(after.map((q,k)=>q-before[k]),axis))
   const arch=sin(PI*t)**.82
   const tip=1-smooth((t-.68)/.32)
   const breadth=width*(.01+.36*(1-t)+arch*(.91-.19*t))
   const lift=.05+height*(.34+.66*arch)*(.58+.42*tip)
      +.31*sin(PI*t)**2-.23*(1-tip)*smooth((axis[2]+.61)/.7)
      -.07*(1-tip)*smooth((-axis[1]-.48)/.29)
      +(layer===2?.57*arch+(.81-.08*smooth(axis[2]))*smooth((t-.35)/.65):0)
      -.77*smooth(-axis[2])*(1-tip)
   const gloss=bell((t-.42-.14*phase)/.175)
   for(let k=0;k<n;k++){
    const angle=PI*(k<=split?k/split:1+(k-split)/(n-split))-.5*PI
    const u=sin(angle),v=cos(angle),shine=sin(13.23*u+.86*phase+2*t)
    const spread=((u+kink*sin(PI*t))*breadth+.44*phase*sin(t*2*PI)*arch)/9.7
    const normal=unit(axis.map((q,h)=>q+side[h]*spread))
    const rise=lift+height*(.009+arch)*(.65*v+.048*shine-.25)
    const shade=(.26+.59*max(0,v)+.21*shine+.11*phase)*(.78+.57*gloss+.13*t)
    skull(normal,rise,tint*max(.12,shade))
    row(start,n,j,k)
   }
  }
 }

 // Tapered sections fan out from the part and down towards the nape.
 const back=little?18:20
 for(let j=0;j<back;j++){
  const a=.88+(tau-1.76)*j/(back-1)
  const sign=sin(a)>0?1:-1,angle=a+.052*sin(7*j),end=hairline(a)
  const A=direction(-3.2+2.4*sin(a),11.67,1.5-2.34*cos(a))
  const B=direction(6.4*sin(a+.15),10.2,2-6.45*cos(a+.19))
  const D=fromAngle(angle+sign*.21,2.54+.89*sin(7*j))
  const E=fromAngle(angle,end-.67-.31*sin(17*j))
  lock(A,B,D,E,little?2.17:1.92,.74+.15*sin(9*j),.86+.12*cos(7*j),j,1)
  if(j%3!==0||j===0||j===back-1){
   lock(A,B,fromAngle(angle+sign*.27,5.1+sin(j)),fromAngle(angle-.08*sign,end+3.34+1.27*sin(2*j)),
     1.1+.19*sin(5*j),.61+.17*sin(j),.83+.18*sin(j*1.4),j+90,2)
  }
 }
 for(const side of [-1,1]){
  // Close-cropped sideburns end just in front of the ears.
  lock(direction(5*side,9,-4),direction(8*side,7,-3),direction(8.75*side,1,-3),
    fromAngle(1.24*side,-2.59),2.15,.48,.73,34+side,1)
 }

 // Curved fringe: the longest sections sweep from the off-centre part across
 // the forehead. Tip angles, heights and shoulders are deliberately uneven.
 const bangs=little?
  [[1.06,.42,2.34,.71],[.84,1.65,2.28,.86],[.5,2.28,2.42,1.04],
   [.17,2.31,2.77,1.12],[-.035,2.45,2.17,.91],[-1.03,-.18,2.4,.78],
   [-.86,1.31,2.23,.99],[-.59,2.3,2.39,.89]]:
  [[1.13,-.45,1.72,.57],[.99,1.22,1.76,.69],[.83,2.21,1.8,.88],
   [.54,2.39,1.73,1.08],[.32,2.36,2.06,.94],[.06,2.38,1.82,1.13],
   [-.095,2.95,1.67,.88],[-1.15,-.21,1.63,.64],[-.94,1.52,1.6,.91],
   [-.75,2.28,1.37,.8],[-.385,2.46,1.68,.96]]
 for(let j=0;j<bangs.length;j++){
  const [a,y,w,h]=bangs[j],right=a<-.24
  const part=little?-3.49:-4.05
  const sweep=right?-.26:a+.18
  const A=direction(part+.33*sin(5*j),11.8,-1.91+.49*cos(j))
  const B=direction(right?-6.65:part+.54+3.7*sweep,10.92,-5.57)
  const D=direction(right?9.1*sin(a)-1.65:8.6*sin(a)-3.92,6.5,-10.65*cos(a))
  lock(A,B,D,fromAngle(a,y),w,h,1+.13*sin(5*j),j+20)
  if(!little||j!==4){
   const move=right?-.094:.073*sin(7*j)
   lock(A,B,D,fromAngle(a+move,y+.26+.37*cos(3*j)),w*.38,h*.7,.82+.15*cos(j),57+j,2)
  }
 }
 // Shorter sections behind the fringe sit close to the skin.
 for(const a of (little?[.36,-.49]:[.69,.21,-.24,-.62])){
  const x=sin(a)*9
  lock(direction(-3.9,10,-2),direction(x*.28,10,-5),
    direction(x-(x>0?2.91:-.67),5.15,-10.31*cos(a)),fromAngle(a,2.83),
    1.72,.34,.61,51+a,1)
 }
 if(!little){
  // A broken, raised wave brushes back over the part.
  for(const [a,y,w,h] of [[.92,6.8,1.29,1.14],[1.27,8.1,.88,1.02],[.62,6.52,.74,1.28],[-1.19,4.62,.78,1.02]]){
   lock(direction(-4,11.7,-1.1),direction(a>0?-.46:-5.66,12.5,-4.86),direction(6.2*sin(a),10.1,-6.8),fromAngle(a,y),w,h,1.13,y,2)
  }
 }

 // Airy tips above the part. Rounded, fully closed cross sections let these
 // read in silhouette from behind as well as in the front camera.
 function tuft(A,B,D,E,r,shade){
  const start=p.length/3
  for(let j=0;j<=9;j++){
   const t=j/9,point=bezier(A,B,D,E,t)
   const f=unit(bezier(A,B,D,E,t+.01).map((v,k)=>v-point[k]))
   const s=unit(cross(f,[0,0,1])),up=cross(s,f)
   for(let k=0;k<6;k++){
    const a=tau*k/6,size=r*(1.02-t)**1.08
    const xyz=point.map((v,h)=>v+size*(s[h]*sin(a)+up[h]*cos(a)*1.52))
    vertex(...xyz,shade*(.79+.22*sin(a)))
    row(start,6,j,k)
   }
  }
 }
 const top=little?11.52:12.46
 tuft([-4,top-.51,-2],[-3.93,top+1.09,-1.8],[-1.8,top+1.9,-1],[1.4,top+2.1,-.42],little?.35:.92,1.08)
 tuft([-3.92,top-.82,-2],[-4.42,top+.28,-2.1],[-6.33,top+1.47,-2.35],[-7.83,top-.27,-2.41],little?.19:.22,1.21)
 tuft([-4.07,top-.43,-.6],[-4.45,top+.62,-1],[-4.19,top+1.3,-1.3],[-3.52,top+1.83,-1.88],little?.095:.18,1.07)
 for(const side of [-1,1]){
  const x=side*(little?10.35:10.57)+.15
  tuft([6*side,9,-2],[8.52*side,8.67,-1.82],[9.55*side,6.62,-2.41],[x,4.19+.35*side,-2.12],.44,1.11)
  tuft([7*side,7,-2],[8.86*side,6.1,-1.22],[10.55*side,4.47,-1.42],[x-.13*side,2.11-.41*side,-1.62],.42,.91)
 }
 if(!little){
  tuft([-2.29,top-.3,-.66],[1.12,top+2.04,-1.46],[4.52,top-.62,-1.2],[7.12,top+.2,-.96],1.12,1.04)
  tuft([-3.61,top-.66,-2.2],[-2.94,top+.84,-2.5],[-1.77,top+1.44,-2.71],[-.85,top+1.85,-2.77],.31,1.38)
  tuft([3.05,top-.85,-.2],[5.66,top+.31,-.1],[7.57,top-2,-.3],[9.65,top-3.3,-.9],.72,.98)
 }
 return {p,c,i}
}
