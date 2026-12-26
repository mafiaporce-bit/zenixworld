// Sky Gardens, the strait between The Needles and Beacon Ridge.
// Angles, profiles and rock strata are shared by the flight and rendering paths.
const {sin,cos,PI,hypot,min,max,abs,floor,ceil,atan2}=Math
export const skyStart={name:'Sky Gardens',icon:'🏞️',x:1450,y:348,z:-1690,yaw:0}
export const skyIslands=[]
const stone=(east,north,rx,rz,top,bottom,fall=null)=>{
 const n=skyIslands.length,seed=1.13+n*13.732,grounded=bottom===null
 if(grounded)bottom=-6.4
 const span=min(rx,rz),y=(bottom+top)/2
 skyIslands.push({x:skyStart.x+east,z:skyStart.z-north,y,rx,rz,top,bottom,fall,seed,grounded,
  sides:span>45?84:span>24?60:span>10?40:22,span,index:n})
}
// The approach: fly north between the twin falls.
stone(-105,353,71,76,425,209,.53)
stone(112,514,68,56,322,122,2.18)
stone(-139,176,81,88,281,null)
stone(160,224,102,65,191,null,2.48)
stone(243,377,83,72,555,275,2.82)
stone(-237,491,79,65,617,306)
stone(-147,630,66,82,231,null)
stone(-123,764,78,67,589,385,.78)
stone(73,824,43,49,426,298)
stone(-27,639,26,22,248,181)
stone(212,750,94,100,305,null,2.64)
stone(384,614,116,93,463,null)
stone(-382,275,104,83,431,null)
stone(-517,558,94,117,299,null)
stone(-411,752,48,51,399,232)
stone(-625,929,124,108,523,304,.18)
stone(473,152,95,78,624,421,2.91)
stone(477,929,106,120,650,335)
stone(-322,1013,132,97,235,null)
stone(-233,1233,104,108,481,null)
stone(-36,1142,85,68,255,null)
stone(161,1268,113,100,537,182,2.2)
stone(332,1121,66,81,368,201)
stone(-115,1540,142,126,720,434,.87)
stone(-449,1580,106,97,484,null)
stone(403,1560,155,105,413,null)
stone(744,388,99,124,764,518,2.06)
stone(-808,289,124,91,616,380)
stone(305,-105,81,82,412,227,3.44)
stone(-240,-112,84,66,327,181)
stone(-92,-230,60,58,534,359)
stone(-59,214,16,13,312,274)
stone(58,267,16,20,413,386)
stone(-84,519,21,18,466,411)
stone(67,394,16,12,249,202)
stone(27,585,11,10,322,308)
stone(-110,420,12,19,172,129)
stone(-149,423,16,18,211,172)
stone(143,563,20,22,89,40)
stone(-55,958,24,20,519,480)
stone(28,891,27,33,219,126)
stone(69,188,9,10,314,293)
stone(-144,269,10,13,387,368)
export function inGardens(x,z){return ((x-1450)/1090)**2+((z+2300)/1210)**2<1}
export const skyBands=[0,.017,.046,.079,.121,.156,.204,.246,.28,.316,.348,.385,.413,.46,.497,.53,.56,.59,.616,.649,.68,.713,.746,.77,.79,.815,.837,.85,.86,.872,.887,.905,.932,.958,.975,.989,1]
const smooth=n=>n<=0?0:n>=1?1:n*n*(3-2*n)
// Deep vertical fractures form lobes persistent over the cliff height;
// changes in local hardness allow shelves to jut out from softer beds.
export function skyPoint(b,a,v){
 const {seed:k,top,bottom,rx,rz,grounded:g}=b
 const h=top-bottom,u=min(1,(g?max(.079,v):v)/.86),f=max(0,(v-.86)/.14),w=1-f
 const q=a+.073*sin(6*u+k)+.018*sin(11*u),c=sin(9*u-k)
 const ridge=.118*sin(3*a+k)+.092*cos(5*a-2*k)+.063*sin(8*a-k)+.042*cos(11*q+k)+
     .071*abs(sin(7*q-1.47*k))+.035*cos(22*q+k)+.022*sin(31*q+2*k)
 const bed=.033*sin(2*k+17*u)+.035*cos(9*u+k)+.021*cos(38*u-k)+.012*sin(68*u+k)
 let width
 if(g)width=.715+.46*(1-u)**3+.086*c+.13*u+.088*cos(k+2*u)+bed
 else {
  const toe=smooth(u*2.56)
  width=(.23+.29*toe+.51*u+.1*sin(k+u*4)+bed)*min(1,Math.pow(u*4.9,.56))
 }
 width*=1+ridge+.084*sin(5*u+a+k)+.083*cos(2*a-4*u-k)
 width*=w
 // Each steep landform has its own small sandbank cut into the foot.
 if(g&&v<.079)width+=(1-v/.079)*min(.36,12/b.span)*(.89+.22*cos(k+6*a)+.21*sin(k+3*a))
 const x=b.x+cos(a)*width*rx,z=b.z+sin(a)*width*rz
 const rim=.92+.029*sin(3*a-2*k)+.025*cos(6*a+k)+.012*sin(13*a-k)
 const side=u+(.017*sin(PI*u)*sin(a*4+k+7*u)+.019*sin(2*PI*u)*cos(7*a-3*u+k))*(g?smooth((u-.09)*8):1)
 const rise=1-w**1.5*(1+.46*f*sin(8*f+4*a+k))
 let y=bottom+h*(v<.86?rim*side:rim+(1-rim)*rise)
 if(g&&v<.86){
  const shore=-3.92+.3*cos(k+7*a)+.11*sin(k+16*a)
  if(v<.017)y=bottom+(shore-bottom)*v/.017
  else if(v<.079)y=shore+(v-.017)/.062*1.74
  else y=-2.18+(rim*h+bottom+2.18)*(side-.079/.86)/(1-.079/.86)
 }
 return {x,y,z}
}

