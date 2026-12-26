import {meadowArt} from './meadowArt.js'
import {capuchin} from './monkey.js'
import {safari} from './safari.js'
import {wildlifeShadow} from './shadows.js'
// Parametric anatomy for the lagoon. A loft follows the spine and each limb
// carries its own pivot. The same rig is shared by adults and calves.
import * as T from './three.js'
const {sin,cos,PI,max,min,abs}=Math,TAU=PI*2,V=T.Vector3
const tusk=0xe8d8b4,dark=0x1f1814,eye=0x110e0b,white=0xf1e6d2
// Fit the remeshed torsos to the same leg pivots as the low-detail rigs.
// Keep the separate eyes, fingertips, toe pads, wings and facial features
// so they can still respond to the rider, steps, bites and calls.
function continuousHide(kind,xyz,pigment,bones,indices){
 const src=atob(meadowArt[kind]),buffer=new ArrayBuffer(src.length),bytes=new Uint8Array(buffer)
 for(let i=0;i<src.length;i++)bytes[i]=src.charCodeAt(i)
 const d=new DataView(buffer),n=d.getUint16(0,true),color=new T.Color()
 const verts=[],rgb=[],joint=[],faces=[],leg=[],bird=kind===7||kind===8
 let coat=0
 for(let i=0,start=0;i<indices.length;){
  // Each loft is an independent connected component in the detail rig.
  const a=i
  let end=start
  do{end=max(end,indices[i],indices[i+1],indices[i+2]);i+=3}while(i<indices.length&&indices[i]<=end)
  const k=bones[4*start],count=end+1-start
  if(k===0&&(!bird||count>=160))coat=bones[4*start+3]
  else if(k>0&&k<=4&&count>=176&&(kind!==11||k>=3))leg[k]=bones.slice(4*start,4*start+4)
  else{
   const off=verts.length/3-start
   for(let z=start*3;z<(end+1)*3;z++){verts.push(xyz[z]);rgb.push(pigment[z])}
   for(let z=start*4;z<(end+1)*4;z++)joint.push(bones[z])
   for(let z=a;z<i;z++)faces.push(indices[z]+off)
  }
  start=end+1
 }
 const base=verts.length/3
 let i=2
 for(let j=0;j<n;j++,i+=9){
  const x=d.getInt16(i,true)*.0002,y=d.getInt16(i+2,true)*.0002,z=d.getInt16(i+4,true)*.0002
  verts.push(x,y,z)
  color.setRGB(bytes[i+6]/255,bytes[i+7]/255,bytes[i+8]/255,T.SRGBColorSpace)
  rgb.push(color.r,color.g,color.b)
  const f=leg[(x>0?1:2)+(z<0?0:2)]
  if(f&&y<f[1]&&abs(z-f[2])<f[1]*.69&&abs(x)>.02)joint.push(f[0],f[1],f[2],y<f[1]*.59||kind===4?f[3]:coat)
  else joint.push(0,0,0,coat)
 }
 for(;i<bytes.length;i+=2)faces.push(base+d.getUint16(i,true))
 return [verts,rgb,joint,faces]
}
function anatomy(kind,distant){
 let xyz=[],pigment=[],indices=[],bones=[]
 const color=new T.Color()
 let joint=0,pivot=0,anchor=0,pattern=0
 function bind(part=0,y=0,z=0,coat=0){joint=part;pivot=y;anchor=z;pattern=coat}
 function vertex(x,y,z,c,k=1){
  xyz.push(x,y,z);color.set(c)
  pigment.push(color.r*k,color.g*k,color.b*k)
  bones.push(joint,pivot,anchor,pattern)
 }
 function stitch(i,N){
  for(let j=0;j<N;j++){
   const p=i+j,q=i+(j+1)%N
   indices.push(p-N,q-N,q,p-N,q,p)
  }
 }
 // Rows always run from the nose toward the rump, in local +Z.
 function spine(rows,c,N=24){
  if(!distant&&joint===5&&(kind<3||kind===5||kind===6||kind===10)&&rows[0].length<6){
   // Hermite lofting softens the silhouette without adding seams at the
   // brow, cheeks or trunk. Keep vertex pigmentation independent of shape.
   const samples=[]
   for(let i=0;i<rows.length-1;i++){
    const a=rows[max(0,i-1)],b=rows[i],e=rows[i+1],f=rows[min(rows.length-1,i+2)]
    samples.push(b)
    const q=b.slice(0,4).map((v,j)=>(9*(v+e[j])-a[j]-f[j])/16)
    samples.push([...q,b[4]])
   }
   rows=[...samples,rows.at(-1)];N+=12
  }
  if(distant)N=max(5,Math.ceil(N*.45))
  for(let i=0;i<rows.length;i++){
   const [z,y,w,h,tone=c,offset=0]=rows[i],base=xyz.length/3
   for(let j=0;j<N;j++){
    const a=j*TAU/N,d=sin(a)
    let X=offset+w*cos(a),Y=y+h*d
    if(kind===0&&joint===5&&d>0&&!offset){
     // Build the brow and raised nostrils out of the skull's own surface.
     const u=abs(X),nose=Math.exp(-(((u-.366)/.183)**2+((z+2.55)/.199)**2))
     const brow=Math.exp(-(((u-.451)/.271)**2+((z+1.795)/.274)**2))
     Y+=d*(.243*nose+.319*brow)
     X*=1.+.106*brow
    }
    if(kind===1&&joint===0){
     X*=1.+.046*cos(z*4.2)*max(0,-d)
     Y+=.097*Math.exp(-((z-1.19)**2)*3)*max(0,d)
    }
    vertex(X,Y,z,tone,.86+.14*d)
   }
   if(i)stitch(base,N)
  }
 }
 // Tangent-aligned cross sections let knees, trunks and tails curve naturally.
 function limb(rows,c,N=12){
  if(distant){
   N=max(4,Math.ceil(N*.46))
   if(rows.length>10)rows=rows.filter((_,i)=>i%2===0||i===rows.length-1)
  }
  const points=rows.map(([x,y,z])=>new V(x,y,z))
  const along=points.at(-1).clone().sub(points[0]).normalize()
  let ref=abs(along.x)>.87?new V(0,0,1):new V(1,0,0)
  for(let i=0;i<rows.length;i++){
   const [x,y,z,w,h=w,tone=c]=rows[i],base=xyz.length/3
   const axis=points[min(i+1,rows.length-1)].clone().sub(points[max(i-1,0)]).normalize()
   const W=new V().crossVectors(axis,ref).normalize(),U=new V().crossVectors(W,axis)
   ref=U
   for(let j=0;j<N;j++){
    const a=j*TAU/N,u=w*cos(a),v=h*sin(a)
    vertex(x+u*U.x+v*W.x,y+u*U.y+v*W.y,z+u*U.z+v*W.z,tone)
   }
   if(i)stitch(base,N)
  }
 }
 function oval(x,y,z,w,h,d,c,N=12,K=7){
  if(distant){
   if(max(w,h,d)<.067)return
   K=4
  }
  const rows=[]
  for(let i=0;i<=K;i++){
   const a=PI*(i/K-.5)
   rows.push([z+sin(a)*d,y,w*cos(a),h*cos(a),c,x])
  }
  spine(rows,c,N)
 }
 function eyes(x,y,z,r,s,c=eye){
  const original=pattern
  pattern=-y
  oval(x,y,z,r*1.05,r*.96,r,c,10,6)
  oval(x+s*r*.59,y+.38*r,z-.7*r,r*.19,r*.21,r*.19,white,7,4)
  if(kind===2||kind===6)oval(x,y-.002,z-.027,.014,.019,.009,dark,7,5)
  pattern=original
 }
 // Pillar-shaped elephant legs, short-toed hippo feet, raised hocks
 // on grazers and wide pads on the cat. Keep all toes in the foot's rig.
 function legs(front,rear,x,h,w,c,style){
  const heavy=style<2,feline=style===2
  for(const side of [-1,1])for(const fore of [true,false]){
   const X=x*side,Z=fore?front:rear
   const foot=heavy?w*.81:feline?w*.57:w*.36
   bind((side>0?1:2)+(fore?0:2),h,Z,feline?2:style===3?6:style===5?10:style===9?13:kind===10?14:0)
   const shape=heavy?
    [[1.29,0,.01],[1.18,0,.77],[1,0,1.098],[.9,0,1.101],[.84,0,1.082],[.746,fore?.009:-.045,1.03],[.69,fore?.012:-.067,.966],
     [.59,fore?.024:-.073,.81],[.5,fore?.007:-.043,.74],[.43,fore?0:.017,.704],
     [.36,fore?0:.042,.69],[.29,.021,.673],[.21,.008,.648],[.163,.003,.697],
     [.131,0,.744],[.075,-.014,.835],[.031,-.019,.81],[.011,-.02,.75],[.008,-.02,0]]:
    [[1.24,0,.01],[1.15,0,.71],[.95,0,1.08],[.8,fore?.04:-.08,1.05],[.684,fore?.073:-.149,.89],
     [.59,fore?.055:-.13,.691],[.45,fore?.024:.015,.492],[.39,fore?.005:.065,.45],
     [.34,fore?0:.072,.47],[.286,.032,feline?.428:.303],[.182,.019,feline?.407:.288],
     [.136,.01,feline?.452:.323],[.081,-.002,feline?.53:.29],[.034,-.017,.15],[.03,-.015,0]]
   limb(shape.map(([u,v,r])=>[X,h*u,Z+v*h,w*r,w*r*(u>.52?1.25:1.086)]),c,heavy?20:12)
   if(feline){
    bind((side>0?1:2)+(fore?0:2),h,Z)
    oval(X,.082,Z-.044,.112,.084,.171,0xc49369)
    for(let n=-1;n<=1;n++)oval(X+n*.061,.069,Z-.154,.053,.065,.081,0xcdb189,8,5)
   }else if(heavy){
    const toe=style===0?0x6a564b:0xaa9983
    for(let n=-1.5;n<=1.5;n++){
     const a=n*.488
     if(style===0)oval(X+foot*.94*sin(a),foot*.296,Z-foot*(.957*cos(a)+.15),foot*.268,foot*.262,foot*.35,c,10,6)
     oval(X+foot*(style?.98:1.014)*sin(a),foot*.221,Z-foot*(1.02*cos(a)+(style?.151:.314)),foot*.224,foot*.184,foot*.118,toe,10,6)
    }
   }else{
    bind((side>0?1:2)+(fore?0:2),h,Z)
    limb([[X,.128,Z,.039],[X,.094,Z-.004,foot],[X,.021,Z-.025,foot*1.06,foot*1.52],[X,.007,Z-.03,0]],dark,10)
   }
  }
  bind()
 }
 if(kind===0){
  const hide=0x80665c,back=0x675049,rose=0x895c54,lip=0x4d3432
  spine([[-1.49,1.32,.02,.03],[-1.37,1.33,.566,.61],[-1.26,1.33,.662,.691],
   [-1.13,1.3,.703,.737],[-1.06,1.28,.686,.741],[-.97,1.274,.741,.782],[-.78,1.27,.799,.844],
   [-.55,1.25,.86,.90],[-.33,1.239,.902,.923],[0,1.227,.943,.952],[.36,1.231,.946,.94],
   [.71,1.24,.92,.899],[1,1.26,.857,.83],[1.31,1.26,.75,.758],[1.53,1.25,.626,.64],
   [1.702,1.23,.424,.48],[1.808,1.195,.241,.32],[1.853,1.18,.095,.16],[1.86,1.14,0,0]],hide,32)
  legs(-.914,1.16,.47,1.26,.328,hide,0)
  bind(5,1.35,-1)
  spine([[-2.893,1.165,0,0,rose],[-2.863,1.165,.313,.149,rose],[-2.783,1.17,.514,.247,rose],
   [-2.647,1.18,.651,.312],[-2.51,1.19,.706,.354],[-2.36,1.205,.723,.371],
   [-2.22,1.236,.693,.378],[-2.06,1.278,.627,.384],[-1.925,1.356,.613,.453],
   [-1.806,1.425,.667,.539],[-1.62,1.453,.716,.589],[-1.51,1.431,.742,.604],
   [-1.37,1.428,.744,.616],[-1.186,1.392,.705,.65],[-1.098,1.37,.683,.609],
   [-.99,1.36,.65,.599],[-.838,1.31,.36,.429],[-.75,1.27,.02,.03]],hide,32)
  oval(0,.943,-2.135,.593,.149,.636,0x371f22,22)
  for(let s of [-1,1]){
   // The eyes sit high on the lateral rim, just ahead of the cupped ears.
   oval(s*.521,1.854,-1.881,.102,.066,.103,lip,16)
   eyes(s*.568,1.873,-1.936,.052,s)
   limb([[s*.603,1.831,-1.877,.009],[s*.607,1.898,-1.90,.022],[s*.573,1.936,-1.965,.026],
    [s*.518,1.909,-2.006,.017],[s*.402,1.822,-2.021,.012]],hide,11)
   limb([[s*.603,1.856,-1.881,.008],[s*.578,1.834,-1.943,.017],[s*.517,1.826,-1.982,.012],
    [s*.411,1.791,-2.018,.003]],back,9)
   oval(s*.374,1.605,-2.59,.087,.040,.087,lip,13)
   oval(s*.378,1.625,-2.613,.058,.033,.068,dark,13)
   limb([[s*.292,1.606,-2.516,.012],[s*.342,1.652,-2.545,.03],[s*.377,1.659,-2.55,.03],
    [s*.418,1.642,-2.555,.024],[s*.465,1.568,-2.618,.011]],back,10)
   bind(8,1.95,-1.32)
   limb([[s*.426,1.763,-1.331,.073],[s*.586,1.979,-1.331,.106,.086],
    [s*.678,2.126,-1.335,.132,.071],[s*.702,2.172,-1.332,.084,.052],[s*.73,2.2,-1.314,.004]],back)
   oval(s*.685,2.116,-1.382,.084,.069,.027,lip,10)
   bind(5,1.35,-1)
   if(!distant)for(let n=0;n<14;n++){
    const a=n*.215+.58
    const x=.59*Math.abs(sin(a)),z=-2.842+Math.abs(sin(a))**2*.147
    limb([[s*x,1.08+.094*sin(n*1.7),z+.065,.006],[s*(x+.046),1.058+.091*sin(n*1.7),z-.075,.001]],lip,4)
   }
  }
  bind(6,1.1,-1.3)
  spine([[-2.777,.839,0,0,lip],[-2.706,.837,.426,.137,lip],[-2.592,.832,.552,.195],
   [-2.39,.84,.671,.25],[-2.18,.84,.66,.263],[-1.94,.891,.615,.29],
   [-1.68,.986,.618,.397],[-1.46,1.066,.635,.48],[-1.24,1.18,.59,.49],[-.929,1.23,.159,.21]],hide,24)
  oval(0,.96,-2.178,.589,.097,.534,0x763c43,14)
  for(let s of [-1,1])limb([[s*.493,.835,-2.48,.084],[s*.538,.973,-2.49,.068],[s*.555,1.119,-2.505,.016]],tusk,9)
  bind(9,1.55,1.5)
  limb([[0,1.61,1.51,.097],[0,1.55,1.849,.091],[0,1.35,1.938,.058],[0,1.131,1.966,.045],[0,1.024,1.976,.02]],back)
 }else if(kind===1){
  const skin=0x807671,shade=0x685b54,ear=0x746a65
  spine([[-1.82,2.38,.16,.32],[-1.74,2.36,.693,.874],[-1.593,2.31,.828,1.104],[-1.32,2.306,.97,1.244],[-1.17,2.29,1.014,1.272],[-.931,2.261,1.081,1.28],[-.56,2.21,1.117,1.297],
   [.05,2.19,1.188,1.345],[.59,2.156,1.19,1.32],[1.24,2.215,1.06,1.23],
   [1.531,2.233,.951,1.111],[1.818,2.21,.756,.898],[2.036,2.176,.485,.592],[2.113,2.185,.253,.327],[2.135,2.191,.03,.04]],skin,30)
  legs(-1.19,1.17,.63,2.15,.461,skin,1)
  bind(5,2.4,-1.38)
  spine([[-2.858,2.68,0,0],[-2.764,2.69,.354,.602],[-2.68,2.69,.502,.805],[-2.41,2.71,.744,.967],
   [-2.02,2.69,.798,1.016],[-1.69,2.61,.751,.898],[-1.35,2.56,.3,.42]],skin)
  for(let s of [-1,1]){
   limb([[s*.448,2.703,-2.322,.139],[s*.529,2.49,-2.401,.231,.333],[s*.51,2.254,-2.539,.245,.326],
    [s*.464,2.141,-2.667,.185,.212],[s*.481,2.13,-2.795,.088]],skin,16)
   oval(s*.574,2.79,-2.494,.153,.12,.219,skin)
   oval(s*.641,2.763,-2.611,.088,.061,.092,0x382925)
   limb([[s*.709,2.769,-2.443,.007],[s*.719,2.855,-2.56,.039],[s*.669,2.868,-2.651,.044],[s*.53,2.84,-2.712,.008]],skin,9)
   eyes(s*.671,2.773,-2.662,.047,s)
   if(!distant){
    // Curved outer lid, the fine lower rim and sunken temporal folds.
    limb([[s*.706,2.77,-2.674,.014],[s*.691,2.806,-2.691,.013],[s*.656,2.824,-2.694,.016],[s*.611,2.813,-2.67,.008]],0x43352d,8)
    for(let j=0;j<4;j++){
     const r=.005+j*.001
     limb([[s*.688,2.771-j*.016,-2.663,.003],[s*.724,2.774-j*.024,-2.625,r],[s*.731,2.794-j*.037,-2.521,.002]],shade,6)
    }
   }
   limb([[s*.724,2.781,-2.541,.011],[s*.694,2.742,-2.627,.021],
    [s*.639,2.738,-2.679,.016],[s*.607,2.777,-2.684,.004]],skin,10)
   limb([[s*.452,2.327,-2.581,.139],[s*.495,2.18,-2.753,.126],[s*.532,2.093,-2.903,.119],[s*.595,2.022,-3.054,.102],[s*.649,1.981,-3.186,.089],[s*.692,1.979,-3.352,.073],[s*.716,2.012,-3.49,.056],[s*.717,2.103,-3.662,.031],[s*.698,2.213,-3.784,.004]],tusk)
   bind(8,2.7,-1.67)
   // Large folded, lobed pinnae, with a dark, softly scalloped border.
   const N=distant?21:62
   for(let j=0;j<=9;j++){
    const q=(j+.004)/9,base=xyz.length/3
    for(let i=0;i<N;i++){
     const a=i*TAU/N,f=q*(1+.038*sin(a*5)+.026*sin(a*9)+.011*sin(a*17))
     const x=.89+f*(1.073+.41*sin(a))*cos(a),y=2.687+f*1.12*sin(a)+.059*f*f*sin(a*3.3)
     const z=-2.045+.421*f*cos(a)+.192*q*q+.076*cos(a*8+.91*q)*q*q+.017*cos(a*13)*q*q+.059*sin(q*8.)-.21*max(0,sin(a))**3*q*q
     vertex(s*x,y,z,j===9?0x564841:ear,.89+.153*sin(7*a)*q+.061*cos(a*17)*q)
    }
    if(j)stitch(base,N)
   }
   bind(5,2.4,-1.38)
  }
  bind(7,2.86,-2.4)
  const tube=[]
  for(let i=0;i<=58;i++){
   const t=i/58,rad=.337-.244*t+.155*(1-t)**6+.008*cos(i*PI)
   tube.push([.057*sin(t*4),2.96-2.844*t+.68*t**6,-2.471-.47*sin(t*2.67)-1.09*t**6,rad,rad*.91,i%2?skin:0x766e61])
  }
  limb(tube,skin,16)
  oval(-.043,.795,-3.77,.093,.091,.062,skin)
  for(const s of [-1,1])oval(-.043+s*.032,.815,-3.813,.023,.042,.039,dark)
  bind(9,2.51,1.83)
  if(!distant)for(let j=0;j<24;j++){
   const u=Math.sin(j*4.79),w=Math.cos(j*4.79)
   limb([[u*.034,.884,2.218+w*.037,.008],[u*.084,.619,2.263+w*.083,.009],[u*.123,.488+.071*w,2.296+w*.085,.0015]],j%3?0x322820:0x4b3931,5)
  }
  limb([[0,2.58,1.81,.11],[0,2.25,2.175,.079],[0,1.18,2.213,.045],[0,.78,2.235,.083,.12,dark],[0,.53,2.266,.02]],shade)
 }else if(kind===2||kind===6){
  const jaguar=kind===6,gold=jaguar?0xd5933f:0xc9792c,buff=jaguar?0xe4b062:0xe69b43,chin=0xded1b9
  bind(0,0,0,1)
  spine([[-1.08,.953,.12,.14],[-.9,.876,.265,.363],[-.651,.815,.336,.414],
   [-.395,.754,.358,.404],[-.085,.72,.319,.347],[.285,.797,.263,.301],
   [.537,.798,.349,.364],[.771,.81,.306,.324],[.984,.84,.144,.19],[1.015,.87,.01,.02]],gold)
  if(jaguar){
   // Deeper shoulders, shorter tail, rounder face and a broad lower jaw.
   oval(0,.776,-.592,.352,.443,.386,gold,20,12)
   oval(0,.725,.214,.32,.336,.46,gold,18,9)
   legs(-.629,.645,.22,.836,.214,gold,2)
  }else legs(-.597,.641,.218,.852,.192,gold,2)
  bind(5,.946,-.78,4)
  spine([[-1.496,.966,0,0],[-1.424,.997,.196,.16],[-1.343,1.045,.289,.243],[-1.197,1.055,.34,.302],
   [-1.051,1.074,.33,.302],[-.945,1.046,.29,.271],[-.76,.89,.16,.141]],gold)
  if(jaguar){
   oval(0,1.036,-1.159,.363,.307,.32,gold,22,12)
   oval(0,.869,-1.294,.253,.151,.182,chin,16)
  }
  bind(5,.946,-.78)
  oval(0,.839,-1.321,.163,.11,.193,chin)
  oval(0,.88,-1.378,.162,.034,.151,dark)
  for(let s of [-1,1]){
   oval(.219*s,1.282,-.993,.113,.121,.091,dark)
   oval(.221*s,1.277,-1.06,.073,.078,.046,0x9c5e47)
   oval(.222*s,1.326,-.936,.053,.058,.035,chin)
   if(!jaguar&&!distant)for(let j=0;j<5;j++){
    const t=j*.02
    limb([[s*.161,1.031+t,-1.31,.082],[s*.245,.939+t,-1.265,.057],[s*.31,.865+t,-1.159,.002]],chin,9)
   }
   if(jaguar){
    oval(s*.215,.913,-1.257,.127,.124,.148,chin)
    for(let i=0;i<8;i++)oval(s*(.116+.028*(i%3)),.957-.019*(i/3|0),-1.526+.011*(i%3),.006,.006,.009,dark,6,4)
   }else oval(.208*s,.957,-1.194,.141,.146,.158,chin)
   if(jaguar){
    oval(.143*s,1.123,-1.411,.079,.049,.072,dark)
    eyes(.146*s,1.122,-1.464,.034,s,0xf5ae32)
    oval(.146*s,1.176,-1.402,.078,.014,.036,0xf7d287)
    limb([[s*.183,1.097,-1.412,.016],[s*.203,1.059,-1.393,.012],[s*.259,1.015,-1.331,.007]],dark,7)
   }else{
    oval(.144*s,1.119,-1.401,.071,.043,.065,dark,16)
    eyes(.147*s,1.117,-1.454,.032,s,0xd09538)
    oval(.146*s,1.175,-1.398,.079,.018,.044,chin,16)
    limb([[s*.173,1.096,-1.425,.013],[s*.18,1.059,-1.403,.012],[s*.243,1.011,-1.342,.003]],dark,7)
   }
   oval(.093*s,.936,-1.428,.107,.089,.113,chin,17)
   for(let i=0;i<3;i++){
    limb([[s*.14,.948+.021*i,-1.505,.0035],[s*.264,.954+.02*i,-1.548,.0024],[s*.366,.93+.036*i,-1.578,.001]],white,5)
    if(!jaguar)limb([[s*.264,1.173-.071*i,-1.333,.028],[s*.334,1.126-.071*i,-1.26,.022],[s*.333,1.112-.079*i,-1.169,.006]],dark,7)
   }
  }
  oval(0,1.053,-1.389,.101,.146,.132,buff,18)
  oval(0,.997,-1.509,.079,.042,.043,0x502f22,18)
  bind(9,.87,.895,jaguar?2:0)
  const tail=[]
  for(let j=0;j<=22;j++){
   const t=j/22,r=j===22?.003:j===21?.031:.067-.028*t
   tail.push([.122*sin(t*6),.922-(jaguar?.586:.691)*sin(2.49*t),.894+(jaguar?.953:1.162)*t,r,r,(j%4<2&&(!jaguar||j>12))||j>=20?dark:gold])
  }
  limb(tail,gold,10)
 }else if(kind===11){
  capuchin({bind,spine,limb,oval,eyes,distant})
 }else if(kind>=5){
  safari(kind,{bind,spine,limb,oval,eyes,legs,distant})
 }else{
  const zebra=kind===3,f=zebra?1:.78,h=zebra?1.2:1.02,sand=0xcd955a,coat=zebra?0xe8ddbf:sand
  bind(0,0,0,zebra?5:7)
  spine([[-.96*f,h+.1,.12*f,.231*f],[-.746*f,h+.042,.284*f,.393*f],
    [-.46*f,h,.358*f,.434*f],[-.045*f,h-.065,.379*f,.431*f],[.421*f,h,.346*f,.374*f],
    [.72*f,h+.02,.343*f,.396*f],[.926*f,h+.056,.296*f,.328*f],[1.064*f,h+.05,.039,.083]],coat)
  legs(-.597*f,.705*f,.191*f,h,.192*f,coat,kind)
  bind(5,h,-.51*f,zebra?5:7)
  limb([[0,h+.058,-.621*f,.31*f,.399*f],[0,h+.401*f,-.789*f,.26*f,.304*f],[0,h+.736*f,-.96*f,.156*f,.205*f],[0,h+.882*f,-1.003*f,.107*f,.115*f]],coat)
  if(zebra){
   bind(5,h,-.51*f)
   limb([[0,1.48,-.397,.069],[0,1.897,-.638,.074],[0,2.173,-.828,.075],[0,2.181,-1.103,.032]],dark)
   if(!distant)for(let i=0;i<32;i++){
    const t=i/31,y=1.524+.654*t,z=-.423-.406*t
    limb([[0,y,z-.042,.037],[0,y+.057,z+.031,.028],[0,y+.115+.023*sin(i*3.1),z+.064,.009]],i%4?dark:0x372f27,5)
   }
  }
  bind(5,h,-.51*f,zebra?8:9)
  const Y=h+.803*f
  limb([[0,Y+.095,-.874*f,.124*f],[0,Y,-1.091*f,.208*f,.239*f],[0,Y-.132*f,-1.323*f,.155*f,.169*f],[0,Y-.228*f,-1.527*f,.129*f,.12*f,dark]],coat)
  bind(5,h,-.51*f)
  oval(0,Y-.224*f,-1.513*f,.135*f,.11*f,.133*f,dark)
  for(const s of [-1,1]){
   const a=s*f
   eyes(.174*a,Y-.009,-1.219*f,.042*f,s)
   oval(.089*a,Y-.205*f,-1.587*f,.032*f,.041*f,.048*f,eye)
   limb([[.134*a,Y+.119*f,-1.062*f,.016],[.218*a,Y+.23*f,-1.02*f,.044*f,.023*f],
     [.252*a,Y+.324*f,-.96*f,.01]],0x5e4336,8)
   limb([[.125*a,Y+.076*f,-1.024*f,.06*f],[.214*a,Y+.233*f,-.964*f,.083*f,.064*f],[.245*a,Y+.348*f,-.938*f,.012]],coat)
   if(!zebra){
    const horn=[]
    for(let i=0;i<=18;i++){
     const u=i/18,r=.044*(1-u*.8)*(i%2?.92:1.06)
     horn.push([a*(.093+.126*u),Y+.10+.54*u,f*(-1.08+.234*sin(u*2.76)),r,r,i%2?dark:0x39312c])
    }
    limb(horn,dark,9)
   }
  }
  bind(9,h+.193,.919*f)
  limb([[0,h+.172*f,.911*f,.04],[0,h-.13,1.111*f,.038],[0,h-.364,1.136*f,.057,.066,dark],[0,h-.609,1.153*f,.019,.03,dark]],coat)
 }
 if(!distant&&kind>0)[xyz,pigment,bones,indices]=continuousHide(kind,xyz,pigment,bones,indices)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('baseTone',new T.Float32BufferAttribute(pigment,3))
 geo.setAttribute('joint',new T.Float32BufferAttribute(bones,4))
 geo.setAttribute('plant',new T.InstancedBufferAttribute(new Float32Array(128*4),4).setUsage(T.DynamicDrawUsage))
 geo.setAttribute('action',new T.InstancedBufferAttribute(new Float32Array(128*4),4).setUsage(T.DynamicDrawUsage))
 geo.setAttribute('voice',new T.InstancedBufferAttribute(new Float32Array(128),1).setUsage(T.DynamicDrawUsage))
 geo.setAttribute('gait',new T.InstancedBufferAttribute(new Float32Array(128*4),4).setUsage(T.DynamicDrawUsage))
 geo.setAttribute('pace',new T.InstancedBufferAttribute(new Float32Array(128*4),4).setUsage(T.DynamicDrawUsage))
 geo.setIndex(indices);geo.computeVertexNormals()
 return geo
}
export function animalMesh(kind,day,clock,distant=false){
 const geometry=anatomy(kind,distant)
 const mat=new T.ShaderMaterial({
  side:T.DoubleSide,fog:true,extensions:{derivatives:true},defines:{ANIMAL:kind,SCULPT:kind&&!distant?1:0},
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),clock,sunPower:{value:0},shadeMap:{value:null},sunMatrix:{value:new T.Matrix4()}},
  vertexShader:`
   #include <fog_pars_vertex>
   uniform float clock;
   attribute vec4 joint,gait,pace,plant,action;attribute float voice;
   attribute vec3 baseTone;
   varying vec3 pos,n,tone,ray;
   varying vec4 id;
   mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
   void main(){
    float phase=gait.x,motion=gait.y,seed=gait.z,wet=gait.w;
    float time=clock+seed*2.86,run=pace.y;
    // Action packs flight, feeding, tree pose and vertical velocity.
    // Keep this attribute in the instanced path so shadows animate too.
    float leap=action.x,eating=abs(action.y),branch=action.z;
    float bite=sin(clock*14.1+seed),grab=clock*6.4+seed;
    motion*=1.-leap;
    vec3 p=position,N=normal;
    // Soften the shoulder blend where the moving legs meet the ribcage.
    if(SCULPT==0&&joint.x>.5&&joint.x<4.5){
     float top=smoothstep(.5,1.,p.y/joint.y);
     p.x*=1.-.109*top;
     N=mix(N,vec3(sign(p.x),.123,.208*sign(p.z)),.683*top);
    }
    // A negative coat value is the local height of the eyelid crease.
    if(joint.w<-.5){
     float blink=smoothstep(.994,.9999,cos(time*1.31+.64*sin(time*.57)));
     p.y=mix(p.y,-joint.w-.009,.93*blink);
    }
    vec2 root=joint.yz;
    float breathing=sin(time*1.96)*.011;
    float sway=motion*cos(phase)*(1.-.45*run);
    float bob=motion*sin(phase*2.),bound=motion*run*sin(phase+.7);
    #if ANIMAL == 7 || ANIMAL == 8
     bob*=.034+.047*run; sway*=.026;
    #elif ANIMAL < 2 || ANIMAL == 10
     bob=.038*bob+.028*bound; sway*=.065;
    #else
     bob=.032*bob+.096*bound; sway*=.026;
    #endif
    float upper=smoothstep(.08,.82,p.y);
    bool leg=joint.x>.5&&joint.x<4.5;
    // Feather the animated shoulder into the same continuous ribcage.
    float skin=1.;
    #if SCULPT == 1 && ANIMAL != 7 && ANIMAL != 8
     if(leg){
      float h=position.y/root.x;
      float edge=abs(position.z-root.y)/root.x;
      float dome=1.-smoothstep(.231,.565,edge);
      float shaft=1.-smoothstep(.36,.63,h);
      skin=mix((1.-smoothstep(.49,.998,h))*dome,1.,shaft*(1.-smoothstep(.26,.461,edge)));
      skin*=1.-smoothstep(.54,.658,edge);
      float inner=smoothstep(.014,.158,abs(position.x));
      skin*=mix(1.,inner,smoothstep(.25,.49,h));
      #if ANIMAL == 2 || ANIMAL == 6
       skin*=1.-smoothstep(.159,.394,edge)*smoothstep(.22,.397,h);
      #elif ANIMAL == 5
       skin=mix(1.,skin,smoothstep(.55,.76,h));
      #elif ANIMAL == 11
       skin=mix(1.,skin,smoothstep(.40,.66,h));
      #endif
      #if ANIMAL == 11
       if(joint.x<3.)skin=1.;
      #endif
     }
    #endif
    if(joint.x<.5){
     p.x*=1.+breathing;
     #if ANIMAL == 2 || ANIMAL == 6
      p.y+=.067*bound*smoothstep(.38,.862,p.z);
      p.z+=.093*bound*smoothstep(.05,1.,p.z);
     #endif
    }else if(leg){
     // Alternating rear then fore steps become a trot or a gallop.
     // Foot contact tracks ground displacement. During swing a cubic
     // curve brings each foot back under the shoulder or hip.
     bool fore=joint.x<2.5;
     float side=mod(joint.x,2.)<.5?1.:0.;
     #if ANIMAL == 7 || ANIMAL == 8
      float offset=side*.5;
      float duty=mix(.642,.327,run);
      float lift=mix(.154,.351,run);
     #elif ANIMAL == 5
      float offset=side*.5+(fore?.149:0.);
      float duty=mix(.612,.238,run);
      float lift=mix(.089,.246,run);
     #elif ANIMAL < 2 || ANIMAL == 10
      float offset=side*.5+(fore?mix(.274,.445,run):0.);
      float duty=mix(.618,.382,run);
      float lift=mix(.103,.191,run);
     #else
      float offset=mix(side*.5+(fore?.248:0.),side*.125+(fore?.538:0.),run);
      float duty=mix(.612,.238,run);
      float lift=mix(.161,.311,run);
     #endif
     float q=fract(phase*.159154943-offset),fly=clamp((q-duty)/(1.-duty),0.,1.);
     float cycle=q-.5*duty-fly*fly*(3.-2.*fly);
     float air=sin(fly*3.14159265);
     air=air*air*motion;
     float t=clamp(1.-p.y/root.x,0.,1.);
     float foot=smoothstep(.71,.93,t),elbow=4.*t*(1.-t);
     float reach=cycle*(pace.x+pace.z*p.x)*(1.-leap);
     float fold=(fore?-.112:.114)*air;
     #if ANIMAL == 2 || ANIMAL == 6
      // These cats reach further with the leading shoulder than the hips.
      reach=clamp(reach,-.66,.66);
     #endif
     #if ANIMAL == 7 || ANIMAL == 8
      // Fold the ankle behind the shin and keep the toe ahead at touchdown.
      fold=.195*air;
      reach+=run*.139*air*cos(fly*3.14159265);
     #endif
     #if ANIMAL == 1
      // A fast elephant retains contact rather than entering a gallop.
      fold*=.78;
     #endif
     float bend=(fore?.056:-.05)*elbow*abs(reach);
     p.z+=mix(reach*((fore?.91:1.)*t+.046),reach,foot)+elbow*fold*root.x+bend;
     p.x-=cycle*pace.z*root.y*t;
     p.y+=air*root.x*lift*mix(t,1.,foot);
     p.y+=air*root.x*.042*cos(fly*3.14159265)*elbow;
     // Roll through the toe during push-off and level out before contact.
     float rocker=sin(6.28318*fly)*air*foot*(.25+run*.24);
     #if ANIMAL < 2 || ANIMAL == 10
      rocker*=.52;
     #endif
     vec2 pad=vec2(.044*root.x,root.y+reach);
     p.yz=turn(rocker)*(p.yz-pad)+pad;
     N.yz=turn(rocker)*N.yz;
     // In deep water the front feet pull down as the rear feet tuck.
     float paddle=smoothstep(.69,.982,wet)*motion;
     float arc=6.2831853*q;
     p.z+=paddle*t*(root.x*.224*cos(arc)-.42*reach);
     p.y+=paddle*t*root.x*(.22-.142*sin(arc)-.082*air);
     N.yz=turn(-(reach/root.x+(1.-2.*t)*fold*2.)*(1.-foot))*N.yz;
     // A little extra clearance for the tucked paws at full gallop.
     #if ANIMAL > 1
      p.y+=air*run*max(0.,sin(phase+.7))*.05;
     #endif
     #if ANIMAL == 11
      // Raise and lower the arms about their own shoulders. The inside
      // elbow stays flexed during a reach, straightening as its hand grips.
      float sideSign=side>.5?-1.:1.;
      float swing=sin(grab)*sideSign;
      if(fore){
       float raise=leap*(1.24+.21*action.w+.14*sideSign);
       if(branch==1.)raise=1.95+.43*swing;
       if(branch==2.)raise=2.74+.22*sideSign+.14*sin(grab*.71);
       if(branch==4.)raise=1.26+.05*swing;
       if(side>.5)raise=mix(raise,(action.y<0.?1.83:1.635)+.064*bite,eating);
       p.x+=sideSign*min(raise,1.)*(.12*t+.16*elbow);
       p.z+=min(raise,1.)*(.032*t+.11*elbow);
       p.yz=turn(raise)*(p.yz-root)+root;N.yz=turn(raise)*N.yz;
       if(eating>0.&&side>.5)p.xz+=eating*t*t*vec2(.287,.194);
      }else{
       float curl=leap*.63;
       if(branch==1.)curl=.74-.21*swing;
       if(branch==2.)curl=.52+.14*swing;
       if(branch==4.)curl=.81;
       p.z+=curl*(t*.34-elbow*.16);
       p.y+=curl*(.48*t+.12*elbow);
      }
     #else
      // The hips rise before the hooves, followed by a brief tuck. Cats
      // reach forwards at takeoff, then extend paws again on descent.
      float spring=leap*(1.-.29*abs(action.w));
      #if ANIMAL == 2 || ANIMAL == 6
       float foldLeg=(fore?-.476:.53)+.167*action.w;
       p.z+=leap*root.x*(t*foldLeg+(fore?.18:-.21)*elbow);
       p.y+=spring*root.x*(.477*t+.12*elbow);
      #elif ANIMAL == 7 || ANIMAL == 8
       p.z+=spring*root.x*(.264*t-.144*elbow+.073*side);
       p.y+=spring*root.x*(.316*t+.113*elbow);
      #else
       p.z+=spring*root.x*((fore?.23:-.28)*t+(fore?-.16:.183)*elbow);
       p.y+=spring*root.x*(.43*t+.045*elbow);
      #endif
     #endif
    }else if(joint.x<8.5){
     float idle=1.-motion;
     float nod=.036*sin(time*1.55)+motion*.045*sin(phase*2.+.23)+.044*bound;
     nod+=.086*voice;
     float glance=.077*sin(time*.74)+.061*sin(time*1.519)*idle;
     #if ANIMAL == 0
      if(joint.x==6.)nod-=.015+.337*voice+.052*motion*max(0.,sin(phase))+.256*pow(max(0.,sin(.67*time)),12.)*idle;
      if(joint.x==8.){
       float f=smoothstep(1.905,2.196,p.y);
       p.z+=f*.071*sin(time*4.36+sign(p.x));
       p.x+=f*.052*sin(time*5.58);
      }
      nod+=.088*wet-.15*idle*pow(max(0.,cos(.75*time)),6.)*(1.-wet);
      root=vec2(1.35,-1.);
     #elif ANIMAL == 1
      if(joint.x==7.){
       // The tip lags the base and curls back as the animal sniffs.
       float f=clamp((-2.48-p.z)*.294+(2.94-p.y)*.313,0.,1.);
       float wave=time*1.54-f*1.48;
       float curl=(.13+.68*idle*pow(max(0.,sin(time*.72)),5.))*smoothstep(.52,1.,f);
       p.x+=f*(.334*sin(wave)+motion*.229*sin(phase-f));
       p.z+=f*(.207*sin(phase-f)*motion+.183*sin(time*1.29-f))-.25*curl;
       float reach=idle*smoothstep(.63,1.,cos(time*.537+1.9));
       p.y+=f*.114*cos(time*1.29-f)+.952*curl-.562*reach*f*f;
       p.z+=.199*reach*f*f;
       // A raised tip clears the waterline. The end follows the base.
       float snorkel=smoothstep(.23,.89,wet);
       p.y+=snorkel*f*(1.456+.129*sin(time*1.316-f));
       p.z-=snorkel*f*(.419+.078*cos(time*.978-f));
       // Raise from the base first, then straighten the lower trunk.
       float arc=voice*(.52+1.36*f);
       p.yz=turn(arc)*(p.yz-vec2(2.94,-2.48))+vec2(2.94,-2.48);
       N.yz=turn(arc)*N.yz;
       N.xy=turn(f*.133*cos(wave))*N.xy;
      }
      if(joint.x==8.){
       float f=smoothstep(.49,1.73,abs(p.x));
       float flap=sin(time*2.06+sign(p.x)*.39)+.31*sin(time*3.47+p.y);
       p.z+=f*(.317*flap+.086*motion*sin(phase*2.));
       p.x-=sign(p.x)*f*.089*flap*flap;
       N.xz=turn(.32*sign(p.x)*flap*f)*N.xz;
      }
      if(pace.w>.5&&joint.x==5.&&joint.w>-.5&&baseTone.r>.56){
       p=mix(vec3(sign(p.x)*.49,2.2,-2.764),p,.375);
      }
      root=vec2(2.4,-1.38);
     #elif ANIMAL == 5
      // Look from the top of a flexible neck. Only the tip twists fully.
      float tip=smoothstep(2.58,4.92,p.y);
      nod=nod*.65-.207*idle*pow(max(0.,cos(.41*time)),4.);
      glance*=tip;
      p.x+=tip*.119*sin(time*1.114+.7);
      if(joint.x==8.)p.z+=.058*sin(6.14*time+sign(p.x))*smoothstep(.2,.47,abs(p.x));
     #elif ANIMAL == 7 || ANIMAL == 8
      float hunt=idle*smoothstep(.51,.972,sin(time*.579));
      #if ANIMAL == 8
        nod-=1.863*hunt;
      #else
        nod-=1.57*hunt+.34*motion*run;
      #endif
      p.z+=motion*.08*sin(phase*2.+1.45)*smoothstep(root.x,root.x+.76,p.y);
      glance*=1.68;
     #elif ANIMAL == 10
      nod-=.19*idle*smoothstep(.61,.97,cos(.55*time));
      nod+=.264*wet;
      if(joint.x==8.)p.z+=.072*sin(time*4.96+sign(p.x))*smoothstep(1.55,1.89,p.y);
     #elif ANIMAL == 6
      nod-=.127*idle*pow(max(0.,cos(time*.585)),4.);
      glance*=1.44;
     #elif ANIMAL == 11
      glance*=2.12;
      if(joint.x==6.)nod-=.146*voice;
      if(branch==1.)nod+=.27+.085*sin(grab);
      if(branch==2.)nod+=.132+.068*sin(grab*.8);
      if(branch==4.)glance+=.258*sin(time*1.91);
     #elif ANIMAL >= 3
      // Grazing and looking up alternate asynchronously within each herd.
      nod-=1.62*idle*(1.-voice)*smoothstep(.44,.992,sin(time*.603));
     #else
      nod-=.202*idle*pow(max(0.,cos(time*.62)),4.);
     #endif
     if(eating>0.){
      float browse;
      #if ANIMAL == 0
       browse=-.411+.038*bite;
       if(joint.x==6.)browse-=.087+.069*bite;
      #elif ANIMAL == 1
       browse=-.061+.027*bite;
       if(joint.x==7.){
        float tip=smoothstep(.37,1.,clamp((2.73-position.y)/2.68,0.,1.));
        float curl=clamp(.57+.61*sin(clock*4.13+seed),0.,1.);
        float take=action.y<0.?1.:curl;
        p.y+=eating*tip*(-.407+take*1.495+.049*bite);
        p.z+=eating*tip*(.31+take*.585+.037*bite);
       }
      #elif ANIMAL == 5
       // Extend the neck, then tilt the short muzzle into the foliage.
       browse=.102+.037*bite;
       float tip=smoothstep(4.38,4.95,p.y);
       float reach=eating*tip*(.37+.105*bite);
       p.yz=turn(reach)*(p.yz-vec2(5.,-1.81))+vec2(5.,-1.81);
       N.yz=turn(reach)*N.yz;p.y+=eating*tip*.061;
      #elif ANIMAL == 7 || ANIMAL == 8
       browse=-1.956+.158*bite;
      #elif ANIMAL == 10
       browse=-.315+.041*bite;
      #elif ANIMAL == 11
       browse=-.144+.091*bite;
       if(joint.x==6.)browse-=.094+.086*bite;
      #else
       browse=-1.791+.069*bite;
      #endif
      #if ANIMAL != 5
       if(action.y<0.)browse=.185+.051*bite;
      #endif
      nod=mix(nod,browse,eating);
      glance*=1.-eating*.77;
     }
     mat2 R=turn(nod);
     p.yz=R*(p.yz-root)+root;N.yz=R*N.yz;
     mat2 yaw=turn(glance);
     p.xz=yaw*(p.xz-vec2(0.,root.y))+vec2(0.,root.y);N.xz=yaw*N.xz;
    }else if(joint.x>10.5){
     float cover=smoothstep(-.18,.59,p.z);
     float glide=(.12+.18*run)*motion+.38*voice+.84*leap;
     float lift=glide*cover*(.67+.33*sin(phase*2.));
     p.x+=lift*sign(p.x);
     p.y+=lift*(.26+.52*sin(phase*2.+cover*.7));
    }else{
     float f=smoothstep(.02,.98,length(p.yz-root));
     p.x+=f*sin(time*2.74+p.y*1.32)*.239;
     #if ANIMAL == 11
      // The coiled tail trails the hips and unwinds under a swinging body.
      float curl=branch==2.?1.31:branch==1.?.71:.126*sin(time*1.42)+.29*leap;
      p.yz=turn(f*curl)*(p.yz-root)+root;N.yz=turn(f*curl)*N.yz;
      p.x+=f*.147*sin(time*1.86+f);
     #endif
     p.y+=f*sin(time*1.73)*.047;
     #if ANIMAL == 2 || ANIMAL == 6
      p.x+=f*sin(time*1.334-p.z*1.982)*.288;
      p.y+=f*(bound*.126+motion*.142+sin(time*.944-p.z)*.151);
      p.z+=.093*bound;
     #endif
    }
    if(leg){
     vec3 rest=position;
     rest.x*=1.+breathing;
     #if ANIMAL == 2 || ANIMAL == 6
      rest.y+=.067*bound*smoothstep(.38,.862,position.z);
      rest.z+=.093*bound*smoothstep(.05,1.,position.z);
     #endif
     p=mix(rest,p,skin);
     N=normalize(mix(normal,N,skin));
    }
    p.y+=upper*(bob+breathing);
    if(leg){
     float correction=joint.x<1.5?plant.x:joint.x<2.5?plant.y:joint.x<3.5?plant.z:plant.w;
     float reach=1.-smoothstep(.137,.921,position.y/joint.y);
     p.y+=correction*reach*skin;
    }
    p.x+=upper*sway;
    vec4 world=instanceMatrix*vec4(p,1.);
    pos=position;
    n=mat3(instanceMatrix)*N;
    tone=baseTone*(.931+.137*cos(seed)+.046*pace.w);
    ray=cameraPosition-world.xyz;
    id=vec4(joint.w,wet,seed,joint.x);
    vec4 mvPosition=viewMatrix*world;
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader:`
   #include <fog_pars_fragment>
   ${wildlifeShadow}
   varying vec3 pos,n,tone,ray;
   varying vec4 id;
   float hash(vec2 p){
    vec3 q=fract(p.xyx*.1031);
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
   }
   float noise(vec2 p){
    vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);
   }
   #if ANIMAL == 5 || ANIMAL == 6
   // Distances to the two closest points of the coat's irregular cell
   // network. Shared by reticulated patches and hollow jaguar rosettes.
   vec3 spots(vec2 q){
    vec2 d=floor(q),uv=fract(q);
    float best=3.,other=3.,h=0.;
    for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){
      vec2 w=vec2(float(j),float(k));
      vec2 jitter=vec2(hash(d+w),hash(d+w+13.865));
      vec2 delta=w-uv+.12+.76*jitter;
      float dist=dot(delta,delta);
      if(dist<best){other=best;best=dist;h=jitter.x;}
      else other=min(other,dist);
    }
    return vec3(sqrt(best),sqrt(other)-sqrt(best),h);
   }
   #endif
   void main(){
    vec3 N=normalize(n),V=normalize(ray),L=normalize(vec3(.166,.352,-1.));
    if(dot(N,V)<0.)N*=-1.;
    vec3 base=tone;
    float coat=id.x,wet=id.y,seed=id.z,part=id.w;
    vec2 uv=vec2(pos.z+.571*pos.x,pos.y-.315*pos.x)+seed;
    float fleck=noise(uv*14.1)-.5,fine=noise(uv*91.)-.5;
    float grain=noise(uv*3.43)-.5;
    float scale=length(fwidth(pos)),closeDetail=1.-smoothstep(.012,.076,scale);
    float broad=0.,sheen=.041;
    #if ANIMAL < 2
     // Dry skin has clustered folds and pebbled grain. The steeper
     // shoulder creases and ringed trunk need different grain directions.
     float fold=0.;
     bool leg=part>.5&&part<4.5;
     vec2 tex=vec2(pos.z+.486*abs(pos.x),pos.y-.164*pos.x);
     float u=tex.x+.17*sin(tex.y*2.15+2.*tex.x);
     float ripple=noise(vec2(tex.x*5.6+seed,tex.y*12.7))-.5;
     float transverse=abs(sin(23.*pos.y+1.55*pos.z+grain*2.4+.46*ripple));
     float azimuth=atan(pos.x,pos.z+2.75);
     bool ivory=tone.r>.55,eye=tone.r<.035;
     #if ANIMAL == 1
      float width=smoothstep(.33,1.11,abs(pos.z));
      float wavy=sin(u*16.7+sin(11.*pos.y+u*3.)+grain*3.9+fleck*.6);
      float wrinkles=abs(sin(21.6*pos.y+pos.z*4.9+sin(4.1*pos.x)+grain*2.6+ripple*1.04));
      fold=mix(.267,.56,width)*(1.-smoothstep(.035,.319,leg?wrinkles:abs(wavy)));
      fold+=.141*(1.-smoothstep(.04,.39,transverse));
      if(part==7.){
       float ring=sin(64.*pos.y+16.*pos.z+.34*azimuth+grain*2.4);
       fold=.55*smoothstep(.44,1.,ring);
      }
      if(part==8.){
       fold=.37*(1.-smoothstep(.04,.31,abs(sin(azimuth*27.+.4*grain+pos.y*4.))));
       base*=vec3(1.025,.948,.923);
      }
      float crack=noise(tex*43.+fleck*.631);
      float pore=1.-smoothstep(.026,.163,abs(crack-.5));
      broad=closeDetail*(.0018*ripple+.00194*fleck-.000891*pore-.00351*fold+.0013*fine);
      float relief=1.-smoothstep(.010,.21,abs(sin(pos.y*6.1+abs(pos.x)*2.+sin(pos.z*3.2+grain)*1.81)));
      base*=1.+grain*.29+fleck*.17+closeDetail*(.19*fine+.179*ripple-.42*fold-.24*pore-.11*relief);
      if(part==8.){
       vec2 e=vec2(abs(pos.x)-.569,pos.y-2.64);
       float vein=abs(sin(atan(e.y,e.x)*18.+length(e)*4.6+grain*.51));
       base*=1.-.118*(1.-smoothstep(.014,.25,vein))*closeDetail;
      }
      if(part==7.||part==8.){
       float blush=smoothstep(.77,1.,noise(tex*48.41+seed+.74*grain))*closeDetail;
       float pigment=part==8.?smoothstep(1.,1.82,abs(pos.x)):1.-smoothstep(.53,1.82,pos.y);
       base+=vec3(.089,.034,.025)*blush*pigment;
      }
      sheen=.055;
     #else
      float neck=1.-smoothstep(.05,.431,abs(pos.z+1.05));
      float foot=leg?1.-smoothstep(.23,.704,pos.y):0.;
      float knee=leg?1.-smoothstep(.013,.212,abs(pos.y-.665)):0.;
      float crease=abs(sin(u*21.3+sin(pos.y*3.8)+.24*fleck+1.531*grain));
      fold=neck*(leg?.13:.54)*(1.-smoothstep(.01,.52,crease))+.637*(foot+knee)*(1.-smoothstep(.03,.432,transverse));
      float film=clamp(wet*.89+.108+.43*(1.-smoothstep(.13,.814,pos.y)),0.,1.);
      float dapple=noise(tex*27.2+ripple*.277)-.5;
      broad=closeDetail*(.00156*ripple+.00077*fleck-.005*fold+.00092*fine+.00062*dapple);
      base*=1.+.269*grain+.144*fleck+closeDetail*(.171*fine+.121*ripple-.295*fold+.113*dapple);
      float blush=smoothstep(1.93,2.77,-pos.z)+.54*(1.-smoothstep(.319,1.08,pos.y));
      base*=mix(vec3(.95,.957,1.03),vec3(1.148,.949,.862),blush);
      base*=1.-.285*film;
      float nose=smoothstep(2.16,2.68,-pos.z);
      float spot=noise(vec2(abs(pos.x)*32.,pos.y*41.)+seed);
      base*=1.-.23*smoothstep(.72,.90,spot)*nose;
      float blush2=(.61+.72*grain)*smoothstep(1.62,1.93,pos.y);
      if(part==5.||part==8.)base*=mix(vec3(1.),vec3(1.16,.87,.857),blush2);
      sheen=.126+.247*film;
     #endif
     // Surface-gradient perturbation in world space from the local relief.
     vec3 dx=-dFdx(ray),dy=-dFdy(ray),U=cross(dy,N),W=cross(N,dx);
     float det=dot(U,dx);
     vec3 gradient=(U*dFdx(broad)+W*dFdy(broad))/max(abs(det),1.e-7);
     N=normalize(N-(ivory||eye?.05:.65)*sign(det)*gradient);
     if(ivory)base=tone*(.98+grain*.085);
     if(eye)base=tone;
     if(leg)base*=.881+.113*smoothstep(.54,1.16,pos.y)+.067*smoothstep(.27,.54,abs(pos.x));
     if(part==5.&&tone.r<.029)sheen=.44;
    #else
     float fur=noise(vec2(uv.x*48.+grain,uv.y*184.+fleck))-.5;
     float strand=noise(vec2(uv.x*77.,uv.y*292.+fleck))-.5;
     #if ANIMAL == 5
      if(coat>9.5){
       vec2 patchUV=vec2(pos.z+.64*pos.x,pos.y+.582*pos.x);
       vec3 field=spots(patchUV*3.32+seed+grain*.135+.042*fleck);
       float aa=clamp(scale*1.32,.012,.135);
       float shape=smoothstep(.103-aa,.148+aa,field.y);
       float falloff=smoothstep(.76,1.62,pos.y)*(1.-smoothstep(4.39,4.97,pos.y));
       vec3 patchHue=mix(vec3(.226,.049,.012),vec3(.386,.132,.028),field.z);
       base=mix(vec3(.947,.77,.472),patchHue,shape*falloff);
      }else if(coat<0.)sheen=.21;
     #elif ANIMAL == 6
      if(coat>.5){
       bool rosette=coat<1.5;
       vec2 patchUV=vec2(pos.z+.804*pos.x,pos.y-.724*pos.x);
       float scaleCell=rosette?6.71:10.97;
       vec3 field=spots((patchUV+.018*grain)*scaleCell+seed+.034*fleck);
       float d=field.x+.065*grain+.025*fleck;
       float aa=clamp(scale*scaleCell*.37,.027,.168);
       float ring=rosette?abs(d-.297):d;
       float radius=rosette?.094+grain*.077+.034*strand:.193+.059*field.z;
       float mask=1.-smoothstep(radius-aa,radius+aa,ring);
       if(rosette){
        mask*=.23+.77*smoothstep(-.39,-.088,grain+.69*fleck+.31*strand);
        mask+=.84*(1.-smoothstep(.018,.086,d))*step(.575,field.z);
       }
       float belly=(1.-smoothstep(.433,.574,pos.y+.038*grain))*(1.-smoothstep(.56,.86,abs(pos.x)));
       if(rosette)base=mix(base,vec3(.914,.725,.54),belly);
       base=mix(base,vec3(.017,.011,.006),clamp(mask,0.,1.));
      }
     #elif ANIMAL == 7 || ANIMAL == 8
      if(coat>11.5){
       float vane=abs(sin(197.*pos.y+36.*pos.z+7.9*grain+29.*pos.x));
       float feather=sin(45.*pos.y+9.5*pos.z+seed+2.89*grain);
       base*=.84+.21*smoothstep(-.43,.56,N.y)+.102*grain;
       if(part>10.5){
        float fringe=smoothstep(.097,.442,pos.z-.081*grain-.019*fleck);
        #if ANIMAL == 7
         base=mix(base,vec3(.931,.791,.597),fringe*.92);
        #else
         base=mix(base,vec3(.761,.087,.113),fringe*.681);
        #endif
       }
       base*=1.+.095*feather+closeDetail*(vane-.5)*.26;
      }
     #elif ANIMAL == 9
      if(coat>12.5){
       float belly=1.-smoothstep(.978,1.065,pos.y+.03*grain+.04*pos.z);
       base=mix(base,vec3(.842,.776,.676),belly*(1.-smoothstep(.38,.659,abs(pos.z))));
       if(part>.5&&part<4.5){
        float ankle=smoothstep(.13,.19,pos.y)*(1.-smoothstep(.261,.317,pos.y));
        base=mix(base,vec3(.052,.03,.018),ankle);
       }
       if(part<.5)base*=1.-.42*smoothstep(.912,.954,pos.z);
      }
     #elif ANIMAL == 10
      if(coat>13.5){
       float line=pos.z-.193*pos.y+.063*grain;
       float wrinkle=abs(sin(line*6.67+pos.y*.18));
       float fold=(1.-smoothstep(.014,.234,wrinkle))*smoothstep(.165,.61,abs(pos.z));
       base*=1.+.26*grain+.219*fleck-.31*fold;
      }
     #elif ANIMAL == 11
      if(coat>14.5){
       float speckle=noise(vec2(pos.y*164.+pos.z*63.,pos.x*42.+sin(8.3*pos.z)+fleck));
       base*=1.+.19*grain+.16*fleck+.42*closeDetail*(speckle-.5);
       if(part<.5){
        float chest=1.-smoothstep(.479,.664,pos.y+grain*.051);
        base=mix(base,vec3(.671,.448,.239),chest);
       }
      }else if(coat<0.)sheen=.39;
     #elif ANIMAL == 2 || ANIMAL == 3
      if(coat>.5){
       bool zebra=coat>4.5;
       float wave=sin(pos.z*5.+seed*.71+pos.y*7.9);
       float shift=.253*seed+grain*1.454+fleck*.521+(fur+strand)*.32*closeDetail;
       float p=pos.z*(zebra?22.:16.)+wave*.89+shift;
       if(zebra&&coat<5.5)p+=1.49*sin(4.*pos.y+2.8*pos.z)*smoothstep(.2,.89,pos.z);
       float width=zebra?.62:.352+.161*sin(pos.z*21.+seed)+.147*sin(pos.y*13.);
       if(abs(coat-2.)<.25||abs(coat-6.)<.25){
        p=pos.y*24.+pos.z*6.+.739*sin(19.*pos.x)+shift*.45;
       }
       if(abs(coat-4.)<.25){
        p=pos.y*37.+abs(pos.x)*13.+pos.z*1.7+shift*.428;
        width=.476;
       }
       if(coat>7.5)p=abs(pos.x)*33.+pos.z*11.+pos.y*4.+shift*.32;
       float aa=clamp(fwidth(p)*.44,.057,.51);
       float mask=1.-smoothstep(width-aa,width+aa,abs(sin(p)));
       if(abs(coat-4.)<.25)mask*=smoothstep(.035,.127,abs(pos.x))*.94;
       if(!zebra){
        float belly=1.-smoothstep(.403,.64,pos.y+.04*grain);
        base=mix(base,vec3(.814,.68,.511),belly);
        mask*=smoothstep(.169,.58,pos.y);
       }
       base=mix(base,vec3(.009,.007,.006),mask);
      }
     #else
      if(abs(coat-7.)<.25&&abs(pos.z)<.594){
       float line=.924+.19*pos.z*pos.z+.033*grain+.012*fur;
       float band=abs(pos.y-line);
       base=mix(base,vec3(.829,.721,.568),(1.-smoothstep(line-.105,line-.034,pos.y))*(1.-smoothstep(.263,.523,abs(pos.z))));
       base=mix(base,vec3(.071,.036,.023),(1.-smoothstep(.039,.083,band))*(1.-smoothstep(.339,.68,abs(pos.z))));
      }
      if(coat>8.5){
       float stripe=abs(abs(pos.x)+.31*pos.y-.641);
       base=mix(base,vec3(.721,.60,.408),1.-smoothstep(.02,.041,stripe));
      }
     #endif
     base*=1.+.168*grain+.109*fleck+closeDetail*(.316*fur+.23*strand+.134*fine);
     float coatLight=.029;
     if(coat<0.){
      // A short glossy highlight on dark irises and a warm catchlight.
      coatLight=.377;
     }else if(part<8.9&&tone.r>.023){
      float layer=smoothstep(.094,.886,N.y);
      float dapples=noise(uv*7.3+grain*.67)-.5;
      base*=vec3(.847,.871,.916)+vec3(.187,.142,.093)*layer+.132*dapples;
      float fringe=pow(1.-abs(dot(N,V)),3.);
      base+=vec3(.159,.114,.063)*fringe*(.87+.77*strand);
     }
     sheen=coatLight;
    #endif
    float coatFilm=wet*(1.-smoothstep(.174,.94,pos.y*.47));
    base*=1.-.257*coatFilm;
    sheen+=.141*coatFilm;
    float sunlight=max(0.,dot(N,L)+fine*.051);
    float shade=occlusion(cameraPosition-ray,.00162);
    sunlight*=1.-shade*.84;
    float sky=(.79+.287*N.y)*(1.-.17*shade);
    float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
    #if ANIMAL < 2
     float topFilm=smoothstep(.06,.7,N.y);
     if(!ivory&&!eye)base+=vec3(.077,.12,.16)*rim*(.14+.38*wet)*(.36+topFilm);
    #endif
    float spec=pow(max(0.,dot(reflect(-L,N),V)),24.)*sheen;
    float contact=.456+.544*smoothstep(.029,.614,pos.y);
    vec3 radiance=base*contact*(vec3(.54,.613,.712)*sky+vec3(1.31,1.095,.851)*sunlight);
    radiance+=base*rim*.39+vec3(1.,.911,.81)*spec+sheen*vec3(.19,.269,.41)*rim*sky;
    radiance*=${day?'vec3(1.)':'vec3(.24,.37,.68)'};
    gl_FragColor=vec4(radiance,1.);
    #include <colorspace_fragment>
    #include <fog_fragment>
   }`
 })
 const group=new T.InstancedMesh(geometry,mat,128)
 group.userData.caster=!distant;return group
}
