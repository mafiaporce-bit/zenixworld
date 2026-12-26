// Wind riders. Local +Z faces the sea in the roost. World yaw follows the
// same convention as the aircraft, with zero looking down negative Z.
import * as T from './three.js'
const {PI,sin,cos,abs,max,min,pow}=Math,TAU=2*PI,V=T.Vector3
export const lair={x:3408,y:2.3,z:2340,yaw:PI}
const hide=0x155363,scale=0x17707a,deep=0x0f2c43,jade=0x45bea7,
 ivory=0xf1d59b,gold=0xe3a343,umber=0x48291d,snow=0xede6ca
function randomizer(seed){
 return ()=>{seed=seed*16807%2147483647;return seed/2147483647}
}
function surface(day,stone=false,skin=0){
 const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 m.userData.organic=skin
 m.extensions={...m.extensions,derivatives:true}
 m.customProgramCacheKey=()=>'rider-'+day+stone+skin
 m.onBeforeCompile=s=>{
  s.vertexShader='attribute float glow;\n'+s.vertexShader.replace('#include <color_vertex>',`
   #include <color_vertex>
   vec3 n=normalize(mat3(modelMatrix)*normal+vec3(1e-6));
   vec3 l=normalize(vec3(.166,.42,-1.));
   vec3 v=normalize(cameraPosition-(modelMatrix*vec4(position,1.)).xyz);
   float diffuse=max(0.,dot(n,l)),rim=pow(1.-min(1.,abs(dot(v,n))),3.);
   float spec=pow(max(0.,dot(n,normalize(l+v))),24.);
   vec3 light=${day?'vec3(.56,.79,1.02)*(.75+.23*n.y)+vec3(1.41,1.16,.74)*diffuse':'vec3(.22,.44,.85)*(.7+.24*n.y)+vec3(.5,.54,.8)*diffuse'};
   vColor.rgb=vColor.rgb*(light+glow)+vec3(.44,.68,.84)*(.072*rim+.21*spec);
  `)
  if(skin){
   s.vertexShader='attribute vec3 restSkin,grain;varying vec3 skinP,skinUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n skinP=restSkin;skinUV=grain;')
   s.fragmentShader=`
    varying vec3 skinP,skinUV;
    float fleck(vec2 p){
     vec3 q=fract(p.xyx*vec3(.1031,.1099,.0927));
     q+=dot(q,q.yzx+33.33);
     return fract((q.x+q.y)*q.z);
    }
    float cloud(vec2 q){
     vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
     return mix(mix(fleck(i),fleck(i+vec2(1.,0.)),f.x),mix(fleck(i+vec2(0.,1.)),fleck(i+1.),f.x),f.y);
    }
   `+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 q=skinP.xz+skinP.y*vec2(.35,.76);
    float grain0=cloud(q*4.)-.5,grain1=cloud(17.*q)-.5;
    vec3 detailN=abs(normalize(cross(dFdx(skinP),dFdy(skinP))+vec3(1.e-8)));
    if(skinUV.z<-.5){
     diffuseColor.rgb*=1.03;
    }else if(skinUV.z>1.5){
     // A pale shaft, crossing vanes and a fine fringe on each feather.
     float x=abs(skinUV.x),v=skinUV.y;
     float barb=sin(124.*v-15.*x+3.*grain0);
     float shaft=1.-smoothstep(.009,.081+fwidth(x),x);
     float sheen=mix(1.,smoothstep(.79,.98,x),v*.55);
     diffuseColor.rgb*=.84+.19*sheen+.31*grain0+.15*grain1+.128*barb*(1.-smoothstep(.015,.08,fwidth(v)));
     diffuseColor.rgb+=vec3(.128,.104,.068)*shaft*(1.-v);
    }else if(skinUV.z>.5){
     // Radial veins and fine tension folds in the translucent sail.
     float u=skinUV.x,v=skinUV.y;
     float capillary=v*7.+.16*grain0+.064*grain1+.19*sin(u*5.);
     float vein=1.-smoothstep(0.,.085+fwidth(capillary),abs(fract(capillary)-.5));
     float web=sin(11.*v+grain0*.29)*sin(38.*v+grain1*.44);
     diffuseColor.rgb*=.91+.37*grain0+.24*grain1-.23*vein+.105*web;
     diffuseColor.rgb+=vec3(.096,.031,.012)*smoothstep(.3,.84,u);
    }else{
     ${skin===1?`
     // Rounded shields overlap in staggered rows. Rest coordinates keep
     // the pattern attached to the moving tail and forearm bones.
     vec2 uv0=detailN.y>max(detailN.x,detailN.z)?skinP.xz:detailN.x>detailN.z?skinP.zy:skinP.xy;
     vec2 tile=uv0*vec2(6.6,7.7)+.19*grain0;
     float lod=1.-smoothstep(.31,.95,max(fwidth(tile.x),fwidth(tile.y)));
     tile.x+=.5*mod(floor(tile.y),2.);
     vec2 st=fract(tile)-.5;
     float k=length(st*vec2(1.,.88));
     float rim=smoothstep(.32,.5,k);
     float glint=smoothstep(.15,.39,k)*(1.-rim)*smoothstep(-.24,.24,st.y);
     float enamel=1.-.33*rim+.37*glint+.28*(fleck(floor(tile))-.5);
     diffuseColor.rgb*=mix(.94,enamel,lod)+.29*grain0+.15*grain1;
     diffuseColor.rgb+=vec3(.02,.045,.042)*glint*lod;
     `:`
     diffuseColor.rgb*=.99+.31*grain1+.18*grain0;
     `}
    }
   `)
  }
  if(stone){
   s.vertexShader='varying vec3 rockPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n rockPoint=position;')
   s.fragmentShader=`
    varying vec3 rockPoint;
    float crag(vec2 p){
      vec3 v=fract(p.xyx*.1031);
      v+=dot(v,v.yzx+31.32);return fract((v.x+v.y)*v.z);
    }
    float vein(vec2 p){
      vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(crag(i),crag(i+vec2(1.,0.)),f.x),mix(crag(i+vec2(0.,1.)),crag(i+1.),f.x),f.y);
    }
   `+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 p=rockPoint;
    vec2 q=vec2(p.x+.63*p.z,p.y-.43*p.z);
    float b=vein(q*.58)+.52*vein(q*1.74)+.26*vein(q*5.41)+.14*vein(q*16.);
    float crack=smoothstep(.02,.17,abs(sin(p.y*1.97+q.x*.72+2.6*b)));
    diffuseColor.rgb*=vec3(.47+.58*b)*(.57+.43*crack);
    diffuseColor.rgb+=vec3(.041,.068,.023)*smoothstep(1.23,1.65,b)*smoothstep(1.,10.,p.y);
   `)
  }
 }
 return m
}
function sculpture(parent,mat){
 const P=[],C=[],I=[],G=[],UV=[],colour=new T.Color()
 function pt(x,y,z,col,k=1,glow=0,u=0,v=0,tag=0){
  UV.push(u,v,tag)
  P.push(x,y,z);colour.set(col).multiplyScalar(k);C.push(colour.r,colour.g,colour.b);G.push(glow)
  return G.length-1
 }
 function quad(a,b,c,d){I.push(a,b,c,a,c,d)}
 // A swept section has a center, width, depth, pigment and optional radiance.
 function tube(path,n=10){
  const pts=path.map(p=>new V(...p.slice(0,3)))
  let left
  for(let j=0;j<path.length;j++){
   const p=pts[j],q=path[j],axis=pts[min(pts.length-1,j+1)].clone().sub(pts[max(0,j-1)]).normalize()
   if(!left)left=abs(axis.x)<.84?new V(1,0,0):new V(0,1,0)
   left.addScaledVector(axis,-left.dot(axis)).normalize()
   const up=new V().crossVectors(axis,left)
   for(let i=0;i<n;i++){
    const a=i*TAU/n,b=q[3]*cos(a),d=q[4]*sin(a)
    const index=pt(p.x+b*left.x+d*up.x,p.y+b*left.y+d*up.y,p.z+b*left.z+d*up.z,q[5],q[6]||1,q[7]||0)
    if(j) {
     const l=i?index-1:index+n-1
     quad(l-n,index-n,index,l)
    }
   }
  }
 }
 function bulb(x,y,z,w,h,d,col,k=1,g=0,n=10){
  const path=[]
  for(let j=0;j<=6;j++){
   const a=PI*j/6,s=max(.002,sin(a))
   path.push([x,y,z-d*cos(a),w*s,h*s,col,k,g])
  }
  tube(path,n)
 }
 function thorn(a,b,c,r,col,end=ivory,n=8){
  tube([[...a,r,r,col,.7],[...b,r*.68,r*.7,col],[...c,.007,.007,end,1.4]],n)
 }
 function finish(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(P,3))
  if(mat.userData.organic){
   g.setAttribute('restSkin',new T.Float32BufferAttribute(P,3))
   g.setAttribute('grain',new T.Float32BufferAttribute(UV,3))
  }
  g.setAttribute('color',new T.Float32BufferAttribute(C,3))
  g.setAttribute('glow',new T.Float32BufferAttribute(G,1))
  g.setIndex(I);g.computeVertexNormals()
  const mesh=new T.Mesh(g,mat)
  parent.add(mesh);return mesh
 }
 return {pt,quad,tube,bulb,thorn,finish}
}
function wyrm(root,mat){
 const mesh=sculpture(root,mat),{tube,bulb,thorn}=mesh
 tube([[0,-.22,-3.5,.44,.5,deep],[0,-.04,-2.42,.93,.84,hide],[0,0,-1.12,1.45,1.26,scale],
  [0,.05,.34,1.6,1.46,hide],[0,.24,1.47,1.29,1.38,scale],[0,.67,2.23,.83,1.05,hide],
  [0,1.33,2.86,.68,.78,scale],[0,1.87,3.55,.65,.69,scale],[0,2.04,4.18,.69,.63,deep]],22)
 for(let j=0;j<12;j++){
  const f=j/11,z=-2.58+f*5.88
  const y=.71+.81*sin(f*PI*.94)+1.1*f**4
  const h=.28+.43*f+.35*sin(PI*f)**2
  if(z<-.28||z>2.2)thorn([0,y-.27,z],[0,y+h*.52,z-.31],[0,y+h,z-.64],.24,hide,jade)
  for(const s of [-1,1]){
   const w=.46+.87*sin(PI*f)
   bulb(w*s*.73,y-.34,z,.31,.24,.47,j%2?scale:hide,1.15,0,7)
   const X=w*s*.73
   if(z<-.28||z>2.2)thorn([X,y-.32,z+.21],[X*1.062,y-.098,z],[X*1.135,y-.084,z-.47],.165,scale,0x89b9a0,8)
  }
 }
 // Nested breast plates, a ridge of swept horns and a luminous lateral crest.
 for(let j=0;j<9;j++){
  const f=j/8
  bulb(0,-1.16+2.48*f**1.45,.55+3.36*f,1.02-.58*f,.24,.47,j%2?0xbd8647:gold,.8)
 }
 mesh.finish()
 const skull=new T.Group();root.add(skull);skull.position.set(0,2.07,3.85)
 const head=sculpture(skull,mat)
 const eyes=sculpture(skull,mat)
 head.bulb(0,.13,.57,1.02,.96,1.13,scale,1,0,22)
 head.tube([[0,.1,.8,.94,.69,scale],[0,.05,1.32,.82,.52,hide],[0,-.02,1.9,.7,.4,scale],[0,.01,2.2,.57,.31,hide],[0,.015,2.275,.31,.232,hide],[0,.01,2.31,.006,.006,scale]],16)
 head.bulb(0,-.33,1.49,.73,.146,.795,0x271725)
 head.bulb(0,-.51,1.29,.73,.21,.94,0xae7746)
 for(const s of [-1,1]){
  const b=head.bulb,t=head.thorn
  head.tube([[s*.49,.62,.1,.3,.32,deep],[s*.84,1.18,-.33,.27,.24,0xbc8040],
   [s*1.09,1.54,-1.03,.19,.17,gold],[s*1.27,1.75,-1.69,.009,.009,ivory]],10)
  for(let j=0;j<4;j++)t([s*.79,.58-.29*j,.43],[s*1.15,.7-.37*j,-.12],[s*(1.56-.09*j),1-.56*j,-.89],.24,scale,jade)
  b(s*.714,.32,1.24,.294,.277,.295,deep)
  eyes.bulb(s*.747,-.005,1.323,.222,.188,.252,0xca7115,1,.7,16)
  eyes.bulb(s*.754,0,1.459,.157,.162,.124,0xf8b942,1,.55,16)
  for(let k=0;k<7;k++){
   const a=k*PI/6
   b(s*(.728+.198*cos(a)),.349+.216*sin(a),1.386,.092,.066,.103,k%2?0x156671:0x277574,.89,0,7)
  }
  eyes.bulb(s*.766,.007,1.553,.079,.143,.066,0x120d0a)
  eyes.bulb(s*.802,.087,1.576,.029,.027,.043,0xfffff0,1,1.1)
  t([s*.34,.66,1.29],[s*.72,.64,1.22],[s*1.12,.87,.43],.175,hide,jade)
  b(s*.36,.226,2.063,.18,.087,.163,scale)
  b(s*.36,.25,2.113,.106,.069,.133,0x0d2025)
  for(let j=0;j<5;j++){
   const x=.16+.124*j
   t([x*s,.817,.98-j*.013],[s*x*1.08,1.01,.58],[s*x*1.19,1.14-j*.037,.01-j*.14],.13,hide,jade)
  }
  t([s*.526,-.2,1.92],[s*.56,-.39,1.89],[s*.54,-.55,1.81],.09,ivory)
  t([s*.28,-.68,1.14],[s*.29,-.95,.69],[s*.31,-1.15,.21],.105,gold)
 }
 for(let i=0;i<3;i++)head.thorn([0,.84,.83-i*.39],[0,1.02,.63-i*.39],[0,1.24,.38-i*.38],.16,hide,jade)
 head.finish()
 const iris=eyes.finish()
 iris.position.y=.34
 iris.geometry.attributes.grain.array.fill(-1)
 const tail=sculpture(root,mat),rings=[]
 for(let j=0;j<=23;j++){
  const f=j/23,z=-2.4-8.04*f,r=.84*(1-f)**1.26+.05
  const x=.8*sin(f*4.8)*f,y=-.02-.73*sin(PI*f)+.24*f
  rings.push([x,y,z,r,r,j%2?hide:scale])
  if(!(j%2))tail.thorn([x,y+r*.78,z],[x,y+r+.25,z-.19],[x,y+r+.46-.24*f,z-.38],r*.23,scale,jade)
 }
 tail.tube(rings.reverse(),12)
 for(const s of [-1,1])tail.thorn([-.68,.07,-9.43],[-.75+s*.4,.28,-10.08],[-.7+s*.69,.58,-10.76],.19,hide,jade)
 const tailMesh=tail.finish(),base=tailMesh.geometry.attributes.position,src=base.array.slice()
 const feet=[]
 for(const s of [-1,1])for(const fore of [-1,1]){
  const limb=new T.Group();root.add(limb);feet.push(limb)
  limb.position.set(1.04*s,-.14,fore*1.43)
  const m=sculpture(limb,mat)
  m.tube([[0,.03,0,.45,.48,hide],[s*.56,-.69,.24,.53,.5,scale],[s*.67,-1.31,-.24,.39,.37,hide],
   [s*.57,-2.14,-.3,.26,.25,deep],[s*.69,-2.88,.09,.34,.29,scale]],11)
  m.bulb(s*.65,-3.02,.19,.58,.28,.85,hide)
  m.bulb(s*.65,-3.18,.186,.411,.137,.61,deep)
  for(let k=-1;k<=1;k++){
   m.bulb(s*.65+k*.257,-3.136,.71,.185,.144,.38,scale)
   m.bulb(s*.65+k*.257,-3.24,.67,.136,.076,.239,deep)
  }
  for(let i=-1;i<=1;i++)m.thorn([s*.64+i*.29,-3,.63],[s*.64+i*.36,-3.02,1.02],[s*.64+i*.43,-3.29,1.3-abs(i)*.17],.147,gold)
  m.finish()
 }
 return (t,flight,bank=0)=>{
  const blink=max(0,1-abs((t+.78)%5.7-.19)/.13)
  iris.scale.y=1-.979*blink*blink
  skull.rotation.set(.05*sin(t*1.64),sin(t*.83)*(flight?.04:.21)-.24*bank,.024*cos(t*.6)-.47*bank)
  for(const limb of feet){
   const fore=limb.position.z>0
   limb.rotation.x=flight?(fore?.83:1.19)+.087*sin(t*2.93-(fore?.42:1.12)):0
   limb.rotation.z=flight?-.08*limb.position.x:0
  }
  for(let j=0;j<src.length;j+=3){
   const f=max(0,(-src[j+2]-2.4)/8)
   base.array[j]=src[j]+1.19*f*sin(t*1.7-3.3*f)-3.99*bank*f*f
   base.array[j+1]=src[j+1]+(flight?.73*sin(t*2-3*f):-1.62)*f
  }
  base.needsUpdate=true
 }
}
// A cambered feather with a central rachis, asymmetric taper and flat,
 // separated terminal vanes. One surface covers either viewing side.