// Smaller limestone stacks punctuate the shallow entrance. The slot between
// their toes stays open all the way from open water into the main pass.
export const coastStart={x:1394,y:18,z:-1525,yaw:-.038,name:'Karst Coast',icon:'🌊'}
stone(-95,-85,14,17,62,null)
stone(-89,-44,9,10,39,null)
stone(0,-48,15,23,76,null)
stone(48,-74,27,40,113,null)
stone(-123,-16,34,45,119,null)
stone(-6,32,22,17,105,null)
stone(-77,30,15,19,73,null)
stone(34,111,28,27,154,null)
stone(-105,94,19,21,145,null)
stone(40,191,12,14,61,null)
stone(89,51,37,48,97,null,.33)
stone(-196,-89,27,18,98,null)
stone(-205,-12,12,16,63,null)
stone(16,-113,5,7,18,null)

// Each circular strip is made of triangles between two neighbouring
// bearings. The same samples supply the meshes and vertical flight queries.
// In a bearing-local basis, a strip is [(a,0),(0,b),(c,0),(0,d)].
const turn=2*PI,profiles=new WeakMap()
export function skyProfile(b){
 if(profiles.has(b))return profiles.get(b)
 const n=b.sides,step=turn/n,count=n*skyBands.length
 const xs=new Float32Array(count),ys=new Float32Array(count),zs=new Float32Array(count),rs=new Float32Array(count)
 const id=[]
 let bound=0
 for(let i=0;i<n;i++){
  const a=i*step,s=sin(a),c=cos(a)
  for(let j=0;j<skyBands.length;j++){
   const k=i+j*n,v=skyBands[j],p=skyPoint(b,a,v)
   xs[k]=p.x;ys[k]=p.y;zs[k]=p.z
   const r=(p.x-b.x)*c/b.rx+(p.z-b.z)*s/b.rz
   rs[k]=r;bound=max(bound,r)
   if(j){
    const h=(i+1)%n+j*n
    id.push(k-n,k,h-n,k,h,h-n)
   }
  }
 }
 const result={xs,ys,zs,rs,id:new Uint16Array(id),step,n,bound}
 profiles.set(b,result)
 return result
}
const around=[[0,0],[1,0],[-1,0],[0,1],[0,-1],[.707,.707],[.707,-.707],[-.707,.707],[-.707,-.707]]
const bounds=(x,z,b,r)=>abs(x-b.x)<b.rx*2.42+r&&abs(z-b.z)<b.rz*2.42+r
function sweep(b,x,z,lo,hi){
 const {n,step,rs,ys,bound}=skyProfile(b)
 const dx=(x-b.x)/b.rx,dz=(z-b.z)/b.rz
 const d=hypot(dx,dz)
 if(d>bound)return null
 if(d<.00001)return {lo:b.bottom,hi:b.top}
 const a=atan2(dz,dx),t=a<0?a+turn:a,i=min(n-1,floor(t/step)),h=(i+1)%n
 const angle=t-i*step,q=d/sin(step)
 const u=q*sin(step-angle),v=q*sin(angle)
 let low=Infinity,high=-Infinity
 // A grounded pillar also has a flat foot at its submerged base.
 if(b.grounded&&u/rs[i]+v/rs[h]<=1)low=b.bottom
 for(let j=0;j<skyBands.length-1;j++){
  const A=i+j*n,B=h+j*n,C=A+n,D=B+n,ra=rs[A],rb=rs[B],rc=rs[C],rd=rs[D]
  if(rb>.00001&&abs(rc-ra)>1e-8){
   const p=v/rb,w=(u-ra*(1-p))/(rc-ra)
   if(w>=-.000001&&p+w<=1.000001){
    const y=ys[A]+(ys[B]-ys[A])*p+(ys[C]-ys[A])*w
    low=min(low,y);high=max(high,y)
   }
  }
  if(rc>.00001&&abs(rd-rb)>1e-8){
   const p=u/rc,w=(v-rb*(1-p))/(rd-rb)
   if(w>=-.000001&&p+w<=1.000001){
    const y=ys[B]+(ys[C]-ys[B])*p+(ys[D]-ys[B])*w
    low=min(low,y);high=max(high,y)
   }
  }
 }
 return high===-Infinity||low>hi||high<lo?null:{lo:low,hi:high}
}
export function skyHit(x,z,lo,hi,r=0){
 if(x<280-r||x>2500+r||z> -1250+r||z< -3600-r)return null
 for(const b of skyIslands){
  if(lo>b.top||hi<b.bottom||!bounds(x,z,b,r))continue
  for(let i=0;i<(r>0?9:1);i++){
   const [u,v]=around[i]
   const h=sweep(b,x+r*u,z+r*v,lo,hi)
   if(h&&h.lo<=hi&&h.hi>=lo){
    const q=hypot(x-b.x,z-b.z)||1
    return {...h,type:'cliff',nx:(x-b.x)/q,nz:(z-b.z)/q}
   }
  }
 }
 return null
}
export function skyFloor(x,z,limit=Infinity){
 if(x<280||x>2500||z> -1250||z< -3600)return -Infinity
 let y=-Infinity
 for(const b of skyIslands){
  if(b.bottom>limit||!bounds(x,z,b,0))continue
  const h=sweep(b,x,z,-Infinity,limit)
  if(h&&h.hi<=limit)y=max(y,h.hi)
 }
 return y
}
