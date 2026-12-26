import * as T from './three.js'
import {gardens,reefFloor} from './pod.js'
import {coast} from './geography.js'

// Scattered coral bommies grow on the sunlit crest of each sandy shelf.
// All branching colonies of the same kind share one instanced draw.
export function makeGardens(world,clock,ripples,day){
 const {sin,cos,PI,hypot,max,min}=Math,tau=2*PI
 const group=new T.Group();group.name='Coral gardens';world.add(group)
 let seed=61552
 const rnd=()=> (seed=seed*16807%2147483647)/2147483647
 const water={value:0}
 const mat=new T.ShaderMaterial({
  side:T.DoubleSide,vertexColors:true,
  uniforms:{clock,flow:{value:ripples},water},
  vertexShader:`
   uniform float clock;
   varying vec3 p,n,shade;
   void main(){
    vec3 q=position;
    shade=color;
    #ifdef USE_INSTANCING
     if(color.g>color.r*1.96&&color.g>1.1*color.b){
      q.x+=max(0.,q.y-.16)*.10*sin(1.53*clock+position.y*1.68+position.z+instanceMatrix[3].x);
     }
     p=(instanceMatrix*vec4(q,1.)).xyz;n=normalize(mat3(instanceMatrix)*normal);
     shade*=instanceColor;
    #else
     p=q;n=normal;
    #endif
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying vec3 p,n,shade;
   uniform float clock,water;
   uniform sampler2D flow;
   void main(){
    vec2 w=p.xz+.37*p.y;
    vec4 surf=texture2D(flow,w*.071+.014*clock);
    vec4 light=texture2D(flow,w*.12-.018*clock+.082*surf.xy);
    vec4 pores=texture2D(flow,w*.53);
    float sun=clamp(dot(normalize(n),vec3(.24,.89,-.39)),0.,1.);
    float shimmer=(.6*surf.b+.88*light.b)*smoothstep(-28.,-14.,p.y);
    float dist=distance(p,cameraPosition);
    vec3 col=shade*(.52+sun*.46+.29*pores.g+.51*pores.b+.29*light.r);
    col*=vec3(.85,1.,.97)+vec3(.79,1.1,1.2)*shimmer;
    col+=vec3(.007,.039,.05);
    col=mix(col,vec3(.001,.075,.122),water*.97*smoothstep(6.,66.,dist));
    col*=${day?'1.':'.38'};
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`
 })
 const tmp=new T.Object3D(),matrix=new T.Matrix4(),frustum=new T.Frustum(),ball=new T.Sphere()
 const sites=[],batches=[]
 let P=[],C=[],I=[]
 function vertex(x,y,z,colour,l){
  const k=colour.isColor?colour:new T.Color(colour)
  P.push(x,y,z);C.push(k.r*l,k.g*l,k.b*l)
 }
 function patch(n,m,point){
  let off=P.length/3
  for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
   vertex(...point(tau*i/n,j))
   if(j<m){const a=off+j*n+i,b=off+j*n+(i+1)%n;I.push(a,a+n,b,b,a+n,b+n)}
  }
 }
 function finish(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(P,3))
  g.setAttribute('color',new T.Float32BufferAttribute(C,3))
  g.setIndex(I);g.computeVertexNormals()
  P=[];C=[];I=[]
  return g
 }
 function tube(x,y,z,dx,dy,dz,r,s,col,tip,n=6){
  const axis=new T.Vector3(dx,dy,dz).normalize(),u=new T.Vector3(0,0,1).cross(axis).normalize(),v=u.clone().cross(axis)
  patch(n,2,(a,j)=>{
   const t=j*.5,b=[r,s,.006][j],q=u.clone().multiplyScalar(b*cos(a)).addScaledVector(v,b*sin(a))
   return [x+t*dx+q.x,y+t*dy+q.y,z+t*dz+q.z,j===2?tip:col,.63+.41*t]
  })
 }
 function mound(){
  const phase=rnd()*tau
  patch(16,8,(a,j)=>{
   const g=sin(a*5+.5*j+phase)*.12+cos(a*3+.78*j)*.14
   const r=(1+g)*cos((j-2)/6*PI*.5)
   return [r*cos(a),.69*sin((j-2)/6*PI*.5)+.13*g,r*sin(a),0x266e66,.37+j*.055+g*.66]
  })
 }
 for(let i=0;i<8;i++){
  const color=[0xfb795a,0xe05678,0xf2a642,0x9869c4,0xef6564,0x31a78d,0xd66ea1,0x66a7e2][i]
  const tip=[0xffb588,0xffb1be,0xffd986,0xdcbfff,0xffbe91,0xaeed83,0xffb1bd,0x87edd9][i]
  mound()
  if(i<3){
   // Branching staghorn colonies. A bright tip marks new growth.
   for(let j=0;j<12;j++){
    const a=j*2.4,x=.39*sin(a),z=.39*cos(a),h=.45+rnd()*.48
    tube(x,.37,z,x,h,z,.087,.075,color,tip)
    for(let k=0;k<3;k++){
     const b=a+tau*k/3,dx=cos(b)*.21,dz=sin(b)*.21
     tube(x*1.67,.37+h*.67,z*1.67,dx,.19+.46*rnd(),dz,.066,.04,color,tip,5)
    }
   }
  }else if(i<6){
   // Layered, scalloped table corals with a pale rim and cupped centres.
   for(let j=0;j<7;j++){
    const b=j*2.4,x=.48*sin(b),z=.48*cos(b),h=.48+.101*j
    tube(x,.22,z,0,h-.19,0,.152,.091,color,color)
    patch(21,4,(a,k)=>{
     const r=[.07,.57,.64,.51,.032][k]*(1+.067*sin(7*a+b)+.036*cos(3*a))
     const v=h+[0,.11,.17,.128,.083][k]+r*(.18*cos(a+b)+.034*sin(4*a+b))
     return [x+r*cos(a),v,z+r*sin(a),k===2?tip:color,[.46,.81,1.19,1,.76][k]]
    })
   }
  }else{
   // Hollow trumpet sponges.
   for(let j=0;j<14;j++){
    const b=2.4*j,x=.56*sin(b),z=.56*cos(b),h=.41+.89*rnd()
    patch(10,6,(a,k)=>{
     const r=[.06,.11,.167,.149,.116,.092,.043][k],p=[0,.42,.87,1,.99,.87,.44][k]
     return [x*(1+.38*p)+cos(a)*r,.35+h*p+.034*sin(3*a+b),z*(1+.38*p)+sin(a)*r,k>4?0x402248:k===4?tip:color,k>4?.44:1]
    })
   }
  }
  for(let j=0;j<14;j++){
   const a=j*2.4,x=cos(a),z=sin(a),h=.56+rnd()*.67
   patch(3,4,(b,k)=>{
    const r=.06*(1-k/4)
    return [x*(.88+.076*k)+r*cos(b),.04+k*h*.25,z*(1+.055*k)+r*sin(b),0x4dbd73,.39+.19*k]
   })
  }
  const m=new T.InstancedMesh(finish(),mat,180)
  group.add(m);m.frustumCulled=false;m.setColorAt(0,new T.Color(0xffffff))
  batches.push(m)
 }
 for(const [cx,cz,R] of gardens){
  const spots=[],colonies=[]
  // Sandy openings between the colonies form winding swim lanes.
  for(let i=0;i<37;i++){
   const a=i*2.397,d=(.1+.8*rnd()**.54)*R,x=cx+cos(a)*d,z=cz+sin(a)*d
   if(coast(x,z)>-12)continue
   const r=2.2+rnd()*3.8
   spots.push([x,z,r])
   for(let j=0;j<10;j++){
    const h=j*2.4,b=r*Math.sqrt(j*.1),X=x+b*cos(h),Z=z+b*sin(h)
    const size=(.58+rnd()*.67)*r*.41*(1.17-j*.033)
    colonies.push([X,reefFloor(X,Z)-.089,Z,size,rnd()*tau,(i+(rnd()*4|0))%8,new T.Color(.77+rnd()*.29,.8+rnd()*.33,.72+rnd()*.44)])
   }
  }
  const N=78,side=R*1.67
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
   const x=cx+side*(2*i/N-1),z=cz+side*(2*j/N-1),y=reefFloor(x,z)
   const dist=hypot(x-cx,z-cz)
   let light=.79+.14*sin(x*.41+z*.21)+.09*rnd()
   for(const [X,Z,r] of spots){
    const d=((x-X)**2+(z-Z)**2)/(r*r)
    if(d<2.4)light*=.48+.52*min(1,d*.54)
   }
   vertex(x,y,z,0x56b2a6,light)
   if(i<N&&j<N&&dist<side-1){
    const k=i+j*(N+1);I.push(k,k+N+1,k+1,k+1,k+N+1,k+N+2)
   }
  }
  const m=new T.Mesh(finish(),mat)
  group.add(m);sites.push({cx,cz,m,colonies})
 }
 const counts=[]
 return (cam,s)=>{
  water.value=+!!s.underwater
  group.visible=s.y<207
  if(!group.visible)return
  matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  frustum.setFromProjectionMatrix(matrix)
  counts.length=0;for(const b of batches)counts.push(0)
  for(const {cx,cz,m,colonies} of sites){
   const near=hypot(s.x-cx,s.z-cz)
   m.visible=near<223
   if(near>170)continue
   for(const [x,y,z,scale,a,id,color] of colonies){
    if(counts[id]>=180)continue
    ball.center.set(x,y,z);ball.radius=scale*2.5
    if(!frustum.intersectsSphere(ball))continue
    const d=cam.position.distanceTo(ball.center)
    if(d>146||d>78&&scale<1.1||d>109&&scale<1.73)continue
    const b=batches[id],j=counts[id]++
    tmp.position.set(x,y,z);tmp.rotation.set(0,a,0);tmp.scale.setScalar(scale);tmp.updateMatrix()
    b.setMatrixAt(j,tmp.matrix);b.setColorAt(j,color)
   }
  }
  batches.forEach((m,i)=>{
   m.visible=!!counts[i];m.count=counts[i]
   if(m.visible){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
  })
 }
}
