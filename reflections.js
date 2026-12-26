import * as T from './three.js'
import {sea} from './geography.js'

// A second camera is reflected in the mean sea plane. The camera matrix
// belongs to the texture so intermediate frames can reproject world points.
export function oceanReflection(renderer,scene,ocean,omit,low){
 const target=new T.WebGLRenderTarget(4,4,{depthBuffer:true})
 const mirror=new T.PerspectiveCamera(),u=ocean.surface.material.uniforms
 const sky=scene.children.find(x=>x.renderOrder<0&&x.geometry?.type==='SphereGeometry')
 const skip=[...omit,ocean.surface,...scene.children.filter(x=>x.isPoints||x.isLineSegments||x.userData.noReflection)]
 const flags=[],last=new T.Vector3(),lastLook=new T.Quaternion()
 const dir=new T.Vector3(),clip=new T.Vector4(),corner=new T.Vector4(),plane=new T.Plane()
 const mobile=globalThis.matchMedia?.('(pointer:coarse)')?.matches
 const baseSize=low?288:mobile?432:640
 let stamp=-10,aspect=-1
 u.mirrorMap.value=target.texture
 function draw(camera,time,res){
  const p=camera.position,shore=Math.max(Math.abs(p.x),Math.abs(p.z))
  const amount=T.MathUtils.smoothstep(shore,470,900)*(1-T.MathUtils.smoothstep(p.y,135,320))
  u.mirrorAmount.value=amount
  if(!amount)return
  const step=low||res<.76?1/12:mobile?1/20:1/32
  if(aspect===camera.aspect&&stamp<=time&&time-stamp<step&&
    last.distanceToSquared(p)<6.25&&Math.abs(lastLook.dot(camera.quaternion))>.998)return
  last.copy(p);lastLook.copy(camera.quaternion);stamp=time
  if(aspect!==camera.aspect){
   aspect=camera.aspect
   const scale=baseSize/Math.max(1,aspect)
   target.setSize(Math.round(scale*aspect),Math.round(scale))
  }
  mirror.position.copy(p);mirror.position.y=2*sea-p.y
  dir.set(0,0,-1).applyQuaternion(camera.quaternion);dir.y*=-1
  mirror.up.set(0,1,0).applyQuaternion(camera.quaternion);mirror.up.y*=-1
  mirror.lookAt(dir.add(mirror.position));mirror.updateMatrixWorld()
  mirror.projectionMatrix.copy(camera.projectionMatrix)
  // Put the near clipping plane just below the surface, cutting off
  // underwater hulls, pier footings and the submerged faces of the shore.
  plane.normal.set(0,1,0);plane.constant=-sea+.09;plane.applyMatrix4(mirror.matrixWorldInverse)
  clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
  const m=mirror.projectionMatrix.elements
  corner.set((Math.sign(clip.x)+m[8])/m[0],(Math.sign(clip.y)+m[9])/m[5],-1,(1+m[10])/m[14])
  clip.multiplyScalar(2/clip.dot(corner))
  m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1-.0001;m[14]=clip.w
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
  u.mirrorVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
  for(let i=0;i<skip.length;i++){flags[i]=skip[i].visible;skip[i].visible=false}
  if(sky)sky.position.copy(mirror.position)
  try{
   renderer.setRenderTarget(target);renderer.render(scene,mirror)
  }finally{
   if(sky)sky.position.copy(p)
   for(let i=0;i<skip.length;i++)skip[i].visible=flags[i]
   renderer.setRenderTarget(null)
  }
 }
 return {draw,dispose(){target.dispose();u.mirrorMap.value=null}}
}
