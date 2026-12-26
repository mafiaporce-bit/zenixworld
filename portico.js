// Street-scale detail for the same tower footprints, in either season.
// The panels are modelled face-on in Blender, 6 m to a bay. Only bays
// within sight of the camera are submitted to the renderer.
import * as T from './three.js'
import {modules,limestone} from './porticoArt.js'
const sun=['968573','e6d4b4','b7aa94','827559','544d36','08191c','26444a','152124','926144','d1a967','57665d','314846','71543a','dfd7bc','455337','9e9577']
const moon=['1a2848','415886','27335a','172347','162745','142341','203764','16304e','6093a8','6ed3ff','193151','15223d','35415d','ededc7','112737','263b4c']
export function stoneGrain(){
 const data=Uint8Array.from(atob(limestone),c=>c.charCodeAt(0))
 const t=new T.DataTexture(data,128,128,T.RedFormat)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipMapLinearFilter;t.magFilter=T.LinearFilter
 t.generateMipmaps=true;t.needsUpdate=true
 return t
}
function geometry(key,day){
 const {v,f}=modules[key],g=new T.BufferGeometry(),colors=[],ids=[],codes=[]
 const swatches=(day?sun:moon).map(n=>new T.Color('#'+n))
 const p=v.map(k=>k*.001)
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 f.forEach(([m,i,j,k,l])=>{
  const color=swatches[m],exposed=key==='arc'||key==='bank'
  for(const b of [i,j,k,l]){
   const y=p[3*b+1],depth=p[3*b+2]
   const ao=exposed?(.6+.4*Math.min(1,depth*6))*(.65+.35*Math.min(1,y*1.65))*(1-.24*Math.max(0,y-3.24)):1
   colors.push(ao*color.r,ao*color.g,ao*color.b)
   codes.push(m===6?1:m===9?2:0)
  }
  ids.push(i,j,k,i,k,l)
 })
 g.setIndex(ids)
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setAttribute('finish',new T.Float32BufferAttribute(codes,1))
 g.computeVertexNormals()
 return g
}
function shade(day,grain,shadows){
 const mat=new T.MeshBasicMaterial({vertexColors:true})
 mat.customProgramCacheKey=()=>day?'gallery-day':'gallery-night'
 mat.onBeforeCompile=s=>{
  if(day)s.uniforms.cityShadow={value:shadows}
  s.uniforms.grit={value:grain}
  const vary='varying vec3 pp,nn; varying float polish,rangeFade;\n'
  s.vertexShader=vary+'attribute float finish;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   pp=(instanceMatrix*vec4(position,1.)).xyz;
   nn=normalize(mat3(instanceMatrix)*normal);
   polish=finish;
   rangeFade=smoothstep(47.,72.,distance(cameraPosition,pp));
  `)
  s.fragmentShader=vary+'uniform sampler2D grit,cityShadow;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   if(rangeFade>0. && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<rangeFade)discard;
   vec2 p=vec2(pp.x+pp.z,pp.y+.47*abs(nn.y)*pp.x);
   float dirt=texture2D(grit,p*vec2(.79,.234)).r-.5;
   float pores=texture2D(grit,p*1.74).r-.5;
   vec3 ray=reflect(normalize(pp-cameraPosition),nn);
   float light=smoothstep(-.1,.24,ray.y);
   float grime=texture2D(grit,p*vec2(.173,.091)).r-.5;
   float curtain=texture2D(grit,vec2(.5*(ray.x+ray.z)+p.x*.037,.112*ray.y+.4)).r;
   float shade=smoothstep(.04,.37,pp.y);
   float reflectivity=smoothstep(-.07,.39,ray.y+.32*(curtain-.5)+.035*pores);
   float pane=1.-step(.4,abs(polish-1.));
   float brass=step(1.5,polish);
   ${day?`
   vec2 uv=vec2((pp.x+.62*pp.z+1390.)/2780.,(pp.y+.73*pp.z+650.)/1520.);
   float depth=dot(texture2D(cityShadow,uv).rg,vec2(256.,1.))*(255./31.)-1024.;
   float sun=(1.-smoothstep(1.2,3.6,pp.z-depth))*(.89+.11*dot(nn,vec3(.62,.73,-.3)));
   diffuseColor.rgb*=mix(vec3(.33,.4,.49),vec3(1.19,1.06,.84),sun)*(.93+.23*nn.y+.067*nn.x);
   diffuseColor.rgb*=clamp(1.+dirt*.85+pores*.77,.45,1.32);
   diffuseColor.rgb+=pane*mix(vec3(.005,.012,.011),vec3(.071,.102,.109),reflectivity)*(.52+.7*curtain);
   float moss=1.-smoothstep(.10,.58,pp.y-.75*dirt-.32*pores-1.48*grime);
   diffuseColor.rgb*=mix(vec3(.39,.61,.33),vec3(.88,.94,.94),1.-moss)*(.69+.29*shade+.7*grime);
   diffuseColor.rgb+=vec3(.45,.29,.09)*brass*(sun*.46+.11);
   `:`
   diffuseColor.rgb*=.86+.25*nn.y+.34*dirt;
   float warm=smoothstep(.50,.54,curtain+.27*grime);
   diffuseColor.rgb+=pane*mix(vec3(.046,.082,.23),vec3(.47,.32,.145),warm)*(.54+light+.36*pores);
   diffuseColor.rgb+=brass*vec3(.025,.27,.38);
   `}
  `)
 }
 return mat
}
export function porticos(scene,day,grain,shadows){
 const mat=shade(day,grain,shadows),matrix=new T.Matrix4(),blocks=[],trays={}
 for(const [name,limit] of Object.entries({arc:48,bank:48,belt:76,rail:135,rib:144})){
  const b=new T.InstancedMesh(geometry(name,day),mat,limit)
  b.name='Portico • '+name;b.instanceMatrix.setUsage(T.DynamicDrawUsage)
  b.userData.noReflection=true;b.count=0;b.visible=false;b.frustumCulled=false
  scene.add(b);trays[name]={b,limit}
 }
 const view=new T.Frustum(),vp=new T.Matrix4(),bounds=new T.Sphere()
 function panel(name,face,pc,y,sx,sy,sz){
  const {b,limit}=trays[name]
  if(b.count>=limit)return
  const {x,z,u,v}=face,X=x+pc*v,Z=z-pc*u
  const tall=name==='rib'?2*sy:name==='belt'?.38:1.98
  bounds.center.set(X,y+tall,Z)
  bounds.radius=(name==='belt'?4*sx:name==='rib'?tall:5.7)+3
  if(!view.intersectsSphere(bounds))return
  matrix.set(v*sx,0,u*sz,X,0,sy,0,y,-u*sx,0,v*sz,Z,0,0,0,1)
  b.setMatrixAt(b.count++,matrix)
 }
 function add(b,base){
  if(b.site||base<6)return
  const {x,z,w,d,style,sign}=b
  const unit=base/Math.round(base/4)
  for(const [u,v,W,D] of [[0,1,w,d],[1,0,d,w],[0,-1,w,d],[-1,0,d,w]]){
   const n=Math.max(1,Math.round(W/4)),lobby=(style+Math.abs(u))%2===0?'bank':'arc'
   blocks.push({x:x+D*u*.5,z:z+D*v*.5,u,v,unit,base:sign?Math.max(unit,base-17):base,W,n,style,lobby})
  }
 }
 let lastX=-1e5,lastY=0,lastZ=0,lastFov,lastAspect
 const turn=new T.Quaternion()
 function update(camera){
  const q=camera.position
  if((q.x-lastX)**2+(q.z-lastZ)**2+(q.y-lastY)**2<.86&&Math.abs(turn.dot(camera.quaternion))>.99995&&lastFov===camera.fov&&lastAspect===camera.aspect)return
  turn.copy(camera.quaternion);lastFov=camera.fov;lastAspect=camera.aspect
  camera.updateMatrixWorld()
  view.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  lastX=q.x;lastY=q.y;lastZ=q.z
  for(const key in trays)trays[key].b.count=0
  if(Math.abs(q.x)<938&&Math.abs(q.z)<938&&q.y<286)for(const face of blocks){
   const {x,z,u,v,unit,base,W,n,style,lobby}=face
   const dx=q.x-x,dz=q.z-z,front=dx*u+dz*v,side=dx*v-dz*u
   if(front< -1||front>74||Math.abs(side)>W*.5+74||base<q.y-74)continue
   const range=Math.sqrt(Math.max(0,74**2-front*front)),edge=Math.max(0,Math.abs(side)-W*.5)
   if(edge>range)continue
   const rise=Math.sqrt(range*range-edge*edge),lo=q.y-rise,hi=q.y+rise
   if(lo<=unit){
    const bays=Math.round(W/6),span=W/bays
    for(let i=0;i<bays;i++){
     const pc=(i+.5)*span-W*.5
     if(Math.abs(pc-side)<range+span*.5)panel(lobby,face,pc,-.034,span/6,(unit+.034)/4,.68)
    }
   }
   if(hi<unit)continue
   const groups=Math.round(n/2),span=W/groups
   for(let j=1;j*unit<base-.51;j++){
    const top=j*unit
    if(top>hi||top+1.4<lo)continue
    if(j===1||j%4===1)panel('belt',face,0,top,W/8,1,day?1:.62)
    else if((j+style)%3===1&&j>1){
     const offset=(style*7+j*3)%Math.max(1,groups-1)
     for(const k of [offset,offset+1]){
      const pc=(k+.5)*span-W*.5
      if(Math.abs(pc-side)<range+span*.5)panel('rail',face,pc,top,span/8,1,day?1:.5)
     }
    }
   }
   const start=Math.max(unit,Math.floor(lo/unit)*unit),end=Math.min(base-.01,Math.ceil(hi/unit)*unit)
   if(end>start)for(let i=0;i<=n;i++){
    if(i!==0&&i!==n&&i%3)continue
    const pc=i*W/n-W*.5+(i===0?.28:i===n?-.28:0)
    if(Math.abs(pc-side)<range+1)panel('rib',face,pc,start,1,(end-start)/4,day?1:.66)
   }
  }
  for(const key in trays){
   const {b}=trays[key]
   b.visible=b.count>0
   if(b.visible)b.instanceMatrix.needsUpdate=true
  }
 }
 return {add,update}
}
