import * as T from './three.js'
import {paint,cab,coach} from './expressArt.js'

// The two Blender shells have independent finish IDs for paint, the
// panoramic glazing, wheel castings, brightwork and running lights.
function body(data){
 const a=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
 const d=new DataView(a.buffer),count=d.getUint32(0,true)
 const g=new T.BufferGeometry(),tints=paint.map(x=>new T.Color(parseInt(x,16)))
 const points=new Float32Array(3*count),normals=new Int8Array(count*3),finish=new Uint8Array(count),colors=new Float32Array(count*3)
 let base=4
 for(let i=0;i<count;i++,base+=10){
  for(let j=0;j<3;j++){
   points[3*i+j]=d.getInt16(base+2*j,true)/3000
   normals[3*i+j]=d.getInt8(base+6+j)
  }
  finish[i]=a[base+9];tints[finish[i]].toArray(colors,3*i)
 }
 g.setAttribute('position',new T.BufferAttribute(points,3))
 g.setAttribute('normal',new T.BufferAttribute(normals,3,true))
 g.setAttribute('finish',new T.BufferAttribute(finish,1))
 g.setAttribute('albedo',new T.BufferAttribute(colors,3))
 g.setIndex(new T.BufferAttribute(new Uint16Array(a.buffer,base),1))
 return g
}
function lettering(){
 const c=document.createElement('canvas')
 c.width=1024;c.height=256
 const g=c.getContext('2d')
 g.fillStyle='#0c3447';g.fillRect(0,0,1024,256)
 g.fillStyle='#d9ffff';g.textAlign='center';g.textBaseline='middle'
 g.font='900 93px Race,Arial,sans-serif'
 g.fillText('ZENIX',263,68,411)
 g.fillStyle='#79dfeb';g.fillRect(501,25,5,76)
 g.font='bold 72px Grotesk,Arial,sans-serif';g.fillText('SKYRAIL',766,69,426)
 g.font='900 94px Race,Arial,sans-serif';g.fillStyle='#e4ffff';g.fillText('ZENIX',222,198,361)
 g.font='bold 67px Grotesk,Arial,sans-serif';g.fillStyle='#ffc85e';g.fillText('EXPRESS',728,197,410)
 const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace
 return m
}

