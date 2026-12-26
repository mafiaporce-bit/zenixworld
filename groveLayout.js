import {skyIslands,skyProfile,skyBands} from './skylands.js'
const {cos,sin,PI,abs,min,max,floor,ceil,hypot,sqrt}=Math,turn=2*PI
function random(seed){
 let x=seed|0
 return ()=>{x=(Math.imul(x,1664525)+1013904223)|0;return (x>>>0)/4294967296}
}
// Interpolate on triangles, including the exact asymmetric skyline and
// concave benches of each Blender-authored island. No floating vegetation.
function onRock({n,xs,ys,zs,bake},a,h){
 const u=((a/turn)%1+1)%1*n,i=floor(u)%n
 let j=1
 while(j<skyBands.length-1&&skyBands[j]<h)j++
 let k=(j-1)*n+i,l=(j-1)*n+(i+1)%n,m=k+n
 let f=u-floor(u),g=(h-skyBands[j-1])/(skyBands[j]-skyBands[j-1])
 if(f+g>1){k=l+n;const tmp=l;l=m;m=tmp;f=1-f;g=1-g}
 const read=ar=>ar[k]*(1-f-g)+ar[l]*f+ar[m]*g
 const light=bake?bake[f>g&&f>.5?l:g>f&&g>.5?m:k]:255
 return {x:read(xs),y:read(ys),z:read(zs),sky:(light>>4)/15,sun:(light&15)/15}
}
export function jungleLayout(){
 const points=[]
 for(const b of skyIslands){
  const p=skyProfile(b),r=random(9897+b.index*937),list=[]
  const area=turn*sqrt(b.rx*b.rz),dim=min(1,b.span/47),flora=.28+.72*dim
  const edge=b.fall
  function add(key,a,h,sx,sy=sx,sz=sx,exposure=1,angle=turn*r()){
   const {x,y,z,sky,sun}=onRock(p,a,h)
   if(edge!=null&&cos(a-edge)>cos(.225+min(.23,7/b.span))&&h>.12&&h<.95)return
   const light=.77+.57*r(),tone=r()
   const orient=(.86+.14*sky)*(.78+.27*sun+.10*max(0,cos(a+2.31)))
    *(h>.825?1.05:h<.08?.9:.91)
   const plant={x,y,z,sx,sy,sz,key,angle,u:cos(angle),v:sin(angle),
    red:.09+tone*.77,green:light*exposure*orient,blue:r()}
   if(key==='liana'){
    plant.x+=cos(a)*sx*.81;plant.z+=sin(a)*sx*.81
   }
   list.push(plant)
  }
  // Canopy islands, including gaps where the forest gives way to rock.
  const giants=floor(area*(.34+.39*dim))
  for(let i=0;i<giants;i++){
   const a=turn*r(),h=.858+.14*(1-sqrt(r())),scale=flora*(.76+1.01*r()**1.4)
   const wave=.22*sin(3*a+b.seed)+.17*cos(7*a+9*h)+.15*sin(h*88)
   const size=max(.2,scale*(1+wave))
   add(i%3?'raintree':'kapok',a,h,size,size*(.8+.56*r()),size*(.84+.37*r()))
   if(i%2===0)add('shrub',a+.028,h,1.2*size,size,1.4*size,.75)
   if(i%7===0&&b.span>15)add('palm',a,h,.97,1.36+r()*.61,.97)
  }
  for(let i=0;i<area*.48;i++){
   const a=turn*r(),h=.789+.099*r(),s=flora*(.87+r()*1.53)
   add('shrub',a,h,s,s*.81,s,.98)
   if(i%3===0)add('banana',a+.03,h,s,s*1.19,s,1.16)
   if(i%2===0)add('liana',a,h,s*1.13,s*(.7+1.73*r()**1.63),s*.89,.95)
  }
  // Moist fissures growing out of the steepest faces.
  for(let i=0;i<area*.55;i++){
   const a=turn*r(),h=.151+.64*r()
   if(sin(a*5+h*7+b.seed)+.38*cos(a*9-h*6)<.37)continue
   const s=flora*(.57+r()*1.22)
   add('shrub',a,h,s,s*.84,s,.91)
   add('liana',a,h,s,s*(.67+1.15*r()),s,.99)
   if(i%4===0)add('fern',a,h,s*.96,s*.89,s*.87,1.15)
  }
  if(b.grounded)for(let i=0;i<area*.54;i++){
   const a=turn*r(),h=.041+r()*.033,s=(.81+r()*.72)*(.74+.26*dim)
   if(i%2===0)add('palm',a,h,s,s*(.68+.78*r()),s,1.42,a+r()*1.7-.85)
   else add(i%3?'banana':'fern',a,h,s,s,s,1.32)
   add('shrub',a+.024,.066+.009*r(),s*1.18,s*1.27,s,1.14)
   if(i%4===0)add('raintree',a,.074,s*.9,s*.88,s,1.25)
  }
  points.push({list,b})
 }
 return points
}
