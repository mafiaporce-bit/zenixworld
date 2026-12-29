import {volcanoSample} from './caldera.js'
import {paintSkylands,flyingRug} from './cloudLite.js'
import {inGardens} from './skylands.js'
import {drawBridges} from './bridgeLite.js'
import {railView,drawRail} from './railLite.js'
import {drawSafari} from './safariLite.js'
import {launchLite} from './launch-lite.js'
import {whales,gardens,reefFloor} from './pod.js'
import {grow,stride} from './orchard.js'
import {target,stackLimit,aboard} from './dock.js'
import {terminals,roadY,rampZ} from './freightRoad.js'
import {truckStops} from './trucks.js'
import {cargoTruckLite,truckStopLite} from './truckLite.js'
import {prepareCanopy} from './cloudLite.js'
import {obstacle,registerTrees} from './field.js'
import {sea,ground as landHeight,mainCoast,tidalCoast,mainlandHeight,islandCoast,islandHeight,eastShore,islands} from './geography.js'
// Canvas flight mode for systems with WebGL disabled. Camera-space near clipping,
// perspective texture strips and back-to-front submission of visible city blocks.
export function software(canvas,buildings,biome='neon') {
  prepareCanopy()
  const ruins=biome==='ruins',still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
  const c=canvas.getContext('2d',{alpha:false})
  const {sin,cos,abs,min,max,PI}=Math, cyan='#67f8ff',red='#ff1748',white='#edf7ff',navy='#081028'
  let W,H,F,D,Y,X,Z,A,B,eye,t,roll=0,zoom=1,base=null
  // Read the choice once per frame so changing the crew also updates the
  // riders drawn by the carpet, train and other vehicle callbacks.
  let together=true,phoenixOnly=false
  const phoenixScale=.84
  function resize() {
    W=canvas.clientWidth||innerWidth; H=canvas.clientHeight||innerHeight
    D=min(1.5,window.devicePixelRatio||1,1650/W)
    canvas.width=Math.round(W*D);canvas.height=Math.round(H*D)
    F=min(H*.88,W*1.07)
  }
  resize()
  function rect(x,y,w,h,f,r=0) {
    c.fillStyle=f
    if(!r)c.fillRect(x,y,w,h)
    else {c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
  }
  function oval(x,y,w,h,f,b=0,s=2) {
    c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI)
    if(f){c.fillStyle=f;c.fill()}
    if(b){c.strokeStyle=b;c.lineWidth=s;c.stroke()}
  }
  function beam(a,b,x,y,f,w) {
    c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.lineWidth=w;c.strokeStyle=f;c.stroke()
  }
  function grad(y,y2,...colors){
    const g=c.createLinearGradient(0,y,0,y2)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    return g
  }
  function glow(x,y,r,col) {
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
    rect(x-r,y-r,r*2,r*2,g)
  }
  let seed=509
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  // The old district uses cached hand-painted procedural surfaces. Only projection
  // and lighting run during flight. Size and orientation match the collision map.
  function paint(w,h,draw) {
    const el=document.createElement('canvas')
    el.width=w;el.height=h;draw(el.getContext('2d'))
    return el
  }
  function dab(a,x,y,w,h,col){
    a.fillStyle=col;a.beginPath();a.ellipse(x,y,w,h,0,0,2*PI);a.fill()
  }
  function twig(a,x,y,u,v,col,w) {
    a.lineWidth=w;a.strokeStyle=col;a.beginPath();a.moveTo(x,y);a.lineTo(u,v);a.stroke()
  }
  const foliage=['#112a26','#1d4437','#375939','#5f7c40','#93a64b','#d0cb70']
  const choose=palette=>palette[Math.floor(rand()*palette.length)]
  // Layer small leaf sprays along forks, backlit tips over shaded undersides.
  // Bake the variation once so only whole crowns are submitted during flight.
  const leaves=ruins?Array.from({length:8},(_,n)=>paint(170,144,a=>{
    const palette=[foliage,['#0e2723','#163d36','#2c5140','#476f45','#72924d','#bac969'],
      ['#192820','#263e2c','#435a2d','#727c33','#bcaa51','#efce78']][n%3]
    for(let j=0;j<32;j++){
      const theta=rand()*PI*2,rad=Math.sqrt(rand())
      const x=85+cos(theta)*rad*55,y=103-j*1.93+sin(theta)*rad*17
      const tone=rand()*.8+j*.066
      dab(a,x,y,17,10,palette[max(0,Math.floor(tone)-1)])
      for(let k=0;k<16;k++){
        const az=rand()*PI*2,r=Math.sqrt(rand()),u=cos(az)*r,v=sin(az)*r
        const xx=x+u*20,yy=y+v*15,tint=tone-v*1.55+u*.5
        for(let m=0;m<4;m++){
          const l=rand()*4+2
          const shade=max(0,min(5,Math.floor(tint+rand()*1.65)))
          twig(a,xx,yy,xx+l*(m-1.5),yy+l*(1.1-rand()*2.3),palette[shade],1+rand()*2.7)
        }
      }
    }
  })):null
  function crown(a,x,y,w){a.drawImage(choose(leaves),x-w*.5,y-w*.43,w,w*.86)}
  const trees=ruins?Array.from({length:8},(_,i)=>paint(380,430,a=>{
    const nodes=[],mid=167+rand()*46,high=i%3===1?270:320
    const species=i%3,span=species===1?98:131
    a.lineCap='round'
    function limb(x,y,tx,ty,r){
      const kink=(ty-y)*(.15*rand()-.075)
      for(let j=0;j<8;j++){
        const p=j/8,f=(j+1)/8
        const x0=x+(tx-x)*p+kink*sin(PI*p),x1=x+(tx-x)*f+kink*sin(PI*f)
        const y0=y+(ty-y)*p,y1=y+(ty-y)*f,w=r*(1-p*.54)
        twig(a,x0,y0,x1,y1,'#302f24',w)
        twig(a,x0+w*.24,y0,x1+w*.24,y1,rand()<.5?'#665236':'#785d3e',w*.43)
        if(rand()<.6)twig(a,x0+w*.38,y0,x1+w*.38,y1,'#ba9259',w*.126)
      }
    }
    for(let j=0;j<6;j++)limb(190,354+rand()*40,142+rand()*96,416,15)
    limb(190,412,mid,high-80,23)
    for(let j=0;j<11;j++){
      const u=rand()*2-1,x=mid+u*span*.74,y=high-62-rand()*118
      limb(mid,high-rand()*72,x,y,8+rand()*4)
      for(let k=0;k<4;k++){
        const xx=max(65,min(315,x+rand()*94-47)),yy=max(60,y-rand()*84-5)
        limb(x,y,xx,yy,3+rand()*4)
        nodes.push({x:xx,y:yy,w:68+rand()*64})
      }
    }
    nodes.sort((a,b)=>b.y-a.y)
    for(const node of nodes){
      const leaf=leaves[species+3*(rand()<.5?1:0)]
      a.drawImage(leaf,node.x-node.w*.5,node.y-node.w*.42,node.w,node.w*(species===2?.68:.84))
    }
    for(let j=0;j<6;j++)crown(a,140+rand()*103,395+rand()*6,rand()*44+21)
  })):null
  // Keep the original facade variants independent of the foliage detail.
  if(ruins)seed=1109565233
  function ruinsWall(n) {
    return paint(256,768,a=>{
      const light=['#a59c85','#928a72','#7e8b82','#ad9479','#87806f','#9ba39a'][n%6]
      a.fillStyle=light;a.fillRect(0,0,256,768)
      const dx=[24,17,27,21,32][n%5],dy=[27,30,23,31][n%4]
      for(let y=0;y<768;y+=dy){
        a.fillStyle='#393e39';a.fillRect(0,y,256,3)
        a.fillStyle='#d2c69c';a.fillRect(0,y+2,256,1)
        for(let x=4;x<248;x+=dx){
          const broken=rand()>.37,w=dx-(n%3===0?5:3),h=dy-10
          a.fillStyle='#14252a';a.fillRect(x,y+5,w,h)
          a.fillStyle=choose(['#365659','#486561','#566459','#67817b'])
          a.fillRect(x+2,y+7,w-2,h-2)
          a.fillStyle='#192e30';a.fillRect(x+w*.5,y+5,1,h)
          if(broken){
            a.fillStyle='#102429';a.beginPath()
            a.moveTo(x,y+5)
            for(let i=1;i<=5;i++)a.lineTo(x+w*i/5,y+5+h*rand()*.6)
            a.lineTo(x+w,y+5+h);a.lineTo(x,y+h+5);a.fill()
          }
          a.fillStyle='#d1c69c99';a.fillRect(x-1,y+h+5,w+2,1.4)
          if(rand()<.1)crown(a,x+w*.5,y+h+3,rand()*26+13)
        }
      }
      for(let x=4;x<256;x+=dx*3){
        a.fillStyle='#242d29';a.fillRect(x-3,0,7,768)
        a.fillStyle=light;a.fillRect(x-2,0,5,768)
        a.fillStyle='#c7c29f';a.fillRect(x,0,1,768)
      }
      // Shattered floors, rusted rebar, cracks in the concrete.
      for(let j=0;j<7;j++){
        const x=rand()*256,y=60+rand()*685,k=10+rand()*28
        for(let l=0;l<12;l++){
          const dx=(rand()-.5)*k,dy=(rand()-.5)*k
          dab(a,x+dx,y+dy,k*.74,k*.6,choose(['#40382e99','#262728b0','#23272091']))
        }
        for(let l=0;l<8;l++)dab(a,x+(rand()-.5)*k,y+(rand()-.5)*k,k*.5,k*.45,'#101b1b')
        for(let l=0;l<3;l++)twig(a,x-k,y+l*4,x+rand()*k*.5,y+rand()*10,'#805338',1.4)
        for(let l=0;l<4;l++){
          const b=rand()*2*PI
          let bx=x,by=y
          for(let i=0;i<6;i++){
            const ex=bx+cos(b)*9+rand()*9-4,ey=by+sin(b)*10+rand()*9-4
            twig(a,bx,by,ex,ey,'#242b28',2-i*.3);bx=ex;by=ey
          }
        }
      }
      if(n===0||n===1){
        a.fillStyle='#263c39';a.fillRect(11,26,234,74)
        a.fillStyle='#ece5b8';a.textAlign='center';a.font='900 52px sans-serif';a.fillText('ZENIX',128,82,215)
        a.fillStyle='#d57234';a.fillRect(14,94,228,5)
      }
      for(let i=0;i<1900;i++){
        a.fillStyle=choose(['#140f0719','#dfc19616','#49321c1a'])
        a.fillRect(rand()*256,rand()*768,rand()*5+1,rand()*34+1)
      }
      // Drapes of ivy with tapered tendrils.
      for(let i=0;i<27;i++){
        const x=i<8?rand()*256:rand()<.62?rand()*22:256-rand()*25
        const y=i<8?0:Math.floor(rand()*750/dy)*dy
        const len=30+rand()*144
        for(let z=0;z<3;z++){
          const xx=x+rand()*26-13,span=len*(rand()*.65+.35)
          for(let l=0;l<span;l+=6){
            const u=xx+sin(l*.096+z)*4
            if(n<2&&u>24&&u<230&&y+l<90)continue
            const r=rand()*14*(1-l/span)+3
            dab(a,u+2,y+l+2,r,r*.66,'#12291dc4')
            if(r>8)crown(a,u,y+l,r*2.5)
            else dab(a,u,y+l,r,r*.78,choose(foliage.slice(1,5)))
          }
        }
      }
      const shade=a.createLinearGradient(0,0,200,170)
      shade.addColorStop(0,'#ffdc8218');shade.addColorStop(1,n%2?'#04252748':'#05232b27')
      a.fillStyle=shade;a.fillRect(0,0,256,768)
    })
  }
  // Small tile of cracked asphalt, flooded gutters, faded lane paint and weeds.
  const terrain=ruins?c.createPattern(paint(512,512,a=>{
    a.fillStyle='#486541';a.fillRect(0,0,512,512)
    for(let i=0;i<2;i++){
      a.fillStyle='#79745c';a.fillRect(179,0,154,512)
      a.fillStyle='#464d43';a.fillRect(193,0,126,512)
      a.fillStyle='#afa25e'
      for(let j=16;j<512;j+=43)a.fillRect(255,j,2,23)
      for(let x of [200,309])a.fillRect(x,0,2,512)
      a.translate(512,0);a.rotate(PI/2)
    }
    a.resetTransform()
    for(let i=0;i<140;i++){
      const x=rand()*512,y=rand()*512
      if(i%5===0)dab(a,x,y,rand()*33,rand()*21,'#59928978')
      twig(a,x,y,x+rand()*50-25,y+rand()*30-15,'#192f2880',1+rand())
    }
    for(let i=0;i<480;i++){
      const x=rand()*512,y=rand()*512
      if(Math.abs(x-256)>62&&Math.abs(y-256)>62)crown(a,x,y,17+rand()*44)
    }
    for(let i=0;i<8000;i++){
      a.fillStyle=choose(['#dfcd7431','#20292040','#424b312a'])
      a.fillRect(rand()*512,rand()*512,rand()*4,rand()*5)
    }
  }),'repeat'):null
  function transform(a=1,b=0,d=0,e=1,x=0,y=0){
    if(base){c.setTransform(...base);c.transform(a,b,d,e,x,y)}
    else c.setTransform(D*a,D*b,D*d,D*e,D*x,D*y)
  }
  function ground(){
    rect(0,Y,W,H,grad(Y,H,'#93b7a0','#364a39','#233b35'))
    const far=max(1,eye*F/680)
    for(let r=far;r<H-Y;r+=4){
      const depth=eye*F/(r+2),k=F/depth,m=k*(r+2)/F
      c.beginPath();c.rect(0,Y+r,W,4.5)
      transform(k*A*84/512,m*B*84/512,-k*B*84/512,m*A*84/512,
        W/2+k*((42-X)*A-(42-Z)*B),Y+r+2+m*(depth+(42-X)*B+(42-Z)*A))
      c.fillStyle=terrain;c.fill()
      transform()
    }
    rect(0,Y,W,H,grad(Y,Y+far*3,'#b3cdc0','#8db4a390','#46643900'))
  }
  function plant(x,y,z,h,i,tree){
    const [u,d]=cam(x,z)
    if(d<3||d>510)return
    const k=F/d,s=h*k,px=W/2+u*k,py=Y+(eye-y)*k
    if(s<3||px< -s||px>W+s||py< -5||py>H+s)return
    if(eye>y)c.drawImage(contact,px-s*.35,py-s*.09,s*.7,max(1,s*.18))
    c.drawImage(foliageSprite(tree?trees[i%8]:leaves[i%leaves.length],s),px-s*.5,py-s*(tree?.97:.78),s,s)
  }
  function garden(v){
    if(v.site||v.dist>540)return
    const {x,z,h,id,w,d}=v
    for(let j=0;j<(v.dist<180?11:6);j++){
      let n=id*7+j,k=sin(n*7.14),b=cos(n*2.8)
      if(eye>h+.2||((X-x)*k+(Z-z)*b>0&&j<2))plant(x+w*.42*k,h,z+d*.43*b,7+6*abs(b),n,j<2)
      if(v.dist<290&&j<7){
        if(j<3){if((X-x)*Math.sign(k)>w*.49)plant(x+w*.59*Math.sign(k),0,z+d*.42*b,12+abs(k)*7,n,true)}
        else if((Z-z)*Math.sign(b)>d*.49)plant(x+w*.4*k,0,z+d*.59*Math.sign(b),12+abs(b)*6,n,true)
      }
    }
  }

  const skins=Array.from({length:18},(_,n)=>{
    if(ruins)return ruinsWall(n)
    let el=document.createElement('canvas');el.width=256;el.height=768
    let a=el.getContext('2d')
    let neon=[cyan,'#ff297c','#6893ff','#a875ff','#00ddd0','#ff7d45'][n%6]
    const g=a.createLinearGradient(0,0,250,80)
    g.addColorStop(0,'#182543');g.addColorStop(.4,navy);g.addColorStop(1,'#111434')
    a.fillStyle=g;a.fillRect(0,0,256,768)
    const dx=[12,17,26,21][n%4]
    for(let y=9;y<770;y+=19){
      a.fillStyle='#01071899';a.fillRect(0,y-1,256,14)
      const v=rand()*.65
      for(let x=6;x<245;x+=dx){
        a.fillStyle=rand()<v ? [neon,'#8cb7ff','#efb580','#80d8ff'][n%4]+(rand()>.75?'dd':'7a') : '#253a5899'
        a.fillRect(x,y,dx-4,9)
        a.fillStyle='#0b153582';a.fillRect(x,y+4,dx-4,4)
      }
    }
    a.shadowBlur=13;a.shadowColor=neon;a.fillStyle=neon
    a.fillRect(0,1,256,4)
    if(n%3) for(let x of [2,251]) a.fillRect(x,0,3,768)
    if(n%4===2) for(let y=22;y<750;y+=95)a.fillRect(0,y,256,3)
    if(n%5===0||n===1){
      a.fillStyle=navy;a.fillRect(8,28,240,70)
      a.fillStyle=n<=1?white:neon;a.textAlign='center';a.font='900 52px sans-serif'
      a.fillText(n<=1?'ZENIX':n===5?'AERO':n===10?'ONYX':'NOVA',128,82,222)
      a.fillStyle=neon;a.fillRect(14,94,228,3)
    }
    return el
  })
  const city=buildings.map((v,i)=>({...v,l:v.x-v.w/2,r:v.x+v.w/2,u:v.z-v.d/2,b:v.z+v.d/2,skin:v.sign==='ZENIX'?0:Math.floor(rand()*18),id:i}))
  if(ruins){
    const urban=[]
    for(const {x,z,w,d,id,h} of city)for(let j=0;j<7;j++){
      const i=id*7+j,k=sin(i*7.14),b=cos(i*2.8)
      if(j<2)urban.push({x:x+w*.42*k,y:h,z:z+d*.43*b,s:.7+.6*abs(b),tall:1})
      if(j<3)urban.push({x:x+w*.59*Math.sign(k),y:0,z:z+d*.42*b,s:1.2+.7*abs(k),tall:1})
      else urban.push({x:x+w*.4*k,y:0,z:z+d*.59*Math.sign(b),s:1.2+.6*abs(b),tall:1})
    }
    registerTrees(urban)
  }
  // Camera-space X and depth
  function cam(x,z){return [(x-X)*A-(z-Z)*B,-(x-X)*B-(z-Z)*A]}
  function clip(p,q){
    if(p[1]<1&&q[1]<1)return false
    for(let [a,b] of [[p,q],[q,p]])if(a[1]<1){
      const f=(1-a[1])/(b[1]-a[1])
      a[0]+=(b[0]-a[0])*f;a[1]=1
      if(a.length>2)a[2]+=(b[2]-a[2])*f
    }
    return true
  }
  function road(a,b,color,w){
    if(!clip(a,b))return
    let l=F/a[1],r=F/b[1]
    beam(W/2+l*a[0],Y+l*eye,W/2+r*b[0],Y+r*eye,color,w)
  }
  function wall(p,q,v,side){
    p=[...p,0];q=[...q,256]
    if(!clip(p,q))return
    let x=W/2+F*p[0]/p[1],x2=W/2+F*q[0]/q[1],w=x2-x
    if(x2<0||x>W||w<.5)return
    let kp=F/p[1],kq=F/q[1],dh=eye-v.h
    let tex=skins[side?(v.skin+3)%18:v.skin], ht=min(768,max(116,v.h*5))
    const k=u=>kp+(kq-kp)*u
    const a=max(0,-x/w),b=min(1,(W-x)/w)
    const n=min(260,Math.ceil((b-a)*w),max(1,Math.ceil(abs(k(b)-k(a))*v.h/3.4)))
    const uv=u=>p[2]+(q[2]-p[2])*u*kq/k(u)
    for(let i=0;i<n;i++){
      const u=a+(b-a)*i/n,r=a+(b-a)*(i+1)/n,ku=k(u),kr=k(r),px=w*(r-u)
      const m=dh+v.h*.5,km=(ku+kr)/2
      transform(1,m*(kr-ku)/px,0,1,x+w*u,Y+dh*km+m*(ku-km))
      c.drawImage(tex,uv(u),0,uv(r)-uv(u),ht,0,0,px+.58,v.h*km)
    }
    transform()
  }
  function tower(v){
    const {l,r,u,b,h}=v
    const nw=cam(l,u),ne=cam(r,u),sw=cam(l,b),se=cam(r,b)
    if(Z>b)wall(sw,se,v,false)
    if(Z<u)wall(ne,nw,v,false)
    if(X>r)wall(se,ne,v,true)
    if(X<l)wall(nw,sw,v,true)
    if(eye>h){
      const ps=[nw,ne,se,sw],top=Y
      c.beginPath()
      for(let i=0;i<4;i++){
        let a=[...ps[i]],b=[...ps[(i+1)%4]]
        if(clip(a,b))for(let p of [a,b])c.lineTo(W/2+F*p[0]/p[1],top+F*(eye-h)/p[1])
      }
      c.closePath();c.fillStyle=ruins?(v.site?'#8d8b75':'#617345'):'#14213c';c.fill();c.strokeStyle=ruins?'#aaae83':'#5c89c8';c.lineWidth=1.4;c.stroke()
    }
    if(ruins)garden(v)
    else if(se[1]>2&&v.h>45){
      const k=F/se[1],x=W/2+se[0]*k,y=Y+(eye-h)*k
      beam(x,y,x,y-4*k,navy,1.5)
      if(sin(t*4+v.id)>.05){glow(x,y-4*k,8,'#ff0637d0');oval(x,y-4*k,1.4,1.4,'#ffc1bf')}
    }
  }
  // Height-field fallback for the archipelago. Cache small blocks of the same
  // terrain used by flight physics. A column can stop drawing once occluded.
  const blockCache=new Map()
  const empty={empty:true}
  function tile(ix,iz){
    const key=ix+iz*512
    let q=blockCache.get(key)
    if(q)return q
    if(blockCache.size>3980)blockCache.delete(blockCache.keys().next().value)
    const x0=ix*128,z0=iz*128
    const main=abs(x0+64)<1470&&abs(z0+64)<1470
    const nearby=islands.filter(b=>abs(b.x-x0-64)<b.rx*1.31+274&&abs(b.z-z0-64)<b.rz*1.31+274)
    if(!main&&!nearby.length){blockCache.set(key,empty);return empty}
    const h=new Float32Array(17*17),shore=new Float32Array(17*17)
    let top=sea
    for(let row=0,n=0;row<=16;row++){
      const z=z0+row*8
      for(let col=0;col<=16;col++,n++){
        const x=x0+col*8
        const ocean=main?mainCoast(x,z):-250
        let d=main?tidalCoast(x,z,ocean):ocean,v=d>=0?max(sea,mainlandHeight(x,z,ocean)):sea
        if(d<0)for(const b of nearby){
          const e=islandCoast(b,x,z)
          if(e>d){d=e;if(e>0)v=islandHeight(b,x,z,d)}
        }
        h[n]=abs(x)<850&&abs(z)<850?0:v;shore[n]=max(-130,d);top=max(top,h[n])
      }
    }
    q={h,shore,top};blockCache.set(key,q)
    return q
  }
  const unit=v=>min(1,max(0,v))
  const waterSurface=document.createElement('canvas')
  let screen,pixels,cover,viewDepth,w,h
  const grain=new Float32Array(65536),wave=new Float32Array(2048)
  for(let i=0;i<grain.length;i++)grain[i]=rand()-.5
  for(let i=0;i<wave.length;i++)wave[i]=sin(i*PI/1024)
  const cell=(x,z)=>grain[((z&255)<<8)|(x&255)]
  // Bake a tile of wind-blown slopes, then cross three bands at unrelated
  // headings, scales and phase speeds. No trigonometry in the inner loop.
  const swell=new Float32Array(65536)
  for(let n=0;n<27;n++){
    const length=4+n*.93,angle=sin(n*41)*.8
    const vx=Math.round(length*sin(angle))*8,vz=Math.round(length*cos(angle))*8
    const strength=.26/(1+n*.045)
    for(let z=0,j=0;z<256;z++){
      let ph=z*vz+n*371
      for(let x=0;x<256;x++,j++,ph+=vx)swell[j]+=strength*wave[ph&2047]
    }
  }
  function slopeAt(u,v){
    const x=Math.floor(u),z=Math.floor(v),f=u-x,g=v-z
    const a=(z&255)<<8,b=((z+1)&255)<<8,l=x&255,r=(x+1)&255
    return (swell[a+l]*(1-f)+swell[a+r]*f)*(1-g)+(swell[b+l]*(1-f)+swell[b+r]*f)*g
  }
  // Project each visible sea pixel onto the mean water plane. This keeps
  // the reflections continuous even across large terrain depth steps.
  function paintSea(image,fx,fy,y0,sun,dx,dz,stepX,stepZ,mistR,mistG,mistB){
    const altitude=max(.4,eye-sea)
    const karst=ruins&&abs(X-1450)<1750&&abs(Z+2120)<1690
    for(let py=max(0,Math.floor(y0));py<h;py++){
      const rise=max(.1,py+.75-y0)/fy,d=altitude/rise
      const haze=unit((d-88)/3300),fog=haze*(1.55-.55*haze),alpha=1-fog
      const detail=unit(1.3-d/220),fine=unit(1.15-d/100),chop=unit(1.2-d/680)
      const spread=1/(fx*(.028+rise*.22)),sky=1/(1+rise*5.2)
      const deltaX=d*stepX,deltaZ=d*stepZ,glow=max(0,1.1-.7*rise)
      let x=X+dx*d,z=Z+dz*d
      for(let i=0,pos=py*w;i<w;i++,x+=deltaX,z+=deltaZ,pos++){
        const dry=viewDepth[pos]+140
        if(dry>4)continue
        viewDepth[pos]=d
        const a=slopeAt(2.78*x+1.27*z,3.32*z-1.1*x-t*5.3)
        const u=11.78*x-6.36*z+t*3.1,v=12.63*z+3.52*x-t*11
        const b=swell[((v&255)<<8)|((u+a*1.8)&255)]
        const c=swell[(((44*z-19*x-t*23)&255)<<8)|((41*x+12*z+t*7)&255)]
        const grain=cell(x*43,z*49),s=(a*.67+b*(.26+.26*detail)+c*.25*fine)*chop
        const crest=unit(.46+s*.74),shine=unit(1.1-abs((i-sun)*spread+a*.55+b*.46+c*.33))
        const rough=shine>0?unit((b*.95+c*.65+grain*.6)*1.72-.37+s*.48):0
        const glint=(shine*shine*(26+rough*350)+shine*17)*glow
        const froth=unit((s-.97)*6+grain*1.5)*.4
        const skyLight=sky*(.78+crest*.6)
        let foam=froth,shallow=0,lagoon=0,sand=0
        if(dry> -130){
          const bed=wave[(14*x+21*z)&2047]*wave[(32*z-5*x)&2047]+.3*a
          lagoon=unit((dry+130)*.01)*(1+bed*.115)
          shallow=unit(1+dry*.039)
          if(dry> -24){
            const edge=dry+a*.77+b*.45+c*.26+wave[(t*360+x*23+z*12)&2047]*1.25
            const breaker=wave[(edge*184+1425-t*404+bed*105)&2047]
            const wash=unit(1.19-abs(edge+.95)*.47)
            const lace=unit((breaker-.51)*2.54+b*.34+c*.36+grain*.38)
            foam=unit(wash*(.84+grain*.47)+lace*.74*unit(1+dry*.05)+unit(.66-abs(a*.32+b*.42+c*.26)*3)*unit(1+dry*.12)*.67)
            sand=unit((edge+1.8)*.19)
          }
        }
        if(x>890&&x<1176&&z>410&&z<547){
          const calm=unit((1176-x)*.064)
          foam*=1-.966*calm
          sand*=1-.46*calm
          shallow=max(shallow,.5*calm)
        }
        if(karst){
          const bank=unit(1.18-((x-1430)/690)**2-((z+1793)/845)**2)
          shallow=max(shallow,bank*(.85+.093*s+.055*grain))
          lagoon=max(lagoon,.93*bank)
        }
        const light=(crest*crest*28-6)*chop+grain*(2+detail*5)
        let r,g,bl
        if(ruins){
          r=5+skyLight*119+shallow*80+light*.75
          g=67+skyLight*87+lagoon*84+shallow*33+light
          bl=91+skyLight*76+lagoon*47+shallow*20+light*.94
        }else{
          r=5+skyLight*87+shallow*24+light*.48
          g=14+skyLight*35+lagoon*45+shallow*25+light*.65
          bl=49+skyLight*83+lagoon*45+shallow*24+light
        }
        if(sand>0){r+=((ruins?202:73)-r)*sand;g+=((ruins?173:68)-g)*sand;bl+=((ruins?126:90)-bl)*sand}
        r+=((ruins?248:134)-r)*foam+glint*(ruins?1:.87)
        g+=((ruins?255:176)-g)*foam+glint*(ruins?.8:.76)
        bl+=((ruins?247:215)-bl)*foam+glint*(ruins?.49:1)
        const j=pos*4
        image[j]=r*alpha+mistR*fog;image[j+1]=g*alpha+mistG*fog;image[j+2]=bl*alpha+mistB*fog;image[j+3]=255
      }
    }
  }
  function coastImage(mo){
    const scale=min(1,600/W,350/H)
    if(w!==Math.round(W*scale)||h!==Math.round(H*scale)){
      w=waterSurface.width=Math.round(W*scale);h=waterSurface.height=Math.round(H*scale)
      screen=waterSurface.getContext('2d')
      pixels=screen.createImageData(w,h)
      cover=new Int16Array(w);viewDepth=new Float32Array(w*h)
    }
    const image=pixels.data
    image.fill(0);cover.fill(h);viewDepth.fill(1e5)
    const fy=F*h/H,fx=F*w/W,y0=Y*h/H
    const sun=cos(mo)>0?w*.5+fx*Math.tan(mo):-10000
    const mistR=ruins?192:76,mistG=ruins?217:49,mistB=ruins?202:116
    // Perspective stepping spends the most samples on the nearby shore.
    const stepX=A/fx,stepZ=-B/fx,dx=-B-w*.5*stepX,dz=-A-w*.5*stepZ
    let block=empty,last=Infinity,lower
    const far=3450
    for(let d=max(2,(eye-610)*fy/h);d<far;d+=max(.18,d*.022)){
      const k=fy/d,edgeY=y0+k*(eye-sea)
      let x=X+dx*d,z=Z+dz*d
      const deltaX=stepX*d,deltaZ=stepZ*d
      const haze=unit((d-88)/3300),fog=haze*(1.55-.55*haze)
      const alpha=1-fog
      last=Infinity
      for(let i=0;i<w;i++,x+=deltaX,z+=deltaZ){
        const ix=Math.floor(x/128),iz=Math.floor(z/128),key=ix+iz*512
        if(last!==key){block=tile(ix,iz);last=key;lower=block.empty?edgeY:y0+k*(eye-block.top)}
        if(lower>=cover[i])continue
        let y=sea,dry=-130,slope=0
        if(!block.empty){
          const u=x*.125-ix*16,v=z*.125-iz*16,l=u|0,m=v|0
          const f=u-l,g=v-m,n=m*17+l
          const a=block.h,b=block.shore
          const row0=a[n]+(a[n+1]-a[n])*f,row1=a[n+17]+(a[n+18]-a[n+17])*f
          y=row0+(row1-row0)*g
          if((eye-y)*k+y0>=cover[i])continue
          dry=(b[n]+(b[n+1]-b[n])*f)*(1-g)+(b[n+17]+(b[n+18]-b[n+17])*f)*g
          slope=((a[n]-a[n+1])*.7+row1-row0)*.055
        }
        const row=max(0,Math.floor(y0+(eye-y)*k))
        if(row>=cover[i])continue
        let r,g,b
        const river=x>897&&x<1167&&z>410&&z<542
        if(dry<(river?.85:3.8)){
          // Negative depths tag water and retain the signed shore distance.
          for(let py=row;py<cover[i];py++)viewDepth[py*w+i]=dry-140
          cover[i]=row
          continue
        }else if(abs(x)<855&&abs(z)<855){
          const lane=min(abs(x-Math.round(x/84)*84),abs(z-Math.round(z/84)*84))
          if(ruins){r=lane<10?80:62;g=lane<10?82:97;b=lane<10?79:67}
          else {r=lane<1?149:13;g=lane<1?60:21;b=lane<1?98:42}
        }else{
          const noise=cell(x*.8,z*.8),patch=cell(x*.135,z*.135)
          const luminance=.75+patch*.26+noise*.155+slope+.12*wave[(x*18+z*3)&2047]*wave[(x*6-z*29)&2047]
          const shrubs=river?unit((dry-3+patch*2+noise)*.25):unit((dry-42+patch*7+noise*3)*.108+max(0,y-3)*.25)
          const cliff=unit((abs(slope)-.21)*3+max(0,y-235)/180)
          const beach=unit((dry-3)/10)
          const grain=patch*8+noise*11
          const sr=204+beach*42+grain,sg=175+beach*45+grain,sb=115+beach*56+grain
          r=sr+((64+cliff*79)*luminance-sr)*shrubs
          g=sg+((124+cliff*19)*luminance-sg)*shrubs
          b=sb+((62+cliff*73)*luminance-sb)*shrubs
          if(!ruins){r=r*.32+8;g=g*.32+10;b=b*.43+38}
          if(abs(x+7550)<820&&abs(z+2400)<748&&y>25){
            const ash=unit((y-25)*.013),stone=(ruins?92:45)*luminance+grain
            r+=(stone-r)*ash;g+=(stone*.86-g)*ash;b+=(stone*.91-b)*ash
            const heat=unit((volcanoSample(x,z,true)-.12)*2.12+noise*.21)
            r+=(265-r)*heat;g+=(99+78*patch+19*sin(t*1.66+x*.35)-g)*heat;b+=(17-b)*heat
          }
        }
        r=r*alpha+fog*mistR;g=g*alpha+fog*mistG;b=b*alpha+fog*mistB
        for(let py=row;py<cover[i];py++){
          const pos=py*w+i,j=pos*4
          viewDepth[pos]=d
          image[j]=r;image[j+1]=g;image[j+2]=b;image[j+3]=255
        }
        cover[i]=row
      }
    }
    paintSea(image,fx,fy,y0,sun,dx,dz,stepX,stepZ,mistR,mistG,mistB)
    if(abs(X-1450)<3650&&abs(Z+2150)<3800)
      paintSkylands(image,viewDepth,w,h,X,Z,eye,A,B,fx,fy,y0,t,ruins,cell)
    // Carry sky colour into distant water, especially at high altitude.
    const farEdge=Y+(eye-sea)*F/far
    rect(0,Y-1,W,H,ruins?grad(Y,farEdge,'#fce6ae','#c0d9ca'):grad(Y,farEdge,'#da5381','#4c3174'))
    screen.putImageData(pixels,0,0)
    c.drawImage(waterSurface,0,0,W,H)
  }
  // Coastline sprites share occlusion depth with terrain and are anchored
  // in the same metre coordinates as the 3D scenery.
  const palmSkins=Array.from({length:10},(_,variant)=>paint(380,440,a=>{
    const top=145+rand()*90,base=115+rand()*31,bend=rand()*48-24
    a.lineCap='round'
    const bark=ruins?['#302b21','#493525','#79543b','#a67b51','#d8b57f']:['#0c152c','#17203d','#2c3650','#47425c','#826b8c']
    const stem=p=>190+(top-190)*p*p+bend*sin(p*PI)
    for(let j=0;j<53;j++){
      const u=j/53,f=(j+1)/53,x=stem(u),x1=stem(f)
      const y=425+(base-425)*u,y1=425+(base-425)*f,w=15-6*u+6*max(0,1-u*7)
      twig(a,x,y,x1,y1,bark[0],w)
      twig(a,x+w*.13,y,x1+w*.13,y1,bark[1],w*.78)
      twig(a,x+w*.27,y,x1+w*.27,y1,bark[2],w*.43)
      twig(a,x+w*.39,y,x1+w*.39,y1,bark[3],w*.19)
      twig(a,x-w*.41,y+1,x+w*.47,y-2,bark[0],1+rand()*.8)
      twig(a,x,y+1,x+w*.44,y,bark[4],.74+rand())
    }
    const green=ruins?['#10241d','#142f23','#1b4228','#305831','#4b722c','#729033','#a4ab43','#d0c969']:
      ['#080d1e','#091b29','#0c2b39','#173649','#174659','#22616c','#397e8a','#7ea69a']
    const fronds=[]
    for(let n=0;n<20;n++){
      const theta=n*2.4+variant,dir=cos(theta)>0?1:-1
      const lift=1-n/19,shade=lift*3.6+rand()*.85
      const length=(.35+.64*abs(cos(theta)))*(.77+.22*rand())*(dir>0?354-top:top-25)
      fronds.push({dir,length,tilt:sin(theta),lift,shade})
    }
    fronds.sort((u,v)=>u.tilt-v.tilt)
    for(const {dir,length,tilt,lift,shade} of fronds){
      const up=32+lift*116+rand()*47,fall=113+rand()*47+tilt*23
      const arc=p=>base-up*p+fall*p*p
      const spine=p=>top+dir*length*p
      const col=j=>green[max(0,min(7,Math.floor(j)))]
      const tint=tilt<0?shade-.65:shade+.3
      const dry=ruins&&lift<.15&&rand()<.64
      for(let j=1;j<=32;j++){
        const p=j/32,l=(j-1)/32,x=spine(p),y=arc(p)
        twig(a,spine(l),arc(l),x,y,dry?bark[2]:col(tint+2.3),3.4-2.7*p)
        if(j<3||rand()<.055)continue
        for(const side of [-1,1]){
          const len=(8+32*sin(p*PI))*(.77+.35*rand())*(side===1?1:.68)
          const sx=dir*len*(.17+.43*p+rand()*.19+side*tilt*.41)
          const sy=len*(side===1?.86:.15-abs(tilt)*.76)+len*.19*p
          const light=tint+(side===1?-.2:1.25)+rand()*1.24+p*.55
          a.fillStyle=dry?bark[1+(rand()*3|0)]:col(light)
          a.beginPath();a.moveTo(x-2*dir,y)
          a.quadraticCurveTo(x+sx*.37-dir*3,y+sy*.25-5,x+sx,y+sy+rand()*6)
          a.quadraticCurveTo(x+sx*.52+dir*2,y+sy*.29-6,x+2*dir,y)
          a.fill()
          if(rand()<.55)twig(a,x,y,x+sx*.44,y+sy*.29-3,dry?bark[3]:col(light+1.5),.8)
        }
      }
    }
  }))
  // Preserve the existing landmark and boat placement in both environments.
  seed=ruins?1846702429:1179866851
  // Pre-filter distant leaves once, avoiding aliasing and large source
  // textures for the hundreds of trees that can share a far shoreline.
  const lods=new Map()
  for(const sprite of [...palmSkins,...(trees||[]),...(leaves||[])]){
    const stages=[]
    let source=sprite
    while(source.width>33){
      const next=paint(Math.ceil(source.width*.5),Math.ceil(source.height*.5),a=>{
        a.drawImage(source,0,0,a.canvas.width,a.canvas.height)
      })
      stages.push(next)
      source=next
    }
    lods.set(sprite,stages)
  }
  function foliageSprite(sprite,span){
    const levels=lods.get(sprite)
    let best=sprite
    const size=span*D*.86
    for(const stage of levels){
      if(stage.height<size)break
      best=stage
    }
    return best
  }
  // Project a silhouette onto the beach, plus a soft contact shadow.
  const cast=new Map()
  for(const sprite of [...palmSkins,...(trees||[])]){
    cast.set(sprite,paint(128,146,a=>{
      a.drawImage(sprite,0,0,128,146)
      a.globalCompositeOperation='source-in'
      a.fillStyle=ruins?'#11211f':'#070f22'
      a.fillRect(0,0,128,146)
    }))
  }
  const contact=paint(96,96,a=>{
    const g=a.createRadialGradient(48,48,0,48,48,48)
    g.addColorStop(0,'#07181acd');g.addColorStop(.38,'#07181a65');g.addColorStop(1,'#07181a00')
    a.fillStyle=g;a.fillRect(0,0,96,96)
  })
  function shadeTree(v,span){
    const {px:x,py:y,size}=v
    if(eye<=v.y||span<20)return
    const h=span*min(.19,.032+(y-Y)/F*.16)
    if(span>39&&v.dist<235){
      const s=size*1.18
      const [u,d]=cam(v.x-s*(ruins?.018:.32),v.z+s)
      const reach=min(1.18,F/max(2,d)/v.k)
      const dx=W*.5+u*v.k*reach-x,dy=Y+(eye-v.y)*v.k*reach-y
      c.save()
      c.globalAlpha*=.3
      c.transform(span*.79,h*.12,-dx,-dy,x,y)
      c.drawImage(cast.get(v.skin),-.5,-.975,1,1)
      c.restore()
    }
    c.drawImage(contact,x-span*.19,y-h*.54,span*.38,h)
  }
  const seaMarks=[]
  // Share seed locations with the 3D tree and rock collider field, even
  // on a browser which can draw only a canvas. Keep nearby patches cached.
  const plantTiles=new Map()
  function neighbours(visible){
    const a=Math.floor(X/stride),b=Math.floor(Z/stride)
    for(let x=a-4;x<=a+4;x++)for(let z=b-4;z<=b+4;z++){
      const k=x*1024+z
      let batch=plantTiles.get(k)
      if(!batch){
        batch=grow(x,z).map(p=>{
         const masks=(p.kind===1&&ruins)?trees:palmSkins
         return {kind:p.kind===2?'rock':'palm',x:p.x,z:p.z,y:p.y,
          size:p.s*p.tall*(p.kind===2?1.4:p.kind===0?13.6:11.4),
          skin:masks[Math.floor(p.tint*masks.length)]}
        })
        plantTiles.set(k,batch)
      }
      for(const v of batch)if(abs(v.x-X)<635&&abs(v.z-Z)<635&&point(v))visible.push(v)
    }
    if(plantTiles.size>169)for(const key of plantTiles.keys()){
      const x=Math.round(key/1024),z=key-x*1024
      if(abs(x-a)>5||abs(z-b)>5)plantTiles.delete(key)
    }
  }
  const jetty=eastShore(85)
  for(let j=-36;j<114;j+=6)seaMarks.push({kind:'deck',x:jetty+j+3,z:85,y:1.5,size:8})
  for(const [dx,z,y] of [[96,85,1.5],[54,78,1.5],[eastShore(154)-25-jetty,154,landHeight(eastShore(154)-25,154)]]){
    seaMarks.push({kind:'hut',x:jetty+dx,z,y,size:7})
  }
  const head=eastShore(-110)-37
  seaMarks.push({kind:'light',x:head,z:-110,y:landHeight(head,-110),size:49})
  function point(v){
    const [u,d]=cam(v.x,v.z)
    if(d<2||d>(v.kind==='palm'?690:v.kind==='light'?1640:1050))return false
    const k=F/d,size=v.size*k,px=W/2+u*k,py=Y+(eye-v.y)*k
    if(v.kind==='palm'&&size<8)return false
    if(size<2||px< -size||px>W+size||py< -8-size||py>H+size*1.5)return false
    const col=Math.floor(px*w/W),line=Math.floor((py-size*.46)*h/H)
    if(col>=0&&col<w&&line>=0&&line<h&&viewDepth[line*w+col]+v.size*.6<d)return false
    v.k=k;v.px=px;v.py=py;v.dist=Math.hypot(u,d);return true
  }
  function poly(fill,...coords){
    c.fillStyle=fill;c.beginPath()
    for(let i=0;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1])
    c.closePath();c.fill()
  }
  function prop(v){
    const {k,px:x,py:y,kind,size}=v,span=size*k
    const timber=ruins?'#734022':'#1d213a',roof=ruins?'#e64d32':'#da3864'
    c.globalAlpha=max(.15,min(1,1.24-v.dist/1480))
    if(kind==='palm'){
      shadeTree(v,span)
      if(span>38){
        const wind=.016*sin(1.6*t+v.x*.25+v.z*.07)+.009*sin(.92*t+v.z*.24)
        c.save();c.transform(1,0,wind,1,x,y)
        c.drawImage(foliageSprite(v.skin,span),-span*.43,-.974*span,span*.86,span)
        c.restore()
      }else c.drawImage(foliageSprite(v.skin,span),x-span*.43,y-.974*span,span*.86,span)
    }else if(kind==='rock'){
      oval(x,y-span*.18,span*.74,span*.49,grad(y-span*.67,y+span*.31,'#a68f73','#796657','#392f33'))
    }else if(kind==='deck'){
      // Cut each deck section against the eye before projecting it.
      const bounds=[[v.x-3,v.z-3.6],[v.x+3,v.z-3.6],[v.x+3,v.z+3.6],[v.x-3,v.z+3.6]].map(p=>cam(...p))
      let coords=[]
      for(let j=0;j<4;j++){
        const a=bounds[j].slice(),b=bounds[(j+1)%4].slice()
        if(!clip(a,b))continue
        for(const [u,d] of [a,b])coords.push(W*.5+F*u/d,Y+F*(eye-v.y)/d)
      }
      for(const [u,d] of bounds){
        if(d<2)continue
        const xx=W*.5+F*u/d,yy=Y+F*(eye-v.y)/d
        beam(xx,yy-1.1*F/d,xx,yy+F*5.5/d,timber,max(.6,F*.39/d))
      }
      if(coords.length){poly(ruins?'#b27342':'#535079',...coords);c.strokeStyle=ruins?'#82482d':'#5fc5ce';c.lineWidth=1;c.stroke()}
    }else{
      c.save();c.translate(x,y);c.scale(k,k)
      if(kind==='light'){
        oval(-3,0,10,1.9,'#041b2344')
        for(let n=0;n<5;n++){
          const a=n*.55,b=a+.55
          poly(n%2?roof:ruins?'#fff1db':'#9897be',-5+a,-n*8,5-a,-n*8,5-b,-8-n*8,-5+b,-8-n*8)
          rect(-.48,-6-8*n,.96,2.2,navy)
        }
        poly('#2f303754',-5,0,-2,0,-1,-40,-2.3,-40)
        rect(-4.8,-40.7,9.6,1.5,navy);rect(-3,-45.5,6,4.9,'#fff598')
        poly(roof,-4.1,-45.5,0,-49,4.1,-45.5)
        const flicker=.5+.5*sin(t*2.5)
        glow(0,-43,8+11*flicker,'#fff0acac')
        if(!ruins)poly('#ffffb72a',0,-43,95*sin(t*.9),-36,95*sin(t*.9),-51)
      }else if(kind==='hut'){
        rect(-4,-5.3,8,5.3,ruins?'#e7c794':'#554272')
        rect(-3.2,-4.8,6.4,2,ruins?'#295461':'#ffde85')
        poly(roof,-5,-5.3,-3.5,-7,3.5,-7,5,-5.3)
        rect(-1.2,-2.8,2.4,2.8,timber)
      }else{
        c.scale(size,size);c.translate(0,sin(t*1.7+v.x)*.024)
        if(span>12&&eye>sea){
          const strength=c.globalAlpha
          for(let n=0;n<14;n++){
            const p=n/14,dx=.065*wave[(v.z*53+n*553+t*482)&2047]
            const extent=(.4-p*.338)*(.75+.24*wave[(n*217+t*433)&2047])
            c.globalAlpha=strength*.31*(1-p)
            rect(dx-extent,.027+p*.63,extent*2,.024+abs(dx)*.3,n===0||n===4?v.paint:ruins?'#fff8d9':'#aebcef')
          }
          c.globalAlpha=strength
        }
        oval(0,.037,.49,.054,'#06404a66')
        poly(white,-.46,-.12,.45,-.12,.35,0,-.34,0)
        beam(-.32,-.024,.35,-.024,v.paint,.047)
        c.rotate(.06*sin(t+v.x))
        beam(0,-.1,0,-1,navy,.017)
        poly(ruins?'#fff8e8':'#b0dcfb',-.015,-.97,-.36,-.17,-.015,-.17)
        poly(ruins?'#f7daab':'#8682db',.022,-.89,.365,-.21,.022,-.18)
        poly(v.paint,.022,-.89,.022,-.44,.22,-.49)
        if(!ruins)glow(0,-.97,.25,'#ffba85f0')
      }
      c.restore()
    }
    c.globalAlpha=1
  }
  function cityOrProp(v,shore){
    if(v.draw){v.draw();return}
    if(v.kind){prop(v);return}
    const u=v.cameraX,d=v.depth
    if(shore&&d>5){
      const xx=Math.floor((.5+u*F/d/W)*w)
      const yy=Math.floor((Y+(eye-v.h)*F/d)*h/H)
      if(xx>=0&&xx<w&&yy>=0&&yy<h&&viewDepth[yy*w+xx]<d-v.w) return
    }
    if(v.hazy){
      const k=F/d,width=v.w*k,x=W*.5+u*k-width*.5,y=Y+(eye-v.h)*k
      c.globalAlpha=.64*unit((2430-d)/1450)
      rect(x,y,width,v.h*k,ruins?'#537167':'#19174c')
      rect(x,y,width*.3,v.h*k,ruins?'#344d47':'#35356c')
      if(width>6)c.drawImage(skins[v.skin],0,0,256,min(768,max(120,v.h*5)),x,y,width,v.h*k)
      if(!ruins){
        beam(x,y,x+width,y,v.style%2?cyan:'#fa4893',.9)
        beam(x,y,x,y+v.h*k,'#9572ff',1)
      }
    }else{
      c.globalAlpha=shore?max(.4,min(1,1.28-v.dist/880)):ruins?1:max(.28,min(1,1.26-v.dist/700))
      tower(v)
    }
    c.globalAlpha=1
  }
  let trainView
  // In portrait, leave the pair above the stacked nature and shore buttons.
  // Keep the camera, projected contact shadows and swing rope on that anchor.
  const walkY=()=>W<H?max(.60,min(.67,1-265/H)):.756
  function world(s) {
    const riding=s.mode==='carpet',front=riding&&(s.orbit||s.portrait),sky=inGardens(s.x,s.z)
    const elevation=max(0,s.y-140)
    trainView=s.vehicle?.kind==='train'?railView(s,W,H):null
    const angle=trainView?.yaw??s.tree?.camera??(s.yaw+(front?PI:s.orbit||0))
    F=min(H*.88,W*1.07)/Math.hypot(1,elevation/300)
    const walk=s.mode==='zenji',v=s.vehicle
    let back=walk?(3.88+.48*cos(s.orbit)):s.mode==='jet'?29:s.mode==='whale'?18:v?.back||13
    const aim=walk?.94:v?.aim||0
    Y=H*(.26-.11*min(1,elevation/380)+((walk||v?.back)?(s.look||0)*.17:0))
    if(riding){
      F=min(H*.84,W*.97)*(1-min(.13,s.speed/1050))/zoom
      Y=H*(.5+(max(.062,min(.81,.303+(front?-1:1)*(s.pitch||0)*.405))-.5)/zoom)
      back=5.2
    }else if(sky&&s.y>95){
      F=min(H*.82,W*.95);Y=H*.296
    }
    A=cos(angle);B=sin(angle)
    if(!trainView&&!s.tree&&!s.underwater&&!['orbit','crane'].includes(s.mode)){
      for(let k=.6;k<back;k+=.62){
        const h=s.y+(H*(walk?walkY():.68)-Y)*k/F+aim*.38
        if(obstacle(s.x+k*B,s.z+k*A,h-.16,h+.16,.18,true)){back=max(.45,k-.52);break}
      }
    }
    if(s.tree)back=s.mode==='zenji'?4.2:6.9
    X=s.x+back*B;Z=s.z+back*A;eye=s.y+(H*(walk?walkY():.68)-Y)*back/F
    if(riding)eye=s.y+.45+back*.38
    if(v?.back)eye+=aim*.38
    if(trainView){X=trainView.x;Z=trainView.z;eye=trainView.y;F=trainView.F;Y=trainView.Y}
    // Away from the portals the bore occludes the world. Skip the expensive
    // shoreline pass and all surface props until the exit is in sight.
    if(trainView?.deep){
      const spans=[]
      rect(0,0,W,H,'#bfe3e7')
      drawRail(c,s,project,W,H,spans,trainView,trainView)
      spans.sort((a,b)=>b.dist-a.dist)
      for(const span of spans)span.draw()
      return
    }
    if(s.mode==='crane'){yard(s.vehicle,s);return}
    if(s.mode==='orbit'){space(s);return}
    if(s.underwater){dive(s);return}
    rect(0,0,W,Y+2,ruins?grad(0,Y,'#376798','#cdc3b8','#ffd5aa'):grad(0,Y,'#08092d','#402f72','#eb5086'))
    if(ruins){
      for(let layer=0;layer<3;layer++){
        c.beginPath();c.moveTo(0,Y+1)
        for(let j=0;j<=W+3;j+=3){
          const q=angle+Math.atan2(j-W*.5,F),L=layer+1
          const h=.38+.17*sin(11*q+L)+.19*cos(4*q+X*.00028*L+L)+.079*sin(29*q+L)+.036*sin(72*q+L)
          c.lineTo(j,Y-max(.015,h)*H*(.22-.055*layer))
        }
        c.lineTo(W,Y+1);c.fillStyle=['#8d92a379','#71859591','#58737791'][layer];c.fill()
      }
    }
    const mo=angle+(ruins?.018:.32), mx=W/2+F*Math.tan(mo),my=Y-.14*H
    if(cos(mo)>0){
      if(ruins){
        glow(mx,my,H*.48,'#ffe9a4f7');glow(mx,my,H*.14,'#ffcc65')
        oval(mx,my,H*.041,H*.041,'#fffef3')
      } else {glow(mx,my,H*.22,'#ffb2fc85');oval(mx,my,H*.047,H*.047,'#ffe5f5')}
    }
    const shore=max(abs(X),abs(Z))>575||eye>168
    if(shore){
      coastImage(mo)
      shallow(s,false)
    }else if(ruins)ground()
    else rect(0,Y,W,H,grad(Y,H,'#562f6b','#241c42','#121633','#080f24'))
    const step=H*.028,shift=(s.yaw*F)%(91*step)
    if(!shore)for(let j=-96;j<W/step+97;j++){
      const n=(j+182)%91,x=j*step+shift,h=step*(.7+2.7*sin(n*7.8)**2)
      rect(x,Y+1,step+1,-h,ruins?'#95b5a8':'#562f6b')
      if(!ruins&&n%3===1)rect(x+step*.3,Y-h,1.4,-6,'#562f6b')
    }
    if(!ruins&&max(abs(X),abs(Z))<1000)for(let i=-10;i<=10;i++){
      for(let s of [-10,0,10]){
        const a=i*84+((city[0]?.x??42)%84)+42+s,b=i*84+((city[0]?.z??42)%84)+42+s
        let f=s?'#38ccff81':'#ff855786'
        road(cam(a,-910),cam(a,910),f,s?2:1);road(cam(-910,b),cam(910,b),f,s?2:1)
      }
    }
    let visible=[]
    for(let v of city){
      let [x,d]=cam(v.x,v.z)
      if(d< -50||d>(shore?2430:730)||abs(x)>(d+50)*W/(2*F)+56)continue
      v.hazy=d>690&&shore;v.cameraX=x;v.depth=d
      if(d>55&&Y+(eye-v.h)*F/(d+50)>H)continue
      v.dist=Math.hypot(x,d)
      visible.push(v)
    }
    if(shore&&eye<435)neighbours(visible)
    if(shore)for(const feat of seaMarks)if(feat.kind!=='boat'&&abs(feat.x-X)<1650&&abs(feat.z-Z)<1650&&point(feat))visible.push(feat)
    landmarks(s,visible)
    visible.sort((a,b)=>b.dist-a.dist)
    if(ruins){
      let d=shore?0:635
      for(const v of visible){
        while(d>v.dist&&d>45){
          const edge=Y+F*eye/d
          rect(0,0,W,min(H,edge+32),grad(0,edge+32,'#effadd0a','#b2cbb924','#add2c331','#91b9ae33','#91b9ae00'))
          d-=71
        }
        cityOrProp(v,shore)
      }
      if(!trainView?.inside&&cos(mo)>0)glow(mx,my,H*.5,'#ffdd854d')
      if(!trainView?.inside)for(let i=0;i<41;i++){
        let x=W*((sin(i*128.2)+1.5+t*.024+i*.13+s.yaw*.25)%1)
        let y=H*((cos(i*91.9)+1.5+t*.014+i*.43)%1)
        oval(x,y,.7+i%2,.7+i%2,'#fbe89f95')
      }
    }else for(let v of visible)cityOrProp(v,shore)
    c.globalAlpha=1
  }
  // Perspective anchors are shared by the player, world sprites and HUD.
  function project(x,y,z){
    const [u,d]=cam(x,z),k=F/max(.2,d)
    return {x:W*.5+u*k,y:Y+(eye-y)*k,k,d}
  }
  const hex=n=>typeof n==='number'?'#'+n.toString(16).padStart(6,'0'):n
  const gold='#f6ab35'
  function card(x,y,r,fn){
    c.save();c.translate(x,y);c.scale(r,r);fn();c.restore()
  }
  // All poses share the same cheek, hair, tee and navy clog silhouettes.
  // Each quadratic continues from the previous end point.
  function childShape(fill,x,y,...q){
    c.beginPath();c.moveTo(x,y)
    for(let i=0;i<q.length;i+=4)c.quadraticCurveTo(q[i],q[i+1],q[i+2],q[i+3])
    c.fillStyle=fill;c.fill()
  }
  function shoeCharm(h){
    // In a front view the yellow loader is on the viewer's left.
    const blue=h>0,paint=blue?'#3eabff':'#ffcb29',edge='#172332'
    rect(-2.64,-.03,5.7,1.83,edge,.82)
    beam(-1.86,.9,2.17,.9,paint,.5)
    for(const i of [-1,1])oval(.14+i*1.91,.83,.44,.44,'#abbbcb')
    rect(-2.87,-1.1,5.66,1.41,paint,.52)
    rect(-1.54,-2.42,2.27,2.16,edge,.4)
    rect(-1.19,-2.08,1.52,1.59,blue?'#eafaff':'#b7c4d2',.23)
    if(blue){
      beam(-1.07,-1.23,-3.44,-2.26,paint,.79)
      beam(-3.44,-2.26,-2.88,.47,paint,.64)
      poly(edge,-3.83,.49,-2.4,.07,-2.21,1.18,-3.19,1.18)
    }else{
      beam(1.91,-1.64,-1.78,-.4,paint,.77)
      poly('#5b6870',-2.09,-.39,-3.82,1.25,-2.13,1.22)
    }
  }
  function clog(x,y,h,side,little,face){
    const sole=little?'#1165dc':'#f4f4ee',rubber=little?'#233d60':'#1d3967'
    const strap=little?'#2072eb':'#395581',vent='#071b35'
    card(x,y,1,()=>{
      c.scale(h,1)
      if(side){
        rect(-4.5,-3,17,4,'#112746',1.8)
        rect(-4.52,-3,17,3,sole,1.4)
        if(!little)beam(-3.73,-1.16,11.77,-1.16,'#d44852',.67)
        childShape(rubber,-4.4,-2,-5,-5,-3,-5,1,-4,4,-7,6,-7.7,8,-6.2,13,-5,12.5,-2.4,8,-.65,-4.4,-2)
        beam(-4,-6,3,-4.7,strap,1.7)
        oval(3,-4.7,.96,.96,sole)
        for(let j=0;j<3;j++)oval(5.4+j*2.17,-5.35+j*.51,.61,.5,vent)
        if(!little)card(6.9,-6.57,.85,()=>{c.rotate(.26);shoeCharm(h)})
      }else{
        c.rotate(.055)
        const rim=little?'#114ca8':'#152039'
        rect(-6.07,-5.8,12.9,7.1,rim,2.8)
        rect(-6.16,-6.11,13.1,6.51,sole,2.7)
        if(!little)rect(-6.13,-2.2,13.04,1.63,'#c93b42',1.25)
        if(!face){
          contour(rubber,'M-6 -2 Q-6.4 -5 -5 -8 Q0 -5 5.7 -8 Q7 -5 6.7 -2 Q0 0 -6 -2')
          contour(strap,'M-5 -9 Q0 -6.1 5.6 -9 Q7 -8 6 -6.7 Q0 -3.7 -5.5 -6.7 Q-6.5 -8 -5 -9')
          return
        }
        contour(grad(-10,-1,'#182138','#32456b','#16243f'),'M-5.8 -2.1 Q-6.3 -6.3 -3.8 -9.06 Q0 -11 4.65 -8.9 Q6.92 -5.56 6.68 -2 Q0 .18 -5.8 -2.1')
        contour(strap,'M-4.7 -6.37 Q-4.7 -11.4 0 -11.32 Q4.8 -11.32 5.28 -6.92 Q-.14 -10.6 -4.7 -6.37')
        for(let j=0;j<2;j++)for(let i=-1;i<=1;i++)
          oval(i*2.26+.3,-6+j*2.1,.69,.56,vent)
        if(!little)card(.34,-5.1,1,()=>shoeCharm(h))
      }
    })
  }
  // The light renderer uses the same two silhouettes as the 3D avatars.
  // Hair and garment outlines stay cached while the pose animates.
  const outlines=new Map()
  function contour(color,path){
    if(!outlines.has(path))outlines.set(path,new Path2D(path))
    c.fillStyle=color;c.fill(outlines.get(path))
  }
  function childLight(x,y,r,...stops){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color))
    return g
  }
  function haircut(face,little){
    const dark=little?'#1d1315':'#131217'
    const crown=childLight(little?6:-6,-11,15,little?'#684738':'#4b4443',little?'#372325':'#28232a',dark)
    const fore=childLight(-2,-10,14,little?'#513831':'#3d3739',little?'#301e1c':'#211e24',dark)
    const glint=little?'#ffd4a32e':'#fff4d520'
    if(!face){
      contour(crown,'M-10.9 1 Q-10 9 -5 10 L-5.4 9.2 Q0 12.1 5.5 9 L5.1 10 Q10.9 8 10.9 -.4 Q11 -12 0 -13 Q-12 -13 -10.9 1')
      for(let j=-2;j<=2;j++){
        const x=3.6*j
        childShape('#00000029',x,-5,x-1.5,2,x-1.4,9-.64*j*j,x+1.4,5,x,-5)
      }
    }
    if(little){
      // Round crown and a broad fringe curling left from the side part.
      contour(crown,'M-10.2 2 Q-13 -1 -11 -7 L-12 -5 Q-8 -15 3.9 -12.8 Q3.1 -14 1.8 -14.4 Q4.7 -14.2 5 -12.5 Q7.4 -13.5 9 -12.8 L6.3 -12.1 Q13 -9 11.3 -.6 L11.4 -3 Q10.5 -.4 9.5 2.3 Q9 -2.8 4.1 -6.8 Q-5 -4.2 -10.2 2')
      if(!face)return
      contour('#77392045','M-9 1 Q-6 -4 0 -2.7 L-.9 -1.9 Q3 -4 4 -6 Q6 -2 9.6 0 L7 -9 -6 -9Z')
      contour(fore,'M4.9 -12.4 Q4 -6.4 0 -3.3 L1.1 -5.5 Q-1.6 -3.5 -4 -3.2 L-2.7 -4.5 Q-7 -3.8 -8.6 -1.6 Q-8.2 -10.8 4.9 -12.4')
      contour('#1a11137a','M-10.8 -.9 Q-9.6 -10 -1.6 -12.1 Q-10.1 -7.5 -10.8 -.9 M-7.5 -2 Q-5.5 -8.1 2.8 -11.9 Q-4.7 -7.7 -7.5 -2 M6 -11.3 Q9.2 -8.4 9.2 -3.8 Q10 -9.1 6 -11.3')
      contour(glint,'M-9.2 -6 Q-6.3 -11 .7 -12 Q-5 -10.2 -9.2 -6 M-3.9 -6.3 Q-1.3 -9.9 3.1 -10.6 Q.4 -9.4 -3.9 -6.3 M6 -11.7 Q11 -8.3 10.5 -4.5 Q9.5 -8.3 6 -11.7')
    }else{
      // Zenji's tousled crown has a short cowlick and pointed, layered bangs.
      contour(crown,'M-9.8 1.8 Q-11.8 -2 -11 -6.1 L-11.9 -5.2 Q-10.5 -10.6 -6 -11.8 L-8.1 -12.1 Q-3.1 -15.1 2.8 -13.1 L1.3 -14.5 Q4 -14.1 5 -12.5 Q5.4 -14.2 7 -14.1 Q5.8 -13.6 5.8 -12.5 Q8.4 -13.3 9.5 -12.3 L7 -12.2 Q11.9 -9.7 11.5 -4.3 L12.3 -3.5 L10.9 -4 Q11.3 -1.5 9.7 2 Q9.2 -3.1 4 -6.6 Q-5 -4.4 -9.8 1.8')
      if(!face)return
      contour('#662e1e46','M-9 -.3 L-7 -7 L6 -8 L9 -.2 L6 -2.5 L4 -2.4 L3 -4.8 L-.6 -2.1 L-.3 -4.2 L-5.8 -1.4 L-5 -3.4Z')
      contour(fore,'M4.8 -12.4 Q4 -7 -1 -3 L.15 -5.9 Q-2.4 -3.2 -5.6 -2.4 L-3.1 -5.9 Q-7.3 -3.6 -9.2 -.7 Q-9.6 -7 -3 -10 Q-1.7 -12.1 4.8 -12.4')
      contour(crown,'M4 -12 Q2.9 -7 4.5 -3.7 L5.3 -6.7 Q7.2 -3.3 8.1 -3 L7.8 -5.1 Q8.6 -3.8 9.7 -2.2 Q8.7 -10.8 4 -12')
      contour('#100e16b3','M-6 -3 Q-3.4 -8 3 -11 Q-1.8 -8 -6 -3 M-1.4 -3.1 Q2 -8 3.1 -10 Q2 -5.7 -1.4 -3.1 M-10 -2 Q-10.5 -8 -4.2 -10.2 Q-8.6 -7.6 -10 -2 M6 -11.6 Q7 -6.3 9.3 -4.5 Q8 -7.3 6 -11.6')
      contour(glint,'M-9 -7 Q-6 -13 -.4 -12.6 Q-5 -11.4 -9 -7 M-7.2 -5.2 Q-4.9 -9.7 1 -10.9 Q-3.7 -8.6 -7.2 -5.2 M5.2 -11.5 Q6 -9 7 -8 Q5.7 -8.7 5.2 -11.5')
    }
  }
  function childHead(face,little=false){
    const shade=grad(-99,-91,'#823f29','#bd704c','#eda679')
    childShape(shade,-4,-101,-3.4,-94,-6,-93,0,-89,6,-93,3.4,-94,4,-101)
    const laugh=little&&!still?(.5+.5*sin(t*12.66))*(.55+.45*cos(t*2.27)):0
    card(0,little?-109-laugh*1.17:-108.2,little?1.38:1.085,()=>{
      if(little)c.scale(1.06,1)
      c.rotate(little?.045*sin(t*2.04+.55):.022*sin(t*1.61))
      for(const h of [-1,1]){
        oval(h*9.92,2.34,1.99,3.05,grad(-1,5,'#ffbd8f','#cd6e4b','#eda06f'))
        oval(h*10.28,2,1.01,1.94,'#ac5135')
      }
      const skin=childLight(-2,2,11,'#ffd1a3',little?'#edaa80':'#f2b68b',little?'#cb724e':'#cf7951')
      if(little)contour(skin,'M0 -11 Q-10.45 -11 -10.16 .04 Q-10.63 10.95 0 11.74 Q10.76 10.89 10.16 .04 Q10.45 -11 0 -11')
      else contour(skin,'M0 -12 Q-10 -12 -10 0 Q-9.8 5.8 -7.1 8.58 Q-3.6 12 0 12 Q3.6 12 7.1 8.58 Q9.8 5.8 10 0 Q10 -12 0 -12')
      if(face){
        const blink=!still&&(little?(t+.68)%3.82>3.71||laugh>.86:t%4.1>3.98)
        for(const h of [-1,1]){
          c.save();c.scale(h,1)
          oval(5.55,4.74,3.8,2.42,childLight(5.58,4.87,3.6,'#ed715287','#e76b4600'))
          childShape('#4a271e',1.85,-1.37,3.31,-3.45,7.32,-1.32,4.34,-2.55,1.92,-.78)
          c.translate(4.03,1.46)
          if(little)c.scale(1.06,1.11)
          if(blink)contour('#411e1a','M-2.5 .55 Q0 -1.5 2.67 .38 Q0 -.45 -2.5 .55')
          else{
            contour('#ffeedf','M-2.4 .48 Q-.35 -3.2 2.61 .43 Q.65 1.95 -2.4 .48')
            oval(-.2,-.03,1.27,1.31,grad(-1.14,1.28,'#170f11','#52281c'))
            oval(-.25,-.19,.88,.96,'#191013')
            oval(-.15-.47*h,-.57,.33,.31,'#fffdfa')
            contour('#3d1f1b','M-2.61 .57 Q-.6 -3.52 2.99 .4 L2.44 .54 Q.04 -2.48 -2.61 .57')
          }
          c.restore()
        }
        oval(0,4.59,1.58,.71,'#aa563d6e')
        oval(0,4.15,1.2,.63,'#f7b689')
        oval(-.32,3.97,.66,.23,'#ffdab1')
        for(const h of [-1,1])oval(h*1.18,4.66,.36,.19,'#924634')
        const y=little?6.16:6.8
        c.save();c.translate(0,y);c.scale(1,little?1.38+.32*laugh:.9)
        contour('#b4503c','M-4.2 -.26 Q-1.1 -.42 0 -.22 Q1 -.42 4.2 -.26 Q.4 5.69 -4.2 -.26')
        contour('#481819','M-3.96 -.21 Q0 .17 3.96 -.21 Q.33 4.67 -3.96 -.21')
        contour('#fff4df','M-3.13 -.13 Q.1 .14 3.15 -.13 Q.34 1.51 -3.13 -.13')
        contour('#e87868','M-1.86 1.52 Q-.24 .94 1.79 1.59 Q.25 2.87 -1.86 1.52')
        c.restore()
      }
      haircut(face,little)
    })
  }
  function childTop(face,little,hand=face?1:-1,level=0){
    if(little&&!face)hippoHug(hand,level,true)
    const cloth=little?childLight(5,-80,22,'#ffffff','#f6f5fc','#c9cede'):childLight(5,-80,22,'#fffaf1','#f9f1e7','#ded0be')
    childShape(cloth,-5.5,-93,-12.4,-92,-15.06,-88.66,-11.16,-77,-14.56,-56.23,-2,-53.37,14.69,-56.46,11.4,-76,15.31,-88.7,13,-92,5.48,-93,0,-88,-5.5,-93)
    childShape(little?'#8798ae52':'#d2b99758',-13,-79,-11,-70,-12,-58,-10.6,-69,-13,-79)
    childShape(little?'#8597a547':'#c4a8874d',13,-73,11.3,-60,2,-57,11.73,-59.1,13,-73)
    childShape(little?'#ccd1de':'#deceba',-6.7,-92.65,0,-85.7,6.8,-92.65,0,-88.2,-6.7,-92.65)
    contour('#7160541f','M-14.1 -58 Q0 -56.1 14.1 -58 Q0 -55 -14.1 -58 M-12 -85 Q-10 -74 -11 -70 Q-11.1 -77 -12 -85')
    if(little&&face){
      c.save()
      c.fillStyle=c.strokeStyle='#21314e';c.textAlign='center';c.textBaseline='alphabetic'
      c.lineJoin='round';c.lineWidth=.87;c.font='900 9px sans-serif'
      for(const [word,y] of [['BEST',-78],['BRO',-70]]){
        c.strokeText(word,-1.26,y,18.2);c.fillText(word,-1.26,y,18.2)
      }
      c.restore()
      hippoHug(hand,level)
    }else if(face){
      const leaf='#38445a',stem='#bb6048'
      childShape(stem,5.16,-76,5.58,-80,6.84,-81.4,6.38,-79,6.52,-76.1)
      oval(8.6,-82.6,.73,.73,stem)
      for(let i=0;i<6;i++){
        const a=i*.78-.85
        childShape(leaf,6.6,-81.54,6.4+cos(a+.66)*2,-81.5-sin(a+.66)*2,6.6+cos(a)*2.73,-81.5-sin(a)*2.7,6.6+cos(a)*1.51,-81.5-sin(a)*1.4,6.6,-81.54)
      }
      for(const y of [-75.4,-74.53]){
        childShape(leaf,4.88,y,5.61,y+.4,6.48,y,7.5,y-.4,8.24,y+.25,7.36,y-.04,6.4,y+.53,5.72,y+.91,4.88,y)
      }
    }
  }
  function childArm(h,x,y,handX,handY,riding,little=false){
    const skin=grad(-83,-50,'#aa5d3d','#d68b60','#edaa7b','#de9569')
    const sx=h*12,sy=-86,dx=x-sx,dy=y-sy
    beam(sx,sy,x,y,skin,7.34)
    beam(x,y,handX,handY,skin,5.74)
    oval(x,y,3.46,3.51,skin)
    oval(handX,handY,2.88,riding?3.32:4.43,childLight(handX+h,handY,4.7,'#f4b786','#db8b61'))
    oval(handX-1.95*h,handY-.34,1.27,2.13,'#e9a172')
    if(!riding)for(let i=-1;i<2;i++)beam(handX+h*i*.96,handY+2,handX+h*i*.74,handY+3.41,'#aa5b3c62',.26)
    card(sx,sy,1,()=>{
      c.rotate(-Math.atan2(dx,dy))
      childShape(little?grad(-6,13,'#f6faff','#f3f6fa','#cdd8e7'):grad(-6,13,'#fff6e4','#f7eed8','#e9dbc2'),-5.6,11,-7,-5,0,-5.07,6,-5,6.42,11.83,-.2,13.58,-5.6,11)
      beam(-5.45,10.12,5.95,10.88,little?'#b4c3d4':'#dac8aa',.53)
    })
  }
  // Phoenix cradles the plush against his outside shoulder. The arm, toy
  // and hand use one pivot, including when the player jumps or swims.
  function hippoHug(side,water,back=false){
    card(0,0,1,()=>{
      c.scale(side,1)
      const lift=min(22,max(0,water-63))
      const y=-78-lift+(still?0:sin(4*t)*.76)
      if(!back)childArm(1,22,y+14,15.1,y+15,true,true)
      card(back?22:18.5,y+1.25,.89,()=>{
        c.rotate(.091+(still?0:.037*sin(t*3.67)))
        const edge='#70567d',plush=childLight(2,-4,19,'#dbbce5','#ac87bf','#6a4e81')
        oval(0,11.1,8.6,9.68,plush,edge,.84)
        oval(0,10.5,5.07,6.91,'#bba0d1')
        for(const h of [-1,1]){
          oval(h*6.24,17.7,3.95,4.15,'#ae8ec2',edge,.65)
          oval(h*6.24,18.4,2.44,2.28,'#e0b7c7')
          oval(h*8.4,10.7,3.43,4.96,'#ab88bd',edge,.69)
          oval(h*7.18,-7.78,3.68,3.83,'#be99ce',edge,.62)
          oval(h*7.18,-7.78,2.08,2.28,'#edb7c6')
        }
        oval(0,-1.14,10.06,8.87,plush,edge,.91)
        if(back){
          oval(1,14.1,2.3,2.14,'#d1abdb',edge,.52)
          return
        }
        for(const h of [-1,1]){
          oval(h*4.31,-3.35,1.69,1.87,'#1c1d32')
          oval(h*4.31-.5,-3.9,.67,.69,white)
          rect(h*4.33-1.24,6.2,2.5,3.61,'#fff8ef',.74)
        }
        oval(0,3.87,11.66,5.71,grad(-2,10,'#dab6de','#ae8ebc'),edge,.88)
        for(const h of [-1,1])oval(h*5.26,2.64,1.56,1.32,'#584b69')
        childShape('#5d4f73',-2.5,5.23,-.14,8.77,2.67,5.23,-.12,7.22,-2.5,5.23)
      })
      if(back)return childArm(1,20,y+14,28,y+10,true,true)
      beam(26.13,y+13.2,22.86,y+15.3,'#cf835d',5.03)
      oval(22.45,y+14.86,3.8,3.1,childLight(22.19,y+14,4.5,'#fdb78c','#c87852'))
      oval(22.9,y+12.77,2.06,1.51,'#f8b78e')
    })
  }
  function walkers(s){
    const face=!!(s.tree?.mode==='perch'||cos(s.yaw+s.orbit-(s.facing??s.yaw))<0||s.portrait)
    if(!together&&!phoenixOnly)return walker(s,face,false)
    const step=min(1,abs(s.speed||0)/3)
    const drift=together?step*(10+1.88*sin(t*4.78)):0
    const side=face?1:-1
    // A half-step behind, on Zenji's left. Scale about the actual waterline
    // rather than the feet so neither head drops below the water.
    const water=s.swimming?90:min(89,(s.waterDepth||0)*116)
    const size=together?.784+(face?-1:1)*step*.026:phoenixScale
    const offset=min(0,80*size-water)
    const x=together?side*(s.tree?42:53+3*sin(t*1.49)*step):0
    const y=(face?-drift:drift)+(s.swimming?-90*(1-size):offset)
    const phoenix=()=>card(x,y,size,()=>walker(s,face,true,false,size))
    if(phoenixOnly)return phoenix()
    if(face)phoenix()
    walker(s,face,false)
    if(!face)phoenix()
  }
  function walker(s,face,little,belowSurface=false,size=1){
    const moving=min(1,abs(s.speed||0)/2),air=s.tree&&s.tree.mode!=='perch'?4:abs(s.vy||0)
    const phase=t*min(13,5+abs(s.speed||0))*(little?1.18:1)+(little?1.54:0),u=moving*sin(phase)
    c.lineCap='round'
    // The fallback paints the character in front of the water. Draw the
    // submerged portion faintly before clipping the dry part at the tide.
    const level=s.swimming?90:min(little?80:89,(s.waterDepth||0)*116/size)
    if(level>1&&!s.swimming&&!belowSurface){
      c.save();c.beginPath();c.rect(-70,-level,140,level+8);c.clip()
      c.globalAlpha=.39
      walker(s,face,little,true,size)
      c.restore()
      c.save();c.beginPath();c.rect(-70,-144,140,144-level);c.clip()
    }
    if(s.swimming){
      c.save();c.beginPath();c.rect(-70,-144,140,54);c.clip()
    }else{
      if(!air)oval(0,0,21,4.21,'#11212a55')
      for(const h of [-1,1]){
        const lift=-max(0,h*cos(phase))*8*moving-air*(h===1?1.18:.44)
        const x=8.63*h+u
        const calf=grad(-34+lift,-5+lift,'#a65c3f','#eda779','#eeac7d','#d18359')
        beam(6.83*h,-38,x,-7+lift,calf,6.62)
        oval(7.72*h,-29.7+lift,4.05,7.33,calf)
        card(6.73*h,-58,1,()=>{
          c.rotate(-h*.057+u*.038)
          const hem=24+h*u*3
          const shorts=childLight(h*4,14,13,...(little?['#343037','#242129','#15141a']:['#3b4057','#272d43','#161927']))
          childShape(shorts,-6.9,0,-7.72,17,-7.37,hem,0,hem+2,7.77,hem,7.91,13,6.8,0)
          childShape('#a6a8cf36',-7.25,hem-1.2,0,hem+.61,7.58,hem-1.25,0,hem+1.33,-7.25,hem-1.2)
        })
        clog(x,lift,h,false,little,face)
      }
    }
    c.save();c.translate(u*1.21,s.swimming?sin(t*3)*1.7:-u*u*1.86+.31*sin(t*2.17))
    const hand=face?1:-1
    for(const h of [-1,1]){
      if(little&&h===hand)continue
      if(['climb','swing'].includes(s.tree?.mode)){
       const up=s.tree.mode==='swing'
       childArm(h,24*h,-97,up?(phoenixOnly?0:h*5):h*21,up?-133:-110+19*sin(10*t)*h,false,little);continue
      }
      const wave=s.swimming?30+11*sin(t*3+h):min(15,air*2.28)
      childArm(h,h*(17+.28*wave),-69+u*h*3-wave*.49,h*(17.96+.63*wave),-52.83+u*h*7.34-wave,false,little)
    }
    childTop(face,little,hand,level)
    childHead(face,little);c.restore()
    if(level>1&&!s.swimming&&!belowSurface){
      c.restore()
      oval(0,-level,21+sin(t*3)*3,3.8,'#36bdb73a','#d0fcffb7',1.2)
      if(moving>.08)oval(0,-level,26+sin(t*3)*3,5.2,0,'#d0fcff80',.9)
    }
    if(s.swimming){
      c.restore()
      oval(0,-91,24+sin(t*3)*3,3.6,0,'#cffbffaa',1.4)
      for(let j=0;j<11;j++){
        const q=(j*.62+t)%1
        oval((j%2?1:-1)*(11+q*16),-90-sin(q*PI)*(3+abs(sin(j*51))*6),.9,1.3,'#bdeaffbb')
      }
    }
  }
  function seated(s,x,y,k,side=false){
    const face=!!(s.portrait||s.orbit)
    if(!together)return passenger(face,x,y,k*(phoenixOnly?phoenixScale:1),side,phoenixOnly)
    const left=face?1:-1
    const step=side?16.5:14
    const phoenix=()=>passenger(face,x+(side?1:left)*step*k,y+(side?.55:5.6*left)*k,k*.79,side,true)
    if(!face&&!side)phoenix()
    passenger(face,x-(side?1:left)*step*k,y-(side?0:1.91*left)*k,k,side,false)
    if(face||side)phoenix()
  }
  function passenger(face,x,y,k,side,little){
    card(x,y,k,()=>{
      c.lineCap='round'
      oval(0,2,19,5,'#1c212554')
      for(const h of side?[1]:[-1,1]){
        const knee=side?16:h*12,shoe=side?11:h*13
        beam(knee,10,shoe,22,'#e6a677',7.88)
        beam(2*h,-1,knee,8,little?'#272630':'#203755',13.5)
        clog(shoe,28,h,side,little,face)
      }
      oval(0,-1,13,6.92,little?'#1f2029':'#203755')
      c.rotate(side?.132:.021*sin(t*1.91))
      c.translate(0,57+.26*sin(t*2.48))
      const hand=side||face?1:-1
      for(const h of side?[1]:[-1,1]){
        if(little&&h===hand)continue
        childArm(h,h*15.9,-69,h*16.93,-61+h*.89,true,little)
      }
      childTop(face,little,hand)
      if(side)childArm(-1,little?-17.8:-14.78,-64,little?3.6:9.3,-55.6,true,little)
      childHead(face,little)
      if(!side)for(const h of [-1,1]){
        if(little&&h===hand)continue
        beam(h*16,-68,h*13.65,-62.3,'#e3a079',5.5)
        oval(h*13.65,-62.3,3.34,3.46,'#f0b48c')
      }
    })
  }
  // Enclosed vehicles share one two-seat composition. Clip to the glass so
  // the crew stays inside the cab even on a pitching or turning vehicle.
  function crew(x,y,w,h,face=true){
    const k=min(w/74,h/53),side=face?1:-1
    card(x,y,1,()=>{
      c.beginPath();c.roundRect(-w/2,-h/2,w,h,min(w,h)*.17);c.clip()
      rect(-w/2,-h/2,w,h,grad(-h/2,h/2,'#1d4256','#0b1b32'))
      const top=-h*.47
      if(together){
        passenger(face,-side*18*k,top+71*k,k,false,false)
        passenger(face,side*11*k,top+65.6*k,k*phoenixScale,false,true)
      }else{
        const size=min(w/68,h/53)
        passenger(face,0,top+(phoenixOnly?65.6:71)*size,size*(phoenixOnly?phoenixScale:1),false,phoenixOnly)
      }
      rect(-w/2,-h/2,w,h,grad(-h/2,h/2,'#9fe8ff39','#52def605','#13283932'))
      beam(-w*.45,-h*.36,-w*.17,-h*.36,'#b2efff7b',h*.04)
    })
  }
  function carpetRider(face,bank,pitch,pace){
    if(!together){
      oval(0,.5,33,10,'#180a2866')
      return card(0,-3.5,phoenixOnly?1.16:1.38,()=>onCarpet(face,bank,pace,phoenixOnly))
    }
    const side=face?1:-1
    // Offset the tandem seats across the silk to leave both faces in view,
    // including when the camera reverses or the rug banks steeply.
    const depth=side*min(21,max(9,16+pitch*8))
    function seat(little){
      const x=little?side*32:-side*25,y=(little?depth:-depth)-3.5
      oval(x,y+3,32,10,'#180a2866')
      card(x,y,(little?1.11:1.38)*(1+y*.0018),()=>onCarpet(face,bank,pace,little))
    }
    seat(!face);seat(face)
  }
  function onCarpet(face,bank,pace,little){
    c.save()
    // Knees fold inwards. Feet rest on the silk while the rider balances.
    for(const h of [-1,1]){
      const k=h*20.6
      beam(5*h,-2,k,face?6:-6,little?'#161823':'#233c6e',12.8)
      oval(k,face?6:-6,5.3,4.2,'#df9767')
      beam(k,face?6:-6,6*h,face?12:7,'#edb183',6.3)
      clog(6*h,face?15:10,h,false,little,face)
    }
    oval(0,-.5,15,8,little?'#161827':'#223b65')
    c.rotate(bank*.35+.025*sin(2*t));c.scale(1,1-.1*pace)
    c.translate(0,57.8+sin(t*3.28)*.31)
    for(const h of [-1,1]){
      const outer=h===(face?1:-1)*(little?1:-1)
      if(little&&outer)continue
      const wave=outer?max(0,sin(t*1.5-1.16))**6:0
      const reach=outer?min(1,abs(bank)*1.4+.31*pace):0
      const lift=h*bank*12-28*wave-13*reach
      childArm(h,h*(21+7*reach),-70+lift*.53,
        h*(outer?24+16*reach:21)+wave*3*sin(t*9),-52+lift+sin(t*3+h),true,little)
    }
    childTop(face,little)
    childHead(face,little);c.restore()
  }
  function wildlife(v,rider=null){
    if(v.kind>4)return drawSafari(c,v,t,rider,seated)
    const n=v.kind??0,h=n===1?1.31:1
    const tones=[
      ['#ac8881','#846760','#503e40'],['#adaba0','#797e80','#4d5358'],
      ['#ffb344','#c5701d','#82442e'],['#fff9e9','#e1d7c2','#998674'],['#e3b06c','#bd844b','#794c34']
    ][n]
    const rise=(v.motion||0)*sin(v.cycle*2)*1.85+sin(t*1.8+v.seed)*.5
    const stroke=v.motion||0,heavy=n<2,bodyY=heavy?-36:-38
    const wet=37*(v.wet||0)
    const fur=grad(-61,-11,...tones)
    c.scale(h,h);c.lineCap='round'
    oval(0,-wet,48,8,'#14202747')
    c.save()
    if(wet){c.beginPath();c.rect(-95,-160,190,160-wet);c.clip()}
    for(const j of [1,2,0,3]){
      const x=[-30,-19,15,27][j],phase=v.cycle+PI*[0,1,1.47,.47][j]
      const foot=x+stroke*9.1*sin(phase),y=-4-stroke*8.7*max(0,cos(phase))
      const limb=j===1||j===2?tones[2]:tones[1]
      const knee=x+(foot-x)*.4+(j<2?-2:2)
      beam(x,bodyY+rise,knee,-18,limb,heavy?14:6)
      beam(knee,-18,foot,y,limb,heavy?11:4.5)
      oval(foot+1,y,heavy?6.64:4,heavy?4:2.74,n>=3?'#3c3029':limb)
      if(heavy)for(let j=0;j<3;j++)oval(foot+1+j*1.7,y+1.4,.69,1.24,'#dfd4bb99')
    }
    c.save();c.translate(0,rise)
    const tail=-44+sin(t*2+v.seed)*4
    beam(-37,-42,tail,-24,tones[1],3)
    if(n===2){beam(tail,-24,tail-11,-12,tones[1],3);beam(tail-11,-12,tail-14,-16,navy,3)}
    else oval(tail,-23,1.8,3.2,tones[2])
    oval(0,bodyY,42,heavy?23:17.6,fur)
    if(n===2||n===3)for(let j=-4;j<=4;j++)poly('#231f24',j*7,-51-4*cos(j*.3),j*7+5,-51-4*cos(j*.3),j*7+1,-31-6*cos(j))
    const y=(n>=3?-73:-49)+1.6*sin(t*2+v.seed)
    beam(28,-39,42,y,tones[1],n>=3?15:22)
    if(n===3)for(let j=0;j<7;j++)beam(23+j*1.85,-45-j*4,30+j*1.85,-41-j*4,'#322e31',2.8)
    oval(43,y,n===0?19:16,15,grad(y-15,y+15,...tones))
    if(n===0){
      oval(55,y+7,15,10.8,'#6a4e4d')
      oval(57,y+4,16.8,9.4,grad(y-5,y+14,'#b48980','#956d69','#614547'))
      for(let j=0;j<2;j++)oval(61+j*8,y+.56,2.24,1.47,'#533c3c')
      for(let j=0;j<8;j++)oval(47+j*1.41,y+3+1.52*sin(7*j),.4,.48,'#d7a299')
    }else if(n!==1){
      oval(52,y+5,12,8,n===2?'#f4ca93':'#453c3f')
      if(n===2){
        oval(59,y+2,4,2.4,'#3a231d')
        for(let j=0;j<3;j++)poly('#231f24',34,y-10+6*j,43,y-7+6*j,33,y-5+6*j)
      }
    }
    oval(48,y-5,4.25,3.6,tones[1])
    oval(48,y-5,2.43,2.18,'#191313')
    oval(48.76,y-5.8,.66,.63,white)
    if(n===1){
      oval(31,y,13+sin(t*2+v.seed)*2,18,grad(y-18,y+17,'#c6b4a6','#8c8883','#585d61'))
      for(let j=0;j<5;j++)beam(34,y-7,25+j*3,y+8+4*sin(j*.67),'#473f3c44',.74)
      let x=56,b=y-2
      for(let j=1;j<=12;j++){
        const k=j/12,a=56+k*6+sin(k*PI)*2+sin(t*1.83+v.seed)*k*k*8+(j>9?(j-9)*2:0)
        const d=y+37*k-(j>9?(j-9)**2*.77:0)
        beam(x,b,a,d,tones[1],11-5*k)
        beam(x-3+k,b,a-3+k,d,'#d7c7ae40',1.4)
        x=a;b=d
      }
      poly('#fff1cc',51,y+6,57,y+5,62,y+13,69,y+16,60,y+16)
    }else if(n===4)for(let j=0;j<2;j++)beam(39+j*6,y-9,27+j*7,y-34,navy,3)
    else{
      oval(34,y-11,5,6,tones[1]);oval(34,y-11,3,3.6,'#926262')
    }
    if(rider)seated(rider,2,bodyY-(heavy?21:16),n===1?.56:n===0?.69:.81,true)
    c.restore();c.restore()
    if(wet)for(let i=0;i<3;i++)oval(5,-wet+3*i,44+3*i+2*cos(3*t+i),2+i,0,'#b1eeee73',1.45)
  }
  function wings(dragon,jet,boost){
    const body=jet?'#f1f1dc':dragon?'#167d82':'#70492d'
    for(let h of [-1,1]){
      const up=jet?0:sin(t*(dragon?3:5))*38
      poly(body,0,-22,h*41,-32,h*99,up-4,h*73,up+7,h*43,20,0,14)
      poly(jet?'#4288bc':dragon?'#55c7ae':'#392919',h*11,-17,h*96,up-4,h*58,up+8,h*47,14,h*32,3)
      if(!jet)for(let j=0;j<4;j++)poly(body,h*(77-j*8),up*.7,h*(98-j*7),up+9+j*3,h*(65-j*7),up*.4+5)
    }
    oval(0,-4,12,35,body)
    if(jet){
      poly('#34698b',0,13,-5,-21,0,-44,5,-21)
      for(let h of [-1,1]){
        oval(h*10,20,10,10,navy,white,2)
        glow(h*10,20,boost?37:15,'#42f7ffcf')
        oval(h*10,21,6,6,cyan)
      }
    }else{
      oval(0,-32,9,11,dragon?'#33b599':white)
      if(dragon){
        for(let h of [-1,1])poly(gold,h*5,-36,h*10,-35,h*16,-54)
        beam(0,15,sin(t*3)*21,51,body,8)
      }else poly(white,-7,18,7,18,19,31,-19,31)
    }
  }
  function vehicle(v,boat){
    if(boat){
      const hull=['#ed642c','#1495bb','#f9f9ef',white,'#219bb5','#af4c2b'][v.kind]||white
      oval(0,5,53,6,'#0a424c7a')
      if(v.speed>2)for(let i=0;i<7;i++)oval(0,5+i*4,36+i*5,2,'#c3ecf452')
      poly(hull,-50,-13,50,-13,38,2,-38,2)
      beam(-45,-9,45,-9,navy,3)
      if(v.kind<2){
        beam(0,-12,0,-108,navy,2)
        poly(white,-2,-105,-38,-17,-2,-17)
        poly('#fbebbd',2,-95,39,-17,2,-17)
        poly(hull,2,-95,2,-47,24,-47)
      }else{
        rect(-29,-29,51,17,white,4);rect(-23,-25,40,8,navy,2)
        if(v.kind===5)for(let i=0;i<5;i++)rect(i*14-22,-21,13,9,i%2?gold:'#496b7b')
      }
    }else{
      if(v.kind==='heli'){
        beam(-73,-58,73,-58,navy,2.43);beam(0,-58,0,-44,navy,6)
        oval(0,-28,27,21,gold);oval(0,-33,22,15,'#395269')
        for(const h of [-1,1])beam(h*17,-13,h*21,-2,navy,4)
        return
      }
      const train=/train|rail|express/i.test(v.name)
      rect(-42,-28,84,21,train?'#137a87':gold,5)
      rect(-29,-45,56,24,train?white:'#335265',6)
      rect(-22,-40,44,15,navy,3)
      for(let h of [-1,1]){
        oval(h*27,-8,10,10,navy)
        oval(h*27,-8,5,5,'#83919b')
        rect(h*33-4,-23,8,5,red,1)
      }
    }
  }
  function seaMammal(whale){
    const wave=sin(t*(whale?1.48:5.31))
    const back=whale?'#33556a':'#598b9b',belly=whale?'#99bac6':'#d3e4dc'
    const heave=wave*(whale?6:9)
    poly(back,-15,-11,-34,-5,-52,heave-3,-58,heave,-48,heave+3,-30,7,-15,11)
    for(const h of [-1,1])poly(back,-47,heave,-62,heave+h*13,-60,heave+h*6,-57,heave,-52,heave-h*2)
    poly(back,-15,-7,-28,-22,-13,-17,-4,-7)
    c.fillStyle=grad(-16,16,'#a0bdc6',back,'#213e51',belly)
    c.beginPath();c.moveTo(-43,0)
    c.bezierCurveTo(-19,-14,4,-20,31,-13)
    c.bezierCurveTo(49,-9,58,2,43,9)
    c.bezierCurveTo(19,21,-13,15,-43,0);c.fill()
    c.fillStyle=belly;c.beginPath();c.moveTo(-27,6)
    c.bezierCurveTo(-4,12,22,8,49,4)
    c.bezierCurveTo(29,20,6,19,-27,6);c.fill()
    if(!whale)oval(49,3,10,3,back)
    else for(let i=0;i<4;i++)beam(15,12+i*.9,42-i*2,7+i*.9,'#446d789c',.58)
    c.save();c.translate(14,3);c.rotate(wave*.13)
    c.fillStyle=whale?'#aac3ca':'#38546b'
    c.beginPath();c.moveTo(-13,2);c.quadraticCurveTo(-17,12,-32,25);c.quadraticCurveTo(-11,22,3,1);c.fill()
    c.restore()
    oval(29,-1,1.6,1.6,navy);oval(29.5,-1.5,.46,.46,white)
    for(let j=0;j<8;j++)beam(-19+j*7,-4+2.2*sin(t+j),-11+j*7,-7+1.7*cos(t*.6+j),'#bcffff34',.75)
  }
  // Keep a fixed seabed so the same coral heads can be explored from
  // above or below the waves. Draw far colonies first for overlap.
  function shallow(s,deep){
    const patches=[]
    for(const [x,z,r] of gardens){
      if(Math.hypot(s.x-x,s.z-z)>r+140)continue
      for(let i=0;i<138;i++){
        const j=i>>2,a=j*2.398,d=.84*r*Math.sqrt(j/35)
        const px=x+d*sin(a)+sin(i*7)*2,pz=z+d*cos(a)+cos(i*13.2)*2
        if(landHeight(px,pz)>sea)continue
        const p=project(px,deep?reefFloor(px,pz):sea-.7,pz)
        if(p.d<2||p.d>142||p.x< -4*p.k||p.x>W+4*p.k||p.y>H+5*p.k||p.y< -3*p.k)continue
        patches.push({...p,i})
      }
    }
    patches.sort((a,b)=>b.d-a.d)
    const colors=['#ff896d','#cd8aff','#fdb150','#87deb8','#ff6885']
    for(const {x,y,k,d,i} of patches){
      card(x,y,k*.047*(1+.35*cos(i*.6)),()=>{
        const color=colors[i%colors.length]
        c.globalAlpha=(deep?.95:.13+.48*min(1,(eye-sea)/d))*min(1,(142-d)/80)
        if(!deep){
          c.scale(1,.22+.5*min(1,(eye-sea)/d))
          oval(0,0,65,61,'#18dcd033')
        }
        oval(0,0,38,deep?10:32,'#184958')
        if(i%3){
          c.lineCap='round'
          for(let j=-2;j<=2;j++){
            const a=j*.62+.075*sin(t+i),u=sin(a),w=-cos(a)
            beam(0,0,u*31,w*31,color,6)
            beam(u*18,w*18,u*18+12,w*18-13,color,4)
            beam(u*21,w*21,u*21-10,w*21-10,color,4)
            oval(u*31,w*31,3,3,'#ffe8b5')
          }
        }else for(let j=0;j<5;j++){
          oval(21*sin(j*4),-5*j,18,deep?4:10,color,'#fff3b8',1.6)
        }
      })
    }
  }
  function cetacean(v,deep){
    const dir=sin(v.yaw)*A-cos(v.yaw)*B,lip=(v.y-sea)*100/v.size
    c.scale(dir>0?-1:1,1)
    if(!deep)oval(0,lip,56,5,'#e9ffff36','#b9ffff8f',1)
    c.save()
    if(!deep){c.beginPath();c.rect(-110,-150,220,150+lip);c.clip()}
    c.rotate(-v.pitch)
    seaMammal(true);c.restore()
    if(!deep&&v.blow>0&&v.blow<1.8)for(let i=0;i<48;i++){
      const f=v.blow/(1.29+.5*sin(i*17))
      if(f<1)oval(18+17*f*sin(16*i),-12-f*(1-f)*(86+43*cos(18*i)),.89,1.4,'#e6ffffa3')
    }
  }
  function gantry(){
    oval(0,0,46,5,'#15263588')
    rect(-37,-6,69,6,'#394d62')
    rect(-23,-96,10,93,'#2f4059')
    for(let i=0;i<10;i++){
      const y=-6-i*9
      beam(-23,y,-13,y-9,'#9ab2ba',1.2)
      beam(-13,y,-23,y-9,'#9ab2ba',1.2)
      rect(-24,y-9,12,1.2,gold)
    }
    rect(-23,-97,10,3,'#ff6729')
    beam(-18,-97,-18,-104,white,1)
    if(sin(t*4)>0)glow(-18,-104,3,'#ff5514')
    for(const h of [-1,1]){
      rect(h*6-2.8,-61,5.6,55,'#ccdae0')
      rect(h*6-2.8,-52,5.6,5,'#fb542f')
      poly(white,h*6-2.8,-61,h*6,-69,h*6+2.8,-61)
    }
    rect(-4,-83,8,77,white)
    rect(1,-83,3,77,'#b9c9d0')
    poly(white,-4,-83,0,-96,4,-83)
    rect(-4,-73,8,7,navy)
    rect(-4,-61,8,4,'#fb542f')
    rect(-4,-15,8,8,navy)
    oval(0,-80,2,1.3,navy)
  }
  function flocks(s,add){
    // Circular paths with staggered phases and short glides between wingbeats.
    s.birds??=[];s.birds.length=0
    const cx=Math.round(s.x/164)*164,cz=Math.round(s.z/164)*164
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const x=cx+164*i,z=cz+164*j,h=landHeight(x,z)
      const macaw=h>sea+3&&max(abs(x),abs(z))>900,eagle=!macaw&&sin(x+z)>.43
      const y=max(h+21,h<sea?13:38,max(abs(x),abs(z))<900?203:0)
      for(let n=0;n<(eagle?3:7);n++){
        const a=t*.19+x-z*.01-n*.118,r=57+n*3.1
        const v={x:x+r*sin(a),y:y+3*sin(2*a+n*4+t*.55),z:z-47*cos(a)}
        const evade=max(0,1-Math.hypot(v.x-s.x,v.y-s.y,v.z-s.z)/14)
        v.y+=evade*5
        if(s.mode==='drone'&&evade>0)s.birds.push(v)
        add(v,eagle?3.6:2.65,()=>{
          const lift=sin(t*(eagle?9:14)+n)*max(0,sin(t*2+n))*29
          const chest=macaw?'#e45232':eagle?'#643928':white
          for(const h of [-1,1]){
            poly(chest,0,-4,h*20,-11-lift*.54,h*50,-lift,h*20,3-lift*.51,0,4)
            poly(macaw?'#1c65c6':navy,h*20,-11-lift*.54,h*50,-lift,h*26,-1-lift*.53)
          }
          oval(0,0,7,5,chest);oval(4,-3,3,3,eagle?white:chest)
          poly(gold,5,-4,12,-1,5,-1)
        })
      }
    }
  }
  const truckParking=[[1256,'#44caf5'],[1273,'#ffb744'],[1298,'#91d854']]
  // Draw the apron, bridge and ramp from the same elevations as the tyres.
  // Each strip clips in camera space, including its slope at the near plane.
  function terminalGround(port,ship){
    const {z,lane,berth,id}=port,start=id?1070:1090
    const docked=ship?.docked&&(ship.port??0)===id
    const [u,depth]=cam(1202,z)
    if(depth< -150||abs(u)>max(0,depth+148)*W/(2*F)+151)return
    const patch=(a,b,l,r,color,y=1,Yb=y,fall=0)=>{
      const p=[[...cam(a,l),y],[...cam(b,l),Yb],[...cam(b,r),Yb-fall],[...cam(a,r),y-fall]]
      const corners=[]
      for(let j=0;j<4;j++){
        const x=p[j],y=p[(j+1)%4]
        if(x[1]>=1)corners.push(W*.5+F*x[0]/x[1],Y+F*(eye-x[2])/x[1])
        if((x[1]>=1)!==(y[1]>=1)){
          const u=(1-x[1])/(y[1]-x[1])
          corners.push(W*.5+F*(x[0]+u*(y[0]-x[0])),Y+F*(eye-x[2]-u*(y[2]-x[2])))
        }
      }
      if(corners.length)poly(color,...corners)
    }
    const quay=Z<z?z-39:z+38
    patch(1240,1332,quay,quay,'#3b4852',1,1,5)
    const front=X<1286?1240:1332
    for(let j=0;j<77;j+=4){
      const low=z-39+j,high=min(z+38,low+4)
      const x=cam(front,low),y=cam(front,high)
      if(!clip(x,y))continue
      const a=W/2+F*x[0]/x[1],b=W/2+F*y[0]/y[1],h=F/x[1],k=F/y[1]
      poly(j%12?'#465560':'#293743',a,Y+(eye-1)*h,b,Y+(eye-1)*k,b,Y+(eye+4)*k,a,Y+(eye+4)*h)
    }
    patch(1240,1332,z-39,z+38,'#65747a')
    for(const x of [1240,1331.4])patch(x,x+.6,z-39,z+38,'#fab54c')
    for(const k of [-39,37.4])patch(1240,1332,z+k,z+k+.6,'#edbd58')
    for(let x=1240;x<1332;x+=5){
      patch(x,x+.114,z-39,z+38,'#27394737')
      patch(x,x+2,z+37.4,z+38,'#223948')
    }
    // White edge stripes, yellow centre markings and service bays.
    const heights=new Map()
    const surface=x=>{
      if(!heights.has(x))heights.set(x,max(roadY(x,lane),landHeight(x,lane)+.02))
      return heights.get(x)
    }
    const strip=(a,b,l,r,color)=>patch(a,b,lane+l,lane+r,color,surface(a),surface(b))
    if(depth>420){
      strip(start,1240,-7.5,7.5,'#68757a')
      return
    }
    const edge=lane+(Z<lane?-7.5:7.5)
    for(let a=1160;a<1240;a+=10){
      patch(a,a+10,edge,edge,'#56606b',surface(a),surface(a+10),1.1)
      patch(a,a+.76,edge,edge,'#7e8587',surface(a)-.4,surface(a)-.4,surface(a)+4)
    }
    for(let a=start;a<1240;a+=10){
      const b=a+10
      strip(a,b,-7.5,7.5,'#515f65')
      for(const j of [-1,1]){
        strip(a,b,j*6.67,j*6.67+.17,white)
        strip(a,b,j*7.21-.22,j*7.21+.22,'#99acb4')
        strip(a,a+3,j*7.21-.22,j*7.21+.22,'#ffbf49')
      }
      strip(a+2,a+7,-.119,.119,'#ffd17b')
    }
    for(const k of [-1,1]){
      strip(1136,1144,5.6*k-1.52,5.6*k+1.52,k<0?'#966742':'#347766')
      strip(1135,1145,3.58*k-.11,3.58*k+.11,gold)
      for(let x=1160;x<1240;x+=5){
        const h=lane+7.44*k,y=surface(x)
        patch(x,x+.18,h,h,'#435764',y+.19,y+.19,.19)
        patch(x,x+.22,h,h,'#ffb14a',y+.22,y+.22,.06)
        patch(x,x+5,h,h,'#c1c8c6',y+.12,surface(x+5)+.12,.065)
      }
    }
    for(let j=0;j<10;j++)strip(1234,1236.64,j*1.18-5.71,j*1.18-5.09,white)
    patch(1240,1329,lane-4.4,lane+4.4,'#43565f')
    for(const [x,color] of truckParking){
      patch(x-6.19,x+6.19,lane+4.95,lane+9.65,color)
      patch(x-6,x+6,lane+5.12,lane+9.48,'#374248')
      patch(x-6.19,x+6.19,lane+9.87,lane+10.33,color)
    }
    for(const h of [-1,1])patch(1240,1329,lane+4.05*h,lane+4.05*h+.23,white)
    for(let a=1240;a<1322;a+=7)patch(a,a+3.8,lane-.13,lane+.13,'#ffbc45')
    // The cyan frame receives the trailer. The second pad aligns with Atlas.
    const pad=(x,y,lit)=>{
      patch(x-5.7,x+5.7,y-2.36,y+2.36,lit?'#59f6cb':'#ffbb49')
      patch(x-5.42,x+5.42,y-2.09,y+2.09,lit?'#255453':'#364655')
      for(let j=-4;j<=4;j++)patch(x+j,x+j+.19,y-1.91,y+1.91,'#ffffff33')
    }
    pad(1304.63,lane,true)
    pad(1325,z+rampZ,docked)
    if(docked){
      patch(1330,berth.x-5,z+rampZ-2.18,z+rampZ+2.18,'#85969d',1,1.65)
      for(let j=-2;j<=2;j++)patch(1330,berth.x-5,z+rampZ+j-.07,z+rampZ+j+.07,'#ebbc54',1,1.65)
    }
  }
  function landmarks(s,visible){
    const add=(v,scale,fn)=>{
      const q=project(v.x,v.y,v.z)
      if(q.d<1||q.d>1400||q.x<-scale*q.k||q.x>W+scale*q.k)return
      visible.push({dist:q.d,draw:()=>card(q.x,q.y,q.k*scale/100,fn)})
    }
    for(const v of s.boats||[])if(v!==s.vehicle){
      if(v.atlas){
        // The cargo deck meets the quay. The hull waterline is 5 m below it.
        const y=(v.floatY??v.y)+5.17,q=project(v.x,y,v.z)
        const pitch=min(.94,max(.19,(eye-y)/Math.hypot(eye-y,q.d)))
        add({...v,y},25,()=>sailing(v,Math.atan2(B,A)-v.yaw,pitch,4))
      }else add(v,v.radius*1.75,()=>vehicle(v,true))
    }
    for(const v of s.herds||[])if(v!==s.vehicle)add(v,v.aim*2.4,()=>wildlife(v))
    for(const v of whales(s))add(v,v.size,()=>cetacean(v,false))
    add({x:2120,y:4,z:80},78,gantry)
    flocks(s,add)
    if(s.mode==='animal'||s.mode==='zenji'){
     if(!s.tree)for(const g of s.tufts)if(g.fresh)add(g,.5,()=>{
      for(let i=-4;i<=4;i++)beam(i*5,0,i*13,-90+27*cos(i*4),i%2?'#75ad30':'#97ce3f',9)
      oval(0,-84,11,11,'#ffcf32')
     })
     for(const tree of s.forest)add(tree.cluster,.49,()=>{
      const color=!tree.ripe?'#72a535':tree.fruit==='mango'?'#ff9823':tree.fruit==='banana'?'#ffdb26':'#a6602f'
      beam(0,-87,0,0,'#57621c',7)
      for(let i=-1;i<2;i++){
       if(tree.fruit==='banana'){beam(i*17,-19,i*25,17,color,18);beam(i*25,17,i*41,26,color,16)}
       else oval(i*31,i?0:21,22,28,color,'#553d22',3)
      }
     })
    }
    // The same four leaping animals that circle the dive site.
    for(let i=0;i<4;i++){
      const p=t*.33+i*.62
      const x=1306+19*sin(i*4.1)+14*sin(p),z=226+9*i-14*cos(p)
      const y=sea-.29+2.16*sin(p*4.53)
      if(y>sea)add({x,y,z},3.38,()=>{
        c.rotate(-.72*cos(p*4.53))
        seaMammal(false)
      })
    }
    const atlas=s.boats?.find(v=>v.atlas)
    const near=abs(Z-terminals[0].z)<abs(Z-terminals[1].z)?0:1
    drawBridges(c,s,project,W,H,visible)
    drawRail(c,s,project,W,H,visible,trainView,{x:X,y:eye,z:Z},crew)
    for(const port of [terminals[1-near],terminals[near]]){
      if(abs(X-1220)>1370||abs(Z-port.z)>1320)continue
      terminalGround(port,atlas)
    }
    for(const stop of truckStops)add({...stop,y:roadY(stop.x,stop.z)},4.6,()=>{
      c.scale(22,22);truckStopLite(c,stop,t)
    })
    for(const v of s.rides||[])if(v!==s.vehicle&&v.kind!=='train'&&!v.aboard){
      if(v.truck===true){
        const q=project(v.x,v.y,v.z)
        const pitch=min(.95,max(.18,(eye-v.y)/Math.hypot(eye-v.y,q.d)))
        add(v,10,()=>{c.scale(10,10);cargoTruckLite(c,v,t,Math.atan2(B,A)-v.yaw,pitch)})
      }else add(v,v.back*.59||6,()=>vehicle(v,false))
    }
    for(const v of s.cranes||[]){
      for(const bay of v.slots){
        if(bay.truck||!bay.stock.length)continue
        add({...bay,y:1},6.7,()=>{
          for(const [i,k] of bay.stock.entries()){
            const y=-39*(i+1)
            rect(-47,y,94,40,hex(k))
            for(let j=0;j<10;j++)beam(-41+j*9,y+2,-41+j*9,y+35,'#17263077',3)
            poly('#ffffff55',-47,y,-36,y-8,52,y-8,47,y)
            poly('#11253588',47,y,52,y-8,52,y+31,47,y+40)
          }
        })
      }
    }
    // The high boom and lower hook span different depths. Submit them
    // separately so a load stays below its trolley even from the water.
    for(const v of s.cranes||[]){
      if(abs(v.x-X)>1450||abs(v.z-Z)>1450)continue
      const dx=-sin(v.yaw),dz=-cos(v.yaw),tip=v.ship?36.85:21
      const line=(r,y,R,Y2,col,width,shift=0,sway=false)=>{
        const a=[...cam(v.x+dx*r+shift,v.z+dz*r),y]
        const b=[...cam(v.x+dx*R+shift+(sway?v.swingX:0),v.z+dz*R+(sway?v.swingZ:0)),Y2]
        if(!clip(a,b))return
        const ka=F/a[1],kb=F/b[1],dist=(a[1]+b[1])*.5
        visible.push({dist,draw:()=>beam(W*.5+a[0]*ka,Y+(eye-a[2])*ka,W*.5+b[0]*kb,Y+(eye-b[2])*kb,col,max(.6,F*width/dist))})
      }
      add({...v,y:1},v.y,()=>{
        rect(-14,-6,28,7,'#455e66')
        beam(0,-132,0,-104,gold,3.1)
        for(const j of [-1,1])beam(j*9,0,j*4,-102,gold,4)
        for(let i=0;i<7;i++)beam(-8,-14*i,7,-14*i-13,gold,2)
        rect(-12,-100,24,13,'#36526b')
      })
      const y=v.y
      line(-9,y+1.6,tip,y+1.6,gold,1.94)
      line(-9,y+.51,tip,y+.51,'#755136',.33)
      for(const end of [-9,tip])line(0,y+9,end,y+1.9,navy,.16)
      add({x:v.x-8*dx,y:y+1,z:v.z-8*dz},4.48,()=>rect(-46,-20,92,67,'#394e57'))
      for(const h of [-1,1])line(v.radius,y+.44,v.radius,v.hook+.16,navy,.1,.93*h,true)
      add({x:v.x+dx*v.radius+v.swingX,y:v.hook,z:v.z+dz*v.radius+v.swingZ},6.6,()=>{
        if(v.held!=null){
          rect(-50,0,100,41,hex(v.held))
          for(let i=-5;i<=5;i++)rect(i*8.4,3,2.3,35,'#17243580')
        }
        rect(-43,-11,86,12,gold)
        for(let j=-3;j<=3;j++)beam(j*10-4,-10,j*10+4,-1,navy,3)
      })
    }
    if(s.mode!=='dragon')add({x:3408,y:10,z:2340},10,()=>wings(true,false,false))
    for(const v of s.builds||[])add(v,v.kind==='tree'?13:11,()=>{
      if(v.kind==='tree')c.drawImage(ruins?trees[2]:palmSkins[4],-46,-97,92,100)
      else{
        rect(-43,-62,86,62,v.kind==='home'?'#f9dbac':'#587d9c')
        if(v.kind==='home')poly('#ab4b39',-51,-62,0,-100,51,-62)
        rect(-11,-34,22,34,navy)
        for(const h of [-1,1])rect(h*29-9,-45,18,22,'#a6e8ea')
      }
    })
  }
  // Deck and yard share the same live stacks. Only the top shifts toward
  // the bow in this shallow plan view, so all six layers remain countable.
  function cargoBay(p,x,z){
    rect(x-3.54,z-1.6,7.08,3.2,p.ship?'#f2c165':'#c0baa2',.12)
    rect(x-3.39,z-1.46,6.78,2.92,'#354850')
    if(!p.stock.length)return
    const top=z-.31*p.stock.length
    rect(x-3.21,z-.86,6.9,2.82,'#031b2777',.2)
    for(const [i,col] of p.stock.entries()){
      const y=z+1.36-.31*(i+1)
      rect(x-3.3,y,6.6,.34,hex(col))
      rect(x-3.3,y,6.6,.12,'#091e3399')
    }
    rect(x-3.3,top-1.36,6.6,2.72,hex(p.stock.at(-1)))
    for(let j=-5;j<=5;j++)beam(x+j*.54,top-1.15,x+j*.54,top+1.15,'#12283d61',.19)
    beam(x-3.22,top-1.28,x+3.22,top-1.28,'#ffffff6b',.13)
    for(const h of [-1,1])rect(x+h*3-.18,top-1.22,.36,.36,'#c9cbb2')
  }
  function freighter(b){
    // Waterline, foredeck, raised aft bridge and guide rails in ship metres.
    oval(.6,.1,6.9,22.1,'#0317255c')
    poly('#112532',0,-24,3.8,-21,5.5,-17,6.1,-11,6.1,14,5.65,19,4.72,21,-4.72,21,-5.65,19,-6.1,14,-6.1,-11,-5.5,-17,-3.8,-21)
    poly('#a9422e',-5.5,18,5.5,18,4.7,21,-4.7,21)
    poly('#6c8084',0,-23.2,3.2,-20.7,5,-16,5.51,-11,5.51,14,4.81,19.6,-4.81,19.6,-5.51,14,-5.51,-11,-5,-16,-3.2,-20.7)
    rect(-4.24,-11.71,8.48,20.63,'#253841',.33)
    for(const h of [-1,1]){
      beam(h*5.58,-12,h*5.58,16,'#f7f0d9',.19)
      beam(h*5.54,-12,h*4.46,-18,'#f7f0d9',.17)
      for(let j=-12;j<=10;j+=2.4)rect(h*4.76-.23,j,.46,1.32,'#d7b777')
      oval(h*2.01,-17.9,.69,.69,'#142837','#d3e0cf',.28)
      rect(h*4.51-.4,14,.8,2.47,'#df542b',.31)
    }
    rect(-4.9,10.36,10.11,7.89,'#142735')
    for(let j=0;j<3;j++){
      const y=14.82-j*1.07
      rect(-4.74,y,9.48,1.5,'#fff2cf')
      for(let n=-3;n<4;n++)rect(n*1.31-.53,y+.69,1.06,.68,'#125269')
    }
    rect(-5.08,9.66,10.16,3.46,'#f6edd6',.34)
    for(const h of [-1,1]){
      oval(h*3.1,11.4,.72,.87,navy,'#c04623',.31)
      oval(h*4.82,10.17,.31,.31,h>0?'#42ec95':'#ff6659')
    }
    rect(-.21,8.37,.42,3.87,'#34485a')
    beam(-1.46,9.29,1.46,9.29,white,.3)
    c.fillStyle=white;c.font='bold 2px sans-serif';c.textAlign='center'
    rect(-5.34,rampZ-1.97,10.68,3.94,'#ffd168',.13)
    rect(-5.12,rampZ-1.76,10.24,3.52,'#40535c',.11)
    if(!b.truck)c.fillText('ATLAS',0,rampZ+.72)
    for(const p of b.deck)cargoBay(p,0,p.dz)
  }
  function sailing(b,angle,pitch,k,occupied=false){
    if(!b.docked){
      c.translate(0,sin(1.78*t)*.21*k)
      c.rotate(-(b.heel||0)*.5+.016*sin(t*1.39))
    }
    c.scale(k,k)
    const wake=min(1,abs(b.speed)/8)
    const sn=sin(angle),cs=cos(angle),draft=5.17*Math.sqrt(max(0,1-pitch*pitch))
    c.save();c.translate(0,draft);c.scale(1,pitch);c.rotate(angle)
    if(wake>.05)for(const h of [-1,1])for(let i=0;i<17;i++){
      const q=(i/17+t*.73)%1
      oval(h*(5.73+q*q*6*wake),-9+46*q,.38+q*wake,1.75,'#daffff61')
    }
    c.restore()
    // Extrude only near-facing facets of the hull down to the waterline.
    const hull=[[0,-24],[3.8,-21],[5.5,-17],[6.1,-11],[6.1,14],[5.65,19],[4.72,21],[-4.72,21],[-5.65,19],[-6.1,14],[-6.1,-11],[-5.5,-17],[-3.8,-21]]
      .map(([x,z])=>[cs*x-sn*z,(sn*x+cs*z)*pitch])
    for(let i=0;i<hull.length;i++){
      const [x,y]=hull[i],[u,v]=hull[(i+1)%hull.length]
      if(x<=u)continue
      poly('#ad4c38',x,y,u,v,u,v+draft,x,y+draft)
      poly(i===3||i===9?'#233948':'#334857',x,y,u,v,u,v+draft*.72,x,y+draft*.72)
      beam(x,y+.09,u,v+.09,'#e9dab1',.12)
    }
    c.save();c.scale(1,pitch);c.rotate(angle)
    freighter(b)
    if(occupied)crew(0,11.26,4.42,2.89)
    c.restore()
    if(b.truck){
      // Rotate the ramp centre with the hull, then project the truck cab
      // upright so cargo still has height viewed from the water.
      card(-rampZ*sn,rampZ*cs*pitch,1,()=>{
        cargoTruckLite(c,b.truck,t,angle-PI/2,pitch)
      })
    }
  }
  function yard(v,s){
    // Leave the operating space between the two thumbs. The east crane
    // shares its view with all four bays on the starboard side of the pier.
    const b=v.ship,boom=b?36.85:21,selected=target(v)
    const port=terminals[v.port??0],berth=port.berth
    const here=b&&(b.port??0)===port.id,docked=here&&b.docked
    const narrow=W<=H
    const left=narrow?7:max(119,min(194,H*.23))+W*.04
    const right=narrow?7:(H<=510?175:max(190,min(238,H*.32)))+W*.03
    const topEdge=narrow?min(H*.25,179):H*.11
    const bottom=narrow?H-min(H*.404,248):H*.87
    const padWidth=max(W*.39,W-left-right)
    const r=min(padWidth/(b?65:47),(bottom-topEdge)/(b?50:47))
    const mx=(W+left-right)*.5-(b?8.6*r:0),my=(bottom+topEdge)*.5-1.65*r
    card(mx,my,r,()=>{
      rect(-W/r,-H/r,2*W/r,2*H/r,grad(-36,42,'#11374c','#247883','#0b475b'))
      for(let j=0;j<156;j++){
        const x=sin(j*819)*68,z=sin(j*31)*50+.09*sin(t*2+j)
        beam(x,z,x+1.44+sin(t*.7+j),z-.09,'#dbfeff1a',.12)
      }
      // Concrete apron, quay edges, bollards and fender pads.
      const edge=b?24:-24
      rect(edge-(b?92:0),-39,92,77,'#556770')
      rect(-21.7,-20.6,43.4,41.2,grad(-22,22,'#52626b','#748087','#586770'),.35)
      for(const h of [-1,1]){
        beam(21*h,-20,21*h,20,'#d1b966',.14)
        beam(-21,h*20,21,h*20,'#c7bb88',.14)
      }
      for(let j=-35;j<=35;j+=5){
        beam(edge,j,0,j,'#2c3f4b4d',.07)
        rect(edge-(b?.51:0),j,.53,4.56,gold)
        rect(edge-.4,j,.84,1.56,navy,.14)
        oval(edge+(b?-1.2:1.2),j+.23,.38,.38,navy,'#b7bec0',.14)
      }
      // South service lane, trailer transfer position and roll-on ramp.
      const lane=port.lane-v.z
      rect(1240-v.x,lane-2.4,90,5.15,'#394c58')
      for(const h of [-1,1])rect(1240-v.x,lane+h*2.37,90,.14,'#ecdba7')
      for(let x=1242;x<1330;x+=6)rect(x-v.x,lane,2.9,.18,gold)
      for(const [x,color] of truckParking){
        rect(x-6.19-v.x,lane+4.95,12.38,4.7,color)
        rect(x-6-v.x,lane+5.12,12,4.36,'#374248')
      }
      if(!b){
        rect(-24-170,lane-7.5,170,15,'#43565f')
        for(const j of [-1,1])rect(-24-170,lane+j*6.6,170,.23,white)
        for(let x=-27;x>-194;x-=6)rect(x,lane,2.87,.2,gold)
      }
      const mark=(x,z,text,on)=>{
        const col=on?'#64efca':'#ffc457'
        rect(x-5.74,z-2.23,11.48,4.46,col,.37)
        rect(x-5.45,z-1.97,10.9,3.94,'#244559',.28)
        c.font='bold 2.09px sans-serif';c.fillStyle=col;c.textAlign='center';c.fillText(text,x,z+.71,10)
      }
      mark(1304.63-v.x,lane,'TRUCK',true)
      mark(1325-v.x,rampZ,'RAMP',docked)
      if(b){
        if(!docked){
          c.setLineDash([.9,.68])
          c.strokeStyle='#86fbf7bf';c.lineWidth=.23
          c.strokeRect(berth.x-v.x-6.24,berth.z-v.z-23.76,12.48,45.2)
          c.setLineDash([])
        }else for(const h of [-1,1])beam(edge-1.2,h*20,berth.x-v.x-4.6,16*h,'#efdfba',.15)
        if(docked){
          rect(edge-1.4,rampZ-2.18,5.1,4.36,'#9da8a8')
          for(let j=-2;j<=2;j++)rect(edge-1.4,rampZ+j-.09,5.1,.18,gold)
        }
        if(here&&abs(b.z-v.z)<H/r+25&&abs(b.x-v.x)<W/r+25)card(b.x-v.x,b.z-v.z,1,()=>{
          c.rotate(-b.yaw);freighter(b)
          if(b.truck)card(0,rampZ,1,()=>cargoTruckLite(c,b.truck,t,-PI/2))
        })
        const count=aboard(b)
        c.font='bold 2.2px sans-serif';c.textAlign='center'
        rect(berth.x-v.x-6.8,-20.4,13.6,3.44,'#062637ec',.6)
        c.fillStyle=cyan;c.fillText(docked?count+' / 12':here&&b.docking?'ATLAS':'BERTH 0'+(port.id+1),berth.x-v.x,-18,12.2)
      }
      for(const crane of s.cranes){
        if(crane.port!==v.port)continue
        for(const p of crane.slots)if(!p.truck)cargoBay(p,p.x-v.x,p.z-v.z)
        if(crane!==v)oval(crane.x-v.x,0,3.46,3.46,'#304451',gold,.27)
      }
      for(const tr of s.rides||[]){
        if(!tr.truck||tr.aboard||abs(tr.z-v.z)>39||abs(tr.x-v.x)>65)continue
        card(tr.x-v.x,tr.z-v.z,1,()=>cargoTruckLite(c,tr,t,-tr.yaw))
      }
      const u=-sin(v.yaw)*v.radius,w=-cos(v.yaw)*v.radius
      const x=u+(v.swingX||0),z=w+(v.swingZ||0)
      const top=w-v.y*.115,hook=z-v.hook*.115
      oval(x,z,3.85,1.62,'#11213252',cyan,.11)
      c.save();c.translate(0,-v.y*.115);c.rotate(-v.yaw)
      rect(-1.62,5.6,3.24,4.35,'#344451')
      for(let j=0;j<5;j++)rect(-1.54,5.86+j*.79,3.08,.58,'#7d878b')
      rect(-.84,-boom,1.68,boom+8,'#26384299')
      for(let j=-Math.floor(boom);j<8;j++)beam(j%2===0?-.68:.68,j,j%2===0?.68:-.68,j+1,'#e68228',.22)
      for(const h of [-1,1])beam(.78*h,8,.78*h,-boom,gold,.34)
      rect(-1,-boom-.16,2,.91,'#ff7324')
      rect(-4.89,-5.14,4.09,3.4,'#dfa031',.38)
      crew(-2.84,-3.44,3.65,2.94)
      rect(-1.46,-v.radius-1.1,2.92,2.2,navy,.26)
      rect(-1.31,-v.radius-.96,2.62,1.92,'#df7532',.23)
      c.restore()
      for(const h of [-1,1])beam(u+h,top,x+h*2,hook,navy,.14)
      card(x,hook,1,()=>{
        c.rotate(v.twist||0)
        if(v.held!=null){
          rect(-3.4,-1.32,6.8,2.64,hex(v.held))
          for(let i=-4;i<=4;i++)beam(i*.68,-1.25,i*.68,1.25,'#17243580',.22)
        }
        rect(-2.82,-.51,5.64,1.02,gold)
        for(let i=-3;i<=3;i++)beam(i*.7-.3,.5,i*.7+.3,-.5,navy,.31)
      })
      oval(0,0,3.46,3.46,navy,gold,.38)
      c.fillStyle=white;c.font='bold 1.62px sans-serif';c.textAlign='center'
      c.fillText(v.hook.toFixed(1)+' m',0,.56)
      // Use the motor controller's actual choices, including both ends
      // of a queued transfer. Colour matches the 3D spreader guide.
      for(const p of [selected,v.auto?.next]){
        if(!p||p.ship&&!docked)continue
        const limit=stackLimit(p),level=p.stock.length
        const dropping=p!==selected||v.held!=null
        const col=dropping?(level>=limit?'#ff6948':'#ffc534'):'#6cffee'
        const px=p.x-v.x,pz=p.z-v.z-level*.31
        for(const dx of [-1,1])for(const dz of [-1,1]){
          beam(px+dx*3.5,pz+dz*1.72,px+dx*1.9,pz+dz*1.72,col,.36)
          beam(px+dx*3.5,pz+dz*1.72,px+dx*3.5,pz+dz*.53,col,.36)
        }
        const label=pz>0&&pz<20?pz+3.75:pz-3.75
        rect(px-4.12,label-1.74,8.24,3.48,navy,.63)
        c.font='bold 2.5px sans-serif';c.fillStyle=col;c.fillText(level+' / '+limit,px,label+.84,7.71)
      }
    })
  }
  function dive(s){
    const z=s.depth||0
    rect(0,0,W,H,grad(0,H,'#1aa5ae','#0b607c','#092a4a','#041835'))
    for(let j=0;j<19;j++){
      const x=W*(.5+sin(j*18.7+t*.054)*.61)
      poly('#cdfaff0a',x,0,x+12,0,x+86,H,x-92,H)
    }
    for(let i=1;i<6;i++){
      const phase=t*.32+i*2.412
      card(W*(.5+.58*sin(phase+s.yaw)),H*(.32+.042*i+.1*sin(i*2.76)+(16-z)*.013),H*.0015,()=>{
        c.scale(cos(phase+s.yaw)>0?1:-1,1);c.rotate(sin(phase)*.18)
        c.scale(1,.73)
        seaMammal(false)
      })
    }
    for(let i=0;i<102;i++){
      const x=W*((.5+.49*sin(i*92)+t*.056+s.yaw*1.1+1000)%1)
      const y=H*(.85+.164*sin(i*17)+(51-z)*.014)
      card(x,y,H*(.5+.34*sin(i*.8))*.0024,()=>{
        oval(0,0,26,16,'#134358')
        const color=['#e87956','#0da798','#e9953d','#a553af'][i%4]
        for(let j=-2;j<=2;j++){
          const u=j*8
          beam(0,0,u,-35,color,4);beam(u,-35,u+7,-41,color,3)
          beam(u*.6,-21,u*.6-8,-33,color,2.5)
        }
      })
    }
    shallow(s,true)
    for(const v of whales(s)){
      const p=project(v.x,v.y,v.z)
      if(p.d<3||p.d>97)continue
      card(p.x,p.y,p.k*v.size*.01,()=>{
        c.globalAlpha=min(1,(97-p.d)/60)
        cetacean(v,true)
      })
    }
    for(let i=0;i<96;i++){
      const x=W*(.5+.43*sin(t*.42+s.yaw+i*.7)+.098*sin(i*3))
      const y=H*(.3+.124*sin(i*24.81)+.047*cos(i*4+t*3)+(i%4*7+18-z)*.015)
      const k=H*(.006+.005*cos(i))
      oval(x,y,k,k*.47,i%3?gold:'#a9eeeb')
      poly(white,x-k,y,x-1.51*k,y+k*.47,x-1.51*k,y-k*.47)
    }
    for(let j=0;j<69;j++){
      const x=W*((sin(j*22)+2.1+s.yaw*.13+t*.014+1000)%1)
      const y=H*(1-(j*.816+t*.08)%1)
      oval(x,y,1+j%3,1+j%3,0,'#d2ffff55',.8)
    }
  }
  function submarine(){
    oval(0,0,65,58,grad(-57,58,'#fff289','#f7a51a','#bf550d'))
    oval(0,0,39,32,'#2c4156',white,4)
    crew(0,0,59,43)
    beam(0,-57,0,-86,navy,5);oval(0,-86,5,5,cyan);glow(0,-87,21,'#40ffff9f')
    for(const h of [-1,1]){
      const x=h*69
      oval(x,6,37,37,gold)
      oval(x,7,31,31,navy,white,3)
      oval(x,7,24,24,navy,cyan,3)
      for(let j=0;j<7;j++){
        const u=j*.899+t*8
        beam(x,7,x+22*sin(u),7+22*cos(u),'#4d7892',5)
      }
      oval(x,7,5.5,5.5,white)
      for(let j=0;j<14;j++){
        const q=(t+j*.217)%1
        oval(x+q*(26*h+11*sin(j*19)),9+121*q,1+q*6,1+q*6,0,'#abffff96',1.5)
      }
    }
  }
  function space(s){
    rect(0,0,W,H,grad(0,H,'#020720','#231245','#050829'))
    for(let j=0;j<450;j++){
      const x=W*((j*.618+s.yaw*.23-s.x*.00021+1e4)%1)
      const y=H*((cos(j*46)+s.y*.00018+j*1.233+1e4)%1)
      rect(x,y,1+j%2,1+j%2,j%7?'#acc5f8':white)
    }
    const planets=[[-393,-316,-591,354,'#459bfe'],[-112,34,-1234,109,'#cad6d5'],[829,32,-1528,281,'#eecc89'],[-1315,236,804,241,'#eb7532'],[1690,-266,394,308,'#b790e8'],[355,278,1818,328,'#a6baff'],[123,-26,-246,46,'#c0d3cc']]
    const bodies=[]
    planets.forEach(([x,y,z,r,k],i)=>{
      const [u,d]=cam(x,z)
      if(d>0) bodies.push({i,k,d,x:W*.5+F*u/d,y:H*.47+F*(s.y-y)/d,r:F*r/d})
    })
    for(const {x,y,r,i,k} of bodies.sort((a,b)=>b.d-a.d)){
      if(i===6){
        card(x,y,r,()=>{
          for(const h of [-1,1]){
            rect(h*.63-.42,-.24,.84,.48,'#5568ac')
            for(let j=0;j<6;j++)rect(h*.63-.42+j*.14,-.24,.015,.48,white)
          }
          rect(-.17,-.42,.34,.88,white,.08)
          oval(0,.03,.39,.39,0,'#d2dce5',.09)
        })
        continue
      }
      glow(x,y,r*1.34,k+'77')
      oval(x,y,r,r,grad(y-r,y+r,k,'#1d2153','#040823'))
      if(i===2||i===5)oval(x,y,1.55*r,.26*r,0,k,r*.072)
    }
  }
  function controlled(s){
    if(trainView)return
    const mode=s.mode
    if(mode==='drone'||!mode)return craft(s)
    if(mode==='carpet')return flyingRug(c,s,W,H,carpetRider)
    const r=min(W*.0022,H*.0022)
    const v=s.vehicle
    if(mode==='zenji'){
      card(W*.5,H*walkY(),min(W,H)*(s.orbit?.0031:.00243),()=>walkers(s))
    }else if(mode==='boat'||mode==='ride'||mode==='animal'){
      if(v.truck===true){
        const angle=s.orbit||.4*(1-min(1,abs(v.speed)/4))
        card(W*.5,H*.65,min(W/18,H/25),()=>cargoTruckLite(c,v,t,angle,.51,crew))
        return
      }
      if(mode==='boat'&&v.atlas){
        const zoom=min(W/38,H/76)
        card(W*.5,H*(W<=H?.555:.614),zoom,()=>sailing(v,s.orbit||0,.78,1,true))
        return
      }
      const close=s.portrait||s.orbit
      const scale=mode==='animal'?(v.kind===1?1.64:1.95)*(close?1.12:1):2.03
      card(W*.5,H*.732-(v.jumpHeight||0)*H*.055,r*scale,()=>{
        if(mode==='animal')return wildlife(v,s)
        const boat=mode==='boat'
        if(boat){c.translate(0,1.58*sin(1.78*t));c.rotate(-(v.heel||0)*.5+.016*sin(t*1.39))}
        vehicle(v,boat)
        if(boat&&v.helmSeat){
          // The bow hides the riders' feet below the helm.
          c.save();c.beginPath();c.rect(-45,-96,91,85);c.clip()
          seated(s,v.kind===4?5:3,v.kind<2?-12:-21,.59,true)
          c.restore()
        }else if(!boat){
          const front=cos(s.orbit||0)<0||s.portrait
          if(v.kind==='heli')crew(0,-32,32,23,front)
          else crew(0,-32.5,31,14,front)
        }
      })
    }else card(W*.5,H*.64+sin(t*3)*3,r,()=>{
      c.rotate(-s.bank*.66)
      if(mode==='whale'){
        const k=min(2.52,W/(154*r))
        c.rotate(-.15*(s.pitch||0)+.041*sin(t*1.48))
        card(0,0,k,()=>{
          seaMammal(true)
          seated(s,10,-13,.42,true)
          if(!s.underwater){
            oval(0,3,59,5,'#62bdbcaa','#caffffa0',.77)
            oval(-38,3,25,3,'#e9ffff53')
          }
        })
      }
      else if(mode==='sub')submarine()
      else if(mode==='dolphin'){
        card(0,0,1.61,()=>seaMammal(false))
        seated(s,1,-21,1.14,true)
      }else{
        wings(mode==='dragon',mode==='jet'||mode==='orbit',s.boost)
        if(mode==='jet'||mode==='orbit')crew(0,-16,20,17)
        if(mode==='dragon'||mode==='eagle'){
          const front=s.orbit||s.portrait
          seated(s,0,-18,mode==='dragon'?.81:1.06)
          if(front){
            const dragon=mode==='dragon'
            const shade=dragon?'#328d83':'#f1ead6'
            oval(0,9,dragon?16:13,16,grad(-7,27,shade,dragon?'#1f625e':'#baa583'))
            for(const h of [-1,1]){
              if(dragon)poly('#ebc791',h*8,1,h*15,-13,h*14,7)
              oval(h*6,8,3,3.1,dragon?'#ffa338':'#d39130')
              oval(h*6,8,1.59,2.1,navy)
            }
            if(dragon){
              oval(0,17,11,6,'#67b89e')
              for(const h of [-1,1])oval(h*5,16,1.4,1.3,navy)
            }else poly(gold,-5,13,0,11,6,12,0,24)
          }
        }
      }
    })
  }
  function craft(s) {
    const hit=s.bump,kick=hit?hit.force*max(0,1-(t-hit.time)*2.5):0
    const push=kick?(hit.nx*cos(s.yaw)-hit.nz*sin(s.yaw))*kick:0
    c.translate(W/2+push*17,H*.68+2*sin(t*3)+kick*9);c.rotate(-s.bank*.6+push*.21)
    let size=min(W*.00125,H*.002)*((s.orbit||s.portrait)?1.28:1)
    c.scale(size,size*(1+s.pitch*.5))
    for(let i of [-1,1])for(let j of [-1,1]){
      const x=i*(87+j*12),y=j*22
      beam(0,0,x,y,navy,19);beam(0,-4,x,y,white,10)
      if(s.boost){
        c.fillStyle=grad(y+4,y+76,'#efffff',cyan,'#20e8ff00')
        c.beginPath();c.moveTo(x-20,y+4);c.lineTo(x,y+65+8*sin(t*61));c.lineTo(x+20,y+4);c.fill()
      }
      oval(x,y+7,40,16,navy);oval(x,y+4,40,16,'#6fb1d4')
      oval(x,y+2,40,16,'#1a6c7c')
      oval(x,y-2,40,16,grad(y-20,y+13,white,'#88abce',white))
      oval(x,y-3,33,12,navy,cyan,2)
      for(let l=0;l<3;l++){
        const ang=t*38*i+j+l*PI/3,xx=31*sin(ang),yy=10*cos(ang)
        beam(x-xx,y-3-yy,x+xx,y-3+yy,'#5789ac',2)
      }
      oval(x,y-4,7,4,'#cedffd')
      glow(x,y-4,33,'#23eaff45')
    }
    oval(0,-57,41,53,grad(-110,-5,'#cef2ff59','#14769680','#1a455bcd'),'#b7effd',2)
    rect(-22,-63,44,40,'#284359',7)
    seated(s,0,-35,.97)
    oval(0,-57,41,53,grad(-110,-5,'#e6feff36','#90eeff05','#1c5c757f'),'#53849c',1)
    c.beginPath();c.ellipse(0,-57,37,49,0,3.49,4.32);c.lineWidth=2.7;c.strokeStyle='#ecffffae';c.stroke()
    rect(-51,-22,102,60,navy,24)
    rect(-44,-32,88,64,'#185675',20)
    rect(-34,-30,68,61,grad(-30,34,'#678db5',white,'#a6bbd7'),16)
    rect(-30,-28,60,13,navy,6)
    c.textAlign='center';c.font='bold 10px sans-serif';c.fillStyle=white;c.fillText('Z E N I X',0,-18)
    oval(0,7,18,18,navy,white,2)
    oval(0,7,13,13,'#175a77',cyan,2)
    oval(-3,3,4,4,white)
    for(let i of [-1,1]){
      rect(i*35-14,30,28,9,navy,4)
      rect(i*35-11,31,22,3,cyan)
      const col=i===-1?cyan:'#218eff'
      rect(i*46-7,-16,14,31,navy,4)
      rect(i*46-5,-13,10,24,col,3)
      glow(i*46,0,sin(t*13)*i>0?47:18,col+'e5')
      rect(i*46-3,-10,6,18,white,2)
    }
  }
  function render(s){
    t=s.t
    phoenixOnly=s.players==='phoenix'
    together=!phoenixOnly&&s.players!=='zenji'
    const carpet=s.mode==='carpet'
    roll=carpet?(s.orbit||s.portrait?-1:1)*(s.bank||0)*(still?.055:.29):0
    zoom=cos(roll)+abs(sin(roll))*max(W/H,H/W)
    if(abs(roll)>.002){
      const dx=D*zoom*cos(roll),dy=D*zoom*sin(roll)
      base=[dx,dy,-dy,dx,(W*(D-dx)+dy*H)*.5,(H*(D-dx)-dy*W)*.5]
    }else base=null
    transform()
    if(s.mode==='rocket'||s.mode==='pad'){
      launchLite(c,W,H,s,crew)
      for(const item of s.near||[])item.on=false
      return {x:0,y:0,behind:true}
    }
    world(s)
    if(carpet){base=null;transform()}
    const onScreen=p=>{
      if(!carpet)return p
      const x=(p.x-W*.5)*zoom,y=(p.y-H*.5)*zoom
      p.x=x*cos(roll)-y*sin(roll)+W*.5;p.y=y*cos(roll)+x*sin(roll)+H*.5;p.k*=zoom
      return p
    }
    if(s.tree){
     const r=s.tree,ax=W*.5,ay=H*(s.mode==='zenji'?walkY():.732)
     if(r.mode==='swing'){
      const v=project(r.anchor.x,r.anchor.y,r.anchor.z)
      const reach=phoenixOnly&&s.mode==='zenji'?phoenixScale*(s.orbit?.0031:.00243)*133:.318
      beam(ax,ay-min(W,H)*reach,v.x,v.y,'#66972e',5)
     }else if(r.mode==='perch'||r.mode==='climb'){
      const v=project(r.to.crown.x,r.to.crown.y-.28,r.to.crown.z)
      if(r.mode==='perch')beam(v.x,v.y,ax+Math.sign(ax-v.x)*28,ay+4,'#804929',14)
     }
    }
    c.save()
    if(s.mode!=='crane')controlled(s)
    c.restore()
    for(const item of s.near||[]){
      if(trainView?.inside){item.on=false;continue}
      const o=item.focus||item.obj,p=onScreen(project(o.x,item.y,o.z))
      item.px=p.x;item.py=p.y;item.on=p.d>.11&&p.d<5500
      if(item.kind==='nature'||s.vehicle?.truck===true&&(o?.truck===true||item.kind==='crane')){
       const q=item.kind==='nature'?p:project(o.x,o.y+(o.truck===true?1.65:4),o.z)
       item.hitX=q.x;item.hitY=q.y
       item.hitRadius=max(23,min(W*.16,q.k*(item.kind==='nature'?.46:3)))
       item.hitHeight=max(23,min(H*.21,q.k*(item.action==='grass'?.29:2)))
      }
      if(item.kind==='whale'||item.kind==='pad'){
        const pad=item.kind==='pad',q=onScreen(project(item.obj.x,pad?38:item.obj.y,item.obj.z))
        item.hitX=q.x;item.hitY=q.y;item.hitRadius=max(25,min(min(W,H)*.27,q.k*(pad?6:item.obj.size*.45)))
        item.hitHeight=pad?max(35,min(H*.45,29*q.k)):max(22,item.hitRadius*.58)
      }
    }
    if(s.pin){
      const p=onScreen(project(s.pin.x,landHeight(s.pin.x,s.pin.z)+15,s.pin.z))
      return {x:p.x,y:p.y,behind:p.d<.11||p.d>5500}
    }
    return {x:0,y:0,behind:false}
  }
  return {render,resize}
}
