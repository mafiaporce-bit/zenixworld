// A local light camera follows Zenji across the meadow. Only the closest
// articulated wildlife casts into this map. The simplified distant herds
// still use their individual foot and belly shadows.
import * as T from './three.js'
export const wildlifeShadow=`
 uniform mat4 sunMatrix;
 uniform sampler2D shadeMap;
 uniform float sunPower;
 float occlusion(vec3 at,float bias){
   if(sunPower<.001)return 0.;
   vec3 projected=(sunMatrix*vec4(at,1.)).xyz*.5+.5;
   float span=max(abs(projected.x-.5),abs(projected.y-.5));
   if(span>.496)return 0.;
   float sum=0.;
   vec2 q=vec2(.67,-.34);
   for(int i=0;i<8;i++){
    q=mat2(-.7374,.6755,-.6755,-.7374)*q;
    vec2 pixel=texture2D(shadeMap,projected.xy+q*(.00079+.00038*float(i))).rg;
    float z=pixel.x+pixel.y/255.;
    sum+=smoothstep(bias,bias+.0017,projected.z-z);
   }
   return sum*.125*sunPower*(1.-smoothstep(.32,.494,span));
 }
`
export function lightField(renderer,scene,low,day){
 const side=low?512:896
 const map=new T.WebGLRenderTarget(side,side,{minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 const shadowScene=new T.Scene()
 shadowScene.background=new T.Color(0xffffff)
 const light=new T.OrthographicCamera(-22,22,22,-22,1,94)
 const matrix=new T.Matrix4(),sunPower={value:0}
 const uniforms={sunMatrix:{value:matrix},sunPower,shadeMap:{value:map.texture}}
 const enclosures=[],people=[]
 const depth='void main(){float x=gl_FragCoord.z*255.;gl_FragColor=vec4(floor(x)/255.,fract(x),0.,1.);}'
 const depthMat=new T.ShaderMaterial({side:T.DoubleSide,fragmentShader:depth})
 scene.traverse(object=>{
  if(object.material?.uniforms?.sunPower)Object.assign(object.material.uniforms,uniforms)
  if(object.userData.caster){
   const m=object.material
   const shadow=new T.ShaderMaterial({side:T.DoubleSide,defines:m.defines,uniforms:{clock:m.uniforms.clock},vertexShader:m.vertexShader,fragmentShader:depth})
   const copy=new T.InstancedMesh(object.geometry,shadow,1)
   copy.instanceMatrix=object.instanceMatrix;copy.frustumCulled=false
   shadowScene.add(copy);enclosures.push([object,copy])
  }
  if(object.name==='Zenji')object.traverse(part=>{
    if(!part.isMesh||part.isInstancedMesh||part.material?.transparent)return
    const cross=new T.Mesh(part.geometry,depthMat);cross.matrixAutoUpdate=false
    shadowScene.add(cross);people.push([part,cross])
  })
 })
 let last=-10
 return {
  uniforms,
  draw(t,s,res){
   const near=day&&s.y<52&&enclosures.some(([m])=>m.visible&&m.count>0)
   if(!near||res<=.595){sunPower.value=0;return}
   if(sunPower.value>0&&t>last&&t-last<(low||res<.73?.075:.029)&&Math.hypot(s.x-light.position.x+7,s.z-light.position.z-36)<5)return
   last=t
   for(const [m,c] of enclosures){c.count=m.count;c.visible=m.visible}
   const seated=['animal','zenji'].includes(s.mode)
   for(const [m,c] of people){
    c.visible=seated&&m.parent.visible
    if(c.visible){
     m.updateWorldMatrix(true,false);c.matrix.copy(m.matrixWorld);c.matrixWorldNeedsUpdate=true
    }
   }
   // Keep the projection stable in the horizontal plane while the feet move.
   const X=Math.round(s.x*10)*.1,Z=Math.round(s.z*10)*.1
   light.position.set(X+7,s.y+22,Z-36);light.lookAt(X,s.y,Z);light.updateMatrixWorld()
   matrix.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)
   renderer.setRenderTarget(map);renderer.render(shadowScene,light);renderer.setRenderTarget(null)
   sunPower.value=1
  },
  dispose(){for(const [,m] of enclosures){m.material.dispose();m.dispose()}depthMat.dispose();map.dispose()}
 }
}