function feather(m,s,x,y,z,width,d,sweep,flex,base,mid,tip,brightness){
 const n=9
 for(let j=0;j<=n;j++){
  const v=j===n-1?.967:j===n-2?.895:j/n
  const w=width*(.75+.35*sin(2.44*v))*Math.sqrt(1-.999*v**9)
  const X=x+sweep*v*(.8+.2*v),Y=y+.086*sin(PI*v)+flex*v*v
  for(let k=-2;k<=2;k++){
   const u=k*.5,off=u*w*(k>0?.83:1.09)
   const idx=m.pt(s*(X+off),Y-.024*u*u+.017*u,z-d*v+off*sweep*.32,
    j<2?base:j<n-1?mid:tip,brightness*(1-.18*abs(u)),0,u,v,2)
   if(j&&k>-2){
    if(s>0)m.quad(idx-6,idx-5,idx,idx-1)
    else m.quad(idx-6,idx-1,idx,idx-5)
   }
  }
 }
}
function eagle(root,mat){
 const m=sculpture(root,mat)
 m.tube([[0,0,-1.32,.09,.08,umber],[0,.02,-1.04,.32,.26,0x36251d],[0,0,-.6,.415,.38,umber],
  [0,0,.13,.486,.47,0x523225],[0,.014,.56,.455,.422,umber],[0,.109,.85,.371,.339,snow]],18)
 const head=new T.Group();root.add(head);head.position.set(0,.18,1.07)
 const h=sculpture(head,mat)
 h.bulb(0,0,0,.419,.399,.598,0xd8d5c7,1,0,16)
 h.tube([[0,.01,.393,.244,.165,0xc78720],[0,.04,.566,.211,.151,gold],[0,.025,.741,.135,.12,0xfbad1f],[0,-.115,.84,.079,.073,0xbf780e],[0,-.241,.815,.012,.01,0xd69719]],12)
 h.bulb(0,-.107,.549,.171,.054,.226,0x674227)
 for(const s of [-1,1]){
  h.bulb(s*.28,.085,.354,.099,.1,.107,0x2c2217)
  h.bulb(s*.306,.085,.399,.082,.07,.082,0xc78f31)
  h.bulb(s*.334,.09,.427,.045,.052,.05,0x171310)
  h.bulb(s*.355,.115,.465,.011,.014,.017,0xfdfaf1,1,1)
  h.tube([[s*.163,.112,.427,.073,.055,snow],[s*.31,.17,.318,.097,.045,0xe3ddcb],[s*.373,.179,.123,.058,.067,0xe8dfcb],[s*.367,.154,.034,.005,.003,0xc9b9a1]],10)
  h.bulb(.133*s,.115,.596,.033,.021,.042,0x95652a)
  for(let j=0;j<5;j++){
   const x=.092+.055*j
   h.thorn([s*x,.295-.012*j,-.182],[s*x,.253-.018*j,-.414],[s*x,.216-.03*j,-.77-.051*cos(j*2)],.077,0xd9d2b7,0xb8b19e)
  }
  for(let j=0;j<7;j++)h.thorn([s*.251,.28-.081*j,.08],[s*.308,.28-.085*j,-.26],[s*.361,.3-.091*j,-.6-.055*cos(j*2.1)],.098,snow,0xbda880)
  m.bulb(s*.246,-.184,-.631,.168,.181,.346,umber)
  m.thorn([s*.18,-.17,-.47],[s*.23,-.38,-.81],[s*.3,-.36,-1.3],.084,gold)
  for(let j=-1;j<=1;j++)m.thorn([s*.27+j*.06,-.35,-1.04],[s*.3+j*.067,-.419,-1.26],[s*.31+j*.073,-.334,-1.38],.036,gold,deep)
  for(let j=0;j<7;j++)feather(m,s,.023+.043*j,.012+.004*j,-.81,.098,1.45-.165*(j/6)**2,.099*j,.102,umber,0xcac3b0,0xe5e2ce,.9)
 }
 h.finish()
 const torso=m.finish(),positions=torso.geometry.attributes.position,src=positions.array.slice()
 const fan=torso.geometry.attributes.grain.array
 return (t,bank,speed)=>{
  // Open the tail against a climb, tuck it in a fast glide, and cant
  // the fan into a turn. The saddle and spine stay stationary.
  const tuck=min(1,speed/68),lift=.08+.11*sin(4.3*t-1.3)+.24*tuck
  for(let j=0;j<fan.length;j+=3){
   if(fan[j+2]!==2)continue
   const u=fan[j+1]
   positions.array[j]=src[j]*(1+u*(.11-.32*tuck))+bank*.45*u
   positions.array[j+1]=src[j+1]+u*(lift+src[j]*bank)
  }
  positions.needsUpdate=true
  head.rotation.set(.055*sin(t*2.66),.16*sin(t*1.48)-.52*bank,-.72*bank)
 }
}
function pinions(root,mat,bird){
 const m=sculpture(root,mat),r=randomizer(772)
 for(const s of [1,-1]){
  if(bird){
   // Round the leading edge over the forearm and arc the wrist forward.
   const spar=[]
   for(let j=0;j<13;j++){
    const f=j/12
    spar.push([s*(.165+3.24*f),.182+.19*f,.593-.19*f+.413*sin(PI*f),
      .168-.126*f,.178-.131*f,0x4e372a,.82+.16*cos(j)])
   }
   m.tube(spar,10)
   for(let layer=0;layer<3;layer++){
    const n=layer?24:18
    for(let i=0;i<n;i++){
     const f=i/(n-1),finger=max(0,(f-.62)/.38),x=.175+3.2*f
     const z=.62-.19*f+.413*sin(PI*f),y=.152+.195*f+layer*.049
     const d=(1.97+.137*r()-.29*f-.933*finger**2)*(1-.304*layer)
     const sweep=(.124+.19*f+1.214*finger**1.5)*(1-.356*layer)
     const w=.195-.028*layer
     feather(m,s,x,y,z,w,d,sweep,.081+.19*finger+.043*r(),
       0x563722,layer?0x583c29:0x322924,layer?0x936643:0x272224,.846+.34*r())
    }
   }
   continue
  }
  const elbow=[3.5*s,1.39,.42],wrist=[6.41*s,2.21,1.65]
  m.tube([[s,0,1.07,.47,.45,hide],[2.17*s,.67,.71,.43,.37,scale],[...elbow,.32,.31,hide],
   [4.94*s,1.86,1.07,.25,.25,scale],[...wrist,.29,.28,hide]],10)
  const tips=[[13.38,.94,-1.71],[11.31,.34,-4.44],[8.04,.16,-5.34],[4.8,.03,-4.92],[1.31,-.28,-2.43],[1.17,.08,.78],[3.5,1.39,.42]]
  for(let j=0;j<tips.length;j++){
   const a=tips[j],b=tips[j+1]
   if(j<5)m.thorn(wrist,[(6.41+a[0])*.5*s,1.3+a[1]*.5,(1.65+a[2])*.5],[s*a[0],a[1],a[2]],j?.174:.238,hide,j?jade:gold)
   if(!b)continue
   const n=9
   for(let i=0;i<=n;i++)for(let k=0;k<=n;k++){
    const u=i/n,v=k/n,fold=sin(PI*v)
    const x=(6.41*(1-u)+(a[0]*(1-v)+b[0]*v)*u)*s
    const y=2.21*(1-u)+(a[1]*(1-v)+b[1]*v)*u+sin(PI*u)*(.21-.45*fold)
    const z=1.65*(1-u)+(a[2]*(1-v)+b[2]*v)*u+(j<4?.83:0)*fold*u*u
    const col=k===0||k===n?0x783220:i===n?0x9e4721:u>.67?0xf59639:u>.26?0xd45f24:0x863c23
    const idx=m.pt(x,y,z,col,.74+.33*fold+.058*r(),.11,u,v,1)
    if(i&&k){
     if(s>0)m.quad(idx-n-2,idx-1,idx,idx-n-1)
     else m.quad(idx-n-2,idx-n-1,idx,idx-1)
    }
   }
  }
  m.thorn(wrist,[6.76*s,2.81,1.93],[7.31*s,3.18,2.08],.19,gold)
 }
 const body=m.finish(),g=body.geometry,p=g.attributes.position,source=p.array.slice()
 body.frustumCulled=false
 // Integrated bend across the wrist instead of a sharp hinge. The
 // outer primaries lag a downstroke, then twist open on recovery.
 const reach=bird?.18:1.17,hinge=bird?1.79:5.19,width=bird?.66:1.39,span=bird?4.45:12.21
 const weights=new Float32Array(source.length)
 for(let j=0;j<source.length;j+=3){
  const d=max(0,abs(source[j])-reach)
  weights[j]=d
  weights[j+1]=d>hinge+width?d-hinge:max(0,d-hinge+width)**2/(4*width)
  weights[j+2]=min(1,d/span)**2
 }
 return (t,flight,speed,boost,bank=0)=>{
  const phase=t*(bird?4.3:2.93),stroke=phase+.175*sin(phase-.77)
  const glide=min(1,max(0,(.52+.78*sin(t*(bird?.87:.69)))*min(1,speed/(bird?22:37))))
  const active=flight?(boost?1:.91-.82*glide):.108
  const inner=(flight?.089:.48)+.51*sin(stroke)*active
  const outer=(flight?.045:-.54)+.768*sin(stroke-1.04)*active
  const ix=cos(inner),iy=sin(inner),ox=cos(outer),oy=sin(outer)
  const pull=active*cos(stroke-.97),twist=active*cos(stroke-.24),gust=sin(t*7.78)*.045
  const sweep=flight?1:.72
  for(let j=0;j<source.length;j+=3){
   const x=source[j],side=x<0?-1:1,d=weights[j],y=source[j+1]
   const b=weights[j+1],a=d-b,trailing=source[j+2],tip=weights[j+2]
   const chord=(bird?.67:1.45)-trailing
   p.array[j]=side*(abs(x)-d+(a*ix+b*ox-.12*pull*b)*sweep)
   p.array[j+1]=y+a*iy+b*oy+tip*(gust-.24*side*bank*d-.174*twist*chord)
   p.array[j+2]=trailing-(flight?.029:.51)*d-tip*pull*(bird?.366:1.15)
  }
  p.needsUpdate=true;g.computeVertexNormals()
 }
}
function cavern(parent,mat,stoneMat){
 const root=new T.Group()
 root.position.set(lair.x,lair.y,lair.z);parent.add(root)
 const m=sculpture(root,stoneMat),r=randomizer(32353)
 const stone=[0x374351,0x455260,0x293a48,0x53585a,0x705f51]
 function rock(x,y,z,w,h,d,col){
  const n=7,phase=r(),lean=(r()-.5)*w*.52
  for(let j=0;j<=5;j++){
   const f=[0,.25,.57,.78,.97,1][j],sz=[.81,1,1,.87,.54,.006][j]
   for(let i=0;i<n;i++){
    const a=i*TAU/n+phase+.15*f,rho=sz*(.81+.29*r())
    const idx=m.pt(x+cos(a)*rho*w+lean*f,y+h*(f+.13*(r()-.5)),z+sin(a)*rho*d,col,(.48+.76*f)*(.72+.5*r()))
    if(j){
     const prev=i?idx-1:idx+n-1
     m.quad(prev-n,prev,idx,idx-n)
    }
   }
  }
 }
 // Dark vaulted mouth, angular shoreline basalt and a ledge above the surf.
 rock(0,-13,-6,43,12.05,29,0x545155)
 for(let j=0;j<26;j++){
  const a=j/26*TAU,b=(j+1)/26*TAU
  const x=cos(a)*26,z=sin(a)*18-3,X=cos(b)*26,Z=sin(b)*18-3
  const k=m.pt(0,.009,-3,0x5d5450)
  m.pt(X,0,Z,0x887868);m.pt(x,0,z,0x887868);m.pt(0,.009,-3,0x5d5450)
  m.quad(k,k+1,k+2,k+3)
  m.pt(x,-3,z,0x454342);m.pt(X,-3,Z,0x454342)
  m.quad(k+2,k+1,k+5,k+4)
 }
 rock(0,-8,-27,39,42,14,0x272635)
 rock(0,-7,-19,24,30,9,0x070b13)
 for(const s of [-1,1]){
  for(let j=0;j<26;j++){
   const x=(17+r()*18)*s,z=10-31*r(),h=max(6,29-abs(x)*.34+(r()-.5)*11)
   rock(x,-7,z,4+r()*6,h,4+r()*7,stone[j%5])
  }
  for(let j=0;j<10;j++)rock((11+r()*21)*s,-6,7+r()*10,2.6+r()*5,6+r()*6,2+r()*5,stone[j%5])
 }
 for(let j=-6;j<=6;j++){
  const x=j*3.57,y=15-abs(j)*.89
  rock(x,y,-7+r()*2,5+r()*2,12+6*r(),7+r()*3,stone[abs(j)%5])
  rock(x,y-2*r(),-2,2.6+r()*2,7+r()*3,3+r()*2,stone[abs(j+1)%5])
  m.thorn([x,y+2,-4],[x-.23,y,-4],[x+.16,y-1.3-r()*3,-4],.84,0x293338,0x1c2331)
 }
 m.finish()
 const treasure=sculpture(root,mat)
 // Crystals grown in clusters with pale, internally lit tips.
 for(const s of [-1,1])for(let j=0;j<8;j++){
  const x=s*(6+r()*7),z=-5+r()*13
  for(let n=0;n<6;n++){
   const a=n*TAU/6,dx=cos(a),dz=sin(a),h=(1+r()*3.7)*(j%2?1:.55)
   const col=(j+n)%3?0x19a3ac:0x7951c6
   treasure.tube([[x,-.47,z,.5,.5,0x194459],[x+dx*h*.21,h*.27,z+dz*h*.23,.39,.39,col,1,.4],
    [x+dx*h*.35,h*.8,z+dz*h*.35,.31,.31,col,1,1.2],[x+dx*h*.47,h,z+dz*h*.45,.009,.009,0x81fff1,1,2.7]],5)
  }
 }
 for(let j=0;j<196;j++){
  const x=(j%2?1:-1)*(4+r()*4),z=1+r()*7
  const h=.028+.067*r()
  treasure.bulb(x,h,z,.28,.096,.26,j%5?gold:ivory,1.46,.16,5)
 }
 treasure.finish()
 const g=document.createElement('canvas');g.width=g.height=128
 const p=g.getContext('2d'),glow=p.createRadialGradient(64,64,1,64,64,64)
 glow.addColorStop(0,'#130911ee');glow.addColorStop(.42,'#080917b7');glow.addColorStop(1,'#08091700')
 p.fillStyle=glow;p.fillRect(0,0,128,128)
 const shadow=new T.Mesh(new T.PlaneGeometry(31,23),new T.MeshBasicMaterial({map:new T.CanvasTexture(g),transparent:true,depthWrite:false}))
 shadow.rotation.x=-PI/2;shadow.position.y=.08;root.add(shadow)
 return root
}
export function makeWings(scene,day){
 const mat=surface(day),den=cavern(scene,mat,surface(day,true))
 const dragon=new T.Group(),bird=new T.Group();dragon.name='Cloudwing';bird.name='Sea eagle';scene.add(dragon,bird)
 const armour=surface(day,false,1),plumes=surface(day,false,2)
 const body=wyrm(dragon,armour),spread=pinions(dragon,armour,false),wing=pinions(bird,plumes,true)
 const gaze=eagle(bird,plumes)
 const origin=new V(lair.x,lair.y,lair.z)
 return (t,cam,s)=>{
  const flying=s.mode==='dragon'
  const p=cam.position
  const inside=flying&&abs(p.x-lair.x)<43&&p.z<lair.z+11&&p.z>lair.z-43&&p.y<lair.y+34
  den.visible=!inside&&origin.distanceToSquared(p)<1700**2
  dragon.visible=flying||den.visible
  bird.visible=s.mode==='eagle'
  if(dragon.visible){
   if(!flying){
    dragon.position.set(lair.x,lair.y+3.34+.045*sin(t*1.85),lair.z+2)
    dragon.rotation.set(0,0,0)
   }
   body(t,flying,flying?s.bank:0)
   spread(t,flying,s.speed||0,s.boost,flying?s.bank:0)
  }
  if(bird.visible){wing(t,true,s.speed||0,s.boost,s.bank);gaze(t,s.bank||0,s.speed||0)}
  if(flying||bird.visible){
   const active=flying?dragon:bird
   active.position.set(s.x,s.y+.14*sin(t*(flying?2.93:4.3)),s.z)
   active.rotation.set(-(s.pitch||0),s.yaw+PI,s.bank||0,'YXZ')
  }
 }
}
