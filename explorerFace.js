import * as T from './three.js'
import {surfaces} from './zenjiArt.js'
import {facePaint} from './facePaint.js'

const {abs,exp,min,max,sign}=Math
const bell=x=>exp(-x*x)
function fade(a,b,x){
 const f=max(0,min(1,(x-a)/(b-a)))
 return f*f*(3-2*f)
}

// Reshape the continuous head patch in local centimetres. Keep texture
// coordinates fixed to the skin as the eyelids and jaw move.
export function explorerFace(little){
 const src=atob(surfaces),w=src.charCodeAt(5),rows=src.charCodeAt(6)
 let at=8
 const pos=()=>((src.charCodeAt(at++)|(src.charCodeAt(at++)<<8))<<16>>16)/512
 const xyz=[],uv=[],weight=[],idx=[],lids=[],jaw=[]
 for(let r=0;r<=rows;r++)for(let i=0;i<w;i++){
  const x=pos(),y=pos(),z=pos(),side=abs(x)
  at+=4 // Skip previous vertex colour and jaw weight.
  const front=fade(-2.6,-6.5,z)
  const cheek=bell((y+3.85)/2.47)*bell((side-4.75)/2.18)
  const orbit=bell((side-3.53)/1.92)*bell((y+.8)/1.22)
  const nose=bell((y+3.2)/1.34)*bell(x/1.45)
  const smile=bell((y+6.26)/.64)*bell(x/2.7)
  const scale=little?.91:1
  xyz.push(x*(1+(little?.118:.049)*bell((y+6.63)/3.35)),
   y*scale, z*(little?.96:1)+front*((little?.16:-.02)*nose-.31*cheek-.49*orbit+.22*smile))

  uv.push(.5-x/20,.5+(y+.8)/24)
  const temple=fade(7.84,6.16,side)
  const brow=fade(3.12-.46*bell((x-2.7)/2.2),1.85,y)
  const chin=fade(-10.5,-8.8,y)*fade(7.97,6.15,side+max(0,-y-5.38)*.87)
  weight.push(front*temple*brow*chin)
  const d=y+.8
  const lid=fade(2.63,1.67,abs(side-3.52))*fade(2.2,1.04,abs(d))*front
  lids.push(0,(-.97*d-.15)*lid*scale,.38*orbit*lid)
  const grin=front*fade(-9.94,-7.35,y)*fade(-3.96,-5.54,y)*fade(5.37,2.3,side)
  jaw.push(sign(x)*grin*.21,grin*(.1-.52*fade(-5.86,-7.52,y)),grin*.065)
  if(r<rows){
   const a=r*w+i,b=r*w+(i+1)%w
   idx.push(a,a+w,b,b,a+w,b+w)
  }
 }
 const geo=new T.BufferGeometry(),attr=(data,n=3)=>new T.Float32BufferAttribute(data,n)
 geo.setAttribute('position',attr(xyz))
 geo.setAttribute('uv',attr(uv,2))
 geo.setAttribute('pigment',attr(weight,1))
 geo.setIndex(idx)
 geo.computeVertexNormals()
 geo.morphTargetsRelative=true
 geo.morphAttributes.position=[attr(lids),attr(jaw)]
 const map=new T.CanvasTexture(facePaint(little))
 map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true
 const mat=new T.MeshStandardMaterial({map,roughness:.76,side:T.DoubleSide})
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float pigment; varying float vPigment;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vPigment=pigment;`)
  shader.fragmentShader='varying float vPigment;\n'+shader.fragmentShader
   .replace('#include <map_fragment>',`
     vec3 skin=texture2D(map,vMapUv).rgb;
     float shade=smoothstep(.49,.71,vMapUv.y);
     diffuseColor.rgb=mix(vec3(.612,.272,.155)*(1.-shade*.29),skin,vPigment);`)
   .replace('#include <opaque_fragment>',`
     outgoingLight=mix(outgoingLight,diffuseColor.rgb,.36);
     #include <opaque_fragment>`)
 }
 const face=new T.Mesh(geo,mat)
 face.name=(little?'Phoenix':'Zenji')+' face'
 return face
}
