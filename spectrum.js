import * as T from './three.js'

// Periodic, directional wave spectrum. Accumulate analytical slopes of
// the waves instead of differentiating a random height map on the GPU.
// The blue channel carries caustic folds, alpha carries residual foam.
let baked
function spectrum(){
 let seed=83509
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 const n=256,N=n*n,TAU=2*Math.PI
 const f=new Float32Array(n),x=new Float32Array(N),z=x.slice(),data=new Uint8Array(N*4)
 for(let j=0;j<n;j++)f[j]=Math.cos(j*TAU/n)
 for(let k=0;k<108;k++){
  const theta=rand()*2.72-1.18,rate=3.3*Math.pow(13,rand())
  const dx=Math.round(rate*Math.cos(theta)),dz=Math.round(rate*Math.sin(theta))
  const power=(.54+rand()*.64)*Math.pow(5/rate,.18)
  const ax=dx/rate*power,az=dz/rate*power,phase=rand()*n|0
  for(let j=0,o=0;j<n;j++){
   let u=phase+j*dz
   for(let i=0;i<n;i++,o++,u+=dx){
    const v=f[u&255]
    x[o]+=v*ax;z[o]+=v*az
   }
  }
 }
 const cells=13,cx=[],cz=[]
 for(let j=0;j<cells*cells;j++){cx.push(.1+rand()*.8);cz.push(.1+rand()*.8)}
 for(let j=0,i=0;j<n;j++)for(let k=0;k<n;k++,i++){
  const u=k*cells/n+x[i]*.007,v=j*cells/n+z[i]*.009
  const a=Math.floor(u),b=Math.floor(v)
  let small=10,next=10
  for(let r=b-1;r<=b+1;r++)for(let s=a-1;s<=a+1;s++){
   const h=(s+cells)%cells+(r+cells)%cells*cells
   const du=s+cx[h]-u,dv=r+cz[h]-v
   const d=du*du+dv*dv
   if(d<small){next=small;small=d}else next=Math.min(next,d)
  }
  data[i*4]=Math.round(127.5+127.5*Math.tanh(x[i]*.088))
  data[i*4+1]=Math.round(127.5+127.5*Math.tanh(z[i]*.082))
  data[i*4+2]=255*Math.exp(-7.6*(Math.sqrt(next)-Math.sqrt(small)))
  data[i*4+3]=Math.min(255,small*425)
 }
 return data
}
export function waveTexture(){
 baked??=spectrum()
 const tex=new T.DataTexture(baked,256,256)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
 tex.needsUpdate=true;return tex
}

// Share one swell model between the displaced surface, floating hulls and
// propeller wash. Columns are wave vector, amplitude and angular speed.
const bands=[
 [.121,-.059,.289,1.15],[.181,.163,.182,1.53],[.346,-.115,.125,1.89],
 [.093,.457,.071,2.14],[.477,-.345,.038,2.39]
]
export const swellGLSL=bands.map(([x,z,h,w])=>'wave(xz,vec2('+x+','+z+'),'+h+','+w+',delta,swell);').join('\n')
export function waterline(x,z,t,cam){
 const fall=T.MathUtils.smoothstep(Math.hypot(x-cam.position.x,z-cam.position.z),57,290)
 if(fall===1)return 0
 let y=0
 for(const [u,v,h,w] of bands)y+=h*Math.sin(x*u+z*v+w*t)
 return y*(1-fall)
}