// Cars in a consist share both the cab geometry and the decal atlas.
let mark,leadBody,midBody
export function makeExpress(day,i){
 const group=new T.Group(),mid=i===1
 group.name=['Skyrail / tail cab','Skyrail / island coach','Skyrail / lead cab'][i]
 const portal={value:0}
 group.userData.tunnel=u=>{portal.value=T.MathUtils.clamp(u,0,1)}
 const shader=new T.ShaderMaterial({
  side:T.DoubleSide,fog:true,
  defines:{CAB:mid?0:1,LEAD:i===2?1:0,DAY:day?1:0},
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),logo:{value:mark??=lettering()},portal},
  vertexShader:`
   #include <fog_pars_vertex>
   attribute float finish;
   attribute vec3 albedo;
   varying vec3 pos,eye,unit,world;
   varying vec4 coat;
   void main(){
    coat=vec4(albedo,finish);pos=position;
    unit=mat3(modelMatrix)*normal;
    world=(modelMatrix*vec4(position,1.)).xyz;
    eye=cameraPosition-world;
    vec4 mvPosition=viewMatrix*vec4(world,1.);
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader:`
   #include <fog_pars_fragment>
   varying vec3 pos,eye,unit,world;
   varying vec4 coat;
   uniform sampler2D logo;
   uniform float portal;
   void main(){
    vec3 v=normalize(eye);
    vec3 n=normalize(unit+vec3(0.,.00001,0.));
    if(dot(n,v)<0.)n=-n;
    float matID=floor(coat.a+.5);
    float rim=pow(1.-clamp(dot(v,n),0.,1.),3.);
    vec3 L=normalize(vec3(.166,.352,-1.)),r=reflect(-v,n);
    float direct=max(0.,dot(n,L));
    vec3 sky=mix(vec3(.11,.15,.16),vec3(.62,.80,1.),smoothstep(-.06,.26,r.y));
    sky+=.41*vec3(1.,.87,.66)*pow(max(0.,dot(L,r)),11.);
    float top=.61+.39*n.y;
    vec3 light=vec3(.23,.292,.37)+vec3(.27,.32,.33)*top+direct*vec3(.88,.77,.54);
    float tunnelGleam=pow(.5+.5*cos(world.x*.31+world.z*.22),5.);
    float metal=(matID==6. || matID==8.) ? .43 : .11;
    vec3 shade=coat.rgb*light;
    float shine=pow(max(0.,dot(L,r)),73.);
    shade+=sky*(.81*rim+.09)*metal+shine*vec3(.98,.87,.66)*(.2+.88*metal);
    if(matID==5.||matID==7.){
      // Reflected horizon and streaks in the laminated glass. Travel
      // changes the reflections while seat backs stay inside their car.
      float glint=.5+.5*sin(r.z*3.1+r.x*4.6+world.z*.019+world.x*.018);
      float trees=smoothstep(-.031,.152,glint*.09-r.y+.018*sin(r.z*34.+r.x*37.));
      float horizon=smoothstep(.53,1.,glint)*smoothstep(-.13,.11,r.y);
      float belt=smoothstep(1.53,2.36,pos.y);
      vec3 glass=sky*(.134+.103*glint+.3*rim+.205*horizon)*mix(vec3(.36,.69,.88),vec3(.41,.78,.77),trees);
      glass*=1.-.66*trees;
      shade=coat.rgb*.146+glass*mix(.61,1.,belt)+.63*shine;
      float brow=smoothstep(2.76,3.38,pos.y);
      shade*=1.-.7*brow;
      if(matID==7.)shade*=.31;
      else if(abs(pos.x)>1.71){
       float pane=fract((pos.z+v.z*.29)*1.91);
       float seat=smoothstep(.04,.12,pane)*(1.-smoothstep(.82,.99,pane))*(1.-smoothstep(1.94,2.1,pos.y));
       shade=mix(shade,vec3(.014,.033,.047),seat*.72);
       float rail=1.-smoothstep(.003,.027,abs(pos.y-2.665));
       shade+=vec3(.081,.078,.063)*rail;
       shade+=vec3(.38,.216,.088)*smoothstep(2.77,3.12,pos.y)*(.35+.65*portal);
      }
    }
    shade*=.59+.41*smoothstep(.45,1.02,pos.y);
    #if !DAY
     shade*=vec3(.34,.465,.835);
     shade+=vec3(.0,.082,.12)*rim;
    #endif
    shade=mix(shade,shade*vec3(.32,.42,.5)+(.026+.31*tunnelGleam)*top*vec3(.86,.68,.52),portal);
    if(matID==9.)shade=vec3(.38,1.45,1.85);
    if(matID==10.)shade=vec3(1.64,.61,.062);
    if(matID==13.){
     #if LEAD
      shade=vec3(3.5,3.1,2.38);
     #else
      shade=vec3(3.,.013,.006);
     #endif
    }
    if(matID==3.)shade+=vec3(.0,.18,.215);
    if(matID==18.){
     vec2 uv=vec2(.711-pos.x*.264,.25+(pos.y-3.107)*1.39);
     shade=texture2D(logo,uv).rgb*vec3(1.41,1.19,.74);
    }
    if(matID==11.){
     float offset=0.;
     #if CAB
      offset=1.55;
      if(pos.z< -7.){
       vec2 p=vec2(.217-pos.x*.366,.25+(pos.y-1.29)*1.26);
       shade=texture2D(logo,p).rgb*1.21;
      }
     #endif
     if(abs(pos.x)>1.737&&abs(pos.z-offset)<1.86){
      vec2 p=vec2(.5-sign(pos.x)*(pos.z-offset)/3.72,.75+(pos.y-1.31)*1.24);
      shade=texture2D(logo,p).rgb*1.23;
     }
    }
    gl_FragColor=vec4(shade,1.);
    #include <colorspace_fragment>
    #include <fog_fragment>
   }`
 })
 const mesh=new T.Mesh(mid?(midBody??=body(coach)):(leadBody??=body(cab)),shader)
 mesh.name=group.name+' / alloy shell'
 if(i===0)mesh.rotation.y=Math.PI
 group.add(mesh)
 return group
}
